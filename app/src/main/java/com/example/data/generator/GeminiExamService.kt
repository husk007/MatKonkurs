package com.example.data.generator

import android.util.Log
import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel
import com.example.data.model.GeneratedTest
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.example.data.model.QuestionStatement
import com.example.data.model.QuestionType
import com.google.firebase.Firebase
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.GenerativeBackend
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import org.json.JSONObject
import java.net.InetAddress
import java.net.URI
import java.util.UUID
import java.util.concurrent.TimeUnit

object GeminiExamService {

    private const val TAG = "GeminiExamService"
    private const val MODEL_NAME = "gemini-3.8-flash"
    private const val MAX_REFERENCE_CHARS = 30_000
    private const val MAX_REFERENCE_ITEM_CHARS = 24_000

    private val referenceClient = OkHttpClient.Builder()
        .followRedirects(false)
        .followSslRedirects(false)
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()

    suspend fun generateExam(
        contestType: ContestType,
        grade: Int,
        mode: String,
        submodeOrStage: String?,
        quickCount: Int,
        referenceText: String?,
        referenceUrls: List<String>,
        difficultyLevel: DifficultyLevel = DifficultyLevel.CONTEST,
        onProgressUpdate: (step: Int, totalSteps: Int, message: String) -> Unit
    ): GeneratedTest = withContext(Dispatchers.IO) {
        val profile = ContestRegistry
            .getProfile(contestType, grade, submodeOrStage)
            .applyDifficulty(difficultyLevel)
        val questionCount = GenerationRules.questionCount(profile, mode, quickCount)
        var targetRules = GenerationRules.targetRules(profile, questionCount)
        if (mode == "open_training") {
            targetRules = targetRules.map { it.copy(defaultType = QuestionType.OPEN_REASONING) }
        }

        try {
            val referenceContext = buildReferenceContext(referenceText, referenceUrls)

            onProgressUpdate(1, 4, "Krok 1/4: Tworzę blueprint arkusza ${contestType.shortName} dla klasy $grade...")
            val blueprint = callFirebaseGemini(
                buildPlannerPrompt(
                    contestType = contestType,
                    grade = grade,
                    profile = profile,
                    targetRules = targetRules,
                    referenceContext = referenceContext
                )
            )

            onProgressUpdate(2, 4, "Krok 2/4: Generuję $questionCount nowych zadań według blueprintu...")
            val generatedQuestionsJson = callFirebaseGemini(
                buildGenerationPrompt(
                    contestType = contestType,
                    grade = grade,
                    profile = profile,
                    targetRules = targetRules,
                    referenceContext = referenceContext,
                    blueprint = blueprint
                )
            )
            val parsedQuestions = parseQuestionsFromJson(generatedQuestionsJson)

            onProgressUpdate(3, 4, "Krok 3/4: Niezależnie sprawdzam rozwiązania i podobieństwo...")
            val structurallyValid = validateAndDeduplicate(
                questions = parsedQuestions,
                profile = profile,
                targetRules = targetRules,
                referenceContext = referenceContext
            )
            val verifierAccepted = independentlyVerifyQuestions(structurallyValid)
            val verified = fillWithOffline(
                accepted = structurallyValid.filter { it.number in verifierAccepted },
                targetCount = questionCount,
                contestType = contestType,
                grade = grade,
                mode = mode,
                submodeOrStage = submodeOrStage,
                difficultyLevel = difficultyLevel,
                referenceContext = referenceContext
            )

            if (verified.size != questionCount) {
                throw IllegalStateException("Nie udało się zbudować pełnego, zweryfikowanego arkusza.")
            }

            onProgressUpdate(4, 4, "Krok 4/4: Arkusz gotowy!")

            val startPoints = GenerationRules.scaledStartPoints(profile, mode, verified.size)
            val totalMax = if (mode == "full" && verified.size == profile.totalQuestions) {
                profile.maxPoints
            } else {
                startPoints + verified.sumOf { it.points }
            }

            val modeLabel = when (mode) {
                "quick" -> "Szybki trening"
                "practice" -> "Przećwicz to"
                "mistake_training" -> "Trening błędów"
                "open_training" -> "Trening otwarty"
                else -> "Pełny arkusz"
            }
            val duration = when (mode) {
                "full" -> profile.durationMinutes
                "open_training" -> (verified.size * 8).coerceAtLeast(15)
                else -> (verified.size * 3).coerceAtLeast(15)
            }

            GeneratedTest(
                testId = UUID.randomUUID().toString(),
                contestId = contestType.id,
                contestName = contestType.displayName,
                profileVersion = "${profile.profileVersion}-firebase-ai",
                grade = grade,
                category = profile.categoryName,
                stage = profile.stageName,
                mode = mode,
                title = "${contestType.shortName} – Klasa $grade ($modeLabel)",
                durationMinutes = duration,
                scoringModel = profile.scoringModel,
                startPoints = startPoints,
                maxPoints = totalMax,
                generatedAt = System.currentTimeMillis().toString(),
                instructions = listOf(
                    "Oryginalny arkusz treningowy wygenerowany dla konkursu ${contestType.displayName}.",
                    profile.description,
                    "Każde zadanie przechodzi walidację formatu, kontrolę podobieństwa i niezależne sprawdzenie rozwiązania przed rozpoczęciem testu."
                ),
                questions = verified,
                isDemoOffline = false
            )
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "Firebase AI generation failed: ${e.message}", e)
            onProgressUpdate(3, 4, "Generator online nie przeszedł walidacji. Używam banku offline...")
            OfflineQuestionBank.generateOfflineTest(
                contestType = contestType,
                grade = grade,
                mode = mode,
                submodeOrStage = submodeOrStage,
                quickCount = quickCount,
                difficultyLevel = difficultyLevel
            )
        }
    }

    private fun buildPlannerPrompt(
        contestType: ContestType,
        grade: Int,
        profile: ContestProfile,
        targetRules: List<QuestionBlockRule>,
        referenceContext: String
    ): String {
        val rules = targetRules.mapIndexed { index, rule ->
            "${index + 1}. type=${rule.defaultType.typeId}, points=${rule.pointsPerQuestion}, difficulty=${rule.difficulty}"
        }.joinToString("\n")

        return """
Jesteś projektantem arkusza treningowego do konkursu ${contestType.displayName} (${contestType.shortName}), klasa $grade.
Najpierw przygotuj WYŁĄCZNIE blueprint. Nie pisz jeszcze gotowych zadań, odpowiedzi ani rozwiązań.

Profil konkursu:
${profile.description}

Wymagany układ:
$rules

Zaplanuj dla każdego numeru inną ideę matematyczną, inną mechanikę rozumowania i inną fabułę.
Plan ma naśladować rodzaj rozumowania oraz poziom konkursu, ale nie może kopiować zdań, danych liczbowych ani konstrukcji konkretnego zadania referencyjnego.
Nie planuj dwóch zadań będących tym samym schematem po zmianie liczb.

${referenceSection(referenceContext)}

Zwróć wyłącznie JSON:
{
  "plan": [
    {
      "number": 1,
      "concept": "idea matematyczna",
      "skill": "umiejętność",
      "mechanism": "co uczeń musi zauważyć lub wywnioskować",
      "story": "krótki pomysł na inną fabułę",
      "avoid": "co odróżnia to zadanie od pozostałych"
    }
  ]
}
        """.trimIndent()
    }

    private fun buildGenerationPrompt(
        contestType: ContestType,
        grade: Int,
        profile: ContestProfile,
        targetRules: List<QuestionBlockRule>,
        referenceContext: String,
        blueprint: String
    ): String {
        val plan = targetRules.mapIndexed { index, rule ->
            "${index + 1}. type=${rule.defaultType.typeId}, points=${rule.pointsPerQuestion}, difficulty=${rule.difficulty}"
        }.joinToString("\n")

        return """
Jesteś ekspertem układającym oryginalne zadania treningowe do polskich konkursów matematycznych dla szkoły podstawowej.
Konkurs docelowy: ${contestType.displayName} (${contestType.shortName}).
Klasa: $grade.
Opis profilu: ${profile.description}

BLUEPRINT Z POPRZEDNIEGO, ODDZIELNEGO ETAPU:
$blueprint

PLAN TECHNICZNY ARKUSZA — zachowaj dokładnie kolejność, typ, punkty i trudność każdego numeru:
$plan

ZASADY:
1. Zwróć dokładnie ${targetRules.size} zadań i żadnego więcej.
2. Każde zadanie ma badać inną ideę lub mechanikę; nie twórz klonów przez zmianę samych liczb.
3. Język ma być naturalny, jednoznaczny i odpowiedni dla klasy $grade.
4. Do każdego zadania podaj pełne, matematycznie sprawdzalne rozwiązanie. Nie ujawniaj rozwiązania w treści pytania.
5. Dla single_choice podaj dokładnie ${profile.optionCount} opcji i dokładnie jedną poprawną; correctAnswer to jedna litera.
6. Dla multiple_choice podaj dokładnie ${profile.optionCount} opcji; poprawna może być jedna lub więcej; correctAnswer ma postać np. "A,C".
7. Dla true_false_statements podaj dokładnie trzy niezależne stwierdzenia a, b, c w polu statements; correctAnswer ma format "a:T,b:N,c:T". Nie używaj pola options.
8. Dla numeric i short_text nie używaj options; correctAnswer ma zawierać kanoniczny wynik.
9. Dla open_reasoning nie używaj options; wymagaj toku rozumowania, podaj correctAnswer jako wynik końcowy oraz scoringRubric.
10. distractorReasons podawaj tylko dla pytań z options.
11. Materiał referencyjny służy jedynie do kalibracji stylu i poziomu. Nie kopiuj jego treści, nazw własnych, ciągów liczb ani charakterystycznych sformułowań.
12. Dla pytań z options każda odpowiedź musi mieć inną wartość i inne znaczenie. Nie wolno powtarzać tej samej odpowiedzi pod dwiema literami ani podawać równoważnych zapisów tej samej wartości, np. "2" i "2,0".
13. Pisz zadania od razu po polsku, a nie przez dosłowne tłumaczenie. Przed zwróceniem JSON wykonaj korektę gramatyczną: zgodność rodzaju, liczby i przypadku oraz poprawną odmianę po liczebnikach. Przykłady: "Ola miała", "Krzyś miał", "1 rok", "2 lata", "3 lata", "4 lata", "5 lat", "12 lat", "22 lata".

${referenceSection(referenceContext)}

ZWRÓĆ WYŁĄCZNIE CZYSTY JSON:
{
  "questions": [
    {
      "number": 1,
      "type": "single_choice|multiple_choice|true_false_statements|numeric|short_text|open_reasoning",
      "prompt": "Treść zadania",
      "options": [{"id":"A","text":"..."}],
      "statements": [{"id":"a","text":"..."}],
      "correctAnswer": "A lub A,C lub a:T,b:N,c:T lub wynik",
      "points": 1,
      "difficulty": 1,
      "skill": "konkretna umiejętność",
      "fullSolution": "Rozwiązanie krok po kroku",
      "scoringRubric": "Kryteria dla zadania otwartego albo pusty tekst",
      "distractorReasons": {"B":"Dlaczego ta odpowiedź jest kusząca, ale błędna"}
    }
  ]
}
        """.trimIndent()
    }

    private fun referenceSection(referenceContext: String): String {
        if (referenceContext.isBlank()) return "Brak dodatkowego materiału referencyjnego użytkownika."
        return """
MATERIAŁ REFERENCYJNY UŻYTKOWNIKA:
$referenceContext
        """.trimIndent()
    }

    private fun buildReferenceContext(referenceText: String?, referenceUrls: List<String>): String {
        val parts = mutableListOf<String>()
        if (!referenceText.isNullOrBlank()) {
            parts += "Wskazówki użytkownika:\n${referenceText.trim().take(MAX_REFERENCE_ITEM_CHARS)}"
        }

        referenceUrls
            .asSequence()
            .map { it.trim() }
            .filter { it.startsWith("https://", ignoreCase = true) }
            .distinct()
            .take(3)
            .forEach { url ->
                parts += "Adres źródłowy: $url"
                fetchPublicTextReference(url)?.let { text ->
                    parts += "Treść odczytana ze źródła:\n$text"
                }
            }

        return parts.joinToString("\n\n").take(MAX_REFERENCE_CHARS)
    }

    private fun fetchPublicTextReference(url: String): String? {
        val uri = runCatching { URI(url) }.getOrNull() ?: return null
        if (!uri.scheme.equals("https", ignoreCase = true)) return null
        val host = uri.host?.lowercase() ?: return null
        if (isPrivateHost(host)) return null

        val request = Request.Builder()
            .url(url)
            .header("User-Agent", "MatKonkurs/1.0")
            .get()
            .build()

        return runCatching {
            referenceClient.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@use null
                val contentType = response.header("Content-Type").orEmpty().lowercase()
                if (!contentType.startsWith("text/") && !contentType.contains("html")) {
                    return@use null
                }
                val body = response.body?.string()?.take(MAX_REFERENCE_CHARS) ?: return@use null
                body
                    .replace(Regex("(?is)<script.*?</script>"), " ")
                    .replace(Regex("(?is)<style.*?</style>"), " ")
                    .replace(Regex("(?s)<[^>]+>"), " ")
                    .replace("&nbsp;", " ")
                    .replace("&amp;", "&")
                    .replace("&quot;", "\"")
                    .replace("&#39;", "'")
                    .replace(Regex("\\s+"), " ")
                    .trim()
                    .take(MAX_REFERENCE_ITEM_CHARS)
            }
        }.getOrNull()
    }

    private fun isPrivateHost(host: String): Boolean {
        if (host == "localhost" || host == "::1" || host.endsWith(".local")) return true

        val octets = host.split(".").mapNotNull { it.toIntOrNull() }
        if (octets.size == 4 && octets.all { it in 0..255 }) {
            if (octets[0] == 10) return true
            if (octets[0] == 127) return true
            if (octets[0] == 169 && octets[1] == 254) return true
            if (octets[0] == 192 && octets[1] == 168) return true
            if (octets[0] == 172 && octets[1] in 16..31) return true
        }

        val addresses = runCatching { InetAddress.getAllByName(host).toList() }
            .getOrElse { return true }

        return addresses.any { address ->
            val raw = address.address
            val isUniqueLocalIpv6 = raw.size == 16 && ((raw[0].toInt() and 0xFE) == 0xFC)
            address.isAnyLocalAddress ||
                address.isLoopbackAddress ||
                address.isLinkLocalAddress ||
                address.isSiteLocalAddress ||
                address.isMulticastAddress ||
                isUniqueLocalIpv6
        }
    }


    private suspend fun callFirebaseGemini(prompt: String): String {
        val model = Firebase.ai(backend = GenerativeBackend.googleAI())
            .generativeModel(MODEL_NAME)
        val response = model.generateContent(prompt)
        return response.text
            ?.trim()
            ?.takeIf { it.isNotBlank() }
            ?: throw IllegalStateException("Firebase AI returned an empty response.")
    }

    private fun validateAndDeduplicate(
        questions: List<Question>,
        profile: ContestProfile,
        targetRules: List<QuestionBlockRule>,
        referenceContext: String
    ): List<Question> {
        val accepted = mutableListOf<Question>()
        val usedSlots = mutableSetOf<Int>()
        val seenSignatures = mutableSetOf<String>()

        questions.forEachIndexed { index, question ->
            val slot = (question.number - 1)
                .takeIf { it in targetRules.indices }
                ?: index.takeIf { it in targetRules.indices }
                ?: return@forEachIndexed

            if (slot in usedSlots) return@forEachIndexed

            val normalized = normalizeGeneratedQuestion(
                question = question,
                expectedRule = targetRules[slot],
                profile = profile
            ) ?: return@forEachIndexed

            usedSlots += slot
            val signature = promptSignature(normalized.prompt)
            if (signature.isBlank() || !seenSignatures.add(signature)) return@forEachIndexed
            if (isTooSimilarToReference(normalized.prompt, referenceContext)) return@forEachIndexed

            accepted += normalized.copy(number = slot + 1)
        }

        return accepted.sortedBy { it.number }
    }

    private suspend fun independentlyVerifyQuestions(questions: List<Question>): Set<Int> {
        if (questions.isEmpty()) return emptySet()

        val payload = JSONArray()
        questions.forEach { question ->
            payload.put(JSONObject().apply {
                put("number", question.number)
                put("type", question.type)
                put("prompt", question.prompt.take(2_000))
                put("correctAnswer", question.correctAnswer.take(500))
                put("fullSolution", question.fullSolution.take(3_000))
                put("options", JSONArray().apply {
                    question.options.forEach { option ->
                        put(JSONObject().apply {
                            put("id", option.id)
                            put("text", option.text.take(750))
                        })
                    }
                })
                put("statements", JSONArray().apply {
                    question.statements.forEach { statement ->
                        put(JSONObject().apply {
                            put("id", statement.id)
                            put("text", statement.text.take(1_000))
                        })
                    }
                })
            })
        }

        val verifierPrompt = """
Jesteś niezależnym weryfikatorem zadań matematycznych. Nie ufaj podanemu kluczowi ani rozwiązaniu: każde zadanie przelicz samodzielnie.

Dla każdego zadania sprawdź:
- czy treść jest jednoznaczna i kompletna,
- czy podana odpowiedź jest matematycznie poprawna,
- czy rozwiązanie faktycznie prowadzi do tej odpowiedzi,
- czy dla pytań wyboru istnieje właściwa liczba poprawnych odpowiedzi,
- czy wszystkie opcje odpowiedzi są semantycznie różne; odrzuć zadanie, jeśli dwie opcje mają tę samą wartość nawet przy innym zapisie (np. 2 i 2,0),
- czy język polski jest naturalny i gramatycznie poprawny, w tym zgodność rodzaju, liczby i przypadku oraz odmiana po liczebnikach (np. 1 rok, 2-4 lata, 5 lat),
- czy zadanie nie ujawnia odpowiedzi w treści.

Zwróć wyłącznie JSON:
{
  "accepted": [1, 2],
  "rejected": [{"number": 3, "reason": "krótki powód"}]
}

ZADANIA DO WERYFIKACJI:
""".trimIndent() + "\n" + payload.toString()

        val raw = callFirebaseGemini(verifierPrompt)
        val root = JSONObject(cleanJsonPayload(raw))
        val acceptedArray = root.optJSONArray("accepted")
            ?: throw IllegalStateException("Verifier response does not contain accepted[]")

        val available = questions.map { it.number }.toSet()
        return buildSet {
            for (i in 0 until acceptedArray.length()) {
                val number = acceptedArray.optInt(i, -1)
                if (number in available) add(number)
            }
        }
    }

    private fun fillWithOffline(
        accepted: List<Question>,
        targetCount: Int,
        contestType: ContestType,
        grade: Int,
        mode: String,
        submodeOrStage: String?,
        difficultyLevel: DifficultyLevel,
        referenceContext: String
    ): List<Question> {
        val acceptedByNumber = accepted.associateBy { it.number }
        val fallbackSets = List(3) {
            OfflineQuestionBank.generateOfflineTest(
                contestType = contestType,
                grade = grade,
                mode = mode,
                submodeOrStage = submodeOrStage,
                quickCount = targetCount,
                difficultyLevel = difficultyLevel
            ).questions
        }

        val result = mutableListOf<Question>()
        val seenSignatures = mutableSetOf<String>()

        for (slot in 1..targetCount) {
            val online = acceptedByNumber[slot]
                ?.takeUnless { isTooSimilarToReference(it.prompt, referenceContext) }

            val candidates = buildList {
                if (online != null) add(online)
                fallbackSets.forEach { set ->
                    set.getOrNull(slot - 1)?.let(::add)
                }
            }

            val chosen = candidates.firstOrNull { candidate ->
                val signature = promptSignature(candidate.prompt)
                signature.isNotBlank() && signature !in seenSignatures
            } ?: return result

            seenSignatures += promptSignature(chosen.prompt)
            result += chosen.copy(number = slot)
        }

        return result
    }

    private fun normalizeGeneratedQuestion(
        question: Question,
        expectedRule: QuestionBlockRule,
        profile: ContestProfile
    ): Question? {
        val expectedType = expectedRule.defaultType
        if (QuestionType.fromId(question.type) != expectedType) return null
        if (question.prompt.isBlank() || question.correctAnswer.isBlank() || question.fullSolution.isBlank()) {
            return null
        }

        val languageTexts = buildList {
            add(question.prompt)
            add(question.fullSolution)
            addAll(question.options.map { it.text })
            addAll(question.statements.map { it.text })
        }
        if (languageTexts.any(GeneratedQuestionQuality::hasObviousPolishNumeralAgreementIssue)) {
            return null
        }

        when (expectedType) {
            QuestionType.SINGLE_CHOICE -> {
                val expectedIds = (0 until profile.optionCount)
                    .map { ('A' + it).toString() }
                    .toSet()
                val optionIds = question.options.map { it.id.uppercase() }.toSet()
                if (question.options.size != profile.optionCount || optionIds != expectedIds) return null
                if (!GeneratedQuestionQuality.hasUniqueOptionTexts(question.options.map { it.text })) return null

                val expected = question.correctAnswer.trim().uppercase()
                if (!Regex("^[A-E]$").matches(expected) || expected !in optionIds) return null
            }

            QuestionType.MULTIPLE_CHOICE -> {
                val expectedIds = (0 until profile.optionCount)
                    .map { ('A' + it).toString() }
                    .toSet()
                val optionIds = question.options.map { it.id.uppercase() }.toSet()
                if (question.options.size != profile.optionCount || optionIds != expectedIds) return null
                if (!GeneratedQuestionQuality.hasUniqueOptionTexts(question.options.map { it.text })) return null

                val answerIds = extractAnswerLetters(question.correctAnswer)
                if (answerIds.isEmpty() || !optionIds.containsAll(answerIds)) return null
            }

            QuestionType.TRUE_FALSE_STATEMENTS -> {
                if (question.statements.size != 3 || question.statements.any { it.text.isBlank() }) return null
                val ids = question.statements.map { it.id.lowercase() }.toSet()
                if (ids != setOf("a", "b", "c")) return null

                val pairs = question.correctAnswer
                    .split(",", ";")
                    .mapNotNull { part ->
                        val pieces = part.split(":", "=", limit = 2)
                        if (pieces.size != 2) null
                        else pieces[0].trim().lowercase() to pieces[1].trim().uppercase()
                    }
                    .toMap()
                if (pairs.keys != setOf("a", "b", "c")) return null
                if (pairs.values.any { it !in setOf("T", "N", "P", "F") }) return null
            }

            QuestionType.NUMERIC,
            QuestionType.SHORT_TEXT -> {
                if (question.options.isNotEmpty() || question.statements.isNotEmpty()) return null
            }

            QuestionType.OPEN_REASONING -> {
                if (question.options.isNotEmpty() || question.statements.isNotEmpty()) return null
                if (question.scoringRubric.isNullOrBlank()) return null
            }
        }

        return question.copy(
            type = expectedType.typeId,
            points = expectedRule.pointsPerQuestion,
            difficulty = expectedRule.difficulty
        )
    }

    private fun extractAnswerLetters(input: String): Set<String> =
        Regex("""(?i)\b[A-E]\b""")
            .findAll(input)
            .map { it.value.uppercase() }
            .toSet()

    private fun extractSingleAnswerLetter(input: String): String? =
        Regex("""(?i)\b[A-E]\b""")
            .find(input)
            ?.value
            ?.uppercase()

    private fun promptSignature(prompt: String): String =
        prompt.lowercase()
            .filter { it.isLetterOrDigit() }

    private fun isTooSimilarToReference(prompt: String, referenceContext: String): Boolean {
        if (referenceContext.isBlank()) return false

        fun tokens(text: String): Set<String> =
            text.lowercase()
                .split(Regex("""[^\p{L}\p{N}]+"""))
                .asSequence()
                .filter { it.length >= 4 }
                .toSet()

        val promptTokens = tokens(prompt)
        if (promptTokens.size < 6) return false

        val referenceTokens = tokens(referenceContext)
        if (referenceTokens.isEmpty()) return false

        val overlap = promptTokens.count { it in referenceTokens }.toDouble() / promptTokens.size.toDouble()
        return overlap >= 0.85
    }

    private fun cleanJsonPayload(raw: String): String {
        val trimmed = raw.trim()
            .removePrefix("```json")
            .removePrefix("```")
            .removeSuffix("```")
            .trim()

        val start = trimmed.indexOf('{')
        val end = trimmed.lastIndexOf('}')
        if (start < 0 || end <= start) {
            throw IllegalArgumentException("AI response is not a JSON object")
        }
        return trimmed.substring(start, end + 1)
    }

    private fun parseQuestionsFromJson(rawJson: String): List<Question> {
        val root = JSONObject(cleanJsonPayload(rawJson))
        val questionsArray = root.optJSONArray("questions") ?: return emptyList()
        val list = mutableListOf<Question>()

        for (i in 0 until questionsArray.length()) {
            val qObj = questionsArray.getJSONObject(i)
            val number = qObj.optInt("number", i + 1)
            val rawType = qObj.optString("type", "").trim()
            val type = QuestionType.entries.find { it.typeId.equals(rawType, ignoreCase = true) }
                ?: continue
            val prompt = qObj.optString("prompt", "")
            val points = qObj.optInt("points", 1)
            val difficulty = qObj.optInt("difficulty", 2)
            val skill = qObj.optString("skill", "Rozumowanie matematyczne")
            var correctAnswer = qObj.optString("correctAnswer", "").trim()
            val fullSolution = qObj.optString("fullSolution", "Brak szczegółowego rozwiązania.")
            val scoringRubric = qObj.optString("scoringRubric", "").ifBlank { null }

            val options = mutableListOf<QuestionOption>()
            qObj.optJSONArray("options")?.let { arr ->
                for (j in 0 until arr.length()) {
                    val item = arr.opt(j)
                    if (item is JSONObject) {
                        options += QuestionOption(
                            id = item.optString("id", ('A' + j).toString()).trim().uppercase(),
                            text = item.optString("text", "")
                        )
                    } else if (item is String) {
                        options += QuestionOption(('A' + j).toString(), item)
                    }
                }
            }

            val statements = mutableListOf<QuestionStatement>()
            qObj.optJSONArray("statements")?.let { arr ->
                for (j in 0 until arr.length()) {
                    val item = arr.optJSONObject(j) ?: continue
                    statements += QuestionStatement(
                        id = item.optString("id", ('a' + j).toString()).trim().lowercase(),
                        text = item.optString("text", "")
                    )
                }
            }

            correctAnswer = when (type) {
                QuestionType.SINGLE_CHOICE ->
                    extractSingleAnswerLetter(correctAnswer) ?: correctAnswer

                QuestionType.MULTIPLE_CHOICE ->
                    extractAnswerLetters(correctAnswer).sorted().joinToString(",")

                else -> correctAnswer
            }

            val distractorReasons = mutableMapOf<String, String>()
            qObj.optJSONObject("distractorReasons")?.let { distObj ->
                val keys = distObj.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    distractorReasons[key.uppercase()] = distObj.optString(key)
                }
            }

            list += Question(
                id = UUID.randomUUID().toString(),
                number = number,
                type = type.typeId,
                prompt = prompt,
                options = options,
                statements = statements,
                points = points,
                difficulty = difficulty,
                skill = skill,
                correctAnswer = correctAnswer,
                fullSolution = fullSolution,
                distractorReasons = distractorReasons,
                scoringRubric = scoringRubric
            )
        }

        return list
    }
}
