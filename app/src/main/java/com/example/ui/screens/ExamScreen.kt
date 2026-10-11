package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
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
import com.example.data.model.QuestionStatement
import com.example.ui.components.MathText
import com.example.ui.components.VisualSpecRenderer
import com.example.ui.viewmodel.MatKonkursViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ExamScreen(
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val test = uiState.activeTest ?: return
    val totalQuestions = test.questions.size
    val currentIndex = uiState.currentQuestionIndex
    val currentQuestion = test.questions.getOrNull(currentIndex) ?: return
    val isFlagged = uiState.flaggedQuestionIds.contains(currentQuestion.id)
    val currentAnswer = uiState.studentAnswers[currentQuestion.id] ?: ""

    // Format remaining or elapsed timer
    val minutes = if (uiState.timerEnabled) uiState.remainingSeconds / 60 else uiState.elapsedSeconds / 60
    val seconds = if (uiState.timerEnabled) uiState.remainingSeconds % 60 else uiState.elapsedSeconds % 60
    val timeFormatted = String.format("%02d:%02d", minutes, seconds)

    // Larger font scale for grades 1-2
    val promptFontSize = if (test.grade <= 2) 20.sp else 16.sp
    val promptLineHeight = if (test.grade <= 2) 28.sp else 24.sp

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = "${test.contestName} • Kl. ${test.grade}",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1
                        )
                        Text(
                            text = "Uczeń: ${uiState.studentName} • Zadanie ${currentIndex + 1} z $totalQuestions",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                },
                actions = {
                    // Timer Chip
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = if (uiState.timerEnabled && uiState.remainingSeconds < 300) MaterialTheme.colorScheme.errorContainer
                               else MaterialTheme.colorScheme.primaryContainer,
                        modifier = Modifier.padding(end = 8.dp)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.Timer,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                                tint = if (uiState.timerEnabled && uiState.remainingSeconds < 300) MaterialTheme.colorScheme.error
                                       else MaterialTheme.colorScheme.onPrimaryContainer
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = timeFormatted,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold,
                                color = if (uiState.timerEnabled && uiState.remainingSeconds < 300) MaterialTheme.colorScheme.onErrorContainer
                                       else MaterialTheme.colorScheme.onPrimaryContainer
                            )
                        }
                    }

                    // Direct Print / PDF button
                    IconButton(
                        onClick = { viewModel.openPrintPreview() },
                        modifier = Modifier.padding(end = 4.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Print,
                            contentDescription = "Pobierz PDF / Drukuj arkusz",
                            tint = MaterialTheme.colorScheme.primary
                        )
                    }

                    // Finish exam button
                    Button(
                        onClick = { viewModel.showSubmitDialog(true) },
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.secondary),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                        modifier = Modifier.testTag("submit_exam_button")
                    ) {
                        Text("Zakończ", style = MaterialTheme.typography.labelMedium)
                    }
                }
            )
        },
        bottomBar = {
            // Navigation bar with Poprzednie, Następne & Flag toggle
            Surface(
                tonalElevation = 8.dp,
                shadowElevation = 8.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedButton(
                            onClick = { viewModel.previousQuestion() },
                            enabled = currentIndex > 0,
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                            modifier = Modifier.testTag("prev_question_button")
                        ) {
                            Icon(Icons.Default.ArrowBack, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Poprzednie", maxLines = 1)
                        }

                        IconButton(
                            onClick = { viewModel.toggleFlagQuestion(currentQuestion.id) },
                            modifier = Modifier.testTag("flag_question_button")
                        ) {
                            Icon(
                                imageVector = if (isFlagged) Icons.Default.Bookmark else Icons.Default.BookmarkBorder,
                                contentDescription = "Oznacz do sprawdzenia",
                                tint = if (isFlagged) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        Button(
                            onClick = {
                                if (currentIndex < totalQuestions - 1) {
                                    viewModel.nextQuestion()
                                } else {
                                    viewModel.showSubmitDialog(true)
                                }
                            },
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                            modifier = Modifier.testTag("next_question_button")
                        ) {
                            Text(if (currentIndex < totalQuestions - 1) "Następne" else "Zakończ", maxLines = 1)
                            Spacer(modifier = Modifier.width(4.dp))
                            Icon(Icons.Default.ArrowForward, contentDescription = null, modifier = Modifier.size(16.dp))
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    // Question palette scrollable row
                    LazyRow(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        itemsIndexed(test.questions) { idx, q ->
                            val answered = !uiState.studentAnswers[q.id].isNullOrBlank()
                            val flagged = uiState.flaggedQuestionIds.contains(q.id)
                            val isCurrent = idx == currentIndex

                            val bgColor = when {
                                isCurrent -> MaterialTheme.colorScheme.primary
                                answered -> MaterialTheme.colorScheme.primaryContainer
                                else -> MaterialTheme.colorScheme.surfaceVariant
                            }

                            val textColor = when {
                                isCurrent -> MaterialTheme.colorScheme.onPrimary
                                answered -> MaterialTheme.colorScheme.onPrimaryContainer
                                else -> MaterialTheme.colorScheme.onSurfaceVariant
                            }

                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .background(bgColor, CircleShape)
                                    .border(
                                        width = if (flagged) 2.dp else 1.dp,
                                        color = if (flagged) MaterialTheme.colorScheme.tertiary else Color.Transparent,
                                        shape = CircleShape
                                    )
                                    .clickable { viewModel.setCurrentQuestionIndex(idx) },
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = (idx + 1).toString(),
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Normal,
                                    color = textColor
                                )
                            }
                        }
                    }
                }
            }
        }
    ) { innerPadding ->
        Column(
            modifier = modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp)
        ) {
            // Linear Progress Indicator
            val progress = (currentIndex + 1).toFloat() / totalQuestions.toFloat()
            LinearProgressIndicator(
                progress = progress,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
            )

            Spacer(modifier = Modifier.height(16.dp))

            // Question Card
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.surface
                ),
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    // Header row: Question number, points, skill badge
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            color = MaterialTheme.colorScheme.primaryContainer,
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Text(
                                text = "Zadanie ${currentIndex + 1} (${currentQuestion.points} pkt)",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                            )
                        }

                        Text(
                            text = currentQuestion.skill,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.outline
                        )
                    }

                    Spacer(modifier = Modifier.height(16.dp))

                    // Question Prompt
                    MathText(
                        text = currentQuestion.prompt,
                        fontSize = promptFontSize,
                        lineHeight = promptLineHeight,
                        style = MaterialTheme.typography.bodyLarge
                    )

                    // Optional Visual Diagram
                    currentQuestion.visual?.let { visual ->
                        VisualSpecRenderer(visual = visual)
                    }

                    Spacer(modifier = Modifier.height(20.dp))

                    // Answer Options (Single Choice A-E, Multiple Choice, or Numeric)
                    when (currentQuestion.type) {
                        "single_choice" -> {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                currentQuestion.options.forEach { opt ->
                                    val isSelected = currentAnswer == opt.id
                                    Surface(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable { viewModel.selectAnswer(currentQuestion.id, opt.id) },
                                        shape = RoundedCornerShape(12.dp),
                                        color = if (isSelected) MaterialTheme.colorScheme.primaryContainer
                                               else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                                        border = androidx.compose.foundation.BorderStroke(
                                            width = if (isSelected) 2.dp else 1.dp,
                                            color = if (isSelected) MaterialTheme.colorScheme.primary
                                                   else MaterialTheme.colorScheme.outlineVariant
                                        )
                                    ) {
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .padding(12.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            RadioButton(
                                                selected = isSelected,
                                                onClick = { viewModel.selectAnswer(currentQuestion.id, opt.id) }
                                            )
                                            Spacer(modifier = Modifier.width(8.dp))
                                            Text(
                                                text = "${opt.id})",
                                                style = MaterialTheme.typography.titleMedium,
                                                fontWeight = FontWeight.Bold,
                                                color = MaterialTheme.colorScheme.primary
                                            )
                                            Spacer(modifier = Modifier.width(8.dp))
                                            MathText(
                                                text = opt.text,
                                                style = MaterialTheme.typography.bodyLarge,
                                                color = MaterialTheme.colorScheme.onSurface
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        "multiple_choice" -> {
                            Text(
                                text = if (test.scoringModel == "olimpus")
                                    "Zaznacz wszystkie poprawne A-D. Może też nie być żadnej poprawnej odpowiedzi. Brak zaznaczenia oznacza wstrzymanie się od całego pytania (0 pkt)."
                                else "Uwaga: możliwa więcej niż jedna poprawna odpowiedź.",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.tertiary,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(bottom = 8.dp)
                            )
                            val explicitNone = test.scoringModel == "olimpus" && currentAnswer == "NONE"
                            val currentSelectedSet = if (explicitNone) emptySet() else currentAnswer.split(",", " ").map { it.trim().uppercase() }.filter { it.isNotBlank() }.toSet()
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                currentQuestion.options.forEach { opt ->
                                    val isChecked = currentSelectedSet.contains(opt.id)
                                    Surface(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable {
                                                val newSet = currentSelectedSet.toMutableSet()
                                                if (isChecked) newSet.remove(opt.id) else newSet.add(opt.id)
                                                viewModel.selectAnswer(
                                                    currentQuestion.id,
                                                    newSet.filter { it.isNotEmpty() }.sorted().joinToString(",")
                                                )
                                            },
                                        shape = RoundedCornerShape(12.dp),
                                        color = if (isChecked) MaterialTheme.colorScheme.primaryContainer
                                               else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                                        border = androidx.compose.foundation.BorderStroke(
                                            width = if (isChecked) 2.dp else 1.dp,
                                            color = if (isChecked) MaterialTheme.colorScheme.primary
                                                   else MaterialTheme.colorScheme.outlineVariant
                                        )
                                    ) {
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .padding(12.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Checkbox(
                                                checked = isChecked,
                                                onCheckedChange = { checked ->
                                                    val newSet = currentSelectedSet.toMutableSet()
                                                    if (checked) newSet.add(opt.id) else newSet.remove(opt.id)
                                                    viewModel.selectAnswer(
                                                        currentQuestion.id,
                                                        newSet.filter { it.isNotEmpty() }.sorted().joinToString(",")
                                                    )
                                                }
                                            )
                                            Spacer(modifier = Modifier.width(8.dp))
                                            Text(
                                                text = "${opt.id})",
                                                style = MaterialTheme.typography.titleMedium,
                                                fontWeight = FontWeight.Bold,
                                                color = MaterialTheme.colorScheme.primary
                                            )
                                            Spacer(modifier = Modifier.width(8.dp))
                                            MathText(
                                                text = opt.text,
                                                style = MaterialTheme.typography.bodyLarge
                                            )
                                        }
                                    }
                                }
                            }
                            if (test.scoringModel == "olimpus") {
                                Spacer(modifier = Modifier.height(10.dp))
                                Surface(
                                    modifier = Modifier.fillMaxWidth().clickable {
                                        viewModel.selectAnswer(currentQuestion.id, if (explicitNone) "" else "NONE")
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (explicitNone) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                                    border = androidx.compose.foundation.BorderStroke(
                                        width = if (explicitNone) 2.dp else 1.dp,
                                        color = if (explicitNone) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                    )
                                ) {
                                    Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                                        RadioButton(selected = explicitNone, onClick = {
                                            viewModel.selectAnswer(currentQuestion.id, if (explicitNone) "" else "NONE")
                                        })
                                        Spacer(modifier = Modifier.width(8.dp))
                                        Text("Żadna z odpowiedzi A-D nie jest poprawna")
                                    }
                                }
                            }
                        }

                        "true_false_statements" -> {
                            Text(
                                text = "Oceń prawdziwość każdego z poniższych zdań (Prawda / Fałsz):",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.tertiary,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(bottom = 8.dp)
                            )
                            val parsedMap = remember(currentAnswer) {
                                currentAnswer.split(",", ";", " ")
                                    .filter { it.contains(":") }
                                    .associate {
                                        val p = it.split(":")
                                        p[0].trim().lowercase() to p[1].trim().uppercase()
                                    }
                            }
                            val statementsList = if (currentQuestion.statements.isNotEmpty()) {
                                currentQuestion.statements
                            } else {
                                currentQuestion.options.map { QuestionStatement(it.id.lowercase(), it.text) }
                            }

                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                statementsList.forEach { stmt ->
                                    val key = stmt.id.lowercase()
                                    val chosen = parsedMap[key]
                                    Surface(
                                        modifier = Modifier.fillMaxWidth(),
                                        shape = RoundedCornerShape(12.dp),
                                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
                                        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                                    ) {
                                        Column(modifier = Modifier.padding(12.dp)) {
                                            Row(verticalAlignment = Alignment.Top) {
                                                Text(
                                                    text = "${stmt.id})",
                                                    style = MaterialTheme.typography.titleMedium,
                                                    fontWeight = FontWeight.Bold,
                                                    color = MaterialTheme.colorScheme.primary
                                                )
                                                Spacer(modifier = Modifier.width(8.dp))
                                                MathText(
                                                    text = stmt.text,
                                                    style = MaterialTheme.typography.bodyMedium,
                                                    modifier = Modifier.weight(1f)
                                                )
                                            }
                                            Spacer(modifier = Modifier.height(8.dp))
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.End,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                FilterChip(
                                                    selected = chosen == "T",
                                                    onClick = {
                                                        val newMap = parsedMap.toMutableMap()
                                                        if (chosen == "T") newMap.remove(key) else newMap[key] = "T"
                                                        val encoded = newMap.entries.joinToString(",") { "${it.key}:${it.value}" }
                                                        viewModel.selectAnswer(currentQuestion.id, encoded)
                                                    },
                                                    label = { Text("PRAWDA (T)") },
                                                    leadingIcon = if (chosen == "T") {
                                                        { Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp)) }
                                                    } else null
                                                )
                                                Spacer(modifier = Modifier.width(8.dp))
                                                FilterChip(
                                                    selected = chosen == "N",
                                                    onClick = {
                                                        val newMap = parsedMap.toMutableMap()
                                                        if (chosen == "N") newMap.remove(key) else newMap[key] = "N"
                                                        val encoded = newMap.entries.joinToString(",") { "${it.key}:${it.value}" }
                                                        viewModel.selectAnswer(currentQuestion.id, encoded)
                                                    },
                                                    label = { Text("FAŁSZ (N)") },
                                                    leadingIcon = if (chosen == "N") {
                                                        { Icon(Icons.Default.Close, contentDescription = null, modifier = Modifier.size(16.dp)) }
                                                    } else null
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        else -> {
                            // Numeric or open text
                            Column {
                                Text(
                                    text = if (currentQuestion.type == "open_reasoning") "Wpisz pełne rozumowanie i odpowiedź końcową:" else "Wpisz odpowiedź (liczbę lub wynik):",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Medium
                                )
                                Spacer(modifier = Modifier.height(8.dp))
                                OutlinedTextField(
                                    value = currentAnswer,
                                    onValueChange = { viewModel.selectAnswer(currentQuestion.id, it) },
                                    placeholder = { Text("Twoja odpowiedź...") },
                                    modifier = Modifier.fillMaxWidth(),
                                    minLines = if (currentQuestion.type == "open_reasoning") 4 else 1,
                                    singleLine = currentQuestion.type != "open_reasoning"
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // Confirmation dialog before submitting exam
    if (uiState.showSubmitConfirmDialog) {
        val answeredCount = uiState.studentAnswers.count { it.value.isNotBlank() }
        val unansweredCount = totalQuestions - answeredCount

        AlertDialog(
            onDismissRequest = { viewModel.showSubmitDialog(false) },
            icon = { Icon(Icons.Default.HelpOutline, contentDescription = null) },
            title = { Text("Czy na pewno chcesz zakończyć test?") },
            text = {
                Column {
                    Text("Odpowiedziałeś na $answeredCount z $totalQuestions zadań.")
                    if (unansweredCount > 0) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "Liczba pytań bez odpowiedzi: $unansweredCount.",
                            color = MaterialTheme.colorScheme.error,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "W konkursach takich jak Kangur lub Alfik za brak odpowiedzi nie traci się punktów, a za błędną odpowiedź odejmowane jest 25% wartości zadania.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.outline,
                            modifier = Modifier.padding(top = 4.dp)
                        )
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = { viewModel.submitExam() },
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                ) {
                    Text("Oddaj i sprawdź")
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.showSubmitDialog(false) }) {
                    Text("Wróć do pytań")
                }
            }
        )
    }
}
