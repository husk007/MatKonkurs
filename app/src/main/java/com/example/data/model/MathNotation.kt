package com.example.data.model

/**
 * A deliberately bounded TeX-to-readable-Unicode subset shared by Android's
 * Compose views, print/export and the AI quality gate.
 *
 * This is not a full TeX interpreter. Unsupported commands are rejected for
 * newly generated AI tasks rather than showing raw control sequences to pupils.
 * Mathematical text is always treated as text; never as HTML or executable code.
 */
object MathNotation {
    private val commands = mapOf(
        "times" to "×", "cdot" to "·", "div" to "÷",
        "le" to "≤", "leq" to "≤", "leqslant" to "≤",
        "ge" to "≥", "geq" to "≥", "geqslant" to "≥",
        "ne" to "≠", "neq" to "≠", "approx" to "≈", "equiv" to "≡",
        "ldots" to "…", "cdots" to "…", "dots" to "…",
        "circ" to "°", "degree" to "°", "angle" to "∠",
        "triangle" to "△", "perp" to "⊥", "parallel" to "∥",
        "in" to "∈", "notin" to "∉", "subset" to "⊂",
        "subseteq" to "⊆", "cup" to "∪", "cap" to "∩",
        "emptyset" to "∅", "varnothing" to "∅",
        "infty" to "∞", "pm" to "±", "mp" to "∓",
        "pi" to "π", "alpha" to "α", "beta" to "β", "gamma" to "γ",
        "delta" to "δ", "Delta" to "Δ", "theta" to "θ", "lambda" to "λ",
        "left" to "", "right" to "", "quad" to " ", "qquad" to "  "
    )
    private val fraction = Regex("""\\(?:frac|dfrac|tfrac)\{([^{}]+)\}\{([^{}]+)\}""")
    private val root = Regex("""\\sqrt\{([^{}]+)\}""")
    private val plain = Regex("""\\(?:text|mathrm|operatorname)\{([^{}]*)\}""")
    private val command = Regex("""\\([A-Za-z]+)""")
    private val whitespace = Regex("""[ \t]{2,}""")

    fun display(raw: String): String {
        var value = raw
            .replace("\\(", "").replace("\\)", "")
            .replace("\\[", "").replace("\\]", "")
            .replace("$", "")
        repeat(4) {
            value = fraction.replace(value) { "(" + it.groupValues[1] + ")/(" + it.groupValues[2] + ")" }
            value = root.replace(value) { "√(" + it.groupValues[1] + ")" }
            value = plain.replace(value) { it.groupValues[1] }
        }
        value = command.replace(value) { commands[it.groupValues[1]] ?: it.value }
        return value.replace("\\{", "{").replace("\\}", "}")
            .replace("\\%", "%").replace("\\&", "&").replace("\\_", "_")
            .replace("\\,", " ").replace("\\;", " ").replace("\\:", " ")
            .replace("\\!", "").replace("\\ ", " ")
            .replace(whitespace, " ").trim()
    }

    /** Fail closed for new AI tasks with TeX macros we cannot display meaningfully. */
    fun isSupported(raw: String): Boolean = !command.containsMatchIn(display(raw))
}
