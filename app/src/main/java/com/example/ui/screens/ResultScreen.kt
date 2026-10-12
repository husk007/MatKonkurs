package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.model.Question
import com.example.data.model.QuestionEvaluation
import com.example.data.model.TestResult
import com.example.ui.components.MathText
import com.example.ui.components.VisualSpecRenderer
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.Screen
import java.util.Locale

private fun pointsText(value: Double) = String.format(Locale.US, "%.2f", value).trimEnd('0').trimEnd('.').replace('.', ',')

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ResultScreen(testResult: TestResult, viewModel: MatKonkursViewModel, modifier: Modifier = Modifier) {
    val reviewed = testResult.evaluations.any { it.openEvaluation != null }
    val partial = testResult.evaluations.count { !it.isCorrect && !it.isSkipped && it.pointsAwarded > 0 }
    Scaffold(topBar = {
        TopAppBar(title = { Text("Wyniki: ${testResult.contestName}", style = MaterialTheme.typography.titleMedium) }, actions = {
            IconButton(onClick = { viewModel.openPrintPreview() }, modifier = Modifier.testTag("print_button")) {
                Icon(Icons.Default.Print, contentDescription = "Drukuj arkusz")
            }
        })
    }, bottomBar = {
        Surface(tonalElevation = 8.dp) {
            Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                OutlinedButton(onClick = { viewModel.navigateTo(Screen.Home) }, modifier = Modifier.weight(1f)) { Text("Menu") }
                if (!reviewed) Button(onClick = { viewModel.viewResultInLeaderboard(testResult) }, modifier = Modifier.weight(1f)) { Text("Ranking") }
                Button(onClick = { viewModel.generateTest() }, modifier = Modifier.weight(1f)) { Text("Nowy test") }
            }
        }
    }) { padding ->
        LazyColumn(modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
            contentPadding = PaddingValues(top = 16.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            item { Text("Wynik zapisano w historii na tym urz\u0105dzeniu.") }
            if (testResult.profileVersion.endsWith("-sourced-ai-v2")) item {
                Text(
                    "Ten arkusz AI powstał przed wzmocnieniem kontroli matematycznej. Starszy klucz odpowiedzi może zawierać błędy; zachowano historyczny wynik, ale nie traktuj go jako pewnej oceny ani porównania rankingowego.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error
                )
            }
            if (reviewed) item {
                Text("Odpowiedzi opisowe oceniono z pomoc\u0105 AI. Wynik i uzasadnienie s\u0105 oceniane osobno. To treningowa rubryka (50% + 50%), nie oficjalna ocena konkursowa ani ranking centralny. AI mo\u017ce si\u0119 pomyli\u0107.", style = MaterialTheme.typography.bodySmall)
            }
            item {
                Card(Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
                    Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("${testResult.studentName} \u2022 Klasa ${testResult.grade}", style = MaterialTheme.typography.titleMedium)
                        Text("${pointsText(testResult.totalPoints)} / ${testResult.maxPoints} pkt", style = MaterialTheme.typography.displaySmall)
                        Text("Wynik: ${pointsText(testResult.percentage)}%", style = MaterialTheme.typography.titleLarge)
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            StatItem("Poprawne", testResult.correctCount.toString(), Color(0xFF16A34A))
                            StatItem("Cz\u0119\u015bciowe", partial.toString(), MaterialTheme.colorScheme.tertiary)
                            StatItem("B\u0142\u0119dne", testResult.wrongCount.toString(), MaterialTheme.colorScheme.error)
                            StatItem("Pomini\u0119te", testResult.skippedCount.toString(), MaterialTheme.colorScheme.outline)
                        }
                        Text("Czas: ${testResult.durationSeconds / 60} min ${testResult.durationSeconds % 60} s")
                        if (!reviewed) OutlinedButton(onClick = { viewModel.viewResultInLeaderboard(testResult) }) { Text("Poka\u017c podej\u015bcie w rankingu lokalnym") }
                    }
                }
            }
            if (testResult.wrongCount > 0 || partial > 0) item {
                OutlinedButton(onClick = { viewModel.generateMistakeTraining() }, modifier = Modifier.fillMaxWidth()) {
                    Text("Trening b\u0142\u0119d\u00f3w")
                }
            }
            item { Text("Przegl\u0105d odpowiedzi", style = MaterialTheme.typography.titleLarge) }
            itemsIndexed(testResult.evaluations) { index, evaluation ->
                EvaluationCard(index + 1, evaluation, viewModel::practiceSpecificSkill)
            }
        }
    }
}

@Composable
fun StatItem(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = color)
        Text(label, style = MaterialTheme.typography.labelSmall)
    }
}

