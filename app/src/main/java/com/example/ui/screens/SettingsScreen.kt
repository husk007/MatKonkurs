package com.example.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.generator.ReferenceArchiveService
import com.example.data.generator.SharedReferenceLibraryService
import com.example.data.local.ReferenceSheetEntity
import com.example.data.model.ContestType
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.Screen

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val importState by viewModel.referenceImportState.collectAsState()
    val syncState by viewModel.referenceLibrarySyncState.collectAsState()
    val sheets by viewModel.referenceSheets.collectAsState()
    val sharedCount = sheets.count {
        it.sourceType == SharedReferenceLibraryService.SOURCE_TYPE_SHARED
    }
    val localCount = sheets.size - sharedCount
    var pdfUrl by rememberSaveable { mutableStateOf("") }
    var editingSheet by remember { mutableStateOf<ReferenceSheetEntity?>(null) }

    val pdfPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) viewModel.importReferencePdf(uri)
    }

    Column(
        modifier = modifier.fillMaxSize()
    ) {
        TopAppBar(
            title = { Text("Ustawienia i baza arkuszy") },
            navigationIcon = {
                IconButton(onClick = { viewModel.navigateTo(Screen.Home) }) {
                    Icon(Icons.Default.ArrowBack, contentDescription = "Wróć")
                }
            }
        )

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp),
            contentPadding = PaddingValues(bottom = 48.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.primaryContainer
                    )
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            "Baza rzeczywistych arkuszy",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            "Zaimportowany PDF jest analizowany przez AI tylko po to, aby zbudować abstrakcyjny profil konkursu. Potwierdzone profile standardowych konkursów są synchronizowane ze wspólną bazą Firestore, dzięki czemu wszystkie instalacje korzystają z tej samej wiedzy. Do chmury nie trafia PDF, lokalna nazwa pliku, adres źródłowy ani dane dziecka.",
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                }
            }

            item { AccountProfilesSection(viewModel) }

            // WP-18A: separate guarded backend importer; legacy Room importer below stays intact.
            item { AndroidPrivateSourceImportSection() }

            item {
                Card {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            "Wspólna baza MatKonkurs",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            "Wspólne profile w cache: $sharedCount • lokalne: $localCount",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Text(
                            "Firestore jest źródłem wspólnej wiedzy, a Room przechowuje jej lokalną kopię do działania offline.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )

                        if (syncState.isSyncing) {
                            Spacer(Modifier.height(10.dp))
                            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                        }
                        syncState.statusMessage?.takeIf { it.isNotBlank() }?.let { message ->
                            Spacer(Modifier.height(8.dp))
                            Text(
                                message,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        syncState.errorMessage?.takeIf { it.isNotBlank() }?.let { message ->
                            Spacer(Modifier.height(8.dp))
                            Text(
                                message,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.error
                            )
                        }

                        Spacer(Modifier.height(10.dp))
                        OutlinedButton(
                            onClick = viewModel::syncSharedReferenceLibrary,
                            enabled = !syncState.isSyncing,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (syncState.isSyncing) "Synchronizacja..." else "Synchronizuj teraz")
                        }
                    }
                }
            }

            item {
                Card {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            "Import z internetu",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = pdfUrl,
                            onValueChange = { pdfUrl = it },
                            label = { Text("Bezpośredni link HTTPS do PDF") },
                            placeholder = { Text("https://.../arkusz.pdf") },
                            singleLine = true,
                            enabled = !importState.isImporting,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Spacer(Modifier.height(8.dp))
                        Button(
                            onClick = { viewModel.importReferencePdfUrl(pdfUrl) },
                            enabled = !importState.isImporting && pdfUrl.trim().startsWith("https://"),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.PictureAsPdf, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text("Pobierz i przeanalizuj PDF")
                        }

                        Spacer(Modifier.height(16.dp))
                        HorizontalDivider()
                        Spacer(Modifier.height(16.dp))

                        Text(
                            "Import z urządzenia",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(8.dp))
                        OutlinedButton(
                            onClick = { pdfPicker.launch(arrayOf("application/pdf")) },
                            enabled = !importState.isImporting,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.UploadFile, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text("Wybierz plik PDF")
                        }
                        Text(
                            "Maksymalny rozmiar pliku: 12 MB.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            if (importState.isImporting) {
                item {
                    Card {
                        Column(modifier = Modifier.padding(16.dp)) {
                            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                            Spacer(Modifier.height(8.dp))
                            Text(
                                importState.statusMessage ?: "Analizuję arkusz...",
                                style = MaterialTheme.typography.bodyMedium
                            )
                        }
                    }
                }
            } else if (!importState.errorMessage.isNullOrBlank()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.errorContainer
                        )
                    ) {
                        Text(
                            importState.errorMessage.orEmpty(),
                            modifier = Modifier.padding(16.dp),
                            color = MaterialTheme.colorScheme.onErrorContainer
                        )
                    }
                }
            } else if (!importState.statusMessage.isNullOrBlank()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.secondaryContainer
                        )
                    ) {
                        Text(
                            importState.statusMessage.orEmpty(),
                            modifier = Modifier.padding(16.dp),
                            color = MaterialTheme.colorScheme.onSecondaryContainer
                        )
                    }
                }
            }

            item {
                Card {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            "Dodatkowe wytyczne dla generatora",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            "To pole zastępuje materiały referencyjne, które wcześniej były widoczne na ekranie głównym. Możesz tu dopisać własne preferencje; profil z zaimportowanych arkuszy jest dodawany automatycznie.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = uiState.referenceText,
                            onValueChange = viewModel::setReferenceText,
                            label = { Text("Własne wskazówki") },
                            placeholder = { Text("np. więcej geometrii i mniej zadań rachunkowych") },
                            minLines = 3,
                            maxLines = 8,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            item {
                val confirmed = sheets.count { it.isConfirmed }
                val pending = sheets.size - confirmed
                Column {
                    Text(
                        "Arkusze na tym urządzeniu",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        "Wspólne: $sharedCount • potwierdzone łącznie: $confirmed • do sprawdzenia: $pending",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            if (sheets.isEmpty()) {
                item {
                    Card {
                        Text(
                            "Baza jest jeszcze pusta. Dodaj pierwszy arkusz PDF, a AI rozpozna konkurs, klasę i pozostałe cechy.",
                            modifier = Modifier.padding(16.dp),
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                }
            } else {
                items(sheets, key = { it.id }) { sheet ->
                    val isShared =
                        sheet.sourceType == SharedReferenceLibraryService.SOURCE_TYPE_SHARED
                    ReferenceSheetCard(
                        sheet = sheet,
                        onEdit = if (isShared) null else ({ editingSheet = sheet }),
                        onDelete = if (isShared) null else ({ viewModel.deleteReferenceSheet(sheet.id) })
                    )
                }
            }
            item { HuskMark() }
        }
    }

    editingSheet?.let { sheet ->
        ReferenceMetadataDialog(
            sheet = sheet,
            onDismiss = { editingSheet = null },
            onConfirm = { contestId, grades, stage, year ->
                viewModel.confirmReferenceMetadata(
                    id = sheet.id,
                    contestId = contestId,
                    grades = grades,
                    stage = stage,
                    year = year
                )
                editingSheet = null
            }
        )
    }
}

@Composable
private fun ReferenceSheetCard(
    sheet: ReferenceSheetEntity,
    onEdit: (() -> Unit)?,
    onDelete: (() -> Unit)?
) {
    val contest = sheet.contestId?.let { id ->
        ContestType.entries.firstOrNull { it.id == id }
    }
    val confidence = (sheet.confidence * 100).toInt().coerceIn(0, 100)
    val grades = ReferenceArchiveService.decodeGrades(sheet.gradesCsv)
    val isShared = sheet.sourceType == SharedReferenceLibraryService.SOURCE_TYPE_SHARED
    val canShare = SharedReferenceLibraryService.isShareable(sheet)

    Card(
        colors = CardDefaults.cardColors(
            containerColor = if (sheet.isConfirmed) {
                MaterialTheme.colorScheme.surface
            } else {
                MaterialTheme.colorScheme.tertiaryContainer
            }
        )
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.Top) {
                Icon(
                    Icons.Default.PictureAsPdf,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary
                )
                Spacer(Modifier.width(10.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        sheet.title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        sheet.sourceLabel,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Default.Delete, contentDescription = "Usuń arkusz")
                    }
                }
            }

            Spacer(Modifier.height(8.dp))
            Text(
                buildString {
                    append(contest?.displayName ?: "Konkurs nierozpoznany")
                    when {
                        grades.size == 1 -> append(" • klasa ${grades.first()}")
                        grades.size > 1 -> append(" • klasy ${grades.joinToString(", ")}")
                    }
                    sheet.stage?.takeIf { it.isNotBlank() }?.let { append(" • $it") }
                    sheet.year?.let { append(" • $it") }
                },
                style = MaterialTheme.typography.bodyMedium
            )
            Text(
                "AI: pewność $confidence% • ${sheet.questionCount?.let { "$it zadań" } ?: "liczba zadań nieustalona"}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Spacer(Modifier.height(8.dp))
            Surface(
                color = when {
                    isShared -> MaterialTheme.colorScheme.primaryContainer
                    sheet.isConfirmed -> MaterialTheme.colorScheme.secondaryContainer
                    else -> MaterialTheme.colorScheme.errorContainer
                },
                shape = MaterialTheme.shapes.small
            ) {
                Text(
                    when {
                        isShared -> "Wspólna baza • cache lokalny"
                        sheet.isConfirmed && canShare -> "Używany lokalnie • oczekuje na synchronizację"
                        sheet.isConfirmed -> "Używany lokalnie"
                        else -> "Wymaga potwierdzenia metadanych"
                    },
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                    style = MaterialTheme.typography.labelMedium
                )
            }

            if (onEdit != null) {
                Spacer(Modifier.height(8.dp))
                TextButton(onClick = onEdit) {
                    Icon(Icons.Default.Edit, contentDescription = null)
                    Spacer(Modifier.width(6.dp))
                    Text(if (sheet.isConfirmed) "Edytuj metadane" else "Uzupełnij i potwierdź")
                }
            }
        }
    }
}

@Composable
private fun ReferenceMetadataDialog(
    sheet: ReferenceSheetEntity,
    onDismiss: () -> Unit,
    onConfirm: (contestId: String, grades: List<Int>, stage: String?, year: Int?) -> Unit
) {
    var contestId by remember(sheet.id) {
        mutableStateOf(sheet.contestId ?: ContestType.KANGUR.id)
    }
    var contestMenuExpanded by remember { mutableStateOf(false) }
    val selectedContest = ContestType.entries.firstOrNull { it.id == contestId } ?: ContestType.KANGUR

    var selectedGrades by remember(sheet.id) {
        mutableStateOf(
            ReferenceArchiveService.decodeGrades(sheet.gradesCsv)
                .filter { it in selectedContest.grades }
                .toSet()
        )
    }
    var stage by remember(sheet.id) { mutableStateOf(sheet.stage.orEmpty()) }
    var yearText by remember(sheet.id) { mutableStateOf(sheet.year?.toString().orEmpty()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Metadane arkusza") },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    "AI wstępnie rozpoznało dane. Popraw je, jeśli są niepełne lub błędne.",
                    style = MaterialTheme.typography.bodySmall
                )

                Box(modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(
                        onClick = { contestMenuExpanded = true },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(selectedContest.displayName)
                    }
                    DropdownMenu(
                        expanded = contestMenuExpanded,
                        onDismissRequest = { contestMenuExpanded = false }
                    ) {
                        ContestType.entries.forEach { contest ->
                            DropdownMenuItem(
                                text = { Text(contest.displayName) },
                                onClick = {
                                    contestId = contest.id
                                    selectedGrades = selectedGrades.filter { it in contest.grades }.toSet()
                                    stage = when (contest) {
                                        ContestType.PUCHACZ -> stage.takeIf {
                                            it in setOf("Etap 1", "Etap 2", "Etap 3 (Finał)")
                                        }.orEmpty()
                                        ContestType.OMJ -> stage.takeIf {
                                            it in setOf("Test OMJ", "Zadania otwarte")
                                        }.orEmpty()
                                        else -> stage
                                    }
                                    contestMenuExpanded = false
                                }
                            )
                        }
                    }
                }

                Text("Klasy objęte arkuszem", fontWeight = FontWeight.Medium)
                Text(
                    "Możesz zaznaczyć więcej niż jedną klasę, jeśli ten sam arkusz obowiązuje kilka roczników.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(selectedContest.grades) { value ->
                        val isSelected = value in selectedGrades
                        FilterChip(
                            selected = isSelected,
                            onClick = {
                                selectedGrades = if (isSelected) {
                                    if (selectedGrades.size > 1) selectedGrades - value else selectedGrades
                                } else {
                                    selectedGrades + value
                                }
                            },
                            label = { Text(value.toString()) }
                        )
                    }
                }

                when (selectedContest) {
                    ContestType.PUCHACZ -> {
                        val stages = listOf("Etap 1", "Etap 2", "Etap 3 (Finał)")
                        Text("Etap", fontWeight = FontWeight.Medium)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(stages) { value ->
                                FilterChip(
                                    selected = stage == value,
                                    onClick = { stage = value },
                                    label = { Text(value) }
                                )
                            }
                        }
                    }
                    ContestType.OMJ -> {
                        val stages = listOf("Test OMJ", "Zadania otwarte")
                        Text("Podtyp", fontWeight = FontWeight.Medium)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(stages) { value ->
                                FilterChip(
                                    selected = stage == value,
                                    onClick = { stage = value },
                                    label = { Text(value) }
                                )
                            }
                        }
                    }
                    else -> {
                        OutlinedTextField(
                            value = stage,
                            onValueChange = { stage = it },
                            label = { Text("Etap / podtyp (opcjonalnie)") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }

                OutlinedTextField(
                    value = yearText,
                    onValueChange = { value ->
                        yearText = value.filter { it.isDigit() }.take(4)
                    },
                    label = { Text("Rok (opcjonalnie)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            val stageIsValid = when (selectedContest) {
                ContestType.PUCHACZ -> stage in setOf("Etap 1", "Etap 2", "Etap 3 (Finał)")
                ContestType.OMJ -> stage in setOf("Test OMJ", "Zadania otwarte")
                else -> true
            }
            Button(
                enabled = selectedGrades.isNotEmpty() && stageIsValid,
                onClick = {
                    onConfirm(
                        contestId,
                        selectedGrades.sorted(),
                        stage.trim().takeIf { it.isNotBlank() },
                        yearText.toIntOrNull()?.takeIf { it in 1990..2100 }
                    )
                }
            ) {
                Text("Zapisz i używaj")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Anuluj")
            }
        }
    )
}
