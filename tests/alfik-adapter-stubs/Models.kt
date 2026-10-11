// Explicit API doubles; not packaged. The production Alfik algorithms are not stubbed.
package com.example.data.model
enum class DifficultyLevel { GENTLE, CONTEST, HARD }
enum class ContestType(val id:String) {
 KANGUR("kangur"),ALFIK("alfik"),LEON("leon"),PUCHACZ("puchacz"),OMJ("omj"),OLIMPUS("olimpus"),CUSTOM("custom");
 val displayName get()=id;val shortName get()=id
}
enum class QuestionType(val typeId:String) { SINGLE_CHOICE("single_choice"),MULTIPLE_CHOICE("multiple_choice"),TRUE_FALSE_STATEMENTS("true_false_statements"),NUMERIC("numeric"),SHORT_TEXT("short_text"),OPEN_REASONING("open_reasoning") }
data class QuestionOption(val id:String,val text:String)
data class QuestionStatement(val id:String,val text:String)
data class VisualSpec(val type:String,val title:String?=null,val numberLine:NumberLineSpec?=null,val clock:ClockSpec?=null,val polygon:PolygonSpec?=null,val grid:GridSpec?=null,val barChart:BarChartSpec?=null,val matchsticks:MatchsticksSpec?=null,val cubeNet:Any?=null,val table:TableSpec?=null)
data class NumberLineSpec(val min:Double,val max:Double,val step:Double,val labeledPoints:Map<String,Double> = emptyMap(),val highlightInterval:List<Double>?=null)
data class ClockSpec(val hours:Int,val minutes:Int,val showNumbers:Boolean=true)
data class PolygonSpec(val shapeType:String,val width:Float=100f,val height:Float=100f,val sideLabels:Map<String,String> = emptyMap(),val shadedFraction:Float=0f,val angleDegrees:List<Int> = emptyList())
data class GridSpec(val rows:Int,val cols:Int,val filledCells:List<List<Int>> = emptyList(),val highlightedCells:List<List<Int>> = emptyList(),val cellSize:Int=32)
data class BarChartSpec(val title:String="",val categories:List<String> = emptyList(),val values:List<Float> = emptyList(),val yMax:Float=10f,val yUnit:String="")
data class MatchsticksSpec(val equationText:String,val description:String="")
data class TableSpec(val headers:List<String> = emptyList(),val rows:List<List<String>> = emptyList())
data class Question(val id:String,val number:Int,val type:String,val prompt:String,val options:List<QuestionOption> = emptyList(),val statements:List<QuestionStatement> = emptyList(),val points:Int,val difficulty:Int,val skill:String,val subskills:List<String> = emptyList(),val visual:VisualSpec?=null,val correctAnswer:String,val fullSolution:String,val distractorReasons:Map<String,String> = emptyMap(),val scoringRubric:String?=null)
data class GeneratedTest(val testId:String,val contestId:String,val contestName:String,val profileVersion:String,val grade:Int,val category:String?,val stage:String?,val mode:String,val title:String,val durationMinutes:Int?,val scoringModel:String,val startPoints:Int,val maxPoints:Int,val generatedAt:String,val instructions:List<String>,val questions:List<Question>,val isDemoOffline:Boolean)