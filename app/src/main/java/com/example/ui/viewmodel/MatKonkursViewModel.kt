package com.example.ui.viewmodel

import android.app.Application
import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Log
import android.widget.Toast
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.generator.ContestRegistry
import com.example.data.generator.DeterministicScorer
import com.example.data.generator.GeminiExamService
import com.example.data.generator.OfflineQuestionBank
import com.example.data.generator.ReferenceArchiveService
import com.example.data.generator.SharedReferenceLibraryService
import com.example.data.generator.ReferenceLibraryCacheReconciler
import com.example.data.local.AttemptEntity
import com.example.data.local.MatKonkursDatabase
import com.example.data.local.ReferenceSheetEntity
import com.example.data.local.SkillStatEntity
import com.example.data.model.*
import com.squareup.moshi.Moshi
import com.squareup.moshi.Types
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

sealed interface Screen {
    object Home : Screen
    data class Generating(
        val step: Int = 1,
        val totalSteps: Int = 4,
        val message: String = "Przygotowuję generator...",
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
        val mode: PrintMode = PrintMode.WITHOUT_ANSWERS
    ) : Screen
}

enum class PrintMode(val label: String) {
    WITHOUT_ANSWERS("Arkusz bez odpowiedzi"),
    WITH_ANSWER_KEY("Arkusz + karta odpowiedzi"),
    WITH_SOLUTIONS("Arkusz + pełne rozwiązania")
}