@Composable
fun EvaluationCard(index: Int, eval: QuestionEvaluation, onPracticeSkill: (String) -> Unit) {
    var expandedSolution by remember { mutableStateOf(!eval.isCorrect && !eval.isSkipped) }
    val partial = !eval.isCorrect && !eval.isSkipped && eval.pointsAwarded > 0
    val statusColor = when {
        eval.openEvaluation?.needsHumanReview == true -> MaterialTheme.colorScheme.outline
        eval.isCorrect -> Color(0xFF16A34A)
        eval.isSkipped -> MaterialTheme.colorScheme.outline
        partial -> MaterialTheme.colorScheme.tertiary
        else -> MaterialTheme.colorScheme.error
    }
    val label = when {
        eval.openEvaluation?.needsHumanReview == true -> "Do sprawdzenia"
        eval.isCorrect -> "Poprawna"
        eval.isSkipped -> "Pomini\u0119to"
        partial -> "Cz\u0119\u015bciowo poprawna"
        else -> "B\u0142\u0119dna"
    }
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = androidx.compose.foundation.BorderStroke(1.5.dp, statusColor.copy(alpha = .6f))) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Zadanie $index: $label (${pointsText(eval.pointsAwarded)} pkt)", color = statusColor, fontWeight = FontWeight.Bold)
            Text(eval.skill, style = MaterialTheme.typography.labelSmall)
            MathText(text = eval.question.prompt, style = MaterialTheme.typography.bodyMedium)
            eval.question.visual?.let { VisualSpecRenderer(visual = it) }
            if (eval.question.type == "true_false_statements") {
                Text("Oceniane stwierdzenia:", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                eval.question.statements.forEach { statement ->
                    Row(verticalAlignment = Alignment.Top) {
                        Text("${statement.id})", modifier = Modifier.width(24.dp), fontWeight = FontWeight.SemiBold)
                        MathText(text = statement.text, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                    }
                }
            }
            Surface(color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = .4f), shape = RoundedCornerShape(10.dp)) {
                Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    // Neutral text for incomplete reasoning: do not paint a correct number as an error.
                    Text("Twoja odpowied\u017a: ${formatExplicitAnswer(eval.question, eval.studentAnswer)}", fontWeight = FontWeight.Bold)
                    Text("Odpowied\u017a wzorcowa: ${formatExplicitAnswer(eval.question, eval.question.correctAnswer)}")
                }
            }
            eval.openEvaluation?.let { review ->
                Text("Ocena AI: wynik i uzasadnienie", fontWeight = FontWeight.Bold)
                Text(review.feedbackForStudent)
                if (review.matchedCriteria.isNotEmpty()) Text("Spe\u0142nione: ${review.matchedCriteria.joinToString("; ")}", style = MaterialTheme.typography.bodySmall)
                if (review.missingCriteria.isNotEmpty()) Text("Do uzupe\u0142nienia: ${review.missingCriteria.joinToString("; ")}", style = MaterialTheme.typography.bodySmall)
            }
            if (eval.question.options.isNotEmpty()) {
                Text("Warianty odpowiedzi", style = MaterialTheme.typography.labelMedium)
                eval.question.options.forEach { option ->
                    val chosen = isOptionChosen(option.id, eval.studentAnswer)
                    val correct = isOptionCorrect(option.id, eval.question.correctAnswer)
                    Text("${option.id}) ${option.text}" + if (correct) " - poprawna" else if (chosen) " - wybrana" else "",
                        color = if (correct) Color(0xFF16A34A) else if (chosen) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface)
                }
            }
            if (eval.openEvaluation == null && !eval.isCorrect && !eval.isSkipped && !eval.distractorReason.isNullOrBlank()) {
                Text(eval.distractorReason, style = MaterialTheme.typography.bodySmall)
            }
            Text(if (expandedSolution) "Ukryj rozwi\u0105zanie" else "Poka\u017c pe\u0142ne rozwi\u0105zanie krok po kroku",
                color = MaterialTheme.colorScheme.primary, modifier = Modifier.clickable { expandedSolution = !expandedSolution })
            AnimatedVisibility(expandedSolution) { MathText(text = eval.explanation, style = MaterialTheme.typography.bodyMedium) }
            if (!eval.isCorrect) OutlinedButton(onClick = { onPracticeSkill(eval.skill) }, modifier = Modifier.fillMaxWidth()) {
                Text("Prze\u0107wicz to (3 nowe zadania: ${eval.skill})")
            }
        }
    }
}

fun formatExplicitAnswer(question: Question, rawAnswer: String?): String {
    if (rawAnswer.isNullOrBlank()) return "(brak odpowiedzi - pominięto)"
    if (question.type == "true_false_statements") {
        val answers = rawAnswer.split(',', ';').mapNotNull { token ->
            val match = Regex("""(?i)^\s*([a-z])\s*[:=]\s*([TN])\s*$""").matchEntire(token.trim())
                ?: return@mapNotNull null
            match.groupValues[1].lowercase() to match.groupValues[2].uppercase()
        }.toMap()
        val order = question.statements.map { it.id.lowercase() }.ifEmpty { listOf("a", "b", "c") }
        val readable = order.mapNotNull { id ->
            when (answers[id]) {
                "T" -> "$id) Prawda"
                "N" -> "$id) Fałsz"
                else -> null
            }
        }
        return if (readable.isNotEmpty()) readable.joinToString("; ") else rawAnswer
    }
    if (question.type == "multiple_choice" && rawAnswer.equals("NONE", true)) return "żadna z A-D"
    if (question.options.isEmpty()) return rawAnswer
    val parts = rawAnswer.trim().split(Regex("[,;\\s]+"))
    val options = parts.mapNotNull { part -> question.options.find { it.id.equals(part.trim('(', ')', '[', ']', '.'), true) } }
    if (options.size == parts.size) return options.joinToString(", ") { "${it.id}) ${it.text}" }
    return question.options.find { it.text.trim().equals(rawAnswer.trim(), true) }?.let { "${it.id}) ${it.text}" } ?: rawAnswer
}
fun isOptionChosen(optId: String, studentAnswer: String?): Boolean = studentAnswer.orEmpty()
    .split(Regex("[,;\\s]+" )).any { it.trim('(', ')', '[', ']', '.').equals(optId, true) }
fun isOptionCorrect(optId: String, correctAnswer: String): Boolean = isOptionChosen(optId, correctAnswer)
