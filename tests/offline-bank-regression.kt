package regression
import com.example.data.generator.OfflineQuestionBank
import com.example.data.model.*
fun main() {
 var passed = 0
 fun verify(name: String, test: () -> Unit) { test(); passed++; println("PASS: $name") }
 val labels = mapOf("quick" to "Szybki trening", "practice" to "Prze\u0107wicz to", "mistake_training" to "Trening b\u0142\u0119d\u00f3w", "open_training" to "Trening otwarty", "full" to "Pe\u0142na d\u0142ugo\u015b\u0107 treningu")
 for ((mode,label) in labels) verify("mode label and duration: $mode") {
  val test = OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,3,mode,null,5)
  check(test.title.endsWith("($label)") && test.title.startsWith("[OFFLINE]") && test.isDemoOffline)
  check(test.questions.size == if(mode == "full") 6 else 5)
  check(test.mode == mode && test.grade == 3)
  check(test.durationMinutes == when(mode) { "full" -> 60; "open_training" -> 40; else -> 15 })
  check(test.maxPoints == 3 + test.questions.sumOf { it.points })
 }
 for (type in QuestionType.entries) verify("answer adaptation: ${type.typeId}") {
  val test = OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK,3,"quick",type.name,5)
  for (q in test.questions) {
   check(q.type == type.typeId)
   when(type) {
    QuestionType.SINGLE_CHOICE, QuestionType.MULTIPLE_CHOICE -> { check(q.options.size == 4); check(q.options.single { it.id == q.correctAnswer }.text == "10") }
    QuestionType.TRUE_FALSE_STATEMENTS -> { check(q.statements.size == 3 && q.options.isEmpty()); check(q.correctAnswer.split(',').count { it.endsWith(":T") } == 1) }
    else -> check(q.correctAnswer == "10" && q.options.isEmpty())
   }
  }
 }
 for (c in ContestType.entries) verify("contest dispatch: ${c.id}") {
  val test = OfflineQuestionBank.generateOfflineTest(c,3,"quick",null,5)
  check(test.contestId == c.id && test.questions.size == 5)
  check(test.questions.map { it.number } == (1..5).toList())
 }
 println("$passed scoped bank checks passed; fixture dependencies, not an APK build.")
}
