package com.example.data.generator

import android.util.Log
import com.example.BuildConfig
import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel
import com.example.data.model.GeneratedTest
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.example.data.model.QuestionStatement
import com.example.data.model.QuestionType
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.net.URI
import java.util.UUID
import java.util.concurrent.TimeUnit

object GeminiExamService {

    private const val TAG = "GeminiExamService"
    private const val BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/"
    private const val MODEL_NAME = "gemini-2.5-flash"

    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    private val referenceClient = client.newBuilder()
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

        val apiKey = try {
            BuildConfig.GEMINI_API_KEY
        } catch (_: Throwable) {
            ""
        }

        if (apiKey.isBlank() || apiKey == "MY_GEMINI_API_KEY") {
            Log.w(TAG, "Gemini API key is not configured, using the local contest-specific generator.")
            onProgressUpdate(1, 4, "Przygotowuję profil ${contestType.displayName}...")
            kotlinx.coroutines.delay(300)
            onProgressUpdate(2, 4, "Układam $questionCount zadań zgodnych z formatem konkursu...")
            kotlinx.coroutines.delay(400)
            onProgressUpdate(3, 4, "Sprawdzam format odpowiedzi, punktację i brak powtórzeń...")
            kotlinx.coroutines.delay(300)
            onProgressUpdate(4, 4, "Arkusz gotowy!")
            return@withContext OfflineQuestionBank.generateOfflineTest(
                contestType = contestType,
                grade = grade,
                mode = mode,
                submodeOrStage = submodeOrStage,
                quickCount = quickCount,
                difficultyLevel = difficultyLevel
            )
        }