data class ExamUiState(
    val studentName: String = "",
    val selectedContest: ContestType = ContestType.KANGUR,
    val selectedGrade: Int = 3,
    val selectedCategory: String = "Maluch (kl. 3)",
    val selectedStage: String? = null,
    val selectedMode: TestMode = TestMode.FULL,
    val difficultyLevel: DifficultyLevel = DifficultyLevel.CONTEST,
    val quickQuestionCount: Int = 10,
    val timerEnabled: Boolean = true,
    val referenceText: String = "",
    // Active solving
    val activeTest: GeneratedTest? = null,
    val currentQuestionIndex: Int = 0,
    val studentAnswers: Map<String, String> = emptyMap(),
    val flaggedQuestionIds: Set<String> = emptySet(),
    val remainingSeconds: Long = 0,
    val elapsedSeconds: Long = 0,
    val isTimerRunning: Boolean = false,
    val showSubmitConfirmDialog: Boolean = false,
    val isGenerating: Boolean = false,
    // Leaderboard active filter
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
    val referenceLibrarySyncState: StateFlow<ReferenceLibrarySyncUiState> =
        _referenceLibrarySyncState.asStateFlow()

    private val generationTasks = GenerationTaskRunner(viewModelScope)
    private var timerJob: Job? = null
    private var generatingTimerJob: Job? = null
    private var referenceSyncJob: Job? = null
    private val moshi = Moshi.Builder().build()
    private val evalListType = Types.newParameterizedType(List::class.java, QuestionEvaluation::class.java)
    private val evalAdapter = moshi.adapter<List<QuestionEvaluation>>(evalListType)
    private val testAdapter = moshi.adapter(GeneratedTest::class.java)

    init {
        // Restore last used name, contest, grade
        val savedName = prefs.getString("saved_name", "") ?: ""
        val savedContestId = prefs.getString("saved_contest", ContestType.KANGUR.id) ?: ContestType.KANGUR.id
        val savedGrade = prefs.getInt("saved_grade", 3)
        val savedReferenceText = prefs.getString("reference_notes", "") ?: ""
        val contest = ContestType.fromId(savedContestId)
        val validGrade = if (contest.grades.contains(savedGrade)) savedGrade else contest.grades.first()
        val profile = ContestRegistry.getProfile(contest, validGrade)

        _uiState.update {
            it.copy(
                studentName = savedName,
                selectedContest = contest,
                selectedGrade = validGrade,
                selectedCategory = profile.categoryName,
                selectedStage = profile.stageName,
                referenceText = savedReferenceText,
                filterContestId = contest.id,
                filterGrade = validGrade,
                filterMode = "all"
            )
        }

        startSharedReferenceSync(showStatus = false)
    }

    fun navigateTo(screen: Screen) {
        if (_currentScreen.value is Screen.Generating && screen !is Screen.Generating) {
            generationTasks.cancel()
            stopGeneratingTimer()
            _uiState.update { it.copy(isGenerating = false) }
        }
        _currentScreen.value = screen
    }

    fun setStudentName(name: String) {
        _uiState.update { it.copy(studentName = name) }
        prefs.edit().putString("saved_name", name).apply()
    }

    fun selectContest(contest: ContestType) {
        val grade = if (contest.grades.contains(_uiState.value.selectedGrade)) {
            _uiState.value.selectedGrade
        } else {
            contest.grades.first()
        }
        val profile = ContestRegistry.getProfile(contest, grade)
        _uiState.update {
            it.copy(
                selectedContest = contest,
                selectedGrade = grade,
                selectedCategory = profile.categoryName,
                selectedStage = profile.stageName,
                filterContestId = contest.id,
                filterGrade = grade
            )
        }
        prefs.edit().putString("saved_contest", contest.id).putInt("saved_grade", grade).apply()
    }

    fun selectGrade(grade: Int) {
        val contest = _uiState.value.selectedContest
        if (!contest.grades.contains(grade)) return
        val profile = ContestRegistry.getProfile(contest, grade)
        _uiState.update {
            it.copy(
                selectedGrade = grade,
                selectedCategory = profile.categoryName,
                selectedStage = profile.stageName,
                filterGrade = grade
            )
        }
        prefs.edit().putInt("saved_grade", grade).apply()
    }

    fun selectStageOrCategory(stage: String) {
        _uiState.update { it.copy(selectedStage = stage) }
    }

    fun selectTestMode(mode: TestMode) {
        _uiState.update { it.copy(selectedMode = mode) }
    }

    fun setDifficulty(diff: DifficultyLevel) {
        _uiState.update { it.copy(difficultyLevel = diff) }
    }

    fun setQuickQuestionCount(count: Int) {
        _uiState.update { it.copy(quickQuestionCount = count.coerceIn(5, 20)) }
    }

    fun setTimerEnabled(enabled: Boolean) {
        _uiState.update { it.copy(timerEnabled = enabled) }
    }

    fun setReferenceText(text: String) {
        _uiState.update { it.copy(referenceText = text) }
        prefs.edit().putString("reference_notes", text).apply()
    }

    fun generateTest(openPrintDirectly: Boolean = false) {
        val state = _uiState.value
        if (state.isGenerating) return

        val currentName = if (state.studentName.isBlank()) "Uczeń" else state.studentName
        _uiState.update { it.copy(studentName = currentName, isGenerating = true) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 4, message = "Inicjalizuję profil ${state.selectedContest.displayName}...", elapsedSeconds = 0)

        startGeneratingTimer()

        launchGeneration {
            val referenceContext = buildReferenceContext(state)

            val generatedTest = GeminiExamService.generateExam(
                contestType = state.selectedContest,
                grade = state.selectedGrade,
                mode = state.selectedMode.id,
                submodeOrStage = state.selectedStage,
                quickCount = state.quickQuestionCount,
                referenceText = referenceContext,
                referenceUrls = emptyList(),
                difficultyLevel = state.difficultyLevel,
                onProgressUpdate = { step, total, message ->
                    publish {
                        val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                        _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                    }
                }
            )

            publish {
                _uiState.update { it.copy(activeTest = generatedTest) }
                if (openPrintDirectly) {
                    _currentScreen.value = Screen.PrintPreview(generatedTest, PrintMode.WITHOUT_ANSWERS)
                } else {
                    startExam(generatedTest)
                }
            }
        }
    }

    private suspend fun buildReferenceContext(
        state: ExamUiState,
        extraInstruction: String? = null
    ): String? {
        val importedSheets = referenceDao.getForGeneration(
            contestId = state.selectedContest.id,
            grade = state.selectedGrade,
            stage = state.selectedStage
        )
        val archiveContext = ReferenceArchiveService.buildGenerationContext(importedSheets)
        return listOf(
            archiveContext,
            state.referenceText.trim(),
            extraInstruction?.trim().orEmpty()
        )
            .filter { it.isNotBlank() }
            .joinToString("\n\n")
            .take(24_000)
            .takeIf { it.isNotBlank() }
    }


    fun syncSharedReferenceLibrary() {
        startSharedReferenceSync(showStatus = true)
    }

    private fun startSharedReferenceSync(showStatus: Boolean) {
        if (referenceSyncJob?.isActive == true) return

        referenceSyncJob = viewModelScope.launch {
            _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(
                isSyncing = true,
                sharedCount = referenceDao.countSharedSheets(),
                statusMessage = if (showStatus) "Synchronizuję wspólną bazę arkuszy..." else null
            )

            try {
                // Upgrade path: confirmed sheets imported before this feature are
                // published once and then converted into local shared-cache rows.
                val localConfirmed = referenceDao.getConfirmedLocalSheets()
                for (sheet in localConfirmed) {
                    if (!SharedReferenceLibraryService.isShareable(sheet)) continue
                    SharedReferenceLibraryService.publish(sheet)
                }

                // Firestore is the source of truth; Room remains the offline cache.
                val remoteSheets = SharedReferenceLibraryService.downloadSharedLibrary()
                ReferenceLibraryCacheReconciler.reconcile(
                    remoteSheets = remoteSheets,
                    findLocal = referenceDao::getByContentHash,
                    save = referenceDao::insert
                )

                val sharedCount = referenceDao.countSharedSheets()
                _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(
                    isSyncing = false,
                    sharedCount = sharedCount,
                    statusMessage = if (showStatus) {
                        "Wspólna baza zsynchronizowana: $sharedCount arkuszy."
                    } else {
                        null
                    }
                )
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(
                    isSyncing = false,
                    sharedCount = referenceDao.countSharedSheets(),
                    errorMessage =
                        "Nie udało się zsynchronizować wspólnej bazy. Aplikacja nadal używa lokalnego cache."
                )
            }
        }
    }

    private suspend fun publishConfirmedReference(sheet: ReferenceSheetEntity): Boolean {
        if (!SharedReferenceLibraryService.isShareable(sheet)) return false

        return try {
            val published = SharedReferenceLibraryService.publish(sheet)
            if (!published) return false

            val canonical = SharedReferenceLibraryService.downloadSharedProfile(
                sheet.contentHash
            ) ?: return false
            referenceDao.insert(canonical.copy(id = sheet.id))
            _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(
                sharedCount = referenceDao.countSharedSheets()
            )
            true
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            _referenceLibrarySyncState.value = ReferenceLibrarySyncUiState(
                sharedCount = referenceDao.countSharedSheets(),
                errorMessage = "Arkusz został zapisany lokalnie, ale publikacja do wspólnej bazy nie powiodła się. Synchronizacja spróbuje ponownie później."
            )
            false
        }
    }

    fun importReferencePdf(uri: Uri) {
        if (_referenceImportState.value.isImporting) return
        viewModelScope.launch {
            runReferenceImport {
                _referenceImportState.value = ReferenceImportUiState(
                    isImporting = true,
                    statusMessage = "Odczytuję plik PDF z urządzenia..."
                )
                val resolver = getApplication<Application>().contentResolver
                val sourceLabel = resolver.query(
                    uri,
                    arrayOf(OpenableColumns.DISPLAY_NAME),
                    null,
                    null,
                    null
                )?.use { cursor ->
                    val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (cursor.moveToFirst() && index >= 0) cursor.getString(index) else null
                } ?: "arkusz.pdf"

                val bytes = withContext(Dispatchers.IO) {
                    resolver.openInputStream(uri)?.use { ReferenceArchiveService.readPdf(it) }
                        ?: throw IllegalArgumentException("Nie udało się otworzyć wybranego pliku.")
                }
                analyzeAndStoreReferencePdf(
                    bytes = bytes,
                    sourceType = "file",
                    sourceLabel = sourceLabel,
                    sourceUrl = null
                )
            }
        }
    }

    fun importReferencePdfUrl(url: String) {
        if (_referenceImportState.value.isImporting) return
        val cleanUrl = url.trim()
        viewModelScope.launch {
            runReferenceImport {
                _referenceImportState.value = ReferenceImportUiState(
                    isImporting = true,
                    statusMessage = "Pobieram PDF z internetu..."
                )
                val bytes = ReferenceArchiveService.downloadPdf(cleanUrl)
                val safeSourceUrl = cleanUrl.substringBefore('?').substringBefore('#')
                val sourceLabel = runCatching {
                    Uri.parse(safeSourceUrl).lastPathSegment
                }.getOrNull()?.takeIf { it.isNotBlank() } ?: "arkusz.pdf"

                analyzeAndStoreReferencePdf(
                    bytes = bytes,
                    sourceType = "url",
                    sourceLabel = sourceLabel,
                    sourceUrl = safeSourceUrl
                )
            }
        }
    }

    private suspend fun analyzeAndStoreReferencePdf(
        bytes: ByteArray,
        sourceType: String,
        sourceLabel: String,
        sourceUrl: String?
    ) {
        val hash = ReferenceArchiveService.hashPdf(bytes)
        val existing = referenceDao.getByContentHash(hash)
        if (existing != null) {
            _referenceImportState.value = ReferenceImportUiState(
                isImporting = false,
                statusMessage = "Ten arkusz jest już w bazie: ${existing.title}."
            )
            return
        }

        _referenceImportState.value = ReferenceImportUiState(
            isImporting = true,
            statusMessage = "AI analizuje konkurs, klasę, etap i wzorce wszystkich zadań..."
        )
        val analysis = ReferenceArchiveService.analyzePdf(bytes, sourceLabel)
        val autoConfirmed = ReferenceArchiveService.isAutoConfirmable(analysis)

        val sheet = ReferenceSheetEntity(
            id = UUID.randomUUID().toString(),
            contentHash = hash,
            title = analysis.title,
            sourceType = sourceType,
            sourceLabel = sourceLabel,
            sourceUrl = sourceUrl,
            contestId = analysis.contestId,
            gradesCsv = ReferenceArchiveService.encodeGrades(analysis.grades),
            stage = analysis.stage,
            year = analysis.year,
            confidence = analysis.confidence,
            isConfirmed = autoConfirmed,
            questionCount = analysis.questionCount,
            analysisJson = analysis.analysisJson,
            generationProfile = analysis.generationProfile
        )
        referenceDao.insert(sheet)

        val shared = if (autoConfirmed) publishConfirmedReference(sheet) else false
        _referenceImportState.value = ReferenceImportUiState(
            isImporting = false,
            statusMessage = when {
                shared ->
                    "Arkusz przeanalizowany i dodany do wspólnej bazy MatKonkurs."
                autoConfirmed ->
                    "Arkusz przeanalizowany i zapisany lokalnie. Wspólna baza zostanie uzupełniona przy kolejnej udanej synchronizacji."
                else ->
                    "Arkusz przeanalizowany, ale AI nie jest dość pewne metadanych. Uzupełnij je na liście poniżej."
            }
        )
    }

    private suspend fun runReferenceImport(block: suspend () -> Unit) {
        try {
            block()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            _referenceImportState.value = ReferenceImportUiState(
                isImporting = false,
                errorMessage = e.message ?: "Nie udało się zaimportować arkusza PDF."
            )
        }
    }

    fun confirmReferenceMetadata(
        id: String,
        contestId: String,
        grades: List<Int>,
        stage: String?,
        year: Int?
    ) {
        val contest = ContestType.entries.firstOrNull { it.id == contestId } ?: return
        val normalizedGrades = grades
            .filter { it in contest.grades }
            .distinct()
            .sorted()
        if (normalizedGrades.isEmpty() || normalizedGrades.size != grades.distinct().size) return

        val normalizedStage = when (contest) {
            ContestType.PUCHACZ -> stage
                ?.takeIf { it in setOf("Etap 1", "Etap 2", "Etap 3 (Finał)") }
                ?: return
            ContestType.OMJ -> stage
                ?.takeIf { it in setOf("Test OMJ", "Zadania otwarte") }
                ?: return
            else -> stage?.trim()?.takeIf { it.isNotBlank() }
        }

        viewModelScope.launch {
            val current = referenceDao.getById(id) ?: return@launch
            if (current.sourceType == SharedReferenceLibraryService.SOURCE_TYPE_SHARED) {
                _referenceImportState.value = ReferenceImportUiState(
                    statusMessage = "Wspólna biblioteka jest tylko do odczytu na urządzeniu."
                )
                return@launch
            }

            referenceDao.confirmMetadata(
                id = id,
                contestId = contest.id,
                gradesCsv = ReferenceArchiveService.encodeGrades(normalizedGrades),
                stage = normalizedStage,
                year = year?.takeIf { it in 1990..2100 }
            )

            val updated = referenceDao.getById(id)
            val canShare = updated?.let {
                SharedReferenceLibraryService.isShareable(it)
            } == true
            val shared = if (canShare && updated != null) {
                publishConfirmedReference(updated)
            } else {
                false
            }

            _referenceImportState.value = ReferenceImportUiState(
                statusMessage = when {
                    shared ->
                        "Metadane zapisane. Arkusz opublikowano we wspólnej bazie MatKonkurs."
                    canShare ->
                        "Metadane zapisane lokalnie; synchronizacja wspólnej bazy spróbuje ponownie później."
                    else ->
                        "Metadane zapisane. Ten profil pozostaje lokalny i nie jest publikowany do wspólnej bazy."
                }
            )
        }
    }

    fun deleteReferenceSheet(id: String) {
        viewModelScope.launch {
            val sheet = referenceDao.getById(id) ?: return@launch
            if (sheet.sourceType == SharedReferenceLibraryService.SOURCE_TYPE_SHARED) {
                _referenceImportState.value = ReferenceImportUiState(
                    statusMessage = "Ten arkusz należy do wspólnej biblioteki i nie może być usunięty tylko na jednym urządzeniu."
                )
                return@launch
            }

            referenceDao.deleteById(id)
            _referenceImportState.value = ReferenceImportUiState(
                statusMessage = "Lokalny arkusz usunięty z bazy referencyjnej."
            )
        }
    }

    fun forceOfflineGenerate(openPrintDirectly: Boolean = false) {
        val state = _uiState.value
        _uiState.update { it.copy(isGenerating = true) }
        _currentScreen.value = Screen.Generating(message = "Przygotowuję zadania offline...")
        startGeneratingTimer()
        launchGeneration {
            val test = withContext(Dispatchers.Default) {
                OfflineQuestionBank.generateOfflineTest(
                    contestType = state.selectedContest,
                    grade = state.selectedGrade,
                    mode = state.selectedMode.id,
                    submodeOrStage = state.selectedStage,
                    quickCount = state.quickQuestionCount,
                    difficultyLevel = state.difficultyLevel
                )
            }
            publish {
                _uiState.update { it.copy(activeTest = test) }
                if (openPrintDirectly) {
                    _currentScreen.value = Screen.PrintPreview(test, PrintMode.WITHOUT_ANSWERS)
                } else {
                    startExam(test)
                }
            }
        }
    }

    private fun launchGeneration(block: suspend GenerationTaskRunner.Request.() -> Unit) {
        generationTasks.start(
            onFailure = { error ->
                // Do not log pupil data, prompts, tokens or provider exception messages.
                Log.e("MatKonkursGeneration", "Generation failed: ${error.javaClass.simpleName}")
                _currentScreen.value = Screen.Home
                Toast.makeText(
                    getApplication<Application>(),
                    "Nie udało się przygotować arkusza. Twoje dane zostały zachowane. Spróbuj ponownie.",
                    Toast.LENGTH_LONG
                ).show()
            },
            onFinished = {
                stopGeneratingTimer()
                _uiState.update { it.copy(isGenerating = false) }
            },
            block = block
        )
    }

    private fun startGeneratingTimer() {
        generatingTimerJob?.cancel()
        generatingTimerJob = viewModelScope.launch {
            while (true) {
                delay(1000)
                val current = _currentScreen.value as? Screen.Generating ?: break
                // Only elapsed time is estimated; the actual pipeline reports the step.
                _currentScreen.value = current.copy(elapsedSeconds = current.elapsedSeconds + 1)
            }
        }
    }

    private fun stopGeneratingTimer() {
        generatingTimerJob?.cancel()
        generatingTimerJob = null
    }

    fun generateMistakeTraining() {
        val state = _uiState.value
        if (state.isGenerating) return
        val currentName = if (state.studentName.isBlank()) "Uczeń" else state.studentName

        _uiState.update { it.copy(studentName = currentName, isGenerating = true, selectedMode = TestMode.MISTAKE_TRAINING) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 4, message = "Analizuję wcześniejsze błędy i słabsze tematy...", elapsedSeconds = 0)
        startGeneratingTimer()

        launchGeneration {
            val studentNorm = currentName.trim().lowercase()
            val weak = dao.getWeakSkills(studentNorm, state.selectedContest.id, state.selectedGrade)
            val weakSkillNames = weak.map { it.skillName }.joinToString(", ")
            val referencePrompt = if (weakSkillNames.isNotBlank()) {
                "Skup się przede wszystkim na tematach, w których uczeń popełniał błędy: $weakSkillNames"
            } else {
                "Trening ogólnych umiejętności matematycznych"
            }
            val referenceContext = buildReferenceContext(state, referencePrompt)

            val test = GeminiExamService.generateExam(
                contestType = state.selectedContest,
                grade = state.selectedGrade,
                mode = "mistake_training",
                submodeOrStage = state.selectedStage,
                quickCount = 8,
                referenceText = referenceContext,
                referenceUrls = emptyList(),
                difficultyLevel = state.difficultyLevel,
                onProgressUpdate = { step, total, message ->
                    publish {
                        val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                        _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                    }
                }
            )

            publish { startExam(test) }
        }
    }

    fun practiceSpecificSkill(skillName: String) {
        val state = _uiState.value
        if (state.isGenerating) return
        _uiState.update { it.copy(isGenerating = true, selectedMode = TestMode.PRACTICE) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 3, message = "Generuję 3 zadania do umiejętności: $skillName...", elapsedSeconds = 0)
        startGeneratingTimer()

        launchGeneration {
            val referenceContext = buildReferenceContext(
                state,
                "Wygeneruj dokładnie 3 zadania ćwiczące umiejętność: $skillName"
            )
            val test = GeminiExamService.generateExam(
                contestType = state.selectedContest,
                grade = state.selectedGrade,
                mode = "practice",
                submodeOrStage = state.selectedStage,
                quickCount = 3,
                referenceText = referenceContext,
                referenceUrls = emptyList(),
                difficultyLevel = state.difficultyLevel,
                onProgressUpdate = { step, total, message ->
                    publish {
                        val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                        _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                    }
                }
            )
            publish { startExam(test) }
        }
    }

    private fun startExam(test: GeneratedTest) {
        val totalSecs = (test.durationMinutes ?: 60).toLong() * 60L
        _uiState.update {
            it.copy(
                activeTest = test,
                currentQuestionIndex = 0,
                studentAnswers = emptyMap(),
                flaggedQuestionIds = emptySet(),
                remainingSeconds = totalSecs,
                elapsedSeconds = 0,
                isTimerRunning = it.timerEnabled,
                showSubmitConfirmDialog = false,
                isGenerating = false
            )
        }
        _currentScreen.value = Screen.Exam
        startTimer()
    }

    private fun startTimer() {
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (true) {
                delay(1000)
                _uiState.update { s ->
                    val newElapsed = s.elapsedSeconds + 1
                    val newRemaining = (s.remainingSeconds - 1).coerceAtLeast(0)
                    s.copy(elapsedSeconds = newElapsed, remainingSeconds = newRemaining)
                }
                if (_uiState.value.timerEnabled && _uiState.value.remainingSeconds <= 0) {
                    submitExam()
                    break
                }
            }
        }
    }

    fun selectAnswer(questionId: String, answer: String) {
        _uiState.update {
            val updated = it.studentAnswers.toMutableMap()
            updated[questionId] = answer
            it.copy(studentAnswers = updated)
        }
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
        _uiState.update {
            it.copy(currentQuestionIndex = index.coerceIn(0, total - 1))
        }
    }

    fun nextQuestion() {
        val total = _uiState.value.activeTest?.questions?.size ?: 1
        _uiState.update {
            it.copy(currentQuestionIndex = (it.currentQuestionIndex + 1).coerceAtMost(total - 1))
        }
    }

    fun previousQuestion() {
        val total = _uiState.value.activeTest?.questions?.size ?: 1
        _uiState.update {
            it.copy(currentQuestionIndex = (it.currentQuestionIndex - 1).coerceAtLeast(0))
        }
    }

    fun showSubmitDialog(show: Boolean) {
        _uiState.update { it.copy(showSubmitConfirmDialog = show) }
    }

    fun submitExam() {
        timerJob?.cancel()
        val state = _uiState.value
        val test = state.activeTest ?: return

        val initialResult = DeterministicScorer.scoreTest(
            testId = test.testId,
            studentName = state.studentName,
            contestId = test.contestId,
            contestName = test.contestName,
            grade = test.grade,
            category = test.category,
            stage = test.stage,
            profileVersion = test.profileVersion,
            mode = test.mode,
            scoringModel = test.scoringModel,
            startPoints = test.startPoints,
            maxPoints = test.maxPoints,
            questions = test.questions,
            studentAnswers = state.studentAnswers,
            durationSeconds = state.elapsedSeconds,
            isDemoOffline = test.isDemoOffline
        )

        // Save to Room local database AND backup to SharedPreferences
        viewModelScope.launch {
            val jsonEval = try {
                evalAdapter.toJson(initialResult.evaluations)
            } catch (e: Exception) {
                "[]"
            }
            val jsonTest = try {
                testAdapter.toJson(test)
            } catch (e: Exception) {
                ""
            }

            val entity = AttemptEntity(
                id = initialResult.testId,
                studentName = initialResult.studentName,
                contestId = initialResult.contestId,
                contestName = initialResult.contestName,
                grade = initialResult.grade,
                category = initialResult.category,
                stage = initialResult.stage,
                profileVersion = initialResult.profileVersion,
                mode = initialResult.mode,
                scoringModel = initialResult.scoringModel,
                startPoints = initialResult.startPoints,
                earnedPoints = initialResult.earnedPoints,
                totalPoints = initialResult.totalPoints,
                maxPoints = initialResult.maxPoints,
                percentage = initialResult.percentage,
                correctCount = initialResult.correctCount,
                wrongCount = initialResult.wrongCount,
                skippedCount = initialResult.skippedCount,
                totalQuestions = initialResult.totalQuestions,
                durationSeconds = initialResult.durationSeconds,
                completedAt = initialResult.completedAt,
                isDemoOffline = initialResult.isDemoOffline,
                evaluationsJson = jsonEval,
                testJson = jsonTest
            )
            dao.insertAttempt(entity)

            // Local SharedPreferences backup counter and last result
            prefs.edit()
                .putString("last_result_contest", initialResult.contestId)
                .putInt("last_result_grade", initialResult.grade)
                .putString("last_result_mode", initialResult.mode)
                .putString("last_result_student", initialResult.studentName)
                .apply()

            // Update skill statistics per student, contest and grade
            val studentNorm = initialResult.studentName.trim().lowercase()
            for (ev in initialResult.evaluations) {
                val currentStat = dao.getSkillStat(studentNorm, initialResult.contestId, initialResult.grade, ev.skill)
                val attempts = (currentStat?.attempts ?: 0) + 1
                val correct = (currentStat?.correct ?: 0) + (if (ev.isCorrect) 1 else 0)
                val wrong = (currentStat?.wrong ?: 0) + (if (!ev.isCorrect && !ev.isSkipped) 1 else 0)
                val skipped = (currentStat?.skipped ?: 0) + (if (ev.isSkipped) 1 else 0)
                dao.insertSkillStat(
                    SkillStatEntity(
                        studentNameNormalized = studentNorm,
                        contestId = initialResult.contestId,
                        grade = initialResult.grade,
                        skillName = ev.skill,
                        attempts = attempts,
                        correct = correct,
                        wrong = wrong,
                        skipped = skipped,
                        lastAttemptTimestamp = System.currentTimeMillis()
                    )
                )
            }

            // Calculate ranking position & total participants
            val rank = try {
                dao.calculateRankPosition(
                    contestId = initialResult.contestId,
                    grade = initialResult.grade,
                    mode = initialResult.mode,
                    category = initialResult.category,
                    stage = initialResult.stage,
                    scoringModel = initialResult.scoringModel,
                    points = initialResult.totalPoints,
                    durationSeconds = initialResult.durationSeconds
                )
            } catch (e: Exception) {
                1
            }
            val totalParticipants = try {
                dao.countParticipants(
                    contestId = initialResult.contestId,
                    grade = initialResult.grade,
                    mode = initialResult.mode,
                    category = initialResult.category,
                    stage = initialResult.stage,
                    scoringModel = initialResult.scoringModel
                )
            } catch (e: Exception) {
                1
            }

            val finalResult = initialResult.copy(
                rankingPosition = rank,
                totalRankParticipants = totalParticipants
            )

            _currentScreen.value = Screen.Result(finalResult)
        }

        _uiState.update {
            it.copy(
                showSubmitConfirmDialog = false,
                filterContestId = test.contestId,
                filterGrade = test.grade,
                filterMode = test.mode
            )
        }
    }

    fun openPastAttempt(attempt: AttemptEntity) {
        val evals = try {
            evalAdapter.fromJson(attempt.evaluationsJson) ?: emptyList()
        } catch (e: Exception) {
            emptyList()
        }

        val testResult = TestResult(
            testId = attempt.id,
            studentName = attempt.studentName,
            contestId = attempt.contestId,
            contestName = attempt.contestName,
            grade = attempt.grade,
            category = attempt.category,
            stage = attempt.stage,
            profileVersion = attempt.profileVersion,
            mode = attempt.mode,
            scoringModel = attempt.scoringModel,
            startPoints = attempt.startPoints,
            earnedPoints = attempt.earnedPoints,
            totalPoints = attempt.totalPoints,
            maxPoints = attempt.maxPoints,
            percentage = attempt.percentage,
            correctCount = attempt.correctCount,
            wrongCount = attempt.wrongCount,
            skippedCount = attempt.skippedCount,
            totalQuestions = attempt.totalQuestions,
            durationSeconds = attempt.durationSeconds,
            completedAt = attempt.completedAt,
            evaluations = evals,
            isDemoOffline = attempt.isDemoOffline
        )

        _currentScreen.value = Screen.Result(testResult)
    }

    fun openPrintPreview(mode: PrintMode = PrintMode.WITHOUT_ANSWERS) {
        val test = _uiState.value.activeTest ?: return
        _currentScreen.value = Screen.PrintPreview(test, mode)
    }

    fun getLeaderboardFlow(contestId: String?, grade: Int?, mode: String?): Flow<List<AttemptEntity>> {
        val cleanContest = if (contestId == "all" || contestId.isNullOrBlank()) null else contestId
        val cleanGrade = if (grade == null || grade <= 0) null else grade
        val cleanMode = if (mode == "all" || mode.isNullOrBlank()) null else mode
        return dao.getLeaderboard(cleanContest, cleanGrade, cleanMode)
    }

    fun viewResultInLeaderboard(testResult: TestResult) {
        _uiState.update {
            it.copy(
                filterContestId = testResult.contestId,
                filterGrade = testResult.grade,
                filterMode = testResult.mode
            )
        }
        _currentScreen.value = Screen.Leaderboard
    }
}
