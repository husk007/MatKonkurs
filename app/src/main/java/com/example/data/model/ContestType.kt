package com.example.data.model

enum class ContestType(
    val id: String,
    val displayName: String,
    val shortName: String,
    val description: String,
    val defaultMinutes: Int,
    val grades: List<Int>,
    val organizer: String,
    val officialUrl: String
) {
    KANGUR(
        id = "kangur",
        displayName = "Kangur Matematyczny",
        shortName = "Kangur",
        description = "Format inspirowany Kangurem: zadania za 3, 4 i 5 pkt, punkty startowe, kara -25% za błąd.",
        defaultMinutes = 75,
        grades = listOf(2, 3, 4, 5, 6, 7, 8),
        organizer = "Towarzystwo Upowszechniania Wiedzy i Nauk Matematycznych",
        officialUrl = "https://www.kangur-mat.pl"
    ),
    ALFIK(
        id = "alfik",
        displayName = "Alfik Matematyczny",
        shortName = "Alfik",
        description = "Format inspirowany Alfikiem: nieszablonowe myślenie, zadania za 3, 4 i 5 pkt, punkty startowe, kara -25%.",
        defaultMinutes = 75,
        grades = listOf(1, 2, 3, 4, 5, 6, 7, 8),
        organizer = "Łowcy Talentów – Jersz",
        officialUrl = "https://jersz.pl"
    ),
    LEON(
        id = "leon",
        displayName = "Ogólnopolski Konkurs LEON",
        shortName = "LEON",
        description = "Format inspirowany konkursem LEON: zadania jednokrotnego i wielokrotnego wyboru oraz otwarte.",
        defaultMinutes = 45,
        grades = listOf(1, 2, 3, 4, 5, 6, 7, 8),
        organizer = "Firma Edukacyjna LEON",
        officialUrl = "https://leon-konkursy.pl"
    ),
    PUCHACZ(
        id = "puchacz",
        displayName = "Wielka Liga Czytelników / Puchacz Piotr",
        shortName = "Puchacz Piotr",
        description = "Format inspirowany konkursem Puchacz Piotr: klasy 1-3, zadania tekstowe, logiczne, geometria, czas i pieniądze.",
        defaultMinutes = 60,
        grades = listOf(1, 2, 3),
        organizer = "Centrum Edukacji Puchacz Piotr",
        officialUrl = "https://puchaczpiotr.pl"
    ),
    OMJ(
        id = "omj",
        displayName = "Olimpiada Matematyczna Juniorów (OMJ)",
        shortName = "OMJ",
        description = "Trening olimpijski dla klas 6-8: głębokie rozumowanie, dowodzenie, własności liczb, geometria.",
        defaultMinutes = 90,
        grades = listOf(6, 7, 8),
        organizer = "Komitet Główny OMJ przy Stowarzyszeniu na rzecz Edukacji Matematycznej",
        officialUrl = "https://omj.edu.pl"
    ),
    OLIMPUS(
        id = "olimpus",
        displayName = "Olimpus – Zadań Logicznych",
        shortName = "Olimpus",
        description = "Zagadki logiczne, ciągi, dedukcja, orientacja przestrzenna, relacje i łamigłówki.",
        defaultMinutes = 55,
        grades = listOf(1, 2, 3, 4, 5, 6, 7, 8),
        organizer = "Olimpus",
        officialUrl = "https://olimpus.edu.pl"
    ),
    CUSTOM(
        id = "custom",
        displayName = "Własny profil / Inny konkurs",
        shortName = "Własny",
        description = "Dostosuj arkusz na podstawie własnych materiałów referencyjnych, tematów i parametrów.",
        defaultMinutes = 60,
        grades = (1..8).toList(),
        organizer = "Własne materiały użytkownika",
        officialUrl = ""
    );

    companion object {
        fun fromId(id: String): ContestType =
            entries.find { it.id.equals(id, ignoreCase = true) } ?: KANGUR
    }
}

enum class TestMode(val id: String, val title: String, val description: String) {
    FULL("full", "Pełny arkusz", "Zgodny z regulaminem, liczbą zadań i punktacją wybranego konkursu"),
    QUICK("quick", "Szybki trening", "Krótka seria 5-20 zadań, osobny ranking treningowy"),
    MISTAKE_TRAINING("mistake_training", "Trening błędów", "Zadania generowane na podstawie wcześniejszych pomyłek"),
    OPEN_TRAINING("open_training", "Trening zadań otwartych", "Wpisywanie pełnego toku rozumowania z oceną rubrykową AI")
}

enum class DifficultyLevel(val id: String, val label: String) {
    CONTEST("contest", "Zgodny z konkursem"),
    GENTLE("gentle", "Łagodniejszy"),
    HARD("hard", "Trudniejszy")
}
