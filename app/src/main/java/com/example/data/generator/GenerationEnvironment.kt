package com.example.data.generator

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Loads reviewed abstract features. Full original PDFs never enter client assets. */
object GenerationEnvironment {
    private val _failure = MutableStateFlow<String?>(null)
    val failure = _failure.asStateFlow()
    private val _offlineFailure = MutableStateFlow(false)
    val offlineFailure = _offlineFailure.asStateFlow()

    // Google quotas are model-specific; a Flash 429 must not block independent
    // Lite-only practice. Firebase AI Logic's shared per-user gateway may still
    // impose additional project limits.
    @Volatile private var quotaPreferences: SharedPreferences? = null
    private val quotaUntilByModel = java.util.concurrent.ConcurrentHashMap<String, Long>()
    private const val LEGACY_QUOTA_KEY = "blocked_until_utc_millis"

    fun quotaWaitMinutes(
        modelName: String,
        nowMillis: Long = System.currentTimeMillis()
    ): Int = AiQuotaBackoff.remainingMinutes(quotaUntilByModel[modelName] ?: 0L, nowMillis)

    fun rememberQuotaExceeded(modelName: String, nowMillis: Long = System.currentTimeMillis()) {
        if (modelName !in setOf(AiModelRouting.LITE, AiModelRouting.FLASH)) return
        val until = AiQuotaBackoff.nextAllowedAt(nowMillis)
        quotaUntilByModel[modelName] = until
        quotaPreferences?.edit()?.putLong("until_$modelName", until)?.apply()
    }

    /** Set once at startup: false for a build without google-services.json (no AI, login or sync). */
    @Volatile var firebaseConfigured: Boolean = true

