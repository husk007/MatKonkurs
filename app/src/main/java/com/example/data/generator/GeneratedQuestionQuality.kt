package com.example.data.generator

import java.math.BigDecimal

/**
 * Deterministic quality gates applied after AI generation and by offline builders.
 *
 * These checks deliberately cover only rules that can be verified without guessing
 * the mathematical intent. Broader Polish-language correctness is checked by the
 * independent AI verifier.
 */
object GeneratedQuestionQuality {

    fun hasUniqueOptionTexts(optionTexts: List<String>): Boolean {
        if (optionTexts.any { it.isBlank() }) return false
        val keys = optionTexts.map(::semanticOptionKey)
        return keys.size == keys.toSet().size
    }

    fun semanticOptionKey(text: String): String {
        val compact = text
            .replace('\u00A0', ' ')
            .trim()
            .lowercase()
            .replace(Regex("""\s+"""), " ")

        val numeric = compact
            .removeSuffix(".")
            .replace(',', '.')
            .takeIf { Regex("""^[+-]?\d+(?:\.\d+)?$""").matches(it) }

        if (numeric != null) {
            return runCatching {
                "num:" + BigDecimal(numeric).stripTrailingZeros().toPlainString()
            }.getOrElse { compact }
        }

        return compact
            .trimEnd('.', ';')
            .replace(Regex("""\s+"""), " ")
    }

    fun hasObviousPolishNumeralAgreementIssue(text: String): Boolean {
        val regex = Regex("""(?iu)\b(\d+)\s+(rok|lata|lat)\b""")
        return regex.findAll(text).any { match ->
            val value = match.groupValues[1].toLongOrNull() ?: return@any false
            val actual = match.groupValues[2].lowercase()
            actual != expectedYearForm(value)
        }
    }

    private fun expectedYearForm(value: Long): String {
        if (value == 1L) return "rok"
        val mod100 = value % 100
        val mod10 = value % 10
        return if (mod10 in 2L..4L && mod100 !in 12L..14L) "lata" else "lat"
    }
}
