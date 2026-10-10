@file:Suppress("UNUSED_PARAMETER")
package com.example.data.generator
import com.example.data.model.*
import kotlin.random.Random
object AlfikBuiltinCatalog { val data get()=TestAlfikCatalog.data }
data class QuestionBlockRule(val pointsPerQuestion:Int,val difficulty:Int,val defaultType:QuestionType=QuestionType.SINGLE_CHOICE)
data class ContestProfile(val grade:Int) {
 val p get()=TestAlfikCatalog.data.profile(grade)
 val totalQuestions get()=p.count;val maxPoints get()=p.count*5
 val stageName:String?=null;val categoryName="Alfik";val scoringModel="alfik";val profileVersion="fixture"
 val durationMinutes=75;val description="TEST FORMAT DEPENDENCY";val optionCount get()=p.options
 fun applyDifficulty(level:DifficultyLevel)=this
}
object ContestRegistry { fun getProfile(type:ContestType,grade:Int,stage:String?):ContestProfile {require(type==ContestType.ALFIK);return ContestProfile(grade)} }
object GenerationRules {
 fun questionCount(p:ContestProfile,mode:String,count:Int)=if(mode=="full")p.totalQuestions else count
 fun targetRules(p:ContestProfile,count:Int)=List(count){QuestionBlockRule(3+it*3/count,2)}
 fun scaledStartPoints(p:ContestProfile,mode:String,count:Int)=count
}
open class OtherFamily { fun getGenerators(grade:Int):List<(Int,Int,Int,Random)->Question> = error("Out of test scope") }
object KangurQuestions:OtherFamily();object LeonQuestions:OtherFamily();object OMJQuestions:OtherFamily();object OlimpusQuestions:OtherFamily()
object PuchaczQuestions:OtherFamily(){fun select(count:Int,grade:Int,stage:String?,r:Random,pts:(Int)->Int):List<Question> = error("Out of test scope")}
fun <T> collectUniqueCandidates(count:Int,maxAttempts:Int,create:(Int,Int)->T,key:(T)->String):List<T> = error("Out of test scope")