    fun clearFailure() { _failure.value = null }
    fun clearOfflineFailure() { _offlineFailure.value = false }
    fun showFailure(code: String, modelName: String? = null) {
        _failure.value = when (code) {
            "quality" -> "AI nie przygotowa\u0142a jednoznacznego, poprawnego i dostatecznie nowego arkusza. Nie zast\u0105piono go bankiem lokalnym."
"firebase_missing" -> "Ta wersja aplikacji nie ma konfiguracji Firebase (np. testowa APK bez pliku google-services.json). Generowanie AI, logowanie i synchronizacja są w niej niedostępne. Nie wysłano żadnego żądania. Możesz korzystać z treningu offline."
            "timeout" -> "Up\u0142yn\u0105\u0142 czas generowania AI. Nie zast\u0105piono arkusza bankiem lokalnym."
            "configuration" -> "Firebase AI Logic nie jest jeszcze w\u0142\u0105czone dla Gemini Developer API w tym projekcie. W Firebase Console otw\u00f3rz AI Logic i doko\u0144cz konfiguracj\u0119. Nie dodawaj klucza Gemini do APK."
            "network" -> "Brak łączności z usługą Gemini (błąd DNS/sieci). Sprawdź internet i spróbuj ponownie, ewentualnie przez inne Wi-Fi."
            "server" -> "Usługa Gemini zwróciła błąd serwera. Spróbuj ponownie później; nie jest to dowód złej konfiguracji Firebase."
            "stopped" -> "Gemini przerwało generowanie odpowiedzi. Spróbuj krótszego testu (5 pytań); arkusz nie został zapisany jako gotowy."
            "quota" -> "Model ${modelName ?: "Gemini"} zwrócił błąd 429 (limit żądań/tokenów albo chwilowa niedostępność modelu). " +
                "Kolejna próba AI na tym urządzeniu będzie możliwa za około " +
                "${(modelName?.let { quotaWaitMinutes(it) } ?: 10).coerceAtLeast(1)} min. To nie oznacza, że limit dostawcy wtedy na pewno się odnowi. " +
                "Jeżeli wyczerpano limit dzienny, potrzebny jest jego reset; nie ponawiaj próby co kilka sekund. " +
                "Możesz teraz wybrać trening offline. Nie uruchomiono płatnych usług."
            else -> "Generowanie AI nie powiod\u0142o si\u0119. Sprawd\u017a Firebase AI Logic, limit, internet i App Check. Nie zast\u0105piono arkusza bankiem lokalnym."
        }
    }
    @Volatile private var matrix: JSONObject? = null
    private fun strict(scope:String)=scope.startsWith("alfik:")||scope.startsWith("kangur:")||scope.startsWith("leon:")||scope.startsWith("omj:")||scope.startsWith("olimpus:")
    fun install(context: Context) {
        quotaPreferences = context.getSharedPreferences("ai-quota-cooldown-v1", Context.MODE_PRIVATE)
        val prefs = quotaPreferences
        // Migrate the previous single-model (Flash) cooldown without clearing user data.
        val legacyFlashUntil = prefs?.getLong(LEGACY_QUOTA_KEY, 0L) ?: 0L
        quotaUntilByModel[AiModelRouting.FLASH] =
            prefs?.getLong("until_${AiModelRouting.FLASH}", legacyFlashUntil) ?: legacyFlashUntil
        quotaUntilByModel[AiModelRouting.LITE] =
            prefs?.getLong("until_${AiModelRouting.LITE}", 0L) ?: 0L
        val preferences = context.getSharedPreferences("generation-diversity-v2", Context.MODE_PRIVATE)
        AlfikQuestions.onExhausted = { _offlineFailure.value = true }
        KangurQuestions.onExhausted = { _offlineFailure.value = true }
        LeonQuestions.onExhausted = { _offlineFailure.value = true }
        OMJQuestions.onExhausted = { _offlineFailure.value = true }
        OlimpusQuestions.onExhausted = { _offlineFailure.value = true }
        GenerationMemory.read = { scope ->
            val raw = preferences.getString(scope, null)
            if (raw == null) emptyList() else try {
                val array = JSONArray(raw)
                if (strict(scope)) require(array.length() <= 3)
                (0 until minOf(array.length(), 3)).map { i ->
                    val sheet = array.getJSONArray(i)
                    if (strict(scope)) require(sheet.length() <= 100)
                    (0 until minOf(sheet.length(), 100)).map {
                        val key = sheet.getString(it)
                        if (strict(scope)) require(key.length <= 120)
                        key.take(120)
                    }
                }
            } catch (error: Exception) {
                if (strict(scope)) throw IllegalStateException("Nie odczytano historii generatora", error)
                emptyList()
            }
        }
        GenerationMemory.write = { scope, sheets ->
            val array = JSONArray()
            sheets.forEach { array.put(JSONArray(it)) }
            check(preferences.edit().putString(scope, array.toString()).commit()) { "Generation history could not be saved" }
        }
        matrix = context.assets.open("source-matrix.v1.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
        check(matrix?.getInt("schemaVersion") == 1)
    }
    fun contextFor(contestId: String, grade: Int, stage: String?): String {
        if (contestId == "kangur") {
            require(grade in 2..8 && (stage.isNullOrBlank() || stage == "1"))
            return KangurCatalog.contextFor(grade)
        }
        if (contestId == "alfik") {
            require(grade in 1..8 && (stage.isNullOrBlank() || stage == "1"))
            return AlfikBuiltinCatalog.contextFor(grade)
        }
        if (contestId == "leon") {
            require(grade in 1..8 && (stage.isNullOrBlank() || stage == "1"))
            return LeonCatalog.contextFor(grade)
        }
        if (contestId == "olimpus") {
            require(grade in 4..8 && (stage.isNullOrBlank() || stage == "Sesja jesienna" || stage == "1"))
            return OlimpusCatalog.contextFor(grade)
        }
        if (contestId == "omj") {
            require(grade in 6..8)
            val mode = if (stage?.contains("otwarte", true) == true || stage.equals("open", true)) OMJCore.OPEN else OMJCore.TEST
            return OMJCatalog.contextFor(mode)
        }
        val data = matrix ?: return "Brak załadowanej matrycy z Sources. Nie twierdź, że użyto materiałów źródłowych."
        if (contestId != "puchacz" || grade !in 1..3) return "Brak dołączonej matrycy Sources dla tego wariantu. Dodatkowe profile importowane są osobnym kontekstem."
        val selectedStage = Regex("[123]").find(stage.orEmpty())?.value ?: "1"
        val visualTarget = SourceVisualPolicy.fullTarget("puchacz", grade, selectedStage)
        if (grade != 3) return "Puchacz 2026, klasa $grade, etap $selectedStage: warstwa wizualna arkusza została przejrzana oddzielnie. " +
            "Dla pełnego treningu wymagaj co najmniej $visualTarget autorskich, strukturalnych diagramów, gdy mechanizm jest wizualny. " +
            "Nie kopiuj grafiki ze źródła; wszystkie dane potrzebne do rozwiązania powtórz w treści. " +
            "Szczegółowa matryca tematów dla tej klasy nie jest jeszcze dołączona, więc nie twierdź inaczej."
        val array = data.getJSONArray("observations")
        val item = (0 until array.length()).map { row -> array.getJSONObject(row) }.single { it.getString("stage") == selectedStage }
        return "Matryca ${data.getString("matrixVersion")}; zakres: Puchacz, klasa 3, etap $selectedStage, materiał z 2026. " +
            "Zweryfikowany PDF: ${item.getString("sourceSha256")}. " +
            "Pula tematów (bez wymaganej kolejności): ${item.getJSONArray("topicEvidence")}. " +
            "Minimalna liczba autorskich diagramów w pełnym treningu: $visualTarget. " +
            data.getJSONObject("generationPolicy").getString("instruction") +
            " Liczby punktów są obserwacją historycznego arkusza, nie automatyczną rubryką nowych zadań."
    }
}
