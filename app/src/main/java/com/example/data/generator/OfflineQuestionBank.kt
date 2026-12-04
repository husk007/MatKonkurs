package com.example.data.generator

import com.example.data.model.*
import java.util.UUID
import kotlin.random.Random

object OfflineQuestionBank {
    fun generateOfflineTest(
        contestType: ContestType, grade: Int, mode: String, submodeOrStage: String?,
        quickCount: Int = 10, difficultyLevel: DifficultyLevel = DifficultyLevel.CONTEST
    ): GeneratedTest {
        val profile = ContestRegistry.getProfile(contestType, grade, submodeOrStage).applyDifficulty(difficultyLevel)
        val desiredCount = GenerationRules.questionCount(profile, mode, quickCount)
        val rng = Random(System.nanoTime() xor (UUID.randomUUID().hashCode().toLong() shl 16))
        var rules = GenerationRules.targetRules(profile, desiredCount)
        if (mode == "open_training") rules = rules.map { it.copy(defaultType = QuestionType.OPEN_REASONING) }
        val questions = if (contestType == ContestType.PUCHACZ) {
            PuchaczQuestions.select(desiredCount, grade, profile.stageName, rng) { rules[it].pointsPerQuestion }
                .mapIndexed { i, raw -> adaptQuestionToRule(raw, rules[i], profile, rng).copy(number = i + 1) }
        } else if (contestType == ContestType.ALFIK) {
            AlfikQuestions.select(grade, rules.map { it.pointsPerQuestion }, rng, difficultyLevel)
                .mapIndexed { i, raw -> adaptQuestionToRule(raw, rules[i], profile, rng).copy(number = i + 1) }
        } else if (contestType == ContestType.KANGUR) {
            KangurQuestions.select(grade, rules.map { it.pointsPerQuestion }, rng, difficultyLevel)
                .mapIndexed { i, raw -> adaptQuestionToRule(raw, rules[i], profile, rng).copy(number = i + 1) }
        } else if (contestType == ContestType.LEON) {
            // Hardest families last, where the open 2-point tasks are.
            LeonQuestions.select(grade, desiredCount, rng, difficultyLevel).sortedBy { it.difficulty }
                .mapIndexed { i, raw -> adaptQuestionToRule(raw, rules[i], profile, rng).copy(number = i + 1) }
        } else if (contestType == ContestType.OMJ) {
            OMJQuestions.select(grade, desiredCount, profile.stageName, rng, difficultyLevel)
                .mapIndexed { i, raw -> raw.copy(number = i + 1) }
        } else if (contestType == ContestType.OLIMPUS) {
            OlimpusQuestions.select(grade, desiredCount, rng, difficultyLevel, winter = profile.scoringModel == "olimpus_winter")
                .mapIndexed { i, raw -> raw.copy(number = i + 1) }
        } else if (contestType == ContestType.LOGIKA) {
            LogikaQuestions.select(grade, desiredCount, rng).mapIndexed { i, raw -> raw.copy(number = i + 1) }
        } else if (contestType == ContestType.FENEK) {
            FenekQuestions.select(grade, desiredCount, rng).mapIndexed { i, raw -> raw.copy(number = i + 1) }
        } else generateUniqueQuestionList(contestType, grade, profile, rules, rng)
        val startPoints = GenerationRules.scaledStartPoints(profile, mode, questions.size)
        val totalMax = if (mode == "full" && questions.size == profile.totalQuestions) profile.maxPoints
            else startPoints + questions.sumOf { it.points }
        val modeLabel = when (mode) {
            "quick" -> "Szybki trening"
            "practice" -> "Prze\u0107wicz to"
            "mistake_training" -> "Trening b\u0142\u0119d\u00f3w"
            "open_training" -> "Trening otwarty"
            else -> "Pe\u0142na d\u0142ugo\u015b\u0107 treningu"
        }
        val duration = when (mode) {
            "full" -> profile.durationMinutes
            "open_training" -> (questions.size * 8).coerceAtLeast(15)
            else -> (questions.size * 3).coerceAtLeast(15)
        }
        val alfik = contestType == ContestType.ALFIK
        val kangur = contestType == ContestType.KANGUR
        val leon = contestType == ContestType.LEON
        val omj = contestType == ContestType.OMJ
        val olimpus = contestType == ContestType.OLIMPUS
        val fenek = contestType == ContestType.FENEK
        val version = when { alfik -> "${profile.profileVersion}-${AlfikCore.VERSION}-offline"
            kangur -> "${profile.profileVersion}-${KangurCore.VERSION}-offline"
            leon -> "${profile.profileVersion}-${LeonCore.VERSION}-offline"
            omj -> "${profile.profileVersion}-${OMJCore.VERSION}-offline"
            olimpus -> "${profile.profileVersion}-${OlimpusCore.VERSION}-offline"
            fenek -> "${profile.profileVersion}-offline"
            else -> "${profile.profileVersion}-offline-v2" }
        return GeneratedTest(
            testId = UUID.randomUUID().toString(), contestId = contestType.id, contestName = contestType.displayName,
            profileVersion = version, grade = grade,
            category = profile.categoryName, stage = profile.stageName, mode = mode,
            title = "[OFFLINE] ${contestType.shortName} - Klasa $grade - ${profile.stageName.orEmpty()} ($modeLabel)",
            durationMinutes = duration, scoringModel = profile.scoringModel, startPoints = startPoints,
            maxPoints = totalMax, generatedAt = System.currentTimeMillis().toString(),
            instructions = listOf(
                "Trening z lokalnego, sko\u0144czonego banku. Ten arkusz nie zosta\u0142 wygenerowany przez AI.",
                profile.description,
                if (alfik) "Alfik: matryca ${AlfikCore.VERSION}. Ca\u0142a dost\u0119pna baza arkuszy szko\u0142y podstawowej dla klasy $grade zosta\u0142a zindeksowana. Dob\u00f3r temat\u00f3w uwzgl\u0119dnia ich statystyki. Wzorce z trzech ostatnich arkuszy s\u0105 wykluczane; wyczerpanie banku zatrzymuje generowanie."
                else if (kangur) "Kangur: ${profile.categoryName}, matryca ${KangurCore.VERSION}, trzy arkusze kategorii z lat 2023-2025. Bank zawiera autorskie diagramy strukturalne dla mechanizmów wizualnych; nie kopiuje grafik z arkuszy. Konstrukcje z trzech ostatnich arkuszy s\u0105 wykluczane; po wyczerpaniu puli wybierz AI."
                else if (leon) "LEON: matryca ${LeonCore.VERSION}, jeden dostarczony arkusz Wiosna 2025 dla klasy $grade. 45 minut to ustawienie treningowe, nie informacja z PDF. Bank offline ma A-D i jedną poprawną odpowiedź; ostatnie trzy zestawy wykluczają wykorzystane konstrukcje, a wyczerpanie puli zatrzymuje generowanie."
                else if (omj) "OMJ: matryca ${OMJCore.VERSION}. Tryb ${if (profile.scoringModel == "omj_open") "otwarty" else "testowy"} korzysta z osobnego skończonego banku. Raz zaakceptowana konstrukcja nie wraca po zmianie klasy ani liczb; po wyczerpaniu banku wybierz AI. Bieżące kanoniczne materiały OMJ są samowystarczalne tekstowo; dla wybranych rodzin geometrycznych bank może dodać pomocniczy autorski schemat. Bank nie odtwarza pełnej głębi historycznych etapów."
                else if (olimpus) "Olimpus: matryca ${OlimpusCore.VERSION}, dwa dostarczone arkusze sesji jesiennej (2024 i 2025) dla klasy $grade oraz osobno przypięty bieżący profil 2026. Bank offline ma cztery decyzje A-D i obsługuje także przypadek, gdy żadna odpowiedź nie jest poprawna. Po dwóch pełnych arkuszach bez powtórek kolejny pełny zestaw może zostać jawnie odrzucony."
                else if (contestType == ContestType.PUCHACZ) "Różne mechanizmy w arkuszu; mechanizmy wizualne otrzymują autorskie diagramy strukturalne, bez kopiowania grafik źródłowych. Ostatnie trzy zestawy wpływają na wybór. To nie jest wierna kopia punktacji konkursu."
                else if (fenek) "Fenek: matryca ${FenekCore.version}, 48 autorskich konstrukcji (klasa $grade widzi tylko te z poziomu co najwyżej odpowiadającego klasie). Zadania tworzone na podstawie publicznie opisanego formatu i regulaminu, nie z PDF-ów arkuszy. Wybór preferuje konstrukcje nieużyte w poprzednim arkuszu, ale przy klasie 1 pula ma dokładnie 24 konstrukcje, więc pełny arkusz może je powtórzyć z nowymi liczbami."
                else "Lokalne \u0107wiczenia nie gwarantuj\u0105 nowych mechanizm\u00f3w mi\u0119dzy kolejnymi arkuszami."
            ), questions = questions, isDemoOffline = true
        )
    }
    private fun generateUniqueQuestionList(contestType: ContestType, grade: Int, profile: ContestProfile,
        targetRules: List<QuestionBlockRule>, rng: Random): List<Question> {
        if (targetRules.isEmpty()) return emptyList()
        val generators = getGeneratorsForContest(contestType, grade)
        require(generators.isNotEmpty())
        return collectUniqueCandidates(count = targetRules.size, maxAttempts = targetRules.size * 120 + 200,
            create = { slot, _ ->
                val rule = targetRules[slot]
                val raw = generators.random(rng)(slot + 1, rule.pointsPerQuestion, grade, rng)
                adaptQuestionToRule(raw, rule, profile, rng).copy(number = slot + 1)
            }, key = { it.prompt.lowercase().filter { c -> c.isLetterOrDigit() } })
    }
    private fun adaptQuestionToRule(raw: Question, rule: QuestionBlockRule, profile: ContestProfile, rng: Random): Question {
        val base = raw.copy(points = rule.pointsPerQuestion, difficulty = rule.difficulty)
        return when (rule.defaultType) {
            QuestionType.SINGLE_CHOICE -> normalizeChoice(base, QuestionType.SINGLE_CHOICE, profile.optionCount, rng)
            QuestionType.MULTIPLE_CHOICE -> normalizeChoice(base, QuestionType.MULTIPLE_CHOICE, profile.optionCount, rng)
            QuestionType.TRUE_FALSE_STATEMENTS -> toTrueFalseStatements(base, rng)
            QuestionType.NUMERIC, QuestionType.SHORT_TEXT -> base.copy(type = rule.defaultType.typeId,
                options = emptyList(), statements = emptyList(), correctAnswer = canonicalAnswerText(base))
            QuestionType.OPEN_REASONING -> base.copy(type = QuestionType.OPEN_REASONING.typeId,
                prompt = if (base.prompt.contains("uzasad", true)) base.prompt else base.prompt + " Zapisz tok rozumowania i odpowied\u017a.",
                options = emptyList(), statements = emptyList(), correctAnswer = canonicalAnswerText(base),
                scoringRubric = base.scoringRubric ?: "Poprawny wynik ko\u0144cowy oraz rozumowanie prowadz\u0105ce do rozwi\u0105zania.")
        }
    }
    private fun normalizeChoice(q: Question, type: QuestionType, count: Int, rng: Random): Question {
        if (q.options.isEmpty()) return q.copy(type = type.typeId)
        val ids = q.correctAnswer.split(",", ";", " ").map { it.trim().uppercase() }.filter { it.isNotBlank() }.toSet()
        val allCorrect = q.options.filter { it.id.uppercase() in ids }
        val correct = if (type == QuestionType.SINGLE_CHOICE) listOfNotNull(allCorrect.firstOrNull() ?: q.options.firstOrNull())
            else if (allCorrect.isNotEmpty()) allCorrect else listOf(q.options.first())
        val texts = correct.map { it.text }.toSet()
        val wrong = q.options.filterNot { it.text in texts }.shuffled(rng)
        val selected = (correct + wrong.take((count - correct.size).coerceAtLeast(0))).take(count).shuffled(rng)
        val reasons = q.options.associate { it.text to q.distractorReasons[it.id] }
        return q.copy(type = type.typeId,
            options = selected.mapIndexed { i, o -> QuestionOption(('A' + i).toString(), o.text) }, statements = emptyList(),
            correctAnswer = selected.mapIndexedNotNull { i, o -> if (o.text in texts) ('A' + i).toString() else null }.joinToString(","),
            distractorReasons = selected.mapIndexedNotNull { i, o -> reasons[o.text]?.takeIf { it.isNotBlank() && o.text !in texts }?.let { ('A' + i).toString() to it } }.toMap())
    }
    private fun toTrueFalseStatements(q: Question, rng: Random): Question {
        if (q.statements.size == 3 && q.correctAnswer.contains(':')) return q.copy(type = QuestionType.TRUE_FALSE_STATEMENTS.typeId, options = emptyList())
        val id = q.correctAnswer.split(",", ";", " ").firstOrNull()?.trim()?.uppercase()
        val correct = q.options.firstOrNull { it.id.uppercase() == id } ?: q.options.firstOrNull()
        val wrong = q.options.filterNot { it == correct }.shuffled(rng).take(2)
        if (correct == null || wrong.size < 2) return q.copy(type = QuestionType.TRUE_FALSE_STATEMENTS.typeId)
        val candidates = (listOf(correct.text to true) + wrong.map { it.text to false }).shuffled(rng)
        return q.copy(type = QuestionType.TRUE_FALSE_STATEMENTS.typeId,
            prompt = q.prompt + "\nOce\u0144 prawdziwo\u015b\u0107 ka\u017cdego ze stwierdze\u0144.", options = emptyList(),
            statements = candidates.mapIndexed { i, p -> QuestionStatement(('a' + i).toString(), "Poprawn\u0105 odpowiedzi\u0105 na pytanie jest: ${p.first}") },
            correctAnswer = candidates.mapIndexed { i, p -> "${'a' + i}:${if (p.second) "T" else "N"}" }.joinToString(","), distractorReasons = emptyMap())
    }
    private fun canonicalAnswerText(q: Question): String {
        val id = q.correctAnswer.split(",", ";", " ").firstOrNull()?.trim()?.uppercase()
        return q.options.firstOrNull { it.id.uppercase() == id }?.text ?: q.correctAnswer
    }
    private fun getGeneratorsForContest(c: ContestType, grade: Int): List<(Int, Int, Int, Random) -> Question> = when (c) {
        ContestType.KANGUR -> KangurQuestions.getGenerators(grade)
        ContestType.ALFIK -> AlfikQuestions.getGenerators(grade)
        ContestType.LEON -> LeonQuestions.getGenerators(grade)
        ContestType.PUCHACZ -> PuchaczQuestions.getGenerators(grade)
        ContestType.OMJ -> OMJQuestions.getGenerators(grade)
        ContestType.OLIMPUS -> OlimpusQuestions.getGenerators(grade)
        ContestType.LOGIKA -> LogikaQuestions.getGenerators(grade)
        ContestType.FENEK -> FenekQuestions.getGenerators(grade)
        ContestType.CUSTOM -> KangurQuestions.getGenerators(grade) + AlfikQuestions.getGenerators(grade) + LeonQuestions.getGenerators(grade)
    }
}
