package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.ui.unit.sp
import com.example.data.model.Question
import com.example.data.model.QuestionEvaluation
import com.example.data.model.TestResult
import com.example.ui.components.MathText
import com.example.ui.components.VisualSpecRenderer
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.Screen

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ResultScreen(
    testResult: TestResult,
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val durationMinutes = testResult.durationSeconds / 60
    val durationSeconds = testResult.durationSeconds % 60
    val timeFormatted = String.format("%d min %02d s", durationMinutes, durationSeconds)

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = "Wyniki: ${testResult.contestName}",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                },
                actions = {
                    IconButton(
                        onClick = { viewModel.openPrintPreview() },
                        enabled = uiState.activeTest?.testId == testResult.testId,
                        modifier = Modifier.testTag("print_button")
                    ) {
                        Icon(Icons.Default.Print, contentDescription = "Drukuj arkusz")
                    }
                }
            )
        },
        bottomBar = {
            Surface(
                tonalElevation = 8.dp,
                shadowElevation = 8.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 8.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    OutlinedButton(
                        onClick = { viewModel.navigateTo(Screen.Home) },
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(horizontal = 4.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Default.Home, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(3.dp))
                        Text("Menu", fontSize = 12.sp, maxLines = 1)
                    }

                    Button(
                        onClick = { viewModel.viewResultInLeaderboard(testResult) },
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.tertiary),
                        modifier = Modifier.weight(1.1f),
                        contentPadding = PaddingValues(horizontal = 4.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Default.EmojiEvents, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(3.dp))
                        Text("Ranking", fontWeight = FontWeight.Bold, fontSize = 12.sp, maxLines = 1)
                    }

                    Button(
                        onClick = { viewModel.navigateTo(Screen.Home) },
                        modifier = Modifier.weight(1.1f),
                        contentPadding = PaddingValues(horizontal = 4.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(3.dp))
                        Text("Nowy test", fontSize = 12.sp, maxLines = 1)
                    }
                }
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp),
            contentPadding = PaddingValues(top = 16.dp, bottom = 100.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                val demo = testResult.isDemoOffline
                Surface(
                    color = if (demo) Color(0xFFFEF3C7) else Color(0xFFDCFCE7),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            if (demo) Icons.Default.WarningAmber else Icons.Default.CheckCircle,
                            contentDescription = null,
                            tint = if (demo) Color(0xFF92400E) else Color(0xFF16A34A)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = if (demo) {
                                "Tryb awaryjny offline. Wynik zapisano w historii, ale nie jest uwzględniany w rankingu."
                            } else {
                                val rank = testResult.rankingPosition
                                val total = testResult.totalRankParticipants
                                if (rank != null && total != null) {
                                    "Wynik zapisano. Miejsce w porównywalnym rankingu treningowym: $rank z $total."
                                } else {
                                    "Wynik został zapisany w historii i rankingu na tym urządzeniu."
                                }
                            },
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.Medium,
                            color = if (demo) Color(0xFF78350F) else Color(0xFF14532D)
                        )
                    }
                }
            }

            // Summary Card
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.primaryContainer
                    )
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = "${testResult.studentName} • Klasa ${testResult.grade}",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                        val modeLabel = when (testResult.mode) {
                            "quick" -> "Szybki trening"
                            "practice" -> "Przećwicz to"
                            "mistake_training" -> "Trening błędów"
                            "open_training" -> "Trening zadań otwartych"
                            else -> "Pełny arkusz"
                        }
                        Text(
                            text = "${testResult.contestName} ($modeLabel)",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.8f)
                        )

                        Spacer(modifier = Modifier.height(14.dp))

                        // Big Score
                        val scoreFormatted = String.format(java.util.Locale.US, "%.1f", testResult.totalPoints)
                            .replace(".0", "")
                            .replace(".", ",")
                        Text(
                            text = "$scoreFormatted / ${testResult.maxPoints} pkt",
                            style = MaterialTheme.typography.displaySmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = MaterialTheme.colorScheme.primary
                        )

                        Text(
                            text = "Wynik: ${String.format(java.util.Locale.US, "%.1f", testResult.percentage).replace(".", ",")}%",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = if (testResult.percentage >= 70) Color(0xFF16A34A) else MaterialTheme.colorScheme.primary
                        )

                        Spacer(modifier = Modifier.height(16.dp))

                        // Stats Grid Row
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceEvenly
                        ) {
                            StatItem(
                                label = "Poprawne",
                                value = testResult.correctCount.toString(),
                                color = Color(0xFF16A34A)
                            )
                            StatItem(
                                label = "Błędne",
                                value = testResult.wrongCount.toString(),
                                color = Color(0xFFDC2626)
                            )
                            StatItem(
                                label = "Pominięte",
                                value = testResult.skippedCount.toString(),
                                color = MaterialTheme.colorScheme.outline
                            )
                            StatItem(
                                label = "Czas",
                                value = timeFormatted,
                                color = MaterialTheme.colorScheme.onPrimaryContainer
                            )
                        }

                        Spacer(modifier = Modifier.height(14.dp))

                        Button(
                            onClick = { viewModel.viewResultInLeaderboard(testResult) },
                            enabled = !testResult.isDemoOffline,
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.secondary),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.EmojiEvents, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Pokaż to podejście w Rankingu", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            // Section Header
            item {
                Text(
                    text = "Szczegółowy przegląd odpowiedzi z pełną treścią",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
            }

            // List of Question Evaluations with fully explicit answers
            itemsIndexed(testResult.evaluations) { idx, eval ->
                EvaluationCard(
                    index = idx + 1,
                    eval = eval,
                    onPracticeSkill = { skill ->
                        viewModel.practiceSpecificSkill(skill)
                    }
                )
            }
        }
    }
}

