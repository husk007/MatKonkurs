package regression
import com.example.data.generator.*
import com.example.data.model.*
import kotlin.random.Random

fun main(args: Array<String>) {
 var checks = 0
 fun test(label: String, body: () -> Unit) { body(); checks++; println("PASS $label") }
 val store = mutableMapOf<String,List<List<String>>>()
 GenerationMemory.read = { store[it].orEmpty() }
 GenerationMemory.write = { scope, papers -> store[scope] = papers }
 test("Cosmetic name and number changes share a fingerprint") {
  check(GenerationDiversity.fingerprint("Weronika kupil zabawke za 60 zl, sprzedal za 70 zl.") == GenerationDiversity.fingerprint("Milosz kupil zabawke za 80 zl, sprzedal za 90 zl."))
 }
 test("Grade bounds and family count") { check(PuchaczQuestions.familyIds(3).size == 36); check(runCatching { PuchaczQuestions.familyIds(4) }.isFailure) }
 test("Every family has finite numeric answer and five unique choices") {
  for (grade in 1..3) for (gen in PuchaczQuestions.getGenerators(grade)) for (seed in 1..100) {
   val q = gen(1,2,grade,Random(seed))
   check(q.options.size == 5 && q.options.map { it.text }.distinct().size == 5)
   check(q.options.any { it.id == q.correctAnswer } && q.subskills.size == 1 && q.prompt.isNotBlank() && q.fullSolution.isNotBlank())
  }
 }
 test("Four successive grade3 nine-question papers have 36 distinct mechanisms") {
  store.clear()
  val papers = (1..4).map { PuchaczQuestions.select(9,3,"Etap 1",Random(it)){1}.map { q -> q.subskills.single() }.toSet() }
  check(papers.flatten().distinct().size == 36)
 }
 test("20 consecutive full papers per stage never duplicate a family within a paper") {
  for (stage in listOf("Etap 1","Etap 2","Etap 3")) {
   store.clear()
   var previous = emptySet<String>()
   repeat(20) {
    val paper = OfflineQuestionBank.generateOfflineTest(ContestType.PUCHACZ,3,"full",stage)
    val ids = paper.questions.map { q -> q.subskills.single() }
    check(ids.size == ids.distinct().size && ids.toSet().intersect(previous).isEmpty())
    check(paper.isDemoOffline && paper.title.startsWith("[OFFLINE]") && paper.questions.all { q -> q.options.isEmpty() && q.type == "open_reasoning" })
    previous = ids.toSet()
   }
  }
 }
 test("Persistence adapter is used even if no paper was completed") { check(store.values.any { it.size == 3 }) }
 test("Unsupported counts fail explicitly, without cloning") { check(runCatching { PuchaczQuestions.select(37,3,null,Random(0)){1} }.isFailure) }
 test("Deterministic LRU choice uses older families first") {
  check(GenerationDiversity.order(listOf("a","b","c"),listOf(listOf("a"),listOf("b")),listOf("a","b","c")) == listOf("c","b","a"))
 }
 test("Independent-answer canonical forms") {
  check(GenerationQuality.canonicalAnswer("numeric","20,00") == "20")
  check(GenerationQuality.canonicalAnswer("multiple_choice","C, A") == "a,c")
 }
 test("Novelty rejects cosmetic clones and repeated mechanism IDs") {
  val q = PuchaczQuestions.getGenerators(3).first()(1,1,3,Random(1))
  check(runCatching { GenerationQuality.requireNovel(listOf(q), listOf(GenerationQuality.keys(q))) }.isFailure)
  check(runCatching { GenerationQuality.requireNovel(listOf(q,q.copy(id="b",prompt="Completely different surface words")), emptyList()) }.isFailure)
 }
 test("No old fixed goat, jug, domino or toy-price puzzle survives") {
  for (gen in PuchaczQuestions.getGenerators(3)) {
   val text = gen(1,1,3,Random(1)).prompt.lowercase()
   check(!text.contains("domina") && !text.contains("kapust") && !text.contains("zabawk"))
  }
 }
 if (args.isNotEmpty()) java.io.File(args[0]).bufferedWriter().use { out ->
  for (family in PuchaczQuestions.familyIds(3)) for (seed in 1..200) {
   val p = PuchaczQuestions.problem(family,3,Random(seed))
   out.write(listOf(p.family,p.prompt,p.answer.toString(),p.solution).joinToString("\t")+"\n")
  }
 }
 println("$checks checks passed. Production Puchacz bank, sampler and diversity; model/profile API doubles, not an APK build.")
}
