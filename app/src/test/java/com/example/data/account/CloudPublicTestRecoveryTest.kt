package com.example.data.account

import org.junit.Test

class CloudPublicTestRecoveryTest {
    private fun response(): MutableMap<String, Any?> {
        val question = mutableMapOf<String, Any?>(
            "id" to "q1", "number" to 1, "formatId" to "single_choice",
            "prompt" to "Ile to 2 + 2?", "options" to listOf(
                mapOf("id" to "A", "text" to "3"), mapOf("id" to "B", "text" to "4")
            ), "statements" to emptyList<Any>(), "points" to 1.0,
            "difficulty" to 1, "skill" to "addition", "subskills" to emptyList<String>(),
            "visual" to null
        )
        val public = mutableMapOf<String, Any?>(
            "schemaVersion" to "1.0", "testId" to "test-01", "contestId" to "kangur",
            "editionId" to null, "grade" to 3, "category" to null, "stage" to null,
            "mode" to "quick", "title" to "Arkusz", "durationMinutes" to 30,
            "scoringModel" to "kangur-v1", "profileVersion" to "v1", "generatorVersion" to "g1",
            "startPoints" to 0, "maxPoints" to 1, "generatedAt" to "2026-11-04T00:00:00Z",
            "instructions" to listOf("Rozwiąż zadania"), "questions" to listOf(question),
            "isDemoOffline" to false
        )
        return mutableMapOf("schemaVersion" to "1.0", "status" to "ok",
            "attemptId" to "attempt-01", "publicTest" to public)
    }

    @Test fun acceptsCompletedPublicProjectionOnly() {
        val data = response()
        val parsed = requireNotNull(parseRecoveredPublicTestResponse(data, "attempt-01"))
        check(parsed.questions.size == 1 && parsed.questions[0].options == listOf("A. 3", "B. 4"))
        check(parsed.title == "Arkusz" && !parsed.questions[0].hasVisual)
        // Returned projection is independent of the original response map.
        val test = data["publicTest"] as MutableMap<String, Any?>
        test["title"] = "modified"
        check(parsed.title == "Arkusz")
    }

    @Test fun rejectsAnswersAtEveryLevel() {
        val top = response(); top["correctAnswer"] = "B"
        check(parseRecoveredPublicTestResponse(top, "attempt-01") == null)
        val public = response(); (public["publicTest"] as MutableMap<String, Any?>)["solution"] = "4"
        check(parseRecoveredPublicTestResponse(public, "attempt-01") == null)
        val question = response()
        val test = question["publicTest"] as MutableMap<String, Any?>
        val q = (test["questions"] as List<MutableMap<String, Any?>>).first()
        q["rubric"] = "private"
        check(parseRecoveredPublicTestResponse(question, "attempt-01") == null)
        val visual = response()
        val vtest = visual["publicTest"] as MutableMap<String, Any?>
        val vq = (vtest["questions"] as List<MutableMap<String, Any?>>).first()
        vq["visual"] = mapOf("nested" to listOf(mapOf("correct_answer" to "B")))
        check(parseRecoveredPublicTestResponse(visual, "attempt-01") == null)
    }

    @Test fun rejectsUnexpectedSessionVersionAndBadQuestions() {
        check(parseRecoveredPublicTestResponse(response(), "other") == null)
        val version = response(); version["schemaVersion"] = "2.0"
        check(parseRecoveredPublicTestResponse(version, "attempt-01") == null)
        val demo = response(); (demo["publicTest"] as MutableMap<String, Any?>)["isDemoOffline"] = true
        check(parseRecoveredPublicTestResponse(demo, "attempt-01") == null)
        val empty = response(); (empty["publicTest"] as MutableMap<String, Any?>)["questions"] = emptyList<Any>()
        check(parseRecoveredPublicTestResponse(empty, "attempt-01") == null)
        val badFormat = response()
        val paper = badFormat["publicTest"] as MutableMap<String, Any?>
        (paper["questions"] as List<MutableMap<String, Any?>>).first()["formatId"] = "unknown"
        check(parseRecoveredPublicTestResponse(badFormat, "attempt-01") == null)
    }

    @Test fun rejectsMalformedVisualAndUnboundedText() {
        val visual = response()
        val paper = visual["publicTest"] as MutableMap<String, Any?>
        val q = (paper["questions"] as List<MutableMap<String, Any?>>).first()
        q["visual"] = mapOf("payload" to mapOf("gradingInfo" to "private"))
        check(parseRecoveredPublicTestResponse(visual, "attempt-01") == null)
        val oversized = response()
        val opaper = oversized["publicTest"] as MutableMap<String, Any?>
        (opaper["questions"] as List<MutableMap<String, Any?>>).first()["prompt"] = "x".repeat(12001)
        check(parseRecoveredPublicTestResponse(oversized, "attempt-01") == null)
    }
}
