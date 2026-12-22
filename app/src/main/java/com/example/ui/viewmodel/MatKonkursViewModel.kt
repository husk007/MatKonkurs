package com.example.ui.viewmodel

import android.app.Application
import android.content.Context
import android.net.Uri
import android.net.ConnectivityManager
import android.net.Network
import android.provider.OpenableColumns
import android.util.Log
import android.widget.Toast
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.room.withTransaction
import com.example.data.account.AndroidAttemptUploader
import com.example.data.account.AndroidCloudHistory
import com.example.data.account.AndroidPublicTestRecovery
import com.example.data.account.RecoveredPublicTest
import com.example.data.account.AndroidCloudSkillStats
import com.example.data.account.CloudSkillStat
import com.example.data.account.CloudAttemptSummary
import com.example.data.account.CloudStudent
import com.example.data.account.SelectedStudentIdentity
import com.example.data.account.cloudStudentIdForAttempt
import com.example.data.generator.*
import com.example.data.local.AttemptEntity
import com.example.data.local.MatKonkursDatabase
import com.example.data.local.ReferenceSheetEntity
import com.example.data.local.SkillStatEntity
import com.example.data.local.newAttemptOutboxEntry
import com.example.data.model.*
import com.example.diagnostics.DiagnosticContext
import com.example.diagnostics.DiagnosticEvent
import com.example.diagnostics.LocalDiagnostics
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.functions.FirebaseFunctions
import com.squareup.moshi.Moshi
import com.squareup.moshi.Types
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.TimeoutCancellationException
import java.util.UUID

sealed interface Screen {
    object Home : Screen
    data class Generating(
        val step: Int = 1,
        val totalSteps: Int = 4,
        val message: String = "Przygotowuj\u0119 generator...",
        val elapsedSeconds: Int = 0
    ) : Screen
    object Exam : Screen
    data class Result(val testResult: TestResult) : Screen
    object History : Screen
    object Leaderboard : Screen
    object Stats : Screen
    object Sources : Screen
    object Settings : Screen
    data class PrintPreview(
        val test: GeneratedTest,
        val mode: PrintMode = PrintMode.WITHOUT_ANSWERS,
        val allowSolutions: Boolean = false,
        val autoPrint: Boolean = false
    ) : Screen
    data class BulkPrintPreview(
        val tests: List<GeneratedTest>
    ) : Screen
}

/** Owner requirement 2026-12: generate several different, non-repeating offline papers at once. */
const val MIN_BULK_PAPER_COUNT = 2
const val MAX_BULK_PAPER_COUNT = 30

enum class PrintMode(val label: String) {
    WITHOUT_ANSWERS("Arkusz bez odpowiedzi"),
    WITH_ANSWER_KEY("Arkusz + karta odpowiedzi"),
    WITH_SOLUTIONS("Arkusz + pe\u0142ne rozwi\u0105zania")
}

internal fun securePrintMode(requested: PrintMode, allowSolutions: Boolean): PrintMode =
    if (!allowSolutions && requested == PrintMode.WITH_SOLUTIONS) PrintMode.WITHOUT_ANSWERS else requested

data class ExamUiState(
    val studentName: String = "",
    val selectedStudent: SelectedStudentIdentity? = null,
    val selectedContest: ContestType = ContestType.KANGUR,
    val selectedGrade: Int = 3,
    val selectedCategory: String = "Maluch (kl. 3)",
    val selectedStage: String? = null,
    val selectedMode: TestMode = TestMode.FULL,
    val difficultyLevel: DifficultyLevel = DifficultyLevel.CONTEST,
    val quickQuestionCount: Int = 10,
    val timerEnabled: Boolean = true,
    val referenceText: String = "",
    val activeTest: GeneratedTest? = null,
    val currentQuestionIndex: Int = 0,
    val studentAnswers: Map<String, String> = emptyMap(),
    val flaggedQuestionIds: Set<String> = emptySet(),
    val remainingSeconds: Long = 0,
    val elapsedSeconds: Long = 0,
    val isTimerRunning: Boolean = false,
    val showSubmitConfirmDialog: Boolean = false,
    val isGenerating: Boolean = false,
    val isAssessing: Boolean = false,
    val assessmentConsentRequired: Boolean = false,
    val assessmentError: String? = null,
    val filterContestId: String? = null,
    val filterGrade: Int? = null,
    val filterMode: String? = null
)

data class ReferenceImportUiState(
    val isImporting: Boolean = false,
    val statusMessage: String? = null,
    val errorMessage: String? = null
)

data class ReferenceLibrarySyncUiState(
    val isSyncing: Boolean = false,
    val sharedCount: Int = 0,
    val statusMessage: String? = null,
    val errorMessage: String? = null
)

data class CloudHistoryUiState(
    val ownerUid: String? = null,
    val studentId: String? = null,
    val attempts: List<CloudAttemptSummary> = emptyList(),
    val loading: Boolean = false,
    val loadingMore: Boolean = false,
    val hasMore: Boolean = false,
    val nextCursor: AndroidCloudHistory.Cursor? = null,
    val error: String? = null,
    // Session-only conflict IDs; never persisted or logged.
    val conflictingKeys: Set<Pair<String, String>> = emptySet()
)

data class CloudPublicTestUiState(
    val ownerUid: String? = null,
    val studentId: String? = null,
    val attemptId: String? = null,
    val loading: Boolean = false,
    val test: RecoveredPublicTest? = null,
    val error: String? = null
)

data class CloudSkillStatsUiState(
    val ownerUid: String? = null,
    val studentId: String? = null,
    val stats: List<CloudSkillStat> = emptyList(),
    val loading: Boolean = false,
    val error: String? = null
)

data class CloudSkillDeltaUiState(
    val ownerUid: String? = null,
    val studentId: String? = null,
    val totals: List<com.example.data.account.CloudSkillDeltaTotal> = emptyList(),
    val examinedAttempts: Int = 0,
    val attemptsWithoutDeltas: Int = 0,
    val hasOlderAttempts: Boolean = false,
    val loaded: Boolean = false,
    val loading: Boolean = false,
    val error: String? = null
)

class MatKonkursViewModel(application: Application) : AndroidViewModel(application) {
    private val db = MatKonkursDatabase.getDatabase(application)
    private val dao = db.attemptDao()
    private val referenceDao = db.referenceSheetDao()
    private val prefs = application.getSharedPreferences("matkonkurs_prefs", Context.MODE_PRIVATE)
    private val _currentScreen = MutableStateFlow<Screen>(Screen.Home)
    val currentScreen: StateFlow<Screen> = _currentScreen.asStateFlow()
    private val _uiState = MutableStateFlow(ExamUiState())
    val uiState: StateFlow<ExamUiState> = _uiState.asStateFlow()
    val allAttempts: StateFlow<List<AttemptEntity>> = dao.getAllAttempts()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val skillStats: StateFlow<List<SkillStatEntity>> = dao.getAllSkillStats()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val referenceSheets: StateFlow<List<ReferenceSheetEntity>> = referenceDao.observeAll()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    private val _referenceImportState = MutableStateFlow(ReferenceImportUiState())
    val referenceImportState: StateFlow<ReferenceImportUiState> = _referenceImportState.asStateFlow()
    private val _referenceLibrarySyncState = MutableStateFlow(ReferenceLibrarySyncUiState())
    val referenceLibrarySyncState: StateFlow<ReferenceLibrarySyncUiState> = _referenceLibrarySyncState.asStateFlow()
    private val _cloudHistoryState = MutableStateFlow(CloudHistoryUiState())
    val cloudHistoryState: StateFlow<CloudHistoryUiState> = _cloudHistoryState.asStateFlow()
    private var cloudHistoryEpoch = 0L
    private val _cloudPublicTestState = MutableStateFlow(CloudPublicTestUiState())
    val cloudPublicTestState: StateFlow<CloudPublicTestUiState> = _cloudPublicTestState.asStateFlow()
    private var cloudPublicTestEpoch = 0L

