// Deterministic dependencies for compiling/exercising the complete real bank.
// This does not validate real contest profiles or the mathematical generators.
@file:Suppress("UNUSED_PARAMETER")
package com.example.data.generator
import com.example.data.model.*
import kotlin.random.Random

data class QuestionBlockRule(val defaultType: QuestionType, val pointsPerQuestion: Int = 2, val difficulty: Int = 3)
data class ContestProfile(val type: QuestionType) {
 val totalQuestions = 6
 val maxPoints = 15
 val durationMinutes = 60
 val profileVersion = "fixture"
 val categoryName = "fixture"
 val stageName: String? = null
 val scoringModel = "fixture"
 val description = "Synthetic profile for source compilation regression."
 val optionCount = 4
 fun applyDifficulty(level: DifficultyLevel) = this
}
object ContestRegistry {
 fun getProfile(contest: ContestType, grade: Int, stage: String?) = ContestProfile(stage?.let(QuestionType::valueOf) ?: QuestionType.SINGLE_CHOICE)
}
object GenerationRules {
 fun questionCount(profile: ContestProfile, mode: String, quickCount: Int) = if(mode == "full") profile.totalQuestions else quickCount
 fun targetRules(profile: ContestProfile, count: Int) = List(count) { QuestionBlockRule(profile.type) }
 fun scaledStartPoints(profile: ContestProfile, mode: String, count: Int) = 3
}
fun <T> collectUniqueCandidates(count: Int, maxAttempts: Int, create: (Int,Int)->T, key:(T)->String): List<T> = List(count) { create(it,it) }.also { check(it.map(key).distinct().size == count) }
open class FixtureFamily {
 fun getGenerators(grade: Int): List<(Int,Int,Int,Random)->Question> = listOf(
  { number,points,_,_ -> Question(number,"single_choice","Fixture $number",points,3,"A",options=listOf("10","20","30","40","50").mapIndexed { i,value -> QuestionOption(('A'+i).toString(),value) }) }
 )
}
object KangurQuestions : FixtureFamily()
object AlfikCore { const val VERSION = "alfik-sources-2026-v1" }
object AlfikQuestions : FixtureFamily() {
 // Adapter contract only. The actual Alfik engine has its own cross-platform tests.
 fun select(grade: Int, points: List<Int>, rng: Random, level: DifficultyLevel): List<Question> =
  points.mapIndexed { i, value -> getGenerators(grade).first()(i+1,value,grade,rng) }
}
object LeonQuestions : FixtureFamily()
object PuchaczQuestions : FixtureFamily() {
 // Adapter contract only; the actual family sampler is exercised by run-puchacz-diversity.sh.
 fun select(count: Int, grade: Int, stage: String?, random: Random, pointsAt: (Int)->Int): List<Question> =
  List(count) { i -> getGenerators(grade).first()(i+1,pointsAt(i),grade,random) }
}
object OMJQuestions : FixtureFamily()
object OlimpusQuestions : FixtureFamily()
