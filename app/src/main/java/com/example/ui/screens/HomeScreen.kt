package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.generator.AiModelRemoteConfig
import com.example.data.generator.AiModelRouting
import com.example.data.generator.ContestRegistry
import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel
import com.example.data.model.TestMode
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.Screen
import com.example.ui.viewmodel.MIN_BULK_PAPER_COUNT
import com.example.ui.viewmodel.MAX_BULK_PAPER_COUNT

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    var showAdvanced by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // App Header / Hero Banner
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer
                ),
                shape = RoundedCornerShape(16.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = null,
                        modifier = Modifier.size(36.dp),
                        tint = MaterialTheme.colorScheme.primary
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "MatKonkurs",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                        Text(
                            text = "Trening do konkursów matematycznych szkół podstawowych",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.8f)
                        )
                    }
                    IconButton(onClick = { viewModel.navigateTo(Screen.Settings) }) {
                        Icon(
                            imageVector = Icons.Default.Settings,
                            contentDescription = "Ustawienia i baza arkuszy",
                            tint = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }
        }

        // 1. Student Name / Nickname
        item {
            OutlinedTextField(
                value = uiState.studentName,
                onValueChange = { viewModel.setStudentName(it) },
                label = { Text("Twoje imię lub pseudonim *") },
                placeholder = { Text("np. Zosia, Wojtek") },
                leadingIcon = {
                    Icon(Icons.Default.Person, contentDescription = null)
                },
                singleLine = true,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("student_name_input"),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary
                )
            )
            Text(
                text = "Prywatny trening rodzinny – nie zbieramy nazwisk ani danych osobowych.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.outline,
                modifier = Modifier.padding(start = 4.dp, top = 4.dp)
            )
        }

        // 2. Contest Selection
        item {
            Text(
                text = "Wybierz format konkursu",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(8.dp))
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                ContestType.entries.forEach { contest ->
                    val isSelected = uiState.selectedContest == contest
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { viewModel.selectContest(contest) },
                        shape = RoundedCornerShape(12.dp),
                        color = if (isSelected) MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)
                               else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                        border = androidx.compose.foundation.BorderStroke(
                            width = if (isSelected) 2.dp else 1.dp,
                            color = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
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
                                onClick = { viewModel.selectContest(contest) }
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = contest.displayName,
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                                )
                                Text(
                                    text = contest.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }
        }

        // 3. Grade Selection
        item {
            Text(
                text = "Klasa szkoły podstawowej",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(8.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(uiState.selectedContest.grades) { grade ->
                    val isSelected = uiState.selectedGrade == grade
                    FilterChip(
                        selected = isSelected,
                        onClick = { viewModel.selectGrade(grade) },
                        label = {
                            Text(
                                text = "Klasa $grade",
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                            )
                        },
                        leadingIcon = if (isSelected) {
                            { Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp)) }
                        } else null
                    )
                }
            }

            // Supplied OMJ papers are common rather than grade-specific.
            if (uiState.selectedContest == ContestType.OMJ) {
                Spacer(modifier = Modifier.height(8.dp))
                Card {
                    Text(
                        text = "Arkusze źródłowe OMJ w tej bazie nie mają osobnych wersji dla klas 6–8. Wybór klasy steruje poziomem treningu, ale nie resetuje historii użytych konstrukcji.",
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }
        }

        // 4. Contest Category / Stage if applicable
        item {
            val contest = uiState.selectedContest
            val grade = uiState.selectedGrade

            when (contest) {
                ContestType.PUCHACZ -> {
                    Text(
                        text = "Etap konkursu Puchacz Piotr",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("Etap 1", "Etap 2", "Etap 3 (Finał)")) { stage ->
                            val isSelected = uiState.selectedStage == stage || (uiState.selectedStage == null && stage == "Etap 1")
                            FilterChip(
                                selected = isSelected,
                                onClick = { viewModel.selectStageOrCategory(stage) },
                                label = { Text(stage) }
                            )
                        }
                    }
                }
                ContestType.OLIMPUS -> {
                    Text(text = "Sesja Olimpusa", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Spacer(modifier = Modifier.height(8.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("Sesja jesienna", "Sesja zimowa")) { session ->
                            val isSelected = uiState.selectedStage == session || (uiState.selectedStage == null && session == "Sesja jesienna")
                            FilterChip(selected = isSelected, onClick = { viewModel.selectStageOrCategory(session) }, label = { Text(session) })
                        }
                    }
                }
                ContestType.OMJ -> {
                    Text(
                        text = "Podtryb OMJ",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("Test OMJ", "Zadania otwarte")) { sub ->
                            val isSelected = uiState.selectedStage == sub || (uiState.selectedStage == null && sub == "Test OMJ")
                            FilterChip(
                                selected = isSelected,
                                onClick = { viewModel.selectStageOrCategory(sub) },
                                label = { Text(sub) }
                            )
                        }
                    }
                }
                else -> {
                    // Show detected category badge (e.g. Żaczek, Maluch, Beniamin, Kadet)
                    val profile = ContestRegistry.getProfile(contest, grade)
                    Surface(
                        color = MaterialTheme.colorScheme.secondaryContainer,
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = "Kategoria: ${profile.categoryName} • Czas: ${profile.durationMinutes} min",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSecondaryContainer,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                        )
                    }
                }
            }
        }

        // 5. Test Mode Selection
        item {
            Text(
                text = "Tryb testu",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(8.dp))
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(TestMode.FULL, TestMode.QUICK, TestMode.MISTAKE_TRAINING).forEach { mode ->
                    val isSelected = uiState.selectedMode == mode
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { viewModel.selectTestMode(mode) },
                        colors = CardDefaults.cardColors(
                            containerColor = if (isSelected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.4f)
                                           else MaterialTheme.colorScheme.surface
                        ),
                        border = androidx.compose.foundation.BorderStroke(
                            width = if (isSelected) 2.dp else 1.dp,
                            color = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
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
                                onClick = { viewModel.selectTestMode(mode) }
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Column {
                                Text(
                                    text = mode.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    text = mode.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }

            // Quick mode questions count slider
            if (uiState.selectedMode == TestMode.QUICK) {
                Spacer(modifier = Modifier.height(12.dp))
                Column {
                    Text(
                        text = "Liczba zadań w szybkim treningu: ${uiState.quickQuestionCount}",
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Medium
                    )
                    Slider(
                        value = uiState.quickQuestionCount.toFloat(),
                        onValueChange = { viewModel.setQuickQuestionCount(it.toInt()) },
                        valueRange = 5f..20f,
                        steps = 14
                    )
                }
            }
        }

        // 6. Advanced Settings Accordion
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { showAdvanced = !showAdvanced },
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.2f),
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Tune, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Ustawienia zaawansowane",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Medium
                        )
                    }
                    Icon(
                        imageVector = if (showAdvanced) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                        contentDescription = null
                    )
                }
            }

            AnimatedVisibility(visible = showAdvanced) {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surface
                    ),
                    border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Czasomierz egzaminacyjny",
                                style = MaterialTheme.typography.bodyMedium
                            )
                            Switch(
                                checked = uiState.timerEnabled,
                                onCheckedChange = { viewModel.setTimerEnabled(it) }
                            )
                        }

                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "Poziom trudności",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Medium
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(DifficultyLevel.entries) { diff ->
                                val isSel = uiState.difficultyLevel == diff
                                FilterChip(
                                    selected = isSel,
                                    onClick = { viewModel.setDifficulty(diff) },
                                    label = { Text(diff.label) }
                                )
                            }
                        }
                    }
                }
            }
        }

        // 8. Main Action Buttons: ROZWIĄŻ W APLIKACJI vs POBIERZ ARKUSZ PDF
        item {
            val isReady = !uiState.isGenerating
            val models = AiModelRouting.select(
                uiState.selectedContest, uiState.selectedGrade,
                uiState.difficultyLevel, uiState.selectedMode.id,
                AiModelRemoteConfig::get
            )
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(
                    text = "Co chcesz teraz zrobić?",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "AI: tworzenie ${models.generation}, sprawdzanie ${models.verification}. " +
                        "Niepoprawne arkusze są odrzucane. Generowanie zużywa limity Google.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                // Option 1: Interactive in-app test
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(enabled = isReady) {
                            if (uiState.selectedMode == TestMode.MISTAKE_TRAINING) {
                                viewModel.generateMistakeTraining()
                            } else {
                                viewModel.generateTest(openPrintDirectly = false)
                            }
                        },
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = if (isReady) 0.6f else 0.2f)
                    ),
                    shape = RoundedCornerShape(14.dp),
                    border = androidx.compose.foundation.BorderStroke(1.5.dp, MaterialTheme.colorScheme.primary)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            color = MaterialTheme.colorScheme.primary,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.size(44.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Default.PlayArrow, contentDescription = null, tint = Color.White)
                            }
                        }
                        Spacer(modifier = Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "ROZWIĄŻ W APLIKACJI",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Text(
                                text = "Interaktywny test na ekranie z zegarem, natychmiastowym wynikiem i rankingiem.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                // Option 2: Download PDF sheet for print
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(enabled = isReady) {
                            viewModel.generateTest(openPrintDirectly = true)
                        },
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = if (isReady) 0.5f else 0.2f)
                    ),
                    shape = RoundedCornerShape(14.dp),
                    border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            color = MaterialTheme.colorScheme.secondary,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.size(44.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Default.Print, contentDescription = null, tint = Color.White)
                            }
                        }
                        Spacer(modifier = Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "POBIERZ ARKUSZ PDF (DO DRUKU)",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.secondary
                            )
                            Text(
                                text = "Pobierz plik PDF na telefon lub wydrukuj na papierze do rozwiązania ołówkiem.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                // Option 3: bulk, offline-only print of several different papers (teacher/guardian tool)
                var bulkCount by rememberSaveable { mutableStateOf(10) }
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = if (isReady) 0.5f else 0.2f)
                    ),
                    shape = RoundedCornerShape(14.dp),
                    border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                ) {
                    Column(modifier = Modifier.fillMaxWidth().padding(14.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                color = MaterialTheme.colorScheme.tertiary,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.size(44.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.Print, contentDescription = null, tint = Color.White)
                                }
                            }
                            Spacer(modifier = Modifier.width(14.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "WYDRUKUJ WIELE ARKUSZY",
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.tertiary
                                )
                                Text(
                                    text = "Kilka różnych, niepowtarzających się arkuszy tej samej konkurencji i klasy naraz, bez AI — dla nauczyciela lub opiekuna do rozdania.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(10.dp))
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            IconButton(
                                enabled = isReady,
                                onClick = { bulkCount = (bulkCount - 1).coerceIn(MIN_BULK_PAPER_COUNT, MAX_BULK_PAPER_COUNT) }
                            ) { Icon(Icons.Default.Remove, contentDescription = "Mniej arkuszy") }
                            Text("$bulkCount arkuszy", fontWeight = FontWeight.Bold)
                            IconButton(
                                enabled = isReady,
                                onClick = { bulkCount = (bulkCount + 1).coerceIn(MIN_BULK_PAPER_COUNT, MAX_BULK_PAPER_COUNT) }
                            ) { Icon(Icons.Default.Add, contentDescription = "Więcej arkuszy") }
                            Spacer(modifier = Modifier.weight(1f))
                            Button(
                                enabled = isReady,
                                onClick = { viewModel.generateOfflineBulk(bulkCount) }
                            ) { Text("Generuj") }
                        }
                    }
                }
            }

            if (uiState.studentName.isBlank()) {
                Text(
                    text = "Możesz wpisać imię ucznia powyżej (domyślnie: Uczeń).",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.outline,
                    modifier = Modifier.padding(top = 4.dp, start = 4.dp)
                )
            }
        }

        // Legal Notice & Disclaimer
        item {
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "„MatKonkurs jest niezależnym narzędziem treningowym. Nazwy konkursów służą wyłącznie do określenia formatu ćwiczeń. Aplikacja nie jest oficjalnym serwisem organizatorów tych konkursów.”",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.outline,
                modifier = Modifier.padding(horizontal = 8.dp)
            )
        }
    }
}