        try {
            onProgressUpdate(1, 4, "Krok 1/4: Analizuję profil ${contestType.shortName} dla klasy $grade...")
            val referenceContext = buildReferenceContext(referenceText, referenceUrls)
            val blueprintPrompt = buildBlueprintPrompt(
                contestType = contestType,
                grade = grade,
                profile = profile,
                targetRules = targetRules,
                referenceContext = referenceContext
            )

            onProgressUpdate(2, 4, "Krok 2/4: Generuję $questionCount zadań w formacie ${contestType.shortName}...")
            val generatedQuestionsJson = callGeminiJson(apiKey, blueprintPrompt)
            val parsedQuestions = parseQuestionsFromJson(generatedQuestionsJson)

            onProgressUpdate(3, 4, "Krok 3/4: Waliduję typy pytań, klucz i unikalność...")
            val verified = verifyAndDeduplicate(
                questions = parsedQuestions,
                profile = profile,
                targetRules = targetRules,
                targetCount = questionCount,
                contestType = contestType,
                grade = grade,
                mode = mode,
                submodeOrStage = submodeOrStage,
                difficultyLevel = difficultyLevel
            )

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
                profileVersion = "${profile.profileVersion}-gemini",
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
                    "Format odpowiedzi, liczba zadań i krzywa trudności są walidowane przed rozpoczęciem testu."
                ),
                questions = verified,
                isDemoOffline = false
            )
        } catch (e: Exception) {
            Log.e(TAG, "Failed to generate exam via Gemini: ${e.message}", e)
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

    private fun buildBlueprintPrompt(
        contestType: ContestType,
        grade: Int,
        profile: ContestProfile,
        targetRules: List<QuestionBlockRule>,
        referenceContext: String
    ): String {
        val plan = targetRules.mapIndexed { index, rule ->
            "${index + 1}. type=${rule.defaultType.typeId}, points=${rule.pointsPerQuestion}, difficulty=${rule.difficulty}"
        }.joinToString("\n")

        val referenceSection = if (referenceContext.isBlank()) {
            ""
        } else {
            """
MATERIAŁ REFERENCYJNY UŻYTKOWNIKA:
$referenceContext
Użyj go wyłącznie do rozpoznania tematyki, poziomu i stylu. Nie kopiuj treści zadań.
""".trimIndent()
        }

        return """
Jesteś ekspertem układającym oryginalne zadania treningowe do polskich konkursów matematycznych dla szkoły podstawowej.
Konkurs docelowy: ${contestType.displayName} (${contestType.shortName}).
Klasa: $grade.
Opis profilu: ${profile.description}

PLAN ARKUSZA — zachowaj dokładnie kolejność, typ, punkty i trudność każdego numeru:
$plan

ZASADY:
1. Zwróć dokładnie ${targetRules.size} zadań i żadnego więcej.
2. Każde zadanie ma badać inny problem lub inną ideę; nie twórz prostych klonów przez zmianę samych liczb.
3. Język ma być naturalny, jednoznaczny i odpowiedni dla klasy $grade.
4. Do każdego zadania podaj pełne rozwiązanie. Nie ujawniaj rozwiązania w treści pytania.
5. Dla single_choice podaj dokładnie ${profile.optionCount} opcji i dokładnie jedną poprawną; correctAnswer to jedna litera.
6. Dla multiple_choice podaj dokładnie ${profile.optionCount} opcji; poprawna może być jedna lub więcej; correctAnswer ma postać np. "A,C".
7. Dla true_false_statements podaj dokładnie trzy niezależne stwierdzenia a, b, c w polu statements; correctAnswer ma format "a:T,b:N,c:T". Nie używaj pola options.
8. Dla numeric i short_text nie używaj options; correctAnswer ma zawierać kanoniczny wynik.
9. Dla open_reasoning nie używaj options; wymagaj toku rozumowania, podaj correctAnswer jako wynik końcowy oraz scoringRubric.
10. distractorReasons podawaj tylko dla pytań z options.
$referenceSection

ZWRÓĆ WYŁĄCZNIE CZYSTY JSON, bez znaczników Markdown:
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

    private fun buildReferenceContext(referenceText: String?, referenceUrls: List<String>): String {
        val parts = mutableListOf<String>()
        if (!referenceText.isNullOrBlank()) {
            parts += "Wskazówki użytkownika:\n${referenceText.trim().take(12_000)}"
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

        return parts.joinToString("\n\n").take(30_000)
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
                val body = response.body?.string()?.take(40_000) ?: return@use null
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
                    .take(12_000)
            }
        }.getOrNull()
    }

    private fun isPrivateHost(host: String): Boolean {
        if (host == "localhost" || host == "::1" || host.endsWith(".local")) return true
        val octets = host.split(".").mapNotNull { it.toIntOrNull() }
        if (octets.size != 4 || octets.any { it !in 0..255 }) return false
        return when {
            octets[0] == 10 -> true
            octets[0] == 127 -> true
            octets[0] == 169 && octets[1] == 254 -> true
            octets[0] == 192 && octets[1] == 168 -> true
            octets[0] == 172 && octets[1] in 16..31 -> true
            else -> false
        }
    }

    private fun verifyAndDeduplicate(
        questions: List<Question>,
        profile: ContestProfile,
        targetRules: List<QuestionBlockRule>,
        targetCount: Int,
        contestType: ContestType,
        grade: Int,
        mode: String,
        submodeOrStage: String?,
        difficultyLevel: DifficultyLevel
    ): List<Question> {
        val unique = mutableListOf<Question>()
        val seenSignatures = mutableSetOf<String>()

        for (q in questions) {
            if (unique.size >= targetCount) break
            val expectedRule = targetRules.getOrNull(unique.size) ?: break
            val normalized = normalizeGeneratedQuestion(q, expectedRule, profile) ?: continue
            val signature = normalized.prompt
                .lowercase()
                .filter { it.isLetterOrDigit() }
            if (signature.isNotBlank() && seenSignatures.add(signature)) {
                unique += normalized
            }
        }

        if (unique.size < targetCount) {
            val fallback = OfflineQuestionBank.generateOfflineTest(
                contestType = contestType,
                grade = grade,
                mode = mode,
                submodeOrStage = submodeOrStage,
                quickCount = targetCount,
                difficultyLevel = difficultyLevel
            ).questions

            for (fq in fallback) {
                if (unique.size >= targetCount) break
                val signature = fq.prompt.lowercase().filter { it.isLetterOrDigit() }
                if (seenSignatures.add(signature)) {
                    unique += fq
                }
            }
        }

        return unique.take(targetCount).mapIndexed { index, q ->
            q.copy(number = index + 1)
        }
    }

    private fun normalizeGeneratedQuestion(
        question: Question,
        expectedRule: QuestionBlockRule,
        profile: ContestProfile
    ): Question? {
        val expectedType = expectedRule.defaultType
        if (QuestionType.fromId(question.type) != expectedType) return null
        if (question.prompt.isBlank() || question.correctAnswer.isBlank()) return null

        when (expectedType) {
            QuestionType.SINGLE_CHOICE -> {
                if (question.options.size != profile.optionCount) return null
                val expected = question.correctAnswer.trim().uppercase()
                if (!Regex("^[A-E]$").matches(expected)) return null
                if (question.options.none { it.id.equals(expected, ignoreCase = true) }) return null
            }

            QuestionType.MULTIPLE_CHOICE -> {
                if (question.options.size != profile.optionCount) return null
                val answerIds = extractAnswerLetters(question.correctAnswer)
                val optionIds = question.options.map { it.id.uppercase() }.toSet()
                if (answerIds.isEmpty() || !optionIds.containsAll(answerIds)) return null
            }

            QuestionType.TRUE_FALSE_STATEMENTS -> {
                if (question.statements.size != 3) return null
                val ids = question.statements.map { it.id.lowercase() }.toSet()
                if (ids != setOf("a", "b", "c")) return null
                val answerKeys = question.correctAnswer
                    .split(",", ";")
                    .mapNotNull { part ->
                        part.substringBefore(":", "")
                            .trim()
                            .lowercase()
                            .takeIf { it.isNotBlank() }
                    }
                    .toSet()
                if (answerKeys != setOf("a", "b", "c")) return null
            }

            QuestionType.NUMERIC,
            QuestionType.SHORT_TEXT,
            QuestionType.OPEN_REASONING -> {
                if (question.options.isNotEmpty()) return null
            }
        }

        return question.copy(
            type = expectedType.typeId,
            points = expectedRule.pointsPerQuestion,
            difficulty = expectedRule.difficulty
        )
    }

    private fun extractAnswerLetters(input: String): Set<String> =
        Regex("[A-Ea-e]")
            .findAll(input)
            .map { it.value.uppercase() }
            .toSet()

    private suspend fun callGeminiJson(apiKey: String, prompt: String): String = withContext(Dispatchers.IO) {
        val url = "$BASE_URL$MODEL_NAME:generateContent?key=$apiKey"

        val jsonRequest = JSONObject().apply {
            put("contents", JSONArray().apply {
                put(JSONObject().apply {
                    put("parts", JSONArray().apply {
                        put(JSONObject().apply { put("text", prompt) })
                    })
                })
            })
            put("generationConfig", JSONObject().apply {
                put("responseMimeType", "application/json")
                put("temperature", 0.7)
            })
        }

        val request = Request.Builder()
            .url(url)
            .post(jsonRequest.toString().toRequestBody("application/json".toMediaType()))
            .build()

        client.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                val errorBody = response.body?.string() ?: ""
                throw IllegalStateException("Gemini API error ${response.code}: $errorBody")
            }
            val bodyString = response.body?.string() ?: ""
            val root = JSONObject(bodyString)
            val candidates = root.optJSONArray("candidates")
            val firstCandidate = candidates?.optJSONObject(0)
            val responseContent = firstCandidate?.optJSONObject("content")
            val parts = responseContent?.optJSONArray("parts")
            parts?.optJSONObject(0)?.optString("text") ?: ""
        }
    }

    private fun parseQuestionsFromJson(rawJson: String): List<Question> {
        val cleanJson = rawJson.trim()
            .removePrefix("\u0060\u0060\u0060json")
            .removePrefix("\u0060\u0060\u0060")
            .removeSuffix("\u0060\u0060\u0060")
            .trim()

        val root = JSONObject(cleanJson)
        val questionsArray = root.optJSONArray("questions") ?: return emptyList()
        val list = mutableListOf<Question>()

        for (i in 0 until questionsArray.length()) {
            val qObj = questionsArray.getJSONObject(i)
            val number = qObj.optInt("number", i + 1)
            val type = QuestionType.fromId(qObj.optString("type", QuestionType.SINGLE_CHOICE.typeId))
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
                    Regex("[A-Ea-e]").find(correctAnswer)?.value?.uppercase() ?: correctAnswer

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
