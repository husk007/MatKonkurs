package com.example.data.generator

import com.example.data.model.DifficultyLevel
import com.example.data.model.Question
import com.example.data.model.QuestionStatement
import kotlin.random.Random

object OMJQuestions {
    var onExhausted:()->Unit={}
    private val catalog get()=OMJCatalog.data
    private fun level(x:DifficultyLevel)=when(x){DifficultyLevel.GENTLE->-1;DifficultyLevel.HARD->1;else->0}
    private fun testQuestion(x:OMJCore.TestItem,n:Int)=Question(
        id=java.util.UUID.randomUUID().toString(),number=n,type="true_false_statements",prompt=x.prompt,
        statements=x.statements.mapIndexed{i,s->QuestionStatement(('a'+i).toString(),s)},points=1,difficulty=x.difficulty,skill=x.topic,
        visual=SourceVisualFactory.forFamily("omj",x.family,prompt=x.prompt),
        subskills=listOf("mechanism:omj-test-${x.family}","source:${OMJCore.VERSION}"),
        correctAnswer=x.truth.mapIndexed{i,v->"${'a'+i}:${if(v)"T" else "N"}"}.joinToString(","),fullSolution=x.solution)
    private fun openQuestion(x:OMJCore.OpenItem,n:Int)=Question(
        id=java.util.UUID.randomUUID().toString(),number=n,type="open_reasoning",prompt=x.prompt,points=3,difficulty=x.difficulty,skill=x.topic,
        visual=SourceVisualFactory.forFamily("omj",x.family,prompt=x.prompt),
        subskills=listOf("mechanism:omj-open-${x.family}","source:${OMJCore.VERSION}"),correctAnswer=x.answer,fullSolution=x.solution,
        scoringRubric="OMJ training: pełne poprawne rozwiązanie 3 pkt; istotny poprawny postęp 1 pkt; sama odpowiedź bez uzasadnienia 0 pkt. Automatyczna ocena AI jest treningowa, nie oficjalna.")
    @Synchronized fun select(grade:Int,count:Int,stage:String?,rng:Random,difficulty:DifficultyLevel):List<Question>{
        val mode=if(stage?.contains("otwarte",true)==true)OMJCore.OPEN else OMJCore.TEST
        val scope="omj:$mode:bank-v1:offline" // common source paper: switching grade must not reset novelty
        val durable=GenerationMemory.read!=null&&GenerationMemory.write!=null
        val used=if(durable)GenerationMemory.recent(scope).firstOrNull().orEmpty() else emptyList()
        return try{
            val seed=rng.nextLong()
            if(mode==OMJCore.TEST){val(rows,base)=OfflineRotation.union(used,count){u->OMJCore.selectTest(catalog,grade,count,seed,listOf(u),level(difficulty))};if(durable)GenerationMemory.remember(scope,(base+rows.map{it.family}).distinct());rows.mapIndexed{i,x->testQuestion(x,i+1)}}
            else{val(rows,base)=OfflineRotation.union(used,count){u->OMJCore.selectOpen(catalog,grade,count,seed,listOf(u),level(difficulty))};if(durable)GenerationMemory.remember(scope,(base+rows.map{it.family}).distinct());rows.mapIndexed{i,x->openQuestion(x,i+1)}}
        }catch(e:OMJCore.Exhausted){onExhausted();throw e}
    }
    /** CUSTOM legacy calls deliberately use the test bank and no persistent history. */
    fun getGenerators(grade:Int):List<(Int,Int,Int,Random)->Question>{if(grade !in 6..8)return emptyList();return catalog.testFamilies.filter{it.minimumGrade<=grade}.map{f->{n,_,g,rng->require(g==grade);testQuestion(OMJCore.instantiate(catalog,f,grade,OMJCore.Random32(rng.nextLong())),n)}}}
}