@Composable
fun StatItem(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = value,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = color
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

@Composable
fun EvaluationCard(
    index: Int,
    eval: QuestionEvaluation,
    onPracticeSkill: (String) -> Unit
) {
    var expandedSolution by remember { mutableStateOf(!eval.isCorrect && !eval.isSkipped) }

    val statusColor = when {
        eval.isCorrect -> Color(0xFF16A34A)
        eval.isSkipped -> MaterialTheme.colorScheme.outline
        else -> Color(0xFFDC2626)
    }

    val statusLabel = when {
        eval.isCorrect -> "Poprawna (+${eval.pointsAwarded.toInt()} pkt)"
        eval.isSkipped -> "Pominięto (0 pkt)"
        else -> "Błąd (${String.format(java.util.Locale.US, "%.2f", eval.pointsAwarded).replace(".", ",")} pkt)"
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = androidx.compose.foundation.BorderStroke(1.5.dp, statusColor.copy(alpha = 0.6f))
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    color = statusColor.copy(alpha = 0.15f),
                    shape = RoundedCornerShape(6.dp)
                ) {
                    Text(
                        text = "Zadanie $index: $statusLabel",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = statusColor,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }

                Text(
                    text = eval.skill,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.outline
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Prompt
            MathText(
                text = eval.question.prompt,
                style = MaterialTheme.typography.bodyMedium
            )

            // Optional Visual Diagram
            eval.question.visual?.let {
                VisualSpecRenderer(visual = it)
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Two answers side by side / stacked with explicit text
            val studentFormatted = formatExplicitAnswer(eval.question, eval.studentAnswer)
            val correctFormatted = formatExplicitAnswer(eval.question, eval.question.correctAnswer)

            Surface(
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(12.dp)) {
                    // Twoja odpowiedź
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Top
                    ) {
                        Text(
                            text = "Twoja odpowiedź: ",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = studentFormatted,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold,
                            color = if (eval.isCorrect) Color(0xFF16A34A) else if (eval.isSkipped) MaterialTheme.colorScheme.outline else Color(0xFFDC2626)
                        )
                    }

                    Spacer(modifier = Modifier.height(6.dp))

                    // Poprawna odpowiedź
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Top
                    ) {
                        Text(
                            text = "Poprawna odpowiedź: ",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = correctFormatted,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF16A34A)
                        )
                    }
                }
            }

            // Explicit Options Breakdown if question has options
            if (eval.question.options.isNotEmpty()) {
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "Wszystkie warianty odpowiedzi do tego zadania:",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.outline,
                    fontWeight = FontWeight.Medium
                )
                Spacer(modifier = Modifier.height(4.dp))

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    eval.question.options.forEach { opt ->
                        val isChosenByUser = isOptionChosen(opt.id, eval.studentAnswer)
                        val isCorrectOpt = isOptionCorrect(opt.id, eval.question.correctAnswer)

                        val bg = when {
                            isCorrectOpt -> Color(0xFFDCFCE7)
                            isChosenByUser && !isCorrectOpt -> Color(0xFFFEE2E2)
                            else -> MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.25f)
                        }
                        val borderColor = when {
                            isCorrectOpt -> Color(0xFF16A34A)
                            isChosenByUser && !isCorrectOpt -> Color(0xFFDC2626)
                            else -> MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f)
                        }

                        Surface(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(8.dp),
                            color = bg,
                            border = androidx.compose.foundation.BorderStroke(1.dp, borderColor)
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "${opt.id})",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isCorrectOpt) Color(0xFF16A34A) else if (isChosenByUser) Color(0xFFDC2626) else MaterialTheme.colorScheme.onSurface
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = opt.text,
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = if (isCorrectOpt || isChosenByUser) FontWeight.Bold else FontWeight.Normal,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.weight(1f)
                                )
                                if (isCorrectOpt) {
                                    Text(
                                        text = "✔ Poprawna",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color(0xFF16A34A),
                                        fontWeight = FontWeight.Bold
                                    )
                                } else if (isChosenByUser) {
                                    Text(
                                        text = "❌ Wybrana",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color(0xFFDC2626),
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }
            }

            eval.openEvaluation?.let { openEval ->
                Spacer(modifier = Modifier.height(12.dp))
                Surface(
                    color = if (openEval.needsHumanReview) Color(0xFFFEF3C7)
                    else MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.5f),
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(10.dp)) {
                        Text(
                            text = if (openEval.needsHumanReview)
                                "Ocena treningowa AI — wymaga weryfikacji"
                            else
                                "Ocena rozwiązania otwartego",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Punkty: ${openEval.awardedPoints} / ${openEval.maxPoints}",
                            style = MaterialTheme.typography.bodySmall
                        )
                        if (openEval.feedbackForStudent.isNotBlank()) {
                            Text(
                                text = openEval.feedbackForStudent,
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                        if (openEval.missingCriteria.isNotEmpty()) {
                            Text(
                                text = "Do uzupełnienia: ${openEval.missingCriteria.joinToString("; ")}",
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                    }
                }
            }

            // Distractor reason for mistake
            if (!eval.isCorrect && !eval.isSkipped && !eval.distractorReason.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(12.dp))
                Surface(
                    color = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.5f),
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(10.dp),
                        verticalAlignment = Alignment.Top
                    ) {
                        Icon(
                            Icons.Default.Lightbulb,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.error,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Column {
                            Text(
                                text = "Co mogło pójść nie tak?",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.error
                            )
                            Text(
                                text = eval.distractorReason,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onErrorContainer
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            // Expandable Solution
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { expandedSolution = !expandedSolution }
                    .padding(vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = if (expandedSolution) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                    contentDescription = null,
                    modifier = Modifier.size(20.dp),
                    tint = MaterialTheme.colorScheme.primary
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = if (expandedSolution) "Ukryj pełne rozwiązanie krok po kroku" else "Pokaż pełne rozwiązanie krok po kroku",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold
                )
            }

            AnimatedVisibility(visible = expandedSolution) {
                Surface(
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 6.dp)
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(
                            text = "Jak to rozwiązać krok po kroku:",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        MathText(
                            text = eval.explanation,
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }

            // "Przećwicz to" button for wrong or skipped answers
            if (!eval.isCorrect) {
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = { onPracticeSkill(eval.skill) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Icon(Icons.Default.FitnessCenter, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Przećwicz to (3 nowe zadania: ${eval.skill})")
                }
            }
        }
    }
}

fun formatExplicitAnswer(question: Question, rawAnswer: String?): String {
    if (rawAnswer.isNullOrBlank()) return "(brak odpowiedzi – pominięto)"
    if (question.options.isEmpty()) return rawAnswer

    val trimmed = rawAnswer.trim()
    // Check single choice letter
    val singleLetterMatch = Regex("""^[A-Ea-e]""").find(trimmed)?.value?.uppercase()
    if (singleLetterMatch != null) {
        val opt = question.options.find { it.id.equals(singleLetterMatch, ignoreCase = true) }
        if (opt != null) {
            return "${opt.id}) ${opt.text}"
        }
    }

    // Check multiple choice comma-separated
    val parts = trimmed.split(",", ";", " ").map { it.trim().uppercase() }.filter { it.isNotEmpty() }
    val formattedParts = parts.mapNotNull { letter ->
        question.options.find { it.id.equals(letter, ignoreCase = true) }?.let { "${it.id}) ${it.text}" }
    }
    if (formattedParts.isNotEmpty()) {
        return formattedParts.joinToString(", ")
    }

    // Direct text search
    val foundByText = question.options.find { it.text.trim().equals(trimmed, ignoreCase = true) }
    if (foundByText != null) {
        return "${foundByText.id}) ${foundByText.text}"
    }

    return trimmed
}

fun isOptionChosen(optId: String, studentAnswer: String?): Boolean {
    if (studentAnswer.isNullOrBlank()) return false
    val letter = Regex("""^[A-Ea-e]""").find(studentAnswer.trim())?.value?.uppercase()
    if (letter != null && letter.equals(optId, ignoreCase = true)) return true
    val parts = studentAnswer.split(",", ";", " ").map { it.trim().uppercase() }
    return parts.contains(optId.uppercase())
}

fun isOptionCorrect(optId: String, correctAnswer: String): Boolean {
    val letter = Regex("""^[A-Ea-e]""").find(correctAnswer.trim())?.value?.uppercase()
    if (letter != null && letter.equals(optId, ignoreCase = true)) return true
    val parts = correctAnswer.split(",", ";", " ").map { it.trim().uppercase() }
    return parts.contains(optId.uppercase())
}
