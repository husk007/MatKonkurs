package com.example.data.generator

import com.example.data.model.ContestType
import com.squareup.moshi.Moshi
import org.junit.Assert.*
import org.junit.Test
import java.io.File

/** Audit 2026-11-10 (task 3): Polish numeral–noun agreement, same lexicon as web/src/numeral-agreement-check.js. */
class NumeralAgreementTest {
    private data class Forms(val one: String?, val few: String, val many: String, val adj: Boolean)
    @Suppress("UNCHECKED_CAST")
    private val lexicon: Map<String, Any?> by lazy {
        val file = listOf(File("../shared/generation/numeral-lexicon.json"), File("shared/generation/numeral-lexicon.json")).first { it.exists() }
        Moshi.Builder().build().adapter(Map::class.java).fromJson(file.readText()) as Map<String, Any?>
    }
    @Suppress("UNCHECKED_CAST")
    private val forms: Map<String, Forms> by lazy {
        val out = mutableMapOf<String, Forms>()
        for (n in lexicon["nouns"] as List<List<String>>) { val f = Forms(n[0], n[1], n[2], false); n.forEach { out.putIfAbsent(it, f) } }
        for (a in lexicon["adjectives"] as List<List<String>>) { val f = Forms(null, a[0], a[1], true); a.forEach { out[it] = f } }
        out
    }
    @Suppress("UNCHECKED_CAST")
    private fun words(key: String) = (lexicon[key] as List<String>).joinToString("|")
    private val genitive by lazy { Regex("(?:^|\\s)(${words("genitivePrepositions")}|${words("genitiveHeads")})\\s*$", RegexOption.IGNORE_CASE) }
    private fun expected(n: Long, f: Forms): String { val a = kotlin.math.abs(n); val t = a % 100
        return if (a == 1L) f.one ?: f.few else if (a % 10 in 2..4 && t !in 12..14) f.few else f.many }
    fun errors(text: String): List<String> = Regex("(?<![\\d,.:/−-])(\\d+) ([a-ząćęłńóśźż]+)").findAll(text).mapNotNull { m ->
        val n = m.groupValues[1].toLong(); val word = m.groupValues[2]; val f = forms[word] ?: return@mapNotNull null
        val before = text.substring(maxOf(0, m.range.first - 14), m.range.first)
        val after = text.substring(m.range.last + 1)
        when {
            Regex("(?:[·×:*+]|razy)\\s*$").containsMatchIn(before) || Regex("\\d+ na\\s*$").containsMatchIn(before) -> null
            genitive.containsMatchIn(before) -> if (n != 1L && word != f.many) m.value else null
            f.adj && Regex("^\\s+([a-ząćęłńóśźż]+\\s+)?[a-ząćęłńóśźż]*ach\\b").containsMatchIn(after) -> null
            f.adj -> if (n != 1L && word != expected(n, f)) m.value else null
            else -> if (word != expected(n, f)) m.value else null
        }
    }.toList()

    @Test fun checkerFindsReportedDefects() {
        assertTrue(errors("na 4 wierszy").isNotEmpty()); assertTrue(errors("za 1 lata").isNotEmpty())
        assertTrue(errors("Średnia 24 liczb, w ciągu 3 godzin, 5 pól").isEmpty())
    }

    @Test fun offlinePapersUseCorrectNumeralAgreement() {
        val oldRead = GenerationMemory.read; val oldWrite = GenerationMemory.write
        val memory = mutableMapOf<String, List<List<String>>>()
        GenerationMemory.read = { memory[it].orEmpty() }; GenerationMemory.write = { k, v -> memory[k] = v }
        try {
            val cases = buildList {
                for (g in 1..8) add(Triple(ContestType.ALFIK, g, null)); for (g in 2..8) add(Triple(ContestType.KANGUR, g, null))
                for (g in 1..8) add(Triple(ContestType.LEON, g, null)); for (g in 4..8) { add(Triple(ContestType.OLIMPUS, g, null)); add(Triple(ContestType.OLIMPUS, g, "Sesja zimowa")) }
                for (g in 1..8) add(Triple(ContestType.LOGIKA, g, null))
                for (g in 1..4) add(Triple(ContestType.FENEK, g, null))
                for (g in 1..3) for (s in 1..3) add(Triple(ContestType.PUCHACZ, g, "Etap $s"))
                for (g in 6..8) { add(Triple(ContestType.OMJ, g, "Test OMJ")); add(Triple(ContestType.OMJ, g, "Zadania otwarte")) }
            }
            val bad = linkedMapOf<String, String>()
            for ((contest, grade, stage) in cases) repeat(10) {
                for (q in OfflineQuestionBank.generateOfflineTest(contest, grade, "full", stage).questions)
                    for (t in listOf(q.prompt, q.fullSolution)) errors(t).firstOrNull()?.let { e ->
                        bad.putIfAbsent(q.subskills.firstOrNull() ?: q.skill, "$e « ${t.take(120)} »") }
            }
            assertTrue(bad.entries.joinToString("\n") { "${it.key}: ${it.value}" }, bad.isEmpty())
        } finally { GenerationMemory.read = oldRead; GenerationMemory.write = oldWrite }
    }
}
