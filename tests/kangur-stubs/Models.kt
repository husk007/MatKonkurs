// Scoped JVM stand-ins; the production application uses its real model and Room classes.
package com.example.data.model

enum class DifficultyLevel { GENTLE, CONTEST, HARD }
enum class ContestType(val id:String,val displayName:String,val shortName:String){KANGUR("kangur","Kangur","Kangur"),ALFIK("alfik","Alfik","Alfik"),LEON("leon","LEON","LEON"),PUCHACZ("puchacz","Puchacz","Puchacz"),OMJ("omj","OMJ","OMJ"),OLIMPUS("olimpus","Olimpus","Olimpus"),CUSTOM("custom","Custom","Custom")}
enum class QuestionType(val typeId:String){SINGLE_CHOICE("single_choice"),MULTIPLE_CHOICE("multiple_choice"),TRUE_FALSE_STATEMENTS("true_false_statements"),NUMERIC("numeric"),SHORT_TEXT("short_text"),OPEN_REASONING("open_reasoning")}
data class QuestionOption(val id:String,val text:String)
data class QuestionStatement(val id:String,val text:String)
data class Question(val id:String,val number:Int,val type:String,val prompt:String,val options:List<QuestionOption> = emptyList(),val statements:List<QuestionStatement> = emptyList(),val points:Int,val difficulty:Int,val skill:String,val subskills:List<String> = emptyList(),val correctAnswer:String,val fullSolution:String,val scoringRubric:String? = null,val distractorReasons:Map<String,String> = emptyMap())
data class GeneratedTest(val testId:String,val contestId:String,val contestName:String,val profileVersion:String,val grade:Int,val category:String,val stage:String?,val mode:String,val title:String,val durationMinutes:Int,val scoringModel:String,val startPoints:Int,val maxPoints:Int,val generatedAt:String,val instructions:List<String>,val questions:List<Question>,val isDemoOffline:Boolean)
