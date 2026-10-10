package com.example.data.generator
import com.example.data.model.*
import kotlin.random.Random
// Profile/type stand-ins retain the existing source-observed Kangur 21/24/30 counts.
data class QuestionBlockRule(val pointsPerQuestion:Int,val difficulty:Int=2,val defaultType:QuestionType=QuestionType.SINGLE_CHOICE)
data class ContestProfile(val grade:Int,val categoryName:String="category",val stageName:String?=null,val profileVersion:String="4.0",val totalQuestions:Int=if(grade==2)21 else if(grade<=4)24 else 30,val optionCount:Int=5,val durationMinutes:Int=75,val scoringModel:String="kangur",val description:String="test profile",val maxPoints:Int=totalQuestions*5){fun applyDifficulty(l:DifficultyLevel)=this}
object ContestRegistry {fun getProfile(t:ContestType,g:Int,s:String?):ContestProfile {require(t==ContestType.KANGUR);return ContestProfile(g)}}
object GenerationRules {fun questionCount(p:ContestProfile,m:String,n:Int)=if(m=="full")p.totalQuestions else n;fun targetRules(p:ContestProfile,n:Int)=List(n){QuestionBlockRule(3+it*3/n)};fun scaledStartPoints(p:ContestProfile,m:String,n:Int)=n}
object GenerationMemory {var read:((String)->List<List<String>>)?=null;var write:((String,List<List<String>>)->Unit)?=null;fun recent(s:String)=read?.invoke(s)?:emptyList();fun remember(s:String,keys:List<String>){write?.invoke(s,(listOf(keys)+recent(s)).take(3))}}
object AlfikCore {const val VERSION="unused"}
object AlfikQuestions {fun select(g:Int,p:List<Int>,r:Random,l:DifficultyLevel):List<Question> = error("Unexpected Alfik route");fun getGenerators(g:Int):List<(Int,Int,Int,Random)->Question> = emptyList()}
object PuchaczQuestions {fun select(n:Int,g:Int,s:String?,r:Random,p:(Int)->Int):List<Question> = error("Unexpected Puchacz route");fun getGenerators(g:Int):List<(Int,Int,Int,Random)->Question> = emptyList()}
object LeonQuestions {fun getGenerators(g:Int):List<(Int,Int,Int,Random)->Question> = emptyList()}
object OMJQuestions {fun getGenerators(g:Int):List<(Int,Int,Int,Random)->Question> = emptyList()}
object OlimpusQuestions {fun getGenerators(g:Int):List<(Int,Int,Int,Random)->Question> = emptyList()}
fun <T> collectUniqueCandidates(count:Int,maxAttempts:Int,create:(Int,Int)->T,key:(T)->String):List<T> = error("Kangur must NOT enter legacy random sampling")
