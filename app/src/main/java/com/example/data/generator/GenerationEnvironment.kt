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
            "quality" -> "AI nie przygotowa\u0142a jednoznacznego, poprawnego i dostatecznie nowego arkusza. Nie zast\u0105piono go bankiem lokalnym."
            "timeout" -> "Up\u0142yn\u0105\u0142 czas generowania AI. Nie zast\u0105piono arkusza bankiem lokalnym."
            else -> "Generowanie AI nie powiod\u0142o si\u0119. Sprawd\u017a Firebase AI Logic, limit, internet i App Check. Nie zast\u0105piono arkusza bankiem lokalnym."
        }
    }
    @Volatile private var matrix: JSONObject? = null
    private fun strict(scope:String)=scope.startsWith("alfik:")||scope.startsWith("kangur:")||scope.startsWith("leon:")||scope.startsWith("omj:")||scope.startsWith("olimpus:")
    fun install(context: Context) {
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
        val data = matrix ?: return "Brak za\\u0142adowanej matrycy z Sources. Nie twierd\\u017a, \\u017ce u\\u017cyto materia\\u0142\\u00f3w \\u017ar\\u00f3d\\u0142owych."
        if (contestId != "puchacz" || grade !in 1..3) return "Brak do\\u0142\\u0105czonej matrycy Sources dla tego wariantu. Dodatkowe profile importowane s\\u0105 osobnym kontekstem."
        val selectedStage = Regex("[123]").find(stage.orEmpty())?.value ?: "1"
        val visualTarget = SourceVisualPolicy.fullTarget("puchacz", grade, selectedStage)
        if (grade != 3) return "Puchacz 2026, klasa $grade, etap $selectedStage: warstwa wizualna arkusza zosta\\u0142a przejrzana oddzielnie. " +
            "Dla pe\\u0142nego treningu wymagaj co najmniej $visualTarget autorskich, strukturalnych diagram\\u00f3w, gdy mechanizm jest wizualny. " +
            "Nie kopiuj grafiki ze \\u017ar\\u00f3d\\u0142a; wszystkie dane potrzebne do rozwi\\u0105zania powt\\u00f3rz w tre\\u015bci. " +
            "Szczeg\\u00f3\\u0142owa matryca temat\\u00f3w dla tej klasy nie jest jeszcze do\\u0142\\u0105czona, wi\\u0119c nie twierd\\u017a inaczej."
        val array = data.getJSONArray("observations")
        val item = (0 until array.length()).map { row -> array.getJSONObject(row) }.single { it.getString("stage") == selectedStage }
        return "Matryca ${data.getString("matrixVersion")}; zakres: Puchacz, klasa 3, etap $selectedStage, materia\\u0142 z 2026. " +
            "Zweryfikowany PDF: ${item.getString("sourceSha256")}. " +
            "Pula temat\\u00f3w (bez wymaganej kolejno\\u015bci): ${item.getJSONArray("topicEvidence")}. " +
            "Minimalna liczba autorskich diagram\\u00f3w w pe\\u0142nym treningu: $visualTarget. " +
            data.getJSONObject("generationPolicy").getString("instruction") +
            " Liczby punkt\\u00f3w s\\u0105 obserwacj\\u0105 historycznego arkusza, nie automatyczn\\u0105 rubryk\\u0105 nowych zada\\u0144."
    }
}
