package regression

import com.example.data.generator.*
import com.example.ui.viewmodel.GenerationTaskRunner
import kotlinx.coroutines.*
import kotlin.random.Random

private var passed = 0
private fun test(name: String, action: () -> Unit) {
    action()
    passed++
    println("PASS $name")
}
private inline fun <reified T : Throwable> expectError(action: () -> Unit) {
    try { action() } catch (error: Throwable) {
        check(error is T) { "Expected ${T::class}, got ${error::class}" }
        return
    }
    error("Expected ${T::class}")
}

// Exact Alfik A1 formula: height 11, daily climb 3, slide 1 -> day 5;
// both (days + 1) and ceil(height/netDaily) produce the same distractor.
private fun snailCandidate() = QuestionBuilder.buildChoice(
    num = 1, prompt = "snail regression", correctText = "5. dnia",
    wrongOptions = listOf("6. dnia", "6. dnia", "4. dnia", "3. dnia").map { it to "reason" },
    points = 3, difficulty = 3, skill = "snail", fullSolution = "5 days", rng = Random(0)
)
private fun validCandidate(number: Int) = QuestionBuilder.buildChoice(
    num = number, prompt = "question $number", correctText = "5",
    wrongOptions = listOf("1", "2", "3", "4").map { it to "reason" },
    points = 3, difficulty = 3, skill = "counting", fullSolution = "5", rng = Random(number)
)

fun main() {
    test("Alfik A1 duplicate distractors are explicitly rejected") {
        expectError<RejectedQuestionCandidateException> { snailCandidate() }
    }
    test("sampler retries rejection without weakening uniqueness or answer identity") {
        var calls = 0
        val questions = collectUniqueCandidates(5, 20, { slot, attempt ->
            calls++
            if (attempt % 2 == 0) snailCandidate() else validCandidate(slot + 1)
        }, { it.prompt })
        check(calls == 10 && questions.map { it.number } == (1..5).toList())
        questions.forEach { q ->
            check(q.options.size == 5 && q.options.map { it.text }.toSet().size == 5)
            check(q.options.single { it.id == q.correctAnswer }.text == "5")
        }
    }
    test("all rejected candidates terminate within the attempt limit") {
        var calls = 0
        expectError<IllegalStateException> {
            collectUniqueCandidates(5, 8, { _, _ -> calls++; snailCandidate() }, { it.prompt })
        }
        check(calls == 8)
    }
    test("duplicate prompts never acquire a fake variant suffix") {
        var calls = 0
        expectError<IllegalStateException> {
            collectUniqueCandidates(2, 6, { _, _ -> calls++; validCandidate(1) }, { it.prompt })
        }
        check(calls == 6)
    }
    test("unexpected exceptions are not silently retried") {
        var calls = 0
        expectError<IllegalArgumentException> {
            collectUniqueCandidates<String>(1, 10, { _, _ -> calls++; throw IllegalArgumentException("bug") }, { it })
        }
        check(calls == 1)
    }
    test("sampler propagates cancellation") {
        expectError<CancellationException> {
            collectUniqueCandidates<String>(1, 10, { _, _ -> throw CancellationException() }, { it })
        }
    }
    test("generation failure is handled and finished without killing its scope") {
        runBlocking {
            val errors = mutableListOf<Exception>()
            var finished = 0
            val runner = GenerationTaskRunner(this)
            runner.start({ errors.add(it) }, { finished++ }) { snailCandidate() }
            yield()
            check(errors.single() is RejectedQuestionCandidateException && finished == 1)
            check(isActive)
        }
    }
    test("exhausted offline fallback is handled at the generation boundary") {
        runBlocking {
            var failed = 0; var finished = 0
            val runner = GenerationTaskRunner(this)
            runner.start({ failed++ }, { finished++ }) {
                collectUniqueCandidates(5, 8, { _, _ -> snailCandidate() }, { it.prompt })
            }
            yield()
            check(failed == 1 && finished == 1 && isActive)
        }
    }
    test("successful generation delivers once and releases busy state") {
        runBlocking {
            var delivered = 0; var finished = 0
            val runner = GenerationTaskRunner(this)
            runner.start({ error("unexpected") }, { finished++ }) { publish { delivered++ } }
            yield()
            check(delivered == 1 && finished == 1)
        }
    }
    test("superseded online request cannot overwrite offline result or clear its state") {
        runBlocking {
            var old: GenerationTaskRunner.Request? = null
            val deliveries = mutableListOf<String>(); val finishes = mutableListOf<String>()
            val runner = GenerationTaskRunner(this)
            runner.start({ error("cancel is not failure") }, { finishes.add("old") }) {
                old = this
                awaitCancellation()
            }
            yield()
            runner.start({ error("unexpected") }, { finishes.add("new") }) {
                old!!.publish { deliveries.add("stale progress") }
                publish { deliveries.add("offline") }
            }
            yield(); yield()
            old!!.publish { deliveries.add("stale result") }
            check(deliveries == listOf("offline") && finishes == listOf("new"))
        }
    }
    test("explicit cancellation never shows failure or a delayed result") {
        runBlocking {
            var request: GenerationTaskRunner.Request? = null
            var changes = 0
            val runner = GenerationTaskRunner(this)
            runner.start({ changes++ }, { changes++ }) { request = this; awaitCancellation() }
            yield()
            runner.cancel()
            yield()
            request!!.publish { changes++ }
            check(changes == 0)
        }
    }
    test("cancellation from provider is not misreported as generation failure") {
        runBlocking {
            var failed = 0; var finished = 0
            val runner = GenerationTaskRunner(this)
            runner.start({ failed++ }, { finished++ }) { throw CancellationException("cancel") }
            yield()
            check(failed == 0 && finished == 1)
        }
    }
    println("$passed scoped JVM regression checks passed")
}
