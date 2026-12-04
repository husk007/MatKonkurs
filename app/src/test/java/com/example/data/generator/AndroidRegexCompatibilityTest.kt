package com.example.data.generator

import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * Owner report 2026-11-11: LEON, OMJ, Olimpus and Logika failed offline on the phone with
 * PatternSyntaxException. Android's ICU regex rejects an unescaped literal "}" that the JVM
 * used by unit tests accepts, so the tests stayed green. Every literal brace must be escaped.
 */
class AndroidRegexCompatibilityTest {
    @Test fun templateTokenRegexesEscapeTheClosingBrace() {
        val root = listOf(File("src/main/java"), File("app/src/main/java")).first { it.exists() }
        val offenders = root.walkTopDown().filter { it.extension == "kt" }.flatMap { file ->
            file.readLines().mapIndexedNotNull { i, line ->
                // A '}' that closes a group/class literally (")}" or "]}") without a backslash before it.
                if (Regex("""Regex\("[^"]*[)\]]\}[^"]*"\)""").containsMatchIn(line)) "${file.name}:${i + 1}: ${line.trim()}" else null
            }
        }.toList()
        assertTrue("Unescaped '}' breaks on Android (ICU):\n" + offenders.joinToString("\n"), offenders.isEmpty())
    }

    @Test fun allTemplateEnginesRenderTokens() {
        val v = mapOf("n" to 3L)
        for (out in listOf(LeonCore.render("{n|kot|koty|kotów}", v), OMJCore.render("{n|kot|koty|kotów}", v),
                OlimpusCore.render("{n|kot|koty|kotów}", v), LogikaCore.render("{n|kot|koty|kotów}", v),
                KangurCore.render("{n|kot|koty|kotów}", v), AlfikCore.render("{n|kot|koty|kotów}", v),
                FenekCore.render("{n|kot|koty|kotów}", v)))
            assertTrue(out, out == "3 koty")
    }
}
