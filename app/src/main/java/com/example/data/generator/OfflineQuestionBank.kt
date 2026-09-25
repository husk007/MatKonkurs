package com.example.data.generator

import com.example.data.model.*
import java.util.UUID
import kotlin.random.Random

object OfflineQuestionBank {

    fun generateOfflineTest(
        contestType: ContestType,
        grade: Int,
        mode: String,
        submodeOrStage: String?,
        quickCount: Int = 10
    ): GeneratedTest {
        val profile = ContestRegistry.getProfile(contestType, grade, submodeOrStage)
        val desiredCount = if (mode == "quick") {
            quickCount.coerceIn(5, 20)
        } else {
            profile.totalQuestions
        }

        // High-entropy random seed so EVERY single generation creates distinct questions
        val rng = Random(System.nanoTime() xor (UUID.randomUUID().hashCode().toLong() shl 16))

        val uniqueQuestions = generateUniqueQuestionList(contestType, grade, desiredCount, profile, rng)

        val totalMax = if (mode == "quick") {
            profile.startPoints + uniqueQuestions.sumOf { it.points }
        } else {
            profile.maxPoints
        }

        return GeneratedTest(
            testId = UUID.randomUUID().toString(),
            contestId = contestType.id,
            contestName = contestType.displayName,
            profileVersion = "4.0-authentic-randomized",
            grade = grade,
            category = profile.categoryName,
            stage = profile.stageName,
            mode = mode,
            title = "${contestType.shortName} – Klasa $grade (${if (mode == "quick") "Szybki trening" else "Pełny arkusz"})",
            durationMinutes = if (mode == "quick") (desiredCount * 2.5).toInt().coerceAtLeast(15) else profile.durationMinutes,
            scoringModel = profile.scoringModel,
            startPoints = profile.startPoints,
            maxPoints = totalMax,
            generatedAt = System.currentTimeMillis().toString(),
            instructions = listOf(
                "Oryginalny arkusz treningowy dla konkursu ${contestType.displayName}.",
                profile.description,
                "Zadania dopasowane do stylu konkursu ${contestType.shortName}. Zakaz używania kalkulatora."
            ),
            questions = uniqueQuestions,
            isDemoOffline = false
        )
    }

    private fun determinePointsForIndex(index: Int, profile: ContestProfile, mode: String): Int {
        if (mode == "quick") {
            return when {
                index < 4 -> 3
                index < 8 -> 4
                else -> 5
            }
        }
        var accumulated = 0
        for (block in profile.questionBlocks) {
            accumulated += block.count
            if (index < accumulated) {
                return block.pointsPerQuestion
            }
        }
        return 3
    }

    private fun generateUniqueQuestionList(
        contestType: ContestType,
        grade: Int,
        count: Int,
        profile: ContestProfile,
        rng: Random
    ): List<Question> {
        val list = mutableListOf<Question>()
        val seenSignatures = mutableSetOf<String>()

        // 1. Get primary generators authentic to this specific competition
        val primaryGenerators = getGeneratorsForContest(contestType, grade).shuffled(rng)

        // 2. Prepare secondary generators for backup/enrichment
        val backupGenerators = (getCrossContestGenerators(contestType, grade) + ProceduralBackups.getGenerators()).shuffled(rng)

        val combinedPool = (primaryGenerators + backupGenerators)

        var poolIndex = 0
        var attempts = 0
        val maxAttempts = count * 15

        while (list.size < count && attempts < maxAttempts && poolIndex < combinedPool.size) {
            attempts++
            val generator = combinedPool[poolIndex]
            val questionNum = list.size + 1
            val pts = determinePointsForIndex(list.size, profile, if (count < profile.totalQuestions) "quick" else "full")

            val question = generator(questionNum, pts, grade, rng)

            // Deduplicate by signature (normalized initial prompt words)
            val signature = question.prompt.lowercase().filter { it.isLetterOrDigit() }.take(30)
            if (!seenSignatures.contains(signature)) {
                seenSignatures.add(signature)
                list.add(question)
            }
            poolIndex++
        }

        // If still need more questions, run randomized generators from backup with fresh seeds
        var backupIndex = 0
        val allBackups = ProceduralBackups.getGenerators().shuffled(rng)
        while (list.size < count) {
            val generator = allBackups[backupIndex % allBackups.size]
            val questionNum = list.size + 1
            val pts = determinePointsForIndex(list.size, profile, "full")
            val question = generator(questionNum, pts, grade, rng)
            list.add(question.copy(number = questionNum))
            backupIndex++
        }

        // Final renumbering to ensure 1..count order
        return list.take(count).mapIndexed { idx, q ->
            q.copy(number = idx + 1)
        }
    }

    private fun getGeneratorsForContest(
        contestType: ContestType,
        grade: Int
    ): List<(Int, Int, Int, Random) -> Question> {
        return when (contestType) {
            ContestType.KANGUR -> KangurQuestions.getGenerators(grade)
            ContestType.ALFIK -> AlfikQuestions.getGenerators(grade)
            ContestType.LEON -> LeonQuestions.getGenerators(grade)
            ContestType.PUCHACZ -> PuchaczQuestions.getGenerators(grade) + KangurQuestions.getGenerators(grade).take(15)
            ContestType.OMJ -> OMJQuestions.getGenerators(grade) + AlfikQuestions.getGenerators(grade).take(15)
            ContestType.OLIMPUS -> OlimpusQuestions.getGenerators(grade) + LeonQuestions.getGenerators(grade).take(15)
            ContestType.CUSTOM -> KangurQuestions.getGenerators(grade) + AlfikQuestions.getGenerators(grade) + LeonQuestions.getGenerators(grade)
        }
    }

    private fun getCrossContestGenerators(
        currentContest: ContestType,
        grade: Int
    ): List<(Int, Int, Int, Random) -> Question> {
        val list = mutableListOf<(Int, Int, Int, Random) -> Question>()
        if (currentContest != ContestType.KANGUR) list.addAll(KangurQuestions.getGenerators(grade))
        if (currentContest != ContestType.ALFIK) list.addAll(AlfikQuestions.getGenerators(grade))
        if (currentContest != ContestType.LEON) list.addAll(LeonQuestions.getGenerators(grade))
        if (currentContest != ContestType.PUCHACZ) list.addAll(PuchaczQuestions.getGenerators(grade))
        if (currentContest != ContestType.OMJ) list.addAll(OMJQuestions.getGenerators(grade))
        if (currentContest != ContestType.OLIMPUS) list.addAll(OlimpusQuestions.getGenerators(grade))
        return list
    }
}
