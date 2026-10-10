@file:Suppress("UNUSED_PARAMETER")
package com.example.data.generator
import com.example.data.model.*
import kotlin.random.Random

data class QuestionBlockRule(val count: Int, val pointsPerQuestion: Int, val difficulty: Int, val defaultType: QuestionType)
data class ContestProfile(val grade: Int, val stageName: String?) {
 val totalQuestions get() = when(stageName) { "Etap 2" -> listOf(9,8,10)[grade-1]; "Etap 3" -> listOf(11,9,11)[grade-1]; else -> listOf(8,9,9)[grade-1] }
 val maxPoints get() = totalQuestions
 val durationMinutes = 60
 val categoryName = "synthetic"
 val scoringModel = "puchacz"
 val profileVersion = "fixture"
 val optionCount = 5
 val description = "TEST FIXTURE NOT AN OFFICIAL PROFILE"
 fun applyDifficulty(level: DifficultyLevel) = this
}
object ContestRegistry {
 fun getProfile(contestType: ContestType, grade: Int, stage: String?) = ContestProfile(grade, stage)
}
object GenerationRules {
 fun questionCount(profile: ContestProfile, mode: String, count: Int) = if(mode == "full") profile.totalQuestions else count
 fun targetRules(profile: ContestProfile, count: Int) = List(count) { QuestionBlockRule(1,1,2,QuestionType.OPEN_REASONING) }
 fun scaledStartPoints(profile: ContestProfile, mode: String, count: Int) = 0
}
open class OtherFamily { fun getGenerators(grade: Int): List<(Int,Int,Int,Random)->Question> = error("Not used in Puchacz tests") }
object KangurQuestions: OtherFamily()
object AlfikCore { const val VERSION = "alfik-sources-2026-v1" }
object AlfikQuestions: OtherFamily() {
 fun select(grade: Int, points: List<Int>, rng: Random, level: DifficultyLevel): List<Question> = error("Not used in Puchacz tests")
}
object LeonQuestions: OtherFamily()
object OMJQuestions: OtherFamily()
object OlimpusQuestions: OtherFamily()
fun <T> collectUniqueCandidates(count: Int, maxAttempts: Int, create:(Int,Int)->T, key:(T)->String): List<T> = error("Not used in Puchacz tests")
