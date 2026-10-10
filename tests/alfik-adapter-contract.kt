package regression
import com.example.data.generator.*
import com.example.data.model.*
import kotlin.random.Random
fun main() {
 var checks=0
 fun test(name:String,f:()->Unit){f();checks++;println("PASS $name")}
 val store=mutableMapOf<String,List<List<String>>>()
 GenerationMemory.read={store[it].orEmpty()};GenerationMemory.write={s,p->store[s]=p}
 test("Full production bank and adapter create all primary grades") {
  for(g in 1..8){
   store.clear()
   val a=OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,g,"full",null)
   val b=OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,g,"full",null)
   check(a.questions.size==TestAlfikCatalog.data.profile(g).count)
   check(a.questions.map{it.subskills.first()}.toSet().intersect(b.questions.map{it.subskills.first()}.toSet()).isEmpty())
   check(a.questions.all{q->q.options.size==(if(g==1)4 else 5)&&q.options.count{it.id==q.correctAnswer}==1})
   check(a.profileVersion.contains(AlfikCore.VERSION)&&a.isDemoOffline&&a.maxPoints==a.questions.sumOf{it.points}+a.startPoints)
  }
 }
 test("Upgrade retains the prior version history key and excludes those patterns") {
  store.clear()
  val scope="alfik:3:alfik-sources-2026-v1:offline"
  val prev=AlfikCore.select(TestAlfikCatalog.data,3,List(27){3+it/9},19L).map{it.family}
  store[scope]=listOf(prev)
  val next=OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,3,"full",null)
  check(next.questions.map{it.subskills.first().removePrefix("mechanism:alfik-")}.none{it in prev})
  check(store[scope]!!.size==2)
 }
 test("Exhaustion is reported without fallback or a history rewrite") {
  store.clear();var signalled=false;AlfikQuestions.onExhausted={signalled=true}
  repeat(2){OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,8,"full",null)}
  val before=store.toMap();check(runCatching{OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,8,"full",null)}.exceptionOrNull() is AlfikCore.Exhausted)
  check(signalled&&store==before)
 }
 test("Explicit open practice adaptation keeps solved result rather than answer letter") {
  store.clear();val ex=OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,3,"open_training",null,5)
  check(ex.questions.all{it.type=="open_reasoning"&&it.options.isEmpty()&&it.correctAnswer.toLongOrNull()!=null&&it.scoringRubric!=null})
 }
 test("Grade histories are isolated") {
  store.clear();repeat(2){OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,3,"full",null)}
  check(OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,2,"full",null).questions.size==24)
 }
 test("Persistence failure cannot hand out a falsely reserved paper") {
  GenerationMemory.read={emptyList()};GenerationMemory.write={_,_->error("storage failure")}
  check(runCatching{AlfikQuestions.select(3,listOf(3,4,5),Random(1),DifficultyLevel.CONTEST)}.isFailure)
 }
 test("No installed persistence adapter is a stateless library call, not a fake history") {
  GenerationMemory.read=null;GenerationMemory.write=null
  repeat(5){check(AlfikQuestions.select(3,List(9){3},Random(42),DifficultyLevel.GENTLE).size==9)}
 }
 println("$checks adapter checks passed; real production engine, bank and memory; model/profile/catalog-loader API doubles.")
}
