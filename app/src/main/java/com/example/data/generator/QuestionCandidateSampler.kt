package com.example.data.generator

/** Only an expected quality rejection may be retried; programming errors escape. */
class RejectedQuestionCandidateException(message: String) : IllegalArgumentException(message)

internal fun <T> collectUniqueCandidates(
    count: Int,
    maxAttempts: Int,
    create: (slot: Int, attempt: Int) -> T,
    key: (T) -> String
): List<T> {
    require(count >= 0 && maxAttempts >= count)
    val accepted = mutableListOf<T>()
    val seen = mutableSetOf<String>()
    repeat(maxAttempts) { attempt ->
        if (accepted.size == count) return accepted
        val candidate = try {
            create(accepted.size, attempt)
        } catch (_: RejectedQuestionCandidateException) {
            return@repeat
        }
        val signature = key(candidate)
        if (signature.isNotBlank() && seen.add(signature)) accepted.add(candidate)
    }
    check(accepted.size == count) {
        "Nie udalo sie przygotowac wystarczajacej liczby roznych, poprawnych zadan. Sprobuj ponownie."
    }
    return accepted
}