    fun dismissCloudPublicTest() {
        cloudPublicTestEpoch++
        _cloudPublicTestState.value = CloudPublicTestUiState()
    }

    /** Preview only an unconflicted, completed remote row in current History session. */
    fun recoverCloudPublicTest(summary: CloudAttemptSummary) {
        val identity = _uiState.value.selectedStudent ?: return
        val history = _cloudHistoryState.value
        if (_currentScreen.value !is Screen.History ||
            FirebaseApp.getApps(getApplication()).isEmpty() ||
            history.ownerUid != identity.ownerUserId || history.studentId != identity.studentId ||
            summary.studentId != identity.studentId || summary !in history.attempts ||
            (summary.studentId to summary.attemptId) in history.conflictingKeys) return
        val auth = FirebaseAuth.getInstance()
        if (auth.currentUser?.uid != identity.ownerUserId) return
        val epoch = ++cloudPublicTestEpoch
        _cloudPublicTestState.value = CloudPublicTestUiState(
            identity.ownerUserId, identity.studentId, summary.attemptId, loading = true)
        AndroidPublicTestRecovery(auth, FirebaseFunctions.getInstance())
            .read(identity.ownerUserId, identity.studentId, summary.attemptId) { result ->
                if (epoch != cloudPublicTestEpoch || _currentScreen.value !is Screen.History ||
                    auth.currentUser?.uid != identity.ownerUserId ||
                    _uiState.value.selectedStudent != identity ||
                    summary !in _cloudHistoryState.value.attempts ||
                    (summary.studentId to summary.attemptId) in _cloudHistoryState.value.conflictingKeys)
                    return@read
                _cloudPublicTestState.value = result.fold(
                    onSuccess = { CloudPublicTestUiState(identity.ownerUserId, identity.studentId,
                        summary.attemptId, test = it) },
                    onFailure = { CloudPublicTestUiState(identity.ownerUserId, identity.studentId,
                        summary.attemptId, error = it.message ?: "Nie udało się otworzyć publicznego testu.") }
                )
            }
    }
    private val _cloudSkillStatsState = MutableStateFlow(CloudSkillStatsUiState())
    val cloudSkillStatsState: StateFlow<CloudSkillStatsUiState> = _cloudSkillStatsState.asStateFlow()
    private var cloudSkillStatsEpoch = 0L
    private val _cloudSkillDeltaState = MutableStateFlow(CloudSkillDeltaUiState())
    val cloudSkillDeltaState: StateFlow<CloudSkillDeltaUiState> = _cloudSkillDeltaState.asStateFlow()
    private var cloudSkillDeltaEpoch = 0L

    /** Called on account, profile or screen change; stale callbacks must never become visible. */
    private fun invalidateCloudSkillDeltas() {
        cloudSkillDeltaEpoch++
        _cloudSkillDeltaState.value = CloudSkillDeltaUiState()
    }

    /** Explicit opt-in: at most 20 recent attempts, no hidden full-history scan or Room merge. */
    fun refreshCloudSkillDeltas() {
        val epoch = ++cloudSkillDeltaEpoch
        _cloudSkillDeltaState.value = CloudSkillDeltaUiState()
        if (_currentScreen.value !is Screen.Stats ||
            FirebaseApp.getApps(getApplication()).isEmpty()) return
        val identity = _uiState.value.selectedStudent ?: return
        val auth = FirebaseAuth.getInstance()
        if (auth.currentUser?.uid != identity.ownerUserId) return
        _cloudSkillDeltaState.value = CloudSkillDeltaUiState(
            ownerUid = identity.ownerUserId, studentId = identity.studentId, loading = true)
        com.example.data.account.AndroidCloudSkillDeltas(
            auth, com.google.firebase.firestore.FirebaseFirestore.getInstance()
        ).read(identity.ownerUserId, identity.studentId) { result ->
            if (epoch != cloudSkillDeltaEpoch || _currentScreen.value !is Screen.Stats ||
                auth.currentUser?.uid != identity.ownerUserId ||
                _uiState.value.selectedStudent != identity) return@read
            _cloudSkillDeltaState.value = result.fold(
                onSuccess = {
                    CloudSkillDeltaUiState(identity.ownerUserId, identity.studentId,
                        totals = it.totals, examinedAttempts = it.examinedAttempts,
                        attemptsWithoutDeltas = it.attemptsWithoutDeltas,
                        hasOlderAttempts = it.hasOlderAttempts, loaded = true)
                },
                onFailure = {
                    CloudSkillDeltaUiState(identity.ownerUserId, identity.studentId,
                        error = "Nie udało się potwierdzić kompletnych statystyk nowych prób z serwera.")
                }
            )
        }
    }


    /** Reload first page; invalidate any in-flight callbacks and previous owner-bound cursor. */
    fun refreshCloudHistory() {
        dismissCloudPublicTest()
        val epoch = ++cloudHistoryEpoch
        _cloudHistoryState.value = CloudHistoryUiState()
        if (_currentScreen.value !is Screen.History ||
            FirebaseApp.getApps(getApplication()).isEmpty()) return
        val identity = _uiState.value.selectedStudent ?: return
        val auth = FirebaseAuth.getInstance()
        if (auth.currentUser?.uid != identity.ownerUserId) return
        _cloudHistoryState.value = CloudHistoryUiState(
            ownerUid = identity.ownerUserId, studentId = identity.studentId, loading = true)
        AndroidCloudHistory(auth, com.google.firebase.firestore.FirebaseFirestore.getInstance())
            .read(identity.ownerUserId, identity.studentId) { result ->
                if (epoch != cloudHistoryEpoch || _currentScreen.value !is Screen.History ||
                    auth.currentUser?.uid != identity.ownerUserId ||
                    _uiState.value.selectedStudent != identity) return@read
                _cloudHistoryState.value = result.fold(
                    onSuccess = { CloudHistoryUiState(identity.ownerUserId, identity.studentId,
                        attempts = it.attempts, hasMore = it.hasMore, nextCursor = it.nextCursor) },
                    onFailure = { CloudHistoryUiState(identity.ownerUserId, identity.studentId,
                        error = "Nie udało się potwierdzić historii w chmurze. Sprawdź połączenie i indeksy Firebase.") }
                )
            }
    }

