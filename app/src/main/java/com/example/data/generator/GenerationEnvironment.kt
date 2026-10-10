package com.example.data.generator

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Loads only reviewed abstract features. Original PDFs never enter APK assets. */
object GenerationEnvironment {
    private val _failure = MutableStateFlow<String?>(null)
    val failure = _failure.asStateFlow()
    fun clearFailure() { _failure.value = null }
    fun showFailure(code: String) {
        _failure.value = when (code) {
            "quality" -> "AI nie przygotowa\u0142a jednoznacznego, poprawnego i dostatecznie nowego arkusza. Nie zast\u0105piono go bankiem lokalnym."
            "timeout" -> "Up\u0142yn\u0105\u0142 czas generowania AI. Nie zast\u0105piono arkusza bankiem lokalnym."
            else -> "Generowanie AI nie powiod\u0142o si\u0119. Sprawd\u017a Firebase AI Logic, limit, internet i App Check. Nie zast\u0105piono arkusza bankiem lokalnym."
        }
    }
    @Volatile private var matrix: JSONObject? = null
    fun install(context: Context) {
        val preferences = context.getSharedPreferences("generation-diversity-v2", Context.MODE_PRIVATE)
        GenerationMemory.read = { scope ->
            val raw = preferences.getString(scope, null)
            if (raw == null) emptyList() else try {
                val array = JSONArray(raw)
                (0 until minOf(array.length(), 3)).map { i ->
                    val sheet = array.getJSONArray(i)
                    (0 until minOf(sheet.length(),100)).map { sheet.getString(it).take(120) }
                }
            } catch (_: Exception) { emptyList() }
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
        val data = matrix ?: return "Brak za\u0142adowanej matrycy z Sources. Nie twierd\u017a, \u017ce u\u017cyto materia\u0142\u00f3w \u017ar\u00f3d\u0142owych."
        if (contestId != "puchacz" || grade != 3) return "Brak do\u0142\u0105czonej matrycy Sources dla tego wariantu. Dodatkowe profile importowane s\u0105 osobnym kontekstem."
        val selectedStage = Regex("[123]").find(stage.orEmpty())?.value ?: "1"
        val array = data.getJSONArray("observations")
        val item = (0 until array.length()).map { array.getJSONObject(it) }.single { it.getString("stage") == selectedStage }
        // Use a topic POOL, not source question-by-question prompts or their order.
        return "Matryca ${data.getString("matrixVersion")}; zakres: Puchacz, klasa 3, etap $selectedStage, materia\u0142 z 2026. " +
            "Zweryfikowany PDF: ${item.getString("sourceSha256")}. " +
            "Pula temat\u00f3w (bez wymaganej kolejno\u015bci): ${item.getJSONArray("topicEvidence")}. " +
            data.getJSONObject("generationPolicy").getString("instruction") +
            " Liczby punkt\u00f3w s\u0105 obserwacj\u0105 historycznego arkusza, nie automatyczn\u0105 rubryk\u0105 nowych zada\u0144."
    }
}
