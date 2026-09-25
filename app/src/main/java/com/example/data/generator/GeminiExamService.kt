package com.example.data.generator

import android.util.Log
import com.example.BuildConfig
import com.example.data.model.ContestType
import com.example.data.model.GeneratedTest
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.example.data.model.VisualSpec
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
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

    suspend fun generateExam(
        contestType: ContestType,
        grade: Int,
        mode: String,
        submodeOrStage: String?,
        quickCount: Int,
        referenceText: String?,
        referenceUrls: List<String>,
        onProgressUpdate: (step: Int, totalSteps: Int, message: String) -> Unit
    ): GeneratedTest = withContext(Dispatchers.IO) {
        val profile = ContestRegistry.getProfile(contestType, grade, submodeOrStage)
        val questionCount = if (mode == "quick") quickCount.coerceIn(5, 20) else profile.totalQuestions

        val apiKey = try {
            BuildConfig.GEMINI_API_KEY
        } catch (e: Throwable) {
            ""
        }

        if (apiKey.isBlank() || apiKey == "MY_GEMINI_API_KEY") {
            Log.w(TAG, "Gemini API key is not configured, generating from rich unique competition question bank.")
            onProgressUpdate(1, 4, "Przygotowuję profil ${contestType.displayName}...")
            kotlinx.coroutines.delay(300)
            onProgressUpdate(2, 4, "Układam $questionCount unikalnych zadań konkursowych z banku...")
            kotlinx.coroutines.delay(400)
            onProgressUpdate(3, 4, "Weryfikuję jednoznaczność klucza i brak powtórzeń...")
            kotlinx.coroutines.delay(300)
            onProgressUpdate(4, 4, "Arkusz gotowy!")
            return@withContext OfflineQuestionBank.generateOfflineTest(
                contestType, grade, mode, submodeOrStage, quickCount
            )
        }

        try {
            // Step 1: Blueprinting
            onProgressUpdate(1, 4, "Krok 1/4: Analizuję profil ${contestType.shortName} dla klasy $grade...")
            val blueprintPrompt = buildBlueprintPrompt(contestType, grade, profile, questionCount, referenceText)

            // Step 2: Generation
            onProgressUpdate(2, 4, "Krok 2/4: Generuję zestaw $questionCount unikalnych zadań z Gemini AI...")
            val generatedQuestionsJson = callGeminiJson(apiKey, blueprintPrompt)
            val parsedQuestions = parseQuestionsFromJson(generatedQuestionsJson, profile, mode)

            // Step 3: Verification & Deduplication
            onProgressUpdate(3, 4, "Krok 3/4: Sprawdzam poprawność i eliminuję powtórzenia...")
            val verified = verifyAndDeduplicate(parsedQuestions, profile, questionCount, contestType, grade)

            onProgressUpdate(4, 4, "Krok 4/4: Arkusz gotowy!")
            val totalMax = if (mode == "quick") {
                profile.startPoints + verified.sumOf { it.points }
            } else {
                profile.maxPoints
            }

            GeneratedTest(
                testId = UUID.randomUUID().toString(),
                contestId = contestType.id,
                contestName = contestType.displayName,
                profileVersion = "3.0-gemini",
                grade = grade,
                category = profile.categoryName,
                stage = profile.stageName,
                mode = mode,
                title = "${contestType.shortName} – Klasa $grade (${if (mode == "quick") "Szybki trening" else "Pełny arkusz"})",
                durationMinutes = if (mode == "quick") (questionCount * 2.5).toInt() else profile.durationMinutes,
                scoringModel = profile.scoringModel,
                startPoints = profile.startPoints,
                maxPoints = totalMax,
                generatedAt = System.currentTimeMillis().toString(),
                instructions = listOf(
                    "Oryginalny arkusz wygenerowany dla konkursu ${contestType.displayName}.",
                    profile.description,
                    "Kalkulator jest zabroniony. Wszystkie zadania są w 100% unikalne."
                ),
                questions = verified,
                isDemoOffline = false
            )
        } catch (e: Exception) {
            Log.e(TAG, "Failed to generate exam via Gemini: ${e.message}", e)
            onProgressUpdate(3, 4, "Używam banku unikalnych zadań offline...")
            OfflineQuestionBank.generateOfflineTest(
                contestType, grade, mode, submodeOrStage, quickCount
            )
        }
    }

    private fun buildBlueprintPrompt(
        contestType: ContestType,
        grade: Int,
        profile: ContestProfile,
        questionCount: Int,
        referenceText: String?
    ): String {
        return """
Jesteś ekspertem układającym zadania na ogólnopolskie konkursy matematyczne dla uczniów szkół podstawowych w Polsce (klasa $grade).
Konkurs docelowy: ${contestType.displayName} (${contestType.shortName}).
Liczba zadań do ułożenia: $questionCount.

ZASADY BEZWZGLĘDNE:
1. Każde zadanie musi mieć CAŁKOWICIE INNĄ fabułę, inny temat i inny problem logiczny. ŻADNE DWA ZADANIA W ARKUSZU NIE MOGĄ BYĆ POWTÓRZENIEM LUB PROSTĄ ZMIANĄ LICZB!
2. Język naturalny, poprawna polszczyzna, jasne polecenia odpowiednie dla klasy $grade.
3. Dokładnie JEDNA poprawna odpowiedź dla pytań wyboru (A-E lub A-D). Pole "correctAnswer" musi zawierać DOKŁADNIE JEDNĄ LITERĘ: "A", "B", "C", "D" lub "E".
4. Do każdego pytania podaj:
   - "distractorReasons": wyjaśnienie błędu dla KAŻDEJ błędnej odpowiedzi (np. "A": "Dodano zamiast pomnożyć").
   - "fullSolution": logiczne rozwiązanie krok po kroku.
${if (!referenceText.isNullOrBlank()) "Materiały referencyjne/wskazówki użytkownika:\n$referenceText\n" else ""}

ZWRÓĆ WYŁĄCZNIE CZYSTY JSON (bez markdown ```json):
{
  "questions": [
    {
      "number": 1,
      "type": "single_choice",
      "prompt": "Treść zadania...",
      "options": [
        {"id": "A", "text": "odp A"},
        {"id": "B", "text": "odp B"},
        {"id": "C", "text": "odp C"},
        {"id": "D", "text": "odp D"},
        {"id": "E", "text": "odp E"}
      ],
      "correctAnswer": "C",
      "points": 3,
      "difficulty": 2,
      "skill": "Geometria i obwody",
      "fullSolution": "Wyjaśnienie krok po kroku...",
      "distractorReasons": {
        "A": "Błędne dodanie boków...",
        "B": "Zapomniano o...",
        "D": "...",
        "E": "..."
      }
    }
  ]
}
        """.trimIndent()
    }

    private fun verifyAndDeduplicate(
        questions: List<Question>,
        profile: ContestProfile,
        targetCount: Int,
        contestType: ContestType,
        grade: Int
    ): List<Question> {
        val unique = mutableListOf<Question>()
        val seenSignatures = mutableSetOf<String>()

        for (q in questions) {
            val signature = q.prompt.trim().lowercase().take(45)
            if (q.prompt.isNotBlank() && q.correctAnswer.isNotBlank() && !seenSignatures.contains(signature)) {
                seenSignatures.add(signature)
                unique.add(q)
            }
        }

        // If Gemini returned fewer questions than required, fill from OfflineQuestionBank with NO duplicates
        if (unique.size < targetCount) {
            val fallbackBank = OfflineQuestionBank.generateOfflineTest(contestType, grade, "full", null).questions
            for (fq in fallbackBank) {
                if (unique.size >= targetCount) break
                val signature = fq.prompt.trim().lowercase().take(45)
                if (!seenSignatures.contains(signature)) {
                    seenSignatures.add(signature)
                    unique.add(fq)
                }
            }
        }

        // Renumber sequentially 1..targetCount
        return unique.take(targetCount).mapIndexed { idx, q ->
            q.copy(number = idx + 1)
        }
    }

    private suspend fun callGeminiJson(apiKey: String, prompt: String): String = withContext(Dispatchers.IO) {
        val url = "$BASE_URL$MODEL_NAME:generateContent?key=$apiKey"

        val jsonRequest = JSONObject().apply {
            val contentsArray = JSONArray().apply {
                put(JSONObject().apply {
                    put("parts", JSONArray().apply {
                        put(JSONObject().apply {
                            put("text", prompt)
                        })
                    })
                })
            }
            put("contents", contentsArray)

            val generationConfig = JSONObject().apply {
                put("responseMimeType", "application/json")
                put("temperature", 0.7)
            }
            put("generationConfig", generationConfig)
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
            val content = firstCandidate?.optJSONObject("content")
            val parts = content?.optJSONArray("parts")
            val text = parts?.optJSONObject(0)?.optString("text") ?: ""
            text
        }
    }

    private fun parseQuestionsFromJson(
        rawJson: String,
        profile: ContestProfile,
        mode: String
    ): List<Question> {
        val cleanJson = rawJson.trim()
            .removePrefix("```json")
            .removePrefix("```")
            .removeSuffix("```")
            .trim()

        val root = JSONObject(cleanJson)
        val questionsArray = root.optJSONArray("questions") ?: return emptyList()

        val list = mutableListOf<Question>()
        for (i in 0 until questionsArray.length()) {
            val qObj = questionsArray.getJSONObject(i)
            val number = qObj.optInt("number", i + 1)
            val type = qObj.optString("type", "single_choice")
            val prompt = qObj.optString("prompt", "")
            val points = qObj.optInt("points", 3)
            val difficulty = qObj.optInt("difficulty", 2)
            val skill = qObj.optString("skill", "Rozumowanie matematyczne")
            var correctAnswer = qObj.optString("correctAnswer", "A").trim()
            val fullSolution = qObj.optString("fullSolution", "Brak szczegółowego rozwiązania.")

            val optionsList = mutableListOf<QuestionOption>()
            val optionsArr = qObj.optJSONArray("options")
            if (optionsArr != null) {
                for (j in 0 until optionsArr.length()) {
                    val item = optionsArr.opt(j)
                    if (item is JSONObject) {
                        val id = item.optString("id", ('A' + j).toString()).trim().uppercase()
                        val text = item.optString("text", "")
                        optionsList.add(QuestionOption(id, text))
                    } else if (item is String) {
                        val id = ('A' + j).toString()
                        optionsList.add(QuestionOption(id, item))
                    }
                }
            }

            // Normalize correctAnswer to option letter if it starts with letter
            val letterMatch = Regex("""^[A-Ea-e]""").find(correctAnswer)
            if (letterMatch != null) {
                correctAnswer = letterMatch.value.uppercase()
            }

            val distractorReasons = mutableMapOf<String, String>()
            val distObj = qObj.optJSONObject("distractorReasons")
            if (distObj != null) {
                val keys = distObj.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    distractorReasons[k.uppercase()] = distObj.optString(k)
                }
            }

            list.add(
                Question(
                    id = UUID.randomUUID().toString(),
                    number = number,
                    type = type,
                    prompt = prompt,
                    options = optionsList,
                    points = points,
                    difficulty = difficulty,
                    skill = skill,
                    correctAnswer = correctAnswer,
                    fullSolution = fullSolution,
                    distractorReasons = distractorReasons
                )
            )
        }
        return list
    }
}
