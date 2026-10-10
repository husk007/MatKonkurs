package com.example.data.generator

import android.content.Context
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
    fun clearFailure() { _failure.value = null }
    fun clearOfflineFailure() { _offlineFailure.value = false }
    fun showFailure(code: String) {
        _failure.value = when (code) {
            "quality" -> "AI nie przygotowała jednoznacznego, poprawnego i dostatecznie nowego arkusza. Nie zastąpiono go bankiem lokalnym."
            "timeout" -> "Upłynął czas generowania AI. Nie zastąpiono arkusza bankiem lokalnym."
            else -> "Generowanie AI nie powiodło się. Sprawdź Firebase AI Logic, limit, internet i App Check. Nie zastąpiono arkusza bankiem lokalnym."
        }
    }
    @Volatile private var matrix: JSONObject? = null
    fun install(context: Context) {
        val preferences = context.getSharedPreferences("generation-diversity-v2", Context.MODE_PRIVATE)
        AlfikQuestions.onExhausted = { _offlineFailure.value = true }
        GenerationMemory.read = { scope ->
            val raw = preferences.getString(scope, null)
            if (raw == null) emptyList() else try {
                val array = JSONArray(raw)
                if (scope.startsWith("alfik:")) require(array.length() <= 3)
                (0 until minOf(array.length(), 3)).map { i ->
                    val sheet = array.getJSONArray(i)
                    if (scope.startsWith("alfik:")) require(sheet.length() <= 100)
                    (0 until minOf(sheet.length(), 100)).map {
                        val key = sheet.getString(it)
                        if (scope.startsWith("alfik:")) require(key.length <= 120)
                        key.take(120)
                    }
                }
            } catch (error: Exception) {
                // Never erase Alfik exclusion evidence silently and hand out repeats.
                if (scope.startsWith("alfik:")) throw IllegalStateException("Nie odczytano historii generatora Alfik", error)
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
        if (contestId == "alfik") {
            require(grade in 1..8 && (stage.isNullOrBlank() || stage == "1"))
            return AlfikBuiltinCatalog.contextFor(grade)
        }
        val data = matrix ?: return "Brak załadowanej matrycy z Sources. Nie twierdź, że użyto materiałów źródłowych."
        if (contestId != "puchacz" || grade != 3) return "Brak dołączonej matrycy Sources dla tego wariantu. Dodatkowe profile importowane są osobnym kontekstem."
        val selectedStage = Regex("[123]").find(stage.orEmpty())?.value ?: "1"
        val array = data.getJSONArray("observations")
        val item = (0 until array.length()).map { array.getJSONObject(it) }.single { it.getString("stage") == selectedStage }
        return "Matryca ${data.getString("matrixVersion")}; zakres: Puchacz, klasa 3, etap $selectedStage, materiał z 2026. " +
            "Zweryfikowany PDF: ${item.getString("sourceSha256")}. " +
            "Pula tematów (bez wymaganej kolejności): ${item.getJSONArray("topicEvidence")}. " +
            data.getJSONObject("generationPolicy").getString("instruction") +
            " Liczby punktów są obserwacją historycznego arkusza, nie automatyczną rubryką nowych zadań."
    }
}