    /** Cloud counters are displayed separately; local name-keyed Room stats are never merged. */
    fun refreshCloudSkillStats() {
        invalidateCloudSkillDeltas()
        val epoch = ++cloudSkillStatsEpoch
        _cloudSkillStatsState.value = CloudSkillStatsUiState()
        if (_currentScreen.value !is Screen.Stats ||
            FirebaseApp.getApps(getApplication()).isEmpty()) return
        val identity = _uiState.value.selectedStudent ?: return
        val auth = FirebaseAuth.getInstance()
        if (auth.currentUser?.uid != identity.ownerUserId) return
        _cloudSkillStatsState.value = CloudSkillStatsUiState(
            ownerUid = identity.ownerUserId, studentId = identity.studentId, loading = true)
        AndroidCloudSkillStats(auth, com.google.firebase.firestore.FirebaseFirestore.getInstance())
            .read(identity.ownerUserId, identity.studentId) { result ->
                if (epoch != cloudSkillStatsEpoch || _currentScreen.value !is Screen.Stats ||
                    auth.currentUser?.uid != identity.ownerUserId ||
                    _uiState.value.selectedStudent != identity) return@read
                _cloudSkillStatsState.value = result.fold(
                    onSuccess = {
                        CloudSkillStatsUiState(identity.ownerUserId, identity.studentId, stats = it)
                    },
                    onFailure = {
                        CloudSkillStatsUiState(identity.ownerUserId, identity.studentId,
                            error = "Nie udało się potwierdzić statystyk w chmurze. Sprawdź połączenie i indeksy Firebase.")
                    }
                )
            }
    }

    /** Append a verified older page without replacing earlier summaries or local Room records. */
    fun loadOlderCloudHistory() {
        if (_currentScreen.value !is Screen.History ||
            FirebaseApp.getApps(getApplication()).isEmpty()) return
        val identity = _uiState.value.selectedStudent ?: return
        val auth = FirebaseAuth.getInstance()
        val current = _cloudHistoryState.value
        val cursor = current.nextCursor ?: return
        if (auth.currentUser?.uid != identity.ownerUserId ||
            current.ownerUid != identity.ownerUserId || current.studentId != identity.studentId ||
            current.loading || current.loadingMore || !current.hasMore) return
        val epoch = ++cloudHistoryEpoch
        _cloudHistoryState.value = current.copy(loadingMore = true, error = null)
        AndroidCloudHistory(auth, com.google.firebase.firestore.FirebaseFirestore.getInstance())
            .read(identity.ownerUserId, identity.studentId, cursor) { result ->
                if (epoch != cloudHistoryEpoch || _currentScreen.value !is Screen.History ||
                    auth.currentUser?.uid != identity.ownerUserId ||
                    _uiState.value.selectedStudent != identity) return@read
                val prior = _cloudHistoryState.value
                _cloudHistoryState.value = result.fold(
                    onSuccess = { page ->
                        val resolved = com.example.data.account.reconcileCloudAttemptPages(
                            prior.attempts, page.attempts, prior.conflictingKeys)
                        prior.copy(attempts = resolved.attempts,
                            conflictingKeys = resolved.conflictingKeys,
                            loadingMore = false, hasMore = page.hasMore,
                            nextCursor = page.nextCursor, error = null)
                    },
                    onFailure = { prior.copy(loadingMore = false,
                        error = "Nie udało się pobrać starszych wyników. Spróbuj ponownie po połączeniu z siecią.") }
                )
            }
    }

