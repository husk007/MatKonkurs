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
        description = "Format Kangura: zadania za 3, 4 i 5 pkt, punkty startowe, kara -25% za błąd. Myślenie przestrzenne i nieszablonowe.",
        defaultMinutes = 75,
        grades = listOf(2, 3, 4, 5, 6, 7, 8),
        organizer = "Towarzystwo Upowszechniania Wiedzy i Nauk Matematycznych",
        officialUrl = "https://www.kangur-mat.pl"
    ),
    ALFIK(
        id = "alfik",
        displayName = "Alfik Matematyczny",
        shortName = "Alfik",
        description = "Format Alfika: nieszablonowe myślenie, zadania za 3, 4 i 5 pkt, punkty startowe równe liczbie zadań, kara -25%.",
        defaultMinutes = 75,
        grades = listOf(1, 2, 3, 4, 5, 6, 7, 8),
        organizer = "Łowcy Talentów – Jersz",
        officialUrl = "https://jersz.pl"
    ),
    LEON(
        id = "leon",
        displayName = "Ogólnopolski Konkurs LEON",
        shortName = "LEON",
        description = "Profil treningowy LEON: zadania jednokrotnego i wielokrotnego wyboru oraz otwarte dla szkół podstawowych.",
        defaultMinutes = 45,
        grades = listOf(1, 2, 3, 4, 5, 6, 7, 8),
        organizer = "Firma Edukacyjna LEON",
        officialUrl = "https://leon-konkursy.pl"
    ),
    PUCHACZ(
        id = "puchacz",
        displayName = "Puchacz Piotr",
        shortName = "Puchacz Piotr",
        description = "Puchacz Piotr: konkurs dla klas 1-3. Zadania otwarte i półotwarte: czas, pieniądze, figury, ciągi, liczenie.",
        defaultMinutes = 60,
        grades = listOf(1, 2, 3),
        organizer = "Centrum Edukacji Puchacz Piotr",
        officialUrl = "https://puchaczpiotr.pl"
    ),
    OMJ(
        id = "omj",
        displayName = "Olimpiada Matematyczna Juniorów (OMJ)",
        shortName = "OMJ",
        description = "Trening olimpijski dla klas 6-8: test ze stwierdzeniami Prawda/Fałsz (T/N) lub olimpijskie zadania otwarte z uzasadnieniem.",
        defaultMinutes = 75,
        grades = listOf(6, 7, 8),
        organizer = "Komitet Główny OMJ przy Stowarzyszeniu na rzecz Edukacji Matematycznej",
        officialUrl = "https://omj.edu.pl"
    ),
    OLIMPUS(
        id = "olimpus",
        displayName = "Olimpus – Matematyka, sesja jesienna",
        shortName = "Olimpus",
        description = "Olimpus matematyka: klasy 4-8, 30 pytań, cztery decyzje A-D na pytanie. Żadna, jedna, kilka albo wszystkie odpowiedzi mogą być poprawne; możliwe jest też wstrzymanie się od całego pytania.",
        defaultMinutes = 80,
        grades = listOf(4, 5, 6, 7, 8),
        organizer = "Olimpus",
        officialUrl = "https://www.olimpus.edu.pl/sesja-jesienna/matematyka"
    ),
    LOGIKA(
        id = "logika",
        displayName = "Olimpus – Logika (Olimpiada Zadań Logicznych)",
        shortName = "Logika",
        description = "Olimpiada Zadań Logicznych: klasy 1-8 w trzech poziomach, 26 pytań, 45 minut. Cztery odpowiedzi A-D, z których poprawna jest jedna, dwie, trzy lub wszystkie; start 104 pkt, +1/-1 za każdą decyzję.",
        defaultMinutes = 45,
        grades = (1..8).toList(),
        organizer = "Olimpus",
        officialUrl = "https://www.olimpus.edu.pl/logika"
    ),
    FENEK(
        id = "fenek",
        displayName = "Ogólnopolski Konkurs Przedmiotowy Fenek",
        shortName = "Fenek",
        description = "Fenek: klasy 1-4, 24 zadania zamknięte A-D, 45 minut. Poprawna może być jedna, dwie, kilka, wszystkie albo żadna z czterech odpowiedzi; punkt za pytanie przyznawany tylko za wybór wyłącznie poprawnych opcji.",
        defaultMinutes = 45,
        grades = listOf(1, 2, 3, 4),
        organizer = "Ogólnopolski Konkurs Przedmiotowy Fenek",
        officialUrl = "https://fenek-konkursy.pl"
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
    FULL("full", "Pełny arkusz", "Zgodny z liczbą zadań i punktacją wybranego konkursu"),
    QUICK("quick", "Szybki trening", "Krótka seria 5-20 zadań, osobny ranking treningowy"),
    PRACTICE("practice", "Przećwicz to", "Dokładnie 3 dedykowane zadania do wybranej umiejętności"),
    MISTAKE_TRAINING("mistake_training", "Trening błędów", "Dokładnie 8 zadań generowanych na podstawie wcześniejszych pomyłek konkretnego dziecka"),
    OPEN_TRAINING("open_training", "Trening zadań otwartych", "Wpisywanie pełnego toku rozumowania; automatyczna ocena rubrykowa wymaga jeszcze domknięcia implementacji")
}

enum class DifficultyLevel(val id: String, val label: String) {
    CONTEST("contest", "Zgodny z konkursem"),
    GENTLE("gentle", "Łagodniejszy"),
    HARD("hard", "Trudniejszy")
}
