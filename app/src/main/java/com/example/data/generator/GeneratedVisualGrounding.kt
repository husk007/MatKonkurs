package com.example.data.generator

import com.example.data.model.Question
import java.text.Normalizer
import java.util.Locale
import kotlin.math.abs

/** Conservative safeguards against irrelevant diagrams and diagrams leaking solutions. */
object GeneratedVisualGrounding {
    private fun plain(s: String): String = Normalizer.normalize(s.lowercase(Locale.ROOT), Normalizer.Form.NFD)
        .replace(Regex("\\p{M}+"), "").replace('ł', 'l')

    private val boardWords = listOf("plansz", "siatk", "kratk", "pole", "pola", "polu", "pol ",
        "wiersz", "kolumn", "szachown", "kwadrat", "prostokat", "kafel")
    private val sequenceWords = listOf("powtarzaj", "rytm", "wzor", "koralik", "sznur")
    private val position = Regex("wiersz\\s*(\\d+)\\s*[,;]\\s*kolumn\\w*\\s*(\\d+)")
    private val startNumber = Regex("(?:liczbie|liczby|punkcie)\\s*(-?\\d+(?:[.,]\\d+)?)")

    fun validate(question: Question) {
        val visual = question.visual ?: return
        val prompt = plain(question.prompt)
        if (visual.title.isNullOrBlank()) throw GenerationQualityException("unlabelled-visual")
        when (visual.type) {
            "grid" -> {
                val grid = visual.grid ?: throw GenerationQualityException("missing-grid")
                if (boardWords.none { prompt.contains(it) } || sequenceWords.any { prompt.contains(it) })
                    throw GenerationQualityException("unrelated-grid")
                val movement = listOf("pionek", "krasnal", "w ktorym polu", "gdzie sie znajdzie")
                    .any { prompt.contains(it) }
                if (movement && grid.filledCells.isNotEmpty()) {
                    val start = position.find(prompt)?.let {
                        (it.groupValues[1].toInt() - 1) to (it.groupValues[2].toInt() - 1)
                    }
                    if (start == null || grid.filledCells.any { it.size != 2 || (it[0] to it[1]) != start })
                        throw GenerationQualityException("grid-reveals-destination")
                }
            }
            "number_line" -> {
                val line = visual.numberLine ?: throw GenerationQualityException("missing-number-line")
                val statedStart = startNumber.find(prompt)?.groupValues?.get(1)?.replace(',', '.')?.toDoubleOrNull()
                // All ticks are numbered by the UI/print renderer. A separate point
                // marker is mandatory only when the story states a specific start.
                if (statedStart != null && line.labeledPoints.values.none { abs(it - statedStart) < 1e-8 })
                    throw GenerationQualityException("number-line-start-mismatch")
                val answer = question.correctAnswer.replace(',', '.').toDoubleOrNull()
                if (answer != null && line.labeledPoints.values.any { abs(it - answer) < 1e-8 }) {
                    val literal = answer.toLong().takeIf { it.toDouble() == answer }?.toString() ?: answer.toString()
                    val stated = Regex("(?<!\\d)" + Regex.escape(literal) + "(?!\\d)").containsMatchIn(prompt)
                    if (!stated) throw GenerationQualityException("number-line-reveals-answer")
                }
            }
            "bar_chart", "table" -> if (sequenceWords.any { prompt.contains(it) })
                throw GenerationQualityException("chart-not-a-sequence")
            "polygon" -> if (sequenceWords.any { prompt.contains(it) })
                throw GenerationQualityException("polygon-reveals-sequence")
        }
    }
}