    // Conflated signals serialize uploads across login changes and network callbacks.
    private val attemptUploadSignals = Channel<Unit>(Channel.CONFLATED)
    private val connectivityManager = application.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
    private val attemptNetworkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) { requestAttemptUpload(); refreshCloudHistory(); refreshCloudSkillStats() }
    }
    private val attemptAuthListener = FirebaseAuth.AuthStateListener { requestAttemptUpload(); refreshCloudHistory(); refreshCloudSkillStats() }
    private var listeningForAttemptNetwork = false
    private var listeningForAttemptAuth = false
    private fun requestAttemptUpload() { attemptUploadSignals.trySend(Unit) }
    private val generationTasks = GenerationTaskRunner(viewModelScope)
    private var timerJob: Job? = null
    private var generatingTimerJob: Job? = null
    private var referenceSyncJob: Job? = null
    private var assessmentJob: Job? = null
    private var assessmentEpoch = 0L
    private var submittedTestId: String? = null
    private var activeExamStudent: SelectedStudentIdentity? = null
    private var activeExamStudentName: String = ""
    private var pendingPrintOnly: Boolean = false
    private val moshi = Moshi.Builder().build()
    private val evalListType = Types.newParameterizedType(List::class.java, QuestionEvaluation::class.java)
    private val evalAdapter = moshi.adapter<List<QuestionEvaluation>>(evalListType)
    private val testAdapter = moshi.adapter(GeneratedTest::class.java)

    init {
        val savedName = prefs.getString("saved_name", "") ?: ""
        val savedContestId = prefs.getString("saved_contest", ContestType.KANGUR.id) ?: ContestType.KANGUR.id
        val savedGrade = prefs.getInt("saved_grade", 3)
        val savedReferenceText = prefs.getString("reference_notes", "") ?: ""
        val contest = ContestType.fromId(savedContestId)
        val validGrade = if (contest.grades.contains(savedGrade)) savedGrade else contest.grades.first()
        val profile = ContestRegistry.getProfile(contest, validGrade)
        _uiState.update {
            it.copy(studentName = savedName, selectedContest = contest, selectedGrade = validGrade,
                selectedCategory = profile.categoryName, selectedStage = profile.stageName,
                referenceText = savedReferenceText, filterContestId = contest.id, filterGrade = validGrade, filterMode = "all")
        }
        startSharedReferenceSync(showStatus = false)
        viewModelScope.launch(Dispatchers.IO) {
            for (signal in attemptUploadSignals) {
                if (FirebaseApp.getApps(getApplication()).isEmpty()) continue
                val uid = FirebaseAuth.getInstance().currentUser?.uid ?: continue
                try {
                    AndroidAttemptUploader(FirebaseAuth.getInstance(), com.google.firebase.firestore.FirebaseFirestore.getInstance(), dao)
                        .uploadPending(uid)
                } catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { /* Keep intents for next connectivity/login signal. */ }
            }
        }
        if (FirebaseApp.getApps(application).isNotEmpty()) {
            FirebaseAuth.getInstance().addAuthStateListener(attemptAuthListener)
            listeningForAttemptAuth = true
            try {
                connectivityManager?.registerDefaultNetworkCallback(attemptNetworkCallback)
                listeningForAttemptNetwork = connectivityManager != null
            } catch (_: RuntimeException) { /* No network callback: login/new test still trigger retry. */ }
            requestAttemptUpload()
        }
    }

    fun navigateTo(screen: Screen) {
        if (screen !is Screen.Exam) cancelAssessment()
        if (_currentScreen.value is Screen.Generating && screen !is Screen.Generating) {
            generationTasks.cancel()
            stopGeneratingTimer()
            _uiState.update { it.copy(isGenerating = false) }
        }
        _currentScreen.value = screen
        dismissCloudPublicTest()
        if (screen is Screen.Home || screen is Screen.Settings) requestAttemptUpload()
        refreshCloudHistory()
        refreshCloudSkillStats()
    }
    fun setStudentName(name: String) {
        // A manually edited nickname is an offline name, not the selected cloud identity.
        _uiState.update { it.copy(studentName = name, selectedStudent = null) }
        prefs.edit().putString("saved_name", name).apply()
        refreshCloudHistory()
        refreshCloudSkillStats()
    }

    fun useCloudStudent(student: CloudStudent) {
        if (FirebaseApp.getApps(getApplication()).isEmpty()) return
        val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return
        if (uid != student.ownerUserId || student.studentId.isBlank() || student.displayName.isBlank()) return
        _uiState.update {
            it.copy(studentName = student.displayName,
                selectedStudent = SelectedStudentIdentity(student.studentId, uid, student.displayName))
        }
        requestAttemptUpload()
        refreshCloudHistory()
        refreshCloudSkillStats()
    }

    fun clearCloudStudentSelection() {
        val restoreName = _currentScreen.value is Screen.Home || _currentScreen.value is Screen.Settings
        _uiState.update {
            if (it.selectedStudent == null) it else it.copy(
                selectedStudent = null,
                studentName = if (restoreName) prefs.getString("saved_name", "") ?: "" else it.studentName
            )
        }
        refreshCloudHistory()
        refreshCloudSkillStats()
    }

    fun reconcileCloudStudentSelection(serverStudents: List<CloudStudent>) {
        val selected = _uiState.value.selectedStudent ?: return
        if (serverStudents.none {
                it.studentId == selected.studentId &&
                    it.ownerUserId == selected.ownerUserId &&
                    it.displayName == selected.displayName
            }) clearCloudStudentSelection()
    }
    fun selectContest(contest: ContestType) {
        val grade = if (contest.grades.contains(_uiState.value.selectedGrade)) _uiState.value.selectedGrade else contest.grades.first()
        val profile = ContestRegistry.getProfile(contest, grade)
        _uiState.update { it.copy(selectedContest = contest, selectedGrade = grade,
            selectedCategory = profile.categoryName, selectedStage = profile.stageName,
            filterContestId = contest.id, filterGrade = grade) }
        prefs.edit().putString("saved_contest", contest.id).putInt("saved_grade", grade).apply()
    }
    fun selectGrade(grade: Int) {
        val contest = _uiState.value.selectedContest
        if (!contest.grades.contains(grade)) return
        val profile = ContestRegistry.getProfile(contest, grade)
        _uiState.update { it.copy(selectedGrade = grade, selectedCategory = profile.categoryName,
            selectedStage = profile.stageName, filterGrade = grade) }
        prefs.edit().putInt("saved_grade", grade).apply()
    }
    fun selectStageOrCategory(stage: String) { _uiState.update { it.copy(selectedStage = stage) } }
    fun selectTestMode(mode: TestMode) { _uiState.update { it.copy(selectedMode = mode) } }
    fun setDifficulty(diff: DifficultyLevel) { _uiState.update { it.copy(difficultyLevel = diff) } }
    fun setQuickQuestionCount(count: Int) { _uiState.update { it.copy(quickQuestionCount = count.coerceIn(5, 20)) } }
    fun setTimerEnabled(enabled: Boolean) { _uiState.update { it.copy(timerEnabled = enabled) } }
    fun setReferenceText(text: String) {
        _uiState.update { it.copy(referenceText = text) }
        prefs.edit().putString("reference_notes", text).apply()
    }

    fun generateTest(openPrintDirectly: Boolean = false) {
        val state = _uiState.value
        if (state.isGenerating || state.isAssessing) return
        pendingPrintOnly = openPrintDirectly
        val currentName = if (state.studentName.isBlank()) "Ucze\u0144" else state.studentName
        _uiState.update { it.copy(studentName = currentName, isGenerating = true) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 4, message = "Inicjalizuj\u0119 profil ${state.selectedContest.displayName}...", elapsedSeconds = 0)
        startGeneratingTimer()
        launchGeneration {
            val referenceContext = buildReferenceContext(state)
            val generatedTest = GeminiExamService.generateExam(
                contestType = state.selectedContest, grade = state.selectedGrade, mode = state.selectedMode.id,
                submodeOrStage = state.selectedStage, quickCount = state.quickQuestionCount,
                referenceText = referenceContext, referenceUrls = emptyList(), difficultyLevel = state.difficultyLevel,
                diagnostics = diagnosticContext,
                onProgressUpdate = { step, total, message -> publish {
                    val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                    _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                } }
            )
            publish {
                _uiState.update { it.copy(activeTest = generatedTest) }
                if (openPrintDirectly) _currentScreen.value = Screen.PrintPreview(generatedTest, PrintMode.WITHOUT_ANSWERS, allowSolutions = true, autoPrint = true)
                else startExam(generatedTest)
            }
        }
    }
    private suspend fun buildReferenceContext(state: ExamUiState, extraInstruction: String? = null): String? {
        val importedSheets = referenceDao.getForGeneration(contestId = state.selectedContest.id, grade = state.selectedGrade, stage = state.selectedStage)
        val archiveContext = ReferenceArchiveService.buildGenerationContext(importedSheets)
        return listOf(archiveContext, state.referenceText.trim(), extraInstruction?.trim().orEmpty())
            .filter { it.isNotBlank() }.joinToString("\n\n").take(24_000).takeIf { it.isNotBlank() }
    }
    fun syncSharedReferenceLibrary() { startSharedReferenceSync(showStatus = true) }
    private fun startSharedReferenceSync(showStatus: Boolean) {
        if (referenceSyncJob?.isActive == true) return
        if (!GenerationEnvironment.firebaseConfigured) {
            // Build without google-services.json: no Firestore; do not log a failing sync.
            if (showStatus) _referenceLibrarySyncState.value = _referenceLibrarySyncState.value.copy(isSyncing = false,
                statusMessage = "Ta wersja aplikacji nie ma konfiguracji Firebase — wspólna biblioteka jest niedostępna.")
            return
        }
        referenceSyncJob = viewModelScope.launch {
            _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(isSyncing = true,
                sharedCount = referenceDao.countSharedSheets(), statusMessage = if (showStatus) "Synchronizuj\u0119 wsp\u00f3ln\u0105 baz\u0119 arkuszy..." else null)
            try {
                val localConfirmed = referenceDao.getConfirmedLocalSheets()
                for (sheet in localConfirmed) {
                    if (!SharedReferenceLibraryService.isShareable(sheet)) continue
                    SharedReferenceLibraryService.publish(sheet)
                }
                val download = SharedReferenceLibraryService.downloadSharedLibraryWithStatus()
                ReferenceLibraryCacheReconciler.reconcile(remoteSheets = download.sheets, findLocal = referenceDao::getByContentHash, save = referenceDao::insert)
                val sharedCount = referenceDao.countSharedSheets()
                val status = when {
                    download.remoteDocumentCount == 0 ->
                        "Połączono z serwerem Firestore, ale kolekcja reference_library_v1 jest pusta. Zaimportuj i potwierdź pierwszy arkusz."
                    download.rejectedDocumentCount > 0 ->
                        "Firestore: ${download.remoteDocumentCount} dokumentów, ${download.rejectedDocumentCount} odrzuconych z powodu niezgodnego profilu. Cache: $sharedCount."
                    else ->
                        "Pobrano ${download.sheets.size} profili z serwera Firestore. Lokalny cache: $sharedCount."
                }
                _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(isSyncing = false, sharedCount = sharedCount,
                    statusMessage = if (showStatus) status else null)
            } catch (e: CancellationException) { throw e }
            catch (e: Exception) {
                LocalDiagnostics.event(DiagnosticEvent.SYNC_FAILED, e)
                val firestoreError = generateSequence(e as Throwable) { it.cause }
                    .filterIsInstance<FirebaseFirestoreException>().firstOrNull()
                val message = when (firestoreError?.code) {
                    FirebaseFirestoreException.Code.PERMISSION_DENIED ->
                        "Firestore odmówił dostępu. Sprawdź reguły bazy, App Check i projekt Firebase."
                    FirebaseFirestoreException.Code.UNAVAILABLE ->
                        "Nie udało się połączyć z serwerem Firestore. Sprawdź internet i spróbuj ponownie."
                    else ->
                        "Nie udało się pobrać profili z serwera Firestore. Szczegóły w lokalnym dzienniku błędów."
                }
                _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(isSyncing = false, sharedCount = referenceDao.countSharedSheets(),
                    errorMessage = "$message Lokalny cache pozostaje dostępny.")
            }
        }
    }
    private suspend fun publishConfirmedReference(sheet: ReferenceSheetEntity): Boolean {
        if (!SharedReferenceLibraryService.isShareable(sheet)) return false
        return try {
            val published = SharedReferenceLibraryService.publish(sheet)
            if (!published) return false
            val canonical = SharedReferenceLibraryService.downloadSharedProfile(sheet.contentHash) ?: return false
            referenceDao.insert(canonical.copy(id = sheet.id))
            _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(sharedCount = referenceDao.countSharedSheets())
            true
        } catch (e: CancellationException) { throw e }
        catch (e: Exception) {
            _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(sharedCount = referenceDao.countSharedSheets(),
                errorMessage = "Arkusz zosta\u0142 zapisany lokalnie, ale publikacja do wsp\u00f3lnej bazy nie powiod\u0142a si\u0119. Synchronizacja spr\u00f3buje ponownie p\u00f3\u017aniej.")
            false
        }
    }
    fun importReferencePdf(uri: Uri) {
        if (_referenceImportState.value.isImporting) return
        viewModelScope.launch { runReferenceImport {
            _referenceImportState.value = ReferenceImportUiState(isImporting = true, statusMessage = "Odczytuj\u0119 plik PDF z urz\u0105dzenia...")
            val resolver = getApplication<Application>().contentResolver
            val sourceLabel = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (cursor.moveToFirst() && index >= 0) cursor.getString(index) else null
            } ?: "arkusz.pdf"
            val bytes = withContext(Dispatchers.IO) {
                resolver.openInputStream(uri)?.use { ReferenceArchiveService.readPdf(it) }
                    ?: throw IllegalArgumentException("Nie uda\u0142o si\u0119 otworzy\u0107 wybranego pliku.")
            }
            analyzeAndStoreReferencePdf(bytes, "file", sourceLabel, null)
        } }
    }
    fun importReferencePdfUrl(url: String) {
        if (_referenceImportState.value.isImporting) return
        val cleanUrl = url.trim()
        viewModelScope.launch { runReferenceImport {
            _referenceImportState.value = ReferenceImportUiState(isImporting = true, statusMessage = "Pobieram PDF z internetu...")
            val bytes = ReferenceArchiveService.downloadPdf(cleanUrl)
            val safeSourceUrl = cleanUrl.substringBefore('?').substringBefore('#')
            val sourceLabel = runCatching { Uri.parse(safeSourceUrl).lastPathSegment }.getOrNull()?.takeIf { it.isNotBlank() } ?: "arkusz.pdf"
            analyzeAndStoreReferencePdf(bytes, "url", sourceLabel, safeSourceUrl)
        } }
    }
    private suspend fun analyzeAndStoreReferencePdf(bytes: ByteArray, sourceType: String, sourceLabel: String, sourceUrl: String?) {
        val hash = ReferenceArchiveService.hashPdf(bytes)
        val existing = referenceDao.getByContentHash(hash)
        if (existing != null) {
            _referenceImportState.value = ReferenceImportUiState(isImporting = false, statusMessage = "Ten arkusz jest ju\u017c w bazie: ${existing.title}.")
            return
        }
        _referenceImportState.value = ReferenceImportUiState(isImporting = true, statusMessage = "AI analizuje konkurs, klas\u0119, etap i wzorce wszystkich zada\u0144...")
        val analysis = ReferenceArchiveService.analyzePdf(bytes, sourceLabel)
        val autoConfirmed = ReferenceArchiveService.isAutoConfirmable(analysis)
        val sheet = ReferenceSheetEntity(id = UUID.randomUUID().toString(), contentHash = hash, title = analysis.title,
            sourceType = sourceType, sourceLabel = sourceLabel, sourceUrl = sourceUrl, contestId = analysis.contestId,
            gradesCsv = ReferenceArchiveService.encodeGrades(analysis.grades), stage = analysis.stage, year = analysis.year,
            confidence = analysis.confidence, isConfirmed = autoConfirmed, questionCount = analysis.questionCount,
            analysisJson = analysis.analysisJson, generationProfile = analysis.generationProfile)
        referenceDao.insert(sheet)
        val shared = if (autoConfirmed) publishConfirmedReference(sheet) else false
        _referenceImportState.value = ReferenceImportUiState(isImporting = false, statusMessage = when {
            shared -> "Arkusz przeanalizowany i dodany do wsp\u00f3lnej bazy MatKonkurs."
            autoConfirmed -> "Arkusz przeanalizowany i zapisany lokalnie. Wsp\u00f3lna baza zostanie uzupe\u0142niona przy kolejnej udanej synchronizacji."
            else -> "Arkusz przeanalizowany, ale AI nie jest do\u015b\u0107 pewne metadanych. Uzupe\u0142nij je na li\u015bcie poni\u017cej."
        })
    }
    private suspend fun runReferenceImport(block: suspend () -> Unit) {
        try { block() }
        catch (e: CancellationException) { throw e }
        catch (e: Exception) { _referenceImportState.value = ReferenceImportUiState(isImporting = false, errorMessage = e.message ?: "Nie uda\u0142o si\u0119 zaimportowa\u0107 arkusza PDF.") }
    }
    fun confirmReferenceMetadata(id: String, contestId: String, grades: List<Int>, stage: String?, year: Int?) {
        val contest = ContestType.entries.firstOrNull { it.id == contestId } ?: return
        val normalizedGrades = grades.filter { it in contest.grades }.distinct().sorted()
        if (normalizedGrades.isEmpty() || normalizedGrades.size != grades.distinct().size) return
        val normalizedStage = when (contest) {
            ContestType.PUCHACZ -> stage?.takeIf { it in setOf("Etap 1", "Etap 2", "Etap 3 (Fina\u0142)") } ?: return
            ContestType.OMJ -> stage?.takeIf { it in setOf("Test OMJ", "Zadania otwarte") } ?: return
            else -> stage?.trim()?.takeIf { it.isNotBlank() }
        }
        viewModelScope.launch {
            val current = referenceDao.getById(id) ?: return@launch
            if (current.sourceType == SharedReferenceLibraryService.SOURCE_TYPE_SHARED) {
                _referenceImportState.value = ReferenceImportUiState(statusMessage = "Wsp\u00f3lna biblioteka jest tylko do odczytu na urz\u0105dzeniu.")
                return@launch
            }
            referenceDao.confirmMetadata(id = id, contestId = contest.id, gradesCsv = ReferenceArchiveService.encodeGrades(normalizedGrades), stage = normalizedStage, year = year?.takeIf { it in 1990..2100 })
            val updated = referenceDao.getById(id)
            val canShare = updated?.let { SharedReferenceLibraryService.isShareable(it) } == true
            val shared = if (canShare && updated != null) publishConfirmedReference(updated) else false
            _referenceImportState.value = ReferenceImportUiState(statusMessage = when {
                shared -> "Metadane zapisane. Arkusz opublikowano we wsp\u00f3lnej bazie MatKonkurs."
                canShare -> "Metadane zapisane lokalnie; synchronizacja wsp\u00f3lnej bazy spr\u00f3buje ponownie p\u00f3\u017aniej."
                else -> "Metadane zapisane. Ten profil pozostaje lokalny i nie jest publikowany do wsp\u00f3lnej bazy."
            })
        }
    }
    fun deleteReferenceSheet(id: String) {
        viewModelScope.launch {
            val sheet = referenceDao.getById(id) ?: return@launch
            if (sheet.sourceType == SharedReferenceLibraryService.SOURCE_TYPE_SHARED) {
                _referenceImportState.value = ReferenceImportUiState(statusMessage = "Ten arkusz nale\u017cy do wsp\u00f3lnej biblioteki i nie mo\u017ce by\u0107 usuni\u0119ty tylko na jednym urz\u0105dzeniu.")
                return@launch
            }
            referenceDao.deleteById(id)
            _referenceImportState.value = ReferenceImportUiState(statusMessage = "Lokalny arkusz usuni\u0119ty z bazy referencyjnej.")
        }
    }
    // Preserve print-only intent when AI fails and the user explicitly chooses offline.
    fun retryOfflineAfterAiFailure() = forceOfflineGenerate(openPrintDirectly = pendingPrintOnly)
    fun retryAiAfterOfflineExhaustion() = generateTest(openPrintDirectly = pendingPrintOnly)

    fun forceOfflineGenerate(openPrintDirectly: Boolean = false) {
        val state = _uiState.value
        if (state.isGenerating || state.isAssessing) return
        pendingPrintOnly = openPrintDirectly
        _uiState.update { it.copy(isGenerating = true) }
        _currentScreen.value = Screen.Generating(message = "Przygotowuj\u0119 zadania offline...")
        startGeneratingTimer()
        launchGeneration(offline = true) {
            val test = withContext(Dispatchers.Default) {
                OfflineQuestionBank.generateOfflineTest(contestType = state.selectedContest, grade = state.selectedGrade,
                    mode = state.selectedMode.id, submodeOrStage = state.selectedStage,
                    quickCount = state.quickQuestionCount, difficultyLevel = state.difficultyLevel)
            }
            publish {
                _uiState.update { it.copy(activeTest = test) }
                if (openPrintDirectly) _currentScreen.value = Screen.PrintPreview(test, PrintMode.WITHOUT_ANSWERS, allowSolutions = true, autoPrint = true)
                else startExam(test)
            }
        }
    }
    /**
     * Bulk, print-only generation of several different, non-repeating offline papers in one
     * go (teacher/guardian tool; never saved to history). Each call to generateOfflineTest
     * already rotates construction families via GenerationMemory (see GenerationEnvironment,
     * proven in OfflineMassGenerationTest for a long single-scope series), so a plain loop
     * gets the same guarantee a user would get by generating one paper after another.
     */
    fun generateOfflineBulk(count: Int) {
        val state = _uiState.value
        if (state.isGenerating || state.isAssessing) return
        val safeCount = count.coerceIn(MIN_BULK_PAPER_COUNT, MAX_BULK_PAPER_COUNT)
        _uiState.update { it.copy(isGenerating = true) }
        _currentScreen.value = Screen.Generating(message = "Przygotowuj\u0119 $safeCount arkuszy offline...")
        startGeneratingTimer()
        launchGeneration(offline = true) {
            val tests = withContext(Dispatchers.Default) {
                (1..safeCount).map {
                    OfflineQuestionBank.generateOfflineTest(contestType = state.selectedContest, grade = state.selectedGrade,
                        mode = state.selectedMode.id, submodeOrStage = state.selectedStage,
                        quickCount = state.quickQuestionCount, difficultyLevel = state.difficultyLevel)
                }
            }
            publish { _currentScreen.value = Screen.BulkPrintPreview(tests) }
        }
    }
    private fun launchGeneration(
        offline: Boolean = false, requestedCount: Int? = null,
        block: suspend GenerationTaskRunner.Request.() -> Unit
    ) {
        val state = _uiState.value
        val profile = ContestRegistry.getProfile(state.selectedContest, state.selectedGrade, state.selectedStage)
        val questions = GenerationRules.questionCount(profile, state.selectedMode.id, requestedCount ?: state.quickQuestionCount)
        val details = DiagnosticContext(
            source = if (offline) "offline" else "ai",
            contest = state.selectedContest.id,
            grade = state.selectedGrade,
            stage = profile.stageName,
            mode = state.selectedMode.id,
            difficulty = state.difficultyLevel.name.lowercase(java.util.Locale.ROOT),
            questions = questions
        )
        generationTasks.start(onFailure = { error ->
            Log.e("MatKonkursGeneration", "Generation failed: ${error.javaClass.simpleName}")
            _currentScreen.value = Screen.Home
            // Detailed AI errors have their own dialog with explicit offline choice.
            // Do not obscure a 429/cooldown explanation with a generic retry toast.
            if (GenerationEnvironment.failure.value == null) {
                Toast.makeText(getApplication<Application>(),
                    "Nie udało się przygotować arkusza. Twoje dane zostały zachowane.",
                    Toast.LENGTH_LONG).show()
            }
        }, onFinished = {
            stopGeneratingTimer()
            _uiState.update { it.copy(isGenerating = false) }
        }, diagnostics = details, block = block)
    }
    private fun startGeneratingTimer() {
        generatingTimerJob?.cancel()
        generatingTimerJob = viewModelScope.launch {
            while (true) {
                delay(1000)
                val current = _currentScreen.value as? Screen.Generating ?: break
                _currentScreen.value = current.copy(elapsedSeconds = current.elapsedSeconds + 1)
            }
        }
    }
    private fun stopGeneratingTimer() { generatingTimerJob?.cancel(); generatingTimerJob = null }
    fun generateMistakeTraining() {
        val state = _uiState.value
        if (state.isGenerating || state.isAssessing) return
        val currentName = if (state.studentName.isBlank()) "Ucze\u0144" else state.studentName
        _uiState.update { it.copy(studentName = currentName, isGenerating = true, selectedMode = TestMode.MISTAKE_TRAINING) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 4, message = "Analizuj\u0119 wcze\u015bniejsze b\u0142\u0119dy i s\u0142absze tematy...", elapsedSeconds = 0)
        startGeneratingTimer()
        launchGeneration(requestedCount = 8) {
            val studentNorm = currentName.trim().lowercase()
            val weak = dao.getWeakSkills(studentNorm, state.selectedContest.id, state.selectedGrade)
            val weakSkillNames = weak.map { it.skillName }.joinToString(", ")
            val referencePrompt = if (weakSkillNames.isNotBlank()) "Skup si\u0119 przede wszystkim na tematach, w kt\u00f3rych ucze\u0144 pope\u0142nia\u0142 b\u0142\u0119dy: $weakSkillNames" else "Trening og\u00f3lnych umiej\u0119tno\u015bci matematycznych"
            val referenceContext = buildReferenceContext(state, referencePrompt)
            val test = GeminiExamService.generateExam(contestType = state.selectedContest, grade = state.selectedGrade,
                mode = "mistake_training", submodeOrStage = state.selectedStage, quickCount = 8,
                referenceText = referenceContext, referenceUrls = emptyList(), difficultyLevel = state.difficultyLevel,
                diagnostics = diagnosticContext,
                onProgressUpdate = { step, total, message -> publish {
                    val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                    _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                } })
            publish { startExam(test) }
        }
    }
    fun practiceSpecificSkill(skillName: String) {
        val state = _uiState.value
        if (state.isGenerating || state.isAssessing) return
        _uiState.update { it.copy(isGenerating = true, selectedMode = TestMode.PRACTICE) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 3, message = "Generuj\u0119 3 zadania do umiej\u0119tno\u015bci: $skillName...", elapsedSeconds = 0)
        startGeneratingTimer()
        launchGeneration(requestedCount = 3) {
            val referenceContext = buildReferenceContext(state, "Wygeneruj dok\u0142adnie 3 zadania \u0107wicz\u0105ce umiej\u0119tno\u015b\u0107: $skillName")
            val test = GeminiExamService.generateExam(contestType = state.selectedContest, grade = state.selectedGrade,
                mode = "practice", submodeOrStage = state.selectedStage, quickCount = 3, referenceText = referenceContext,
                referenceUrls = emptyList(), difficultyLevel = state.difficultyLevel,
                diagnostics = diagnosticContext,
                onProgressUpdate = { step, total, message -> publish {
                    val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                    _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                } })
            publish { startExam(test) }
        }
    }
    private fun startExam(test: GeneratedTest) {
        cancelAssessment()
        submittedTestId = null
        // Freeze identity before questions are shown, not when scoring finishes.
        activeExamStudent = _uiState.value.selectedStudent
        activeExamStudentName = _uiState.value.studentName
        val totalSecs = (test.durationMinutes ?: 60).toLong() * 60L
        _uiState.update { it.copy(activeTest = test, currentQuestionIndex = 0, studentAnswers = emptyMap(),
            flaggedQuestionIds = emptySet(), remainingSeconds = totalSecs, elapsedSeconds = 0,
            isTimerRunning = it.timerEnabled, showSubmitConfirmDialog = false, isGenerating = false) }
        _currentScreen.value = Screen.Exam
        startTimer()
    }
    private fun startTimer() {
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (true) {
                delay(1000)
                _uiState.update { s -> s.copy(elapsedSeconds = s.elapsedSeconds + 1, remainingSeconds = (s.remainingSeconds - 1).coerceAtLeast(0)) }
                if (_uiState.value.timerEnabled && _uiState.value.remainingSeconds <= 0) { submitExam(); break }
            }
        }
    }
    fun selectAnswer(questionId: String, answer: String) {
        if (_uiState.value.isAssessing || submittedTestId == _uiState.value.activeTest?.testId) return
        _uiState.update { it.copy(studentAnswers = it.studentAnswers + (questionId to answer)) }
    }
    fun toggleFlagQuestion(questionId: String) {
        _uiState.update {
            val flags = it.flaggedQuestionIds.toMutableSet()
            if (flags.contains(questionId)) flags.remove(questionId) else flags.add(questionId)
            it.copy(flaggedQuestionIds = flags)
        }
    }
    fun setCurrentQuestionIndex(index: Int) {
        val total = _uiState.value.activeTest?.questions?.size ?: 1
        _uiState.update { it.copy(currentQuestionIndex = index.coerceIn(0, (total - 1).coerceAtLeast(0))) }
    }
    fun nextQuestion() { setCurrentQuestionIndex(_uiState.value.currentQuestionIndex + 1) }
    fun previousQuestion() { setCurrentQuestionIndex(_uiState.value.currentQuestionIndex - 1) }
    fun showSubmitDialog(show: Boolean) {
        if (_uiState.value.isAssessing) return
        _uiState.update { it.copy(showSubmitConfirmDialog = show) }
    }

    fun cancelAssessment() {
        assessmentEpoch++
        assessmentJob?.cancel()
        assessmentJob = null
        _uiState.update { it.copy(isAssessing = false, assessmentConsentRequired = false, assessmentError = null) }
    }

    /** No result is saved until every answered descriptive question has a valid review. */
    fun submitExam() = submitExamWithConsent(false)
    fun confirmAiAssessment() = submitExamWithConsent(true)
    private fun submitExamWithConsent(allowAiReview: Boolean) {
        val state = _uiState.value
        val test = state.activeTest ?: return
        if (state.isAssessing || submittedTestId == test.testId) return
        timerJob?.cancel()
        val requiresReview = test.questions.any { it.type in AnswerReviewPolicy.descriptiveTypes &&
            !state.studentAnswers[it.id].isNullOrBlank() && !state.studentAnswers[it.id].equals("BRAK", true) }
        _uiState.update { it.copy(showSubmitConfirmDialog = false, isTimerRunning = false, assessmentError = null) }
        if (requiresReview && !allowAiReview) {
            _uiState.update { it.copy(assessmentConsentRequired = true) }
            return
        }
        val epoch = ++assessmentEpoch
        _uiState.update { it.copy(isAssessing = true, assessmentConsentRequired = false) }
        assessmentJob = viewModelScope.launch {
            try {
                val reviews = DescriptiveAnswerReviewer.review(test, state.studentAnswers)
                if (epoch != assessmentEpoch || _uiState.value.activeTest?.testId != test.testId) return@launch
                val initialResult = DeterministicScorer.scoreTest(
                    testId = test.testId, studentName = activeExamStudentName, contestId = test.contestId,
                    contestName = test.contestName, grade = test.grade, category = test.category, stage = test.stage,
                    profileVersion = test.profileVersion, mode = test.mode, scoringModel = test.scoringModel,
                    startPoints = test.startPoints, maxPoints = test.maxPoints, questions = test.questions,
                    studentAnswers = state.studentAnswers, durationSeconds = state.elapsedSeconds,
                    isDemoOffline = test.isDemoOffline, descriptiveReviews = reviews)
                val savedResult = persistResult(initialResult, test)
                if (epoch != assessmentEpoch) return@launch
                submittedTestId = test.testId
                _uiState.update { it.copy(filterContestId = test.contestId, filterGrade = test.grade, filterMode = test.mode) }
                _currentScreen.value = Screen.Result(savedResult)
            } catch (timeout: TimeoutCancellationException) {
                if (epoch == assessmentEpoch) assessmentFailed("Przekroczono czas oceny AI. Odpowiedzi pozostaj\u0105 w arkuszu; nie przyznano punkt\u00f3w. Spr\u00f3buj ponownie.", timeout)
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (error: Exception) {
                if (epoch == assessmentEpoch) assessmentFailed(
                    if (error is ReviewNotReadyException) "Oceny AI s\u0105 niepewne lub rozbie\u017cne. Nie uznano odpowiedzi za b\u0142\u0119dne. Potrzebna ponowna ocena lub sprawdzenie przez nauczyciela."
                    else "Nie uda\u0142o si\u0119 oceni\u0107 lub zapisa\u0107 arkusza. Sprawd\u017a internet, Firebase AI i App Check. Odpowiedzi pozostaj\u0105 w arkuszu; nie zapisano wyniku 0.", error)
            } finally {
                if (epoch == assessmentEpoch) _uiState.update { it.copy(isAssessing = false) }
            }
        }
    }
    private fun assessmentFailed(message: String, error: Throwable) {
        LocalDiagnostics.event(DiagnosticEvent.REVIEW_FAILED, error)
        _uiState.update { it.copy(assessmentError = message) }
    }

    private suspend fun persistResult(result: TestResult, test: GeneratedTest): TestResult {
        // Serialization failure must not turn a result into an empty history record.
        val jsonEval = evalAdapter.toJson(result.evaluations)
        val jsonTest = testAdapter.toJson(test)
        val activeUid = if (FirebaseApp.getApps(getApplication()).isNotEmpty()) {
            FirebaseAuth.getInstance().currentUser?.uid
        } else null
        val linkedStudentId = cloudStudentIdForAttempt(activeExamStudent, activeUid, result.studentName)
        val entity = AttemptEntity(id = result.testId, studentName = result.studentName, studentId = linkedStudentId,
            contestId = result.contestId, contestName = result.contestName, grade = result.grade,
            category = result.category, stage = result.stage, profileVersion = result.profileVersion,
            mode = result.mode, scoringModel = result.scoringModel, startPoints = result.startPoints,
            earnedPoints = result.earnedPoints, totalPoints = result.totalPoints, maxPoints = result.maxPoints,
            percentage = result.percentage, correctCount = result.correctCount, wrongCount = result.wrongCount,
            skippedCount = result.skippedCount, totalQuestions = result.totalQuestions,
            durationSeconds = result.durationSeconds, completedAt = result.completedAt,
            isDemoOffline = result.isDemoOffline, evaluationsJson = jsonEval, testJson = jsonTest)
        var committedResult = result
        db.withTransaction {
            // Retry/double-tap cannot increment skill stats twice for the same attempt.
            val existing = dao.getAttemptById(result.testId)
            if (existing != null) {
                committedResult = result.copy(earnedPoints = existing.earnedPoints, totalPoints = existing.totalPoints,
                    maxPoints = existing.maxPoints, percentage = existing.percentage, correctCount = existing.correctCount,
                    wrongCount = existing.wrongCount, skippedCount = existing.skippedCount,
                    completedAt = existing.completedAt, evaluations = checkNotNull(evalAdapter.fromJson(existing.evaluationsJson)))
            } else {
                dao.insertAttempt(entity)
                // Queue is local-only for now: no Firestore writes or answer payload.
                // The identity is bound to the signed-in owner, never inferred from a nickname.
                val pendingUpload = newAttemptOutboxEntry(
                    entity.id, linkedStudentId, activeUid, System.currentTimeMillis()
                )
                if (pendingUpload != null) dao.enqueueAttemptUpload(pendingUpload)
                val studentNorm = result.studentName.trim().lowercase()
                for (ev in result.evaluations) {
                    val current = dao.getSkillStat(studentNorm, result.contestId, result.grade, ev.skill)
                    dao.insertSkillStat(SkillStatEntity(studentNameNormalized = studentNorm,
                        contestId = result.contestId, grade = result.grade, skillName = ev.skill,
                        attempts = (current?.attempts ?: 0) + 1,
                        correct = (current?.correct ?: 0) + if (ev.isCorrect) 1 else 0,
                        wrong = (current?.wrong ?: 0) + if (!ev.isSkipped && !ev.isCorrect && ev.pointsAwarded <= 0) 1 else 0,
                        skipped = (current?.skipped ?: 0) + if (ev.isSkipped) 1 else 0,
                        lastAttemptTimestamp = System.currentTimeMillis()))
                }
            }
        }
        prefs.edit().putString("last_result_contest", result.contestId).putInt("last_result_grade", result.grade)
            .putString("last_result_mode", result.mode).putString("last_result_student", result.studentName).apply()
        requestAttemptUpload()
        return committedResult
    }
    override fun onCleared() {
        if (listeningForAttemptNetwork) {
            runCatching { connectivityManager?.unregisterNetworkCallback(attemptNetworkCallback) }
        }
        if (listeningForAttemptAuth) {
            FirebaseAuth.getInstance().removeAuthStateListener(attemptAuthListener)
        }
        attemptUploadSignals.close()
        cloudHistoryEpoch++
        _cloudHistoryState.value = CloudHistoryUiState()
        dismissCloudPublicTest()
        cloudSkillStatsEpoch++
        _cloudSkillStatsState.value = CloudSkillStatsUiState()
        invalidateCloudSkillDeltas()
        super.onCleared()
    }

    fun openPastAttempt(attempt: AttemptEntity) {
        val evals = try { evalAdapter.fromJson(attempt.evaluationsJson) ?: emptyList() } catch (e: Exception) { emptyList() }
        val testResult = TestResult(testId = attempt.id, studentName = attempt.studentName, contestId = attempt.contestId,
            contestName = attempt.contestName, grade = attempt.grade, category = attempt.category, stage = attempt.stage,
            profileVersion = attempt.profileVersion, mode = attempt.mode, scoringModel = attempt.scoringModel,
            startPoints = attempt.startPoints, earnedPoints = attempt.earnedPoints, totalPoints = attempt.totalPoints,
            maxPoints = attempt.maxPoints, percentage = attempt.percentage, correctCount = attempt.correctCount,
            wrongCount = attempt.wrongCount, skippedCount = attempt.skippedCount, totalQuestions = attempt.totalQuestions,
            durationSeconds = attempt.durationSeconds, completedAt = attempt.completedAt, evaluations = evals, isDemoOffline = attempt.isDemoOffline)
        _currentScreen.value = Screen.Result(testResult)
    }
    fun openPrintPreview(mode: PrintMode = PrintMode.WITHOUT_ANSWERS) {
        val test = _uiState.value.activeTest ?: return
        val allowSolutions = _currentScreen.value is Screen.Result
        _currentScreen.value = Screen.PrintPreview(
            test = test,
            mode = securePrintMode(mode, allowSolutions),
            allowSolutions = allowSolutions
        )
    }
    fun getLeaderboardFlow(contestId: String?, grade: Int?, mode: String?): Flow<List<AttemptEntity>> {
        val cleanContest = if (contestId == "all" || contestId.isNullOrBlank()) null else contestId
        val cleanGrade = if (grade == null || grade <= 0) null else grade
        val cleanMode = if (mode == "all" || mode.isNullOrBlank()) null else mode
        // Descriptive practice has a different rubric and is not comparable with contest scores.
        return dao.getLeaderboard(cleanContest, cleanGrade, cleanMode).map { rows ->
            rows.filterNot { it.scoringModel.endsWith("-" + AnswerReviewPolicy.VERSION) }
        }
    }
    fun viewResultInLeaderboard(testResult: TestResult) {
        _uiState.update { it.copy(filterContestId = testResult.contestId, filterGrade = testResult.grade, filterMode = testResult.mode) }
        _currentScreen.value = Screen.Leaderboard
    }
}
