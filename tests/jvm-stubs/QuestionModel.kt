// Test compilation types only. Not packaged into the app; Android uses its real models.
package com.example.data.model
class VisualSpec
 data class QuestionOption(val id: String, val text: String)
 data class Question(val id: String, val number: Int, val type: String,
    val prompt: String, val options: List<QuestionOption>, val points: Int,
    val difficulty: Int, val skill: String, val visual: VisualSpec?,
    val correctAnswer: String, val fullSolution: String,
    val distractorReasons: Map<String, String>)
