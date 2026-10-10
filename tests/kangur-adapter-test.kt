package com.example.data.generator
import com.example.data.model.*
import kotlin.random.Random
fun main(){
 val memory=mutableMapOf<String,List<List<String>>>()
 GenerationMemory.read={s->memory[s]?:emptyList()};GenerationMemory.write={s,rows->memory[s]=rows}
 var checks=0;fun test(name:String,f:()->Unit){memory.clear();f();checks++;println("PASS $name")}
 fun expect(f:()->Unit){var bad=false;try{f()}catch(e:Exception){bad=true};check(bad)}
 fun full(g:Int)=OfflineQuestionBank.generateOfflineTest(ContestType.KANGUR,g,"full",null)
 test("real OfflineQuestionBank full path selects whole source-category bank"){
  for(g in 2..8){memory.clear();val t=full(g);check(t.questions.size==KangurCatalog.data.profile(g).count);check(t.questions.all{q->q.options.size==5&&q.options.any{it.id==q.correctAnswer}});check(t.profileVersion.contains(KangurCore.VERSION));check(t.maxPoints==t.questions.size*5);check(t.isDemoOffline)}
 }
 test("same-category grade change cannot reset history; exhaustion callback"){
  val a=full(3);val b=full(4);check(a.questions.map{it.subskills[0]}.intersect(b.questions.map{it.subskills[0]}.toSet()).isEmpty());val before=memory.toMap();var notified=false;KangurQuestions.onExhausted={notified=true};expect{full(3)};check(notified&&memory==before)
 }
 test("short and descriptive modes preserve answer mapping and rubrics"){
  for(mode in listOf("quick","open_training")){memory.clear();val t=OfflineQuestionBank.generateOfflineTest(ContestType.KANGUR,3,mode,null,5);check(t.questions.size==5);if(mode=="open_training")check(t.questions.all{it.options.isEmpty()&&it.type=="open_reasoning"&&it.correctAnswer.toLongOrNull()!=null&&it.scoringRubric!=null})}
 }
 test("write failure propagates instead of handing out repeated questions"){
  GenerationMemory.write={_,_->error("quota")};expect{full(3)};GenerationMemory.write={s,rows->memory[s]=rows}
 }
 test("read failure is not replaced by empty history"){
  GenerationMemory.read={_->error("bad history")};expect{full(3)};GenerationMemory.read={s->memory[s]?:emptyList()}
 }
 test("CUSTOM grade1 can omit Kangur, while normal invalid grade rejects"){check(KangurQuestions.getGenerators(1).isEmpty());expect{KangurQuestions.select(1,listOf(3),Random(1),DifficultyLevel.CONTEST)}}
 println("$checks native adapter checks passed (platform/JSON dependencies substituted)")
}
