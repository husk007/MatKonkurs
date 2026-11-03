package com.example.data.account

import java.text.Normalizer

/** Minimal Student v1 displayName, kept independent of Firebase and Room. */
internal fun validatedStudentAlias(raw: String): String {
    val trimmed = raw.trim()
    require(trimmed.length in 1..80) { "Pseudonim musi mieć od 1 do 80 znaków." }
    var i = 0
    while (i < trimmed.length) {
        val char = trimmed[i]
        require(!Character.isISOControl(char)) { "Pseudonim zawiera niedozwolone znaki." }
        if (Character.isHighSurrogate(char)) {
            require(i + 1 < trimmed.length && Character.isLowSurrogate(trimmed[i + 1])) {
                "Pseudonim zawiera niepoprawny znak Unicode."
            }
            i += 2
        } else {
            require(!Character.isLowSurrogate(char)) { "Pseudonim zawiera niepoprawny znak Unicode." }
            i++
        }
    }
    require(trimmed.none { it == '\u200B' || it == '\u202E' || it == '\u2060' }) {
        "Pseudonim zawiera niewidoczne znaki."
    }
    return Normalizer.normalize(trimmed, Normalizer.Form.NFC)
}
