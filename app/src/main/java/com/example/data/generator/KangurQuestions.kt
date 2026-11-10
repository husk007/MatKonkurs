package com.example.data.generator

import com.example.data.model.DifficultyLevel
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import kotlin.random.Random

object KangurQuestions {
    var onExhausted: () -> Unit = {}
    private val catalog get()=KangurCatalog.data
    private fun question(x:KangurCore.Item,n:Int)=Question(
        id=java.util.UUID.randomUUID().toString(),number=n,type="single_choice",prompt=x.prompt,
        options=x.options.mapIndexed{i,v->QuestionOption(('A'+i).toString(),v.toString())},
        points=x.points,difficulty=x.difficulty,skill=x.topic,
        visual=SourceVisualFactory.forFamily("kangur",x.family,x.values,x.prompt),
        subskills=listOf("mechanism:kangur-${x.family}","source:${KangurCore.VERSION}"),
        correctAnswer=('A'+x.options.indexOf(x.answer)).toString(),fullSolution=x.solution)
    /** CUSTOM legacy calls remain stateless. Normal Kangur generation uses select(). */
    fun getGenerators(grade:Int):List<(Int,Int,Int,Random)->Question> =
        if (grade !in 2..8) emptyList() else catalog.families.filter{it.id in catalog.profile(grade).families}.map{f->
            {n,points,g,rng->require(g==grade);question(KangurCore.instantiate(catalog,f,grade,points,KangurCore.Random32(rng.nextLong())),n)}
        }
    @Synchronized fun select(grade:Int,points:List<Int>,rng:Random,level:DifficultyLevel):List<Question>{
        // Category, not grade: changing Maluch grade 3 -> 4 must not reset exclusions.
        // Android profile/account migration is pending: history is device/category scoped.
        val scope="kangur:${catalog.profile(grade).category}:bank-v1:offline"
        val durable=GenerationMemory.read!=null&&GenerationMemory.write!=null
        val recent=if(durable)GenerationMemory.recent(scope)else emptyList()
        val seed=rng.nextLong()
        val rows=try{OfflineRotation.rotating(recent){r->KangurCore.select(catalog,grade,points,seed,r,
            when(level){DifficultyLevel.GENTLE->-1;DifficultyLevel.HARD->1;else->0})}}
            catch(e:KangurCore.Exhausted){onExhausted();throw e}
        val result=rows.mapIndexed{i,x->question(x,i+1)}
        // Reserve only after successful complete generation, including print-only sheets.
        if(durable)GenerationMemory.remember(scope,rows.map{it.family})
        return result
    }
}
