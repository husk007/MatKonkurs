package com.example.data.generator

import com.example.data.model.Question
import com.example.data.model.QuestionOption
import org.junit.Assert.*
import org.junit.Test

class OlimpusScoringTest {
    private val q=Question(id="q",number=1,type="multiple_choice",prompt="Test",options=listOf("A","B","C","D").map{QuestionOption(it,it)},points=4,difficulty=1,skill="logika",correctAnswer="NONE",fullSolution="Żadna odpowiedź nie jest poprawna.")
    @Test fun `explicit none earns four decisions while blank abstains`() {
        fun score(a:Map<String,String>)=DeterministicScorer.scoreTest("t","","olimpus","Olimpus",4,mode="full",scoringModel="olimpus",startPoints=4,maxPoints=8,questions=listOf(q),studentAnswers=a,durationSeconds=1)
        val none=score(mapOf("q" to "NONE"));assertEquals(4.0,none.earnedPoints,0.0);assertEquals(8.0,none.totalPoints,0.0);assertEquals(1,none.correctCount)
        val skipped=score(emptyMap());assertEquals(0.0,skipped.earnedPoints,0.0);assertEquals(4.0,skipped.totalPoints,0.0);assertEquals(1,skipped.skippedCount)
    }
}
