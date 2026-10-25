package com.example.data.generator

import com.example.data.model.Question
import java.text.Normalizer
import java.util.Locale

class GenerationQualityException(val code: String) : IllegalArgumentException(code), com.example.diagnostics.DiagnosticFailure {
    override val diagnosticCode: String get() = code
}

/** Local quality gates, not a proof of semantic originality or correctness. */
object GenerationQuality {
    fun keys(q: Question): List<String> = listOf("q:" + GenerationDiversity.fingerprint(q.prompt),
        "m:" + GenerationDiversity.shape(q.subskills.single { it.startsWith("mechanism:") }.removePrefix("mechanism:")).take(100))
    fun requireNovel(questions: List<Question>, recent: List<List<String>>) {
        val seen = recent.flatten().toMutableSet()
        val inSheet = mutableListOf<Question>()
        for (question in questions) {
            val keys = keys(question)
            if (keys.any { it in seen } || inSheet.any { GenerationDiversity.tooSimilar(it.prompt, question.prompt) })
                throw GenerationQualityException("repeated-mechanism-or-prompt")
            seen.addAll(keys)
            inSheet += question
        }
    }
    fun canonicalAnswer(type: String, text: String): String {
        val flat = Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")
            .replace('\u0142', 'l').lowercase(Locale.ROOT).trim().trimEnd('.')
        return when (type) {
            "single_choice", "multiple_choice" -> flat.split(Regex("[,;\\s]+"))
                .filter { it.isNotBlank() }.distinct().sorted().joinToString(",")
            "true_false_statements" -> flat.replace('p', 't').replace('f', 'n')
                .split(Regex("[,;]+" )).map { it.replace(" ", "").replace('=', ':') }.sorted().joinToString(",")
            else -> {
                val number = flat.replace(',', '.').toBigDecimalOrNull()
                if (number != null) number.stripTrailingZeros().toPlainString()
                else flat.replace(Regex("\\s+"), " ")
            }
        }
    }
}
