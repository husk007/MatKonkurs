package regression

import com.example.data.generator.OfflineQuestionBank
import com.example.data.model.*

fun main() {
    var passed = 0
    fun verify(name: String, test: () -> Unit) {
        test()
        passed++
        println("PASS: $name")
    }
    val labels = mapOf(
        "quick" to "Szybki trening",
        "practice" to "Prze\u0107wicz to",
        "mistake_training" to "Trening b\u0142\u0119d\u00f3w",
        "open_training" to "Trening otwarty",
        "full" to "Pe\u0142ny arkusz"
    )
    for ((mode, label) in labels) verify("mode label and duration: $mode") {
        val test = OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK, 3, mode, null, 5)
        check(test.title.endsWith("($label)"))
        check(test.questions.size == if (mode == "full") 6 else 5)
        check(test.mode == mode && test.grade == 3)
        check(test.durationMinutes == when (mode) {
            "full" -> 60
            "open_training" -> 40
            else -> 15
        })
        check(test.maxPoints == 3 + test.questions.sumOf { it.points })
    }
    for (type in QuestionType.entries) verify("answer adaptation: ${type.typeId}") {
        val test = OfflineQuestionBank.generateOfflineTest(
            ContestType.ALFIK, 3, "quick", type.name, 5
        )
        for (question in test.questions) {
            check(question.type == type.typeId)
            when (type) {
                QuestionType.SINGLE_CHOICE, QuestionType.MULTIPLE_CHOICE -> {
                    check(question.options.size == 4)
                    check(question.options.single { it.id == question.correctAnswer }.text == "10")
                }
                QuestionType.TRUE_FALSE_STATEMENTS -> {
                    check(question.statements.size == 3 && question.options.isEmpty())
                    check(question.correctAnswer.split(',').count { it.endsWith(":T") } == 1)
                }
                else -> check(question.correctAnswer == "10" && question.options.isEmpty())
            }
        }
    }
    for (contest in ContestType.entries) verify("contest dispatch: ${contest.id}") {
        val test = OfflineQuestionBank.generateOfflineTest(contest, 3, "quick", null, 5)
        check(test.contestId == contest.id && test.questions.size == 5)
        check(test.questions.map { it.number } == (1..5).toList())
    }
    println("$passed scoped bank checks passed; fixture dependencies, not an APK build.")
}
