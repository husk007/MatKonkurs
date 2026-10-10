package com.example.ui.screens

import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.diagnostics.AndroidDiagnostics
import com.example.ui.viewmodel.DiagnosticExportViewModel
import com.example.ui.viewmodel.MatKonkursViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun SettingsWithDiagnostics(viewModel: MatKonkursViewModel, modifier: Modifier = Modifier) {
    var open by rememberSaveable { mutableStateOf(false) }
    if (open) {
        BackHandler { open = false }
        DiagnosticsScreen(onBack = { open = false }, modifier = modifier)
    } else {
        Column(modifier.fillMaxSize()) {
            Box(Modifier.weight(1f)) { SettingsScreen(viewModel) }
            FilledTonalButton(onClick = { open = true }, modifier = Modifier.fillMaxWidth().padding(16.dp)) {
                Text("Dziennik b\u0142\u0119d\u00f3w i odciski SHA")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiagnosticsScreen(onBack: () -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val exporter: DiagnosticExportViewModel = viewModel()
    val state by exporter.state.collectAsState()
    val scope = rememberCoroutineScope()
    val clipboard = LocalClipboardManager.current
    var extraStatus by remember { mutableStateOf("") }
    var confirmation by remember { mutableStateOf<String?>(null) }
    var preview by rememberSaveable { mutableStateOf(false) }
    var certificate by remember { mutableStateOf<String?>(null) }
    val save = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/plain"), exporter::save)
    LaunchedEffect(state.pickerRequest) {
        if (state.pickerRequest != 0L) {
            exporter.pickerLaunched()
            try { save.launch("MatKonkurs-log-${System.currentTimeMillis()}.txt") }
            catch (_: Exception) { exporter.save(null); extraStatus = "Nie otwarto wyboru pliku." }
        }
    }
    val enabled = !state.busy && !state.waitingForPicker
    val previewText = if (state.preview.length > 24000) "[Ostatnie 24000 znakow; pelny raport w pliku.]\n" + state.preview.takeLast(24000) else state.preview
    Column(modifier.fillMaxSize()) {
        TopAppBar(title = { Text("Dziennik b\u0142\u0119d\u00f3w") }, navigationIcon = {
            IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, contentDescription = "Wr\u00f3\u0107") }
        })
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Raport lokalny", style = MaterialTheme.typography.titleMedium)
            Text("Zdarzenia i stosy b\u0142\u0119d\u00f3w s\u0105 zapisywane automatycznie, bez wysy\u0142ania. Nie zapisujemy odpowiedzi, nazw uczni\u00f3w, token\u00f3w ani tre\u015bci komunikat\u00f3w wyj\u0105tk\u00f3w.")
            Text("Maksymalnie 4 pliki po 128 KiB i ostatnia awaria; retencja 7 dni przy kolejnym odczycie/zapisie. Eksport zawiera model telefonu i wersj\u0119 aplikacji.")
            if (state.busy) LinearProgressIndicator(Modifier.fillMaxWidth())
            Text(state.status, modifier = Modifier.fillMaxWidth())
            if (extraStatus.isNotEmpty()) Text(extraStatus)
            if (state.preview.contains("=== LAST UNCAUGHT EXCEPTION ===")) Text("Dost\u0119pny raport awarii. Wyeksportuj go przed czyszczeniem.", color = MaterialTheme.colorScheme.error)
            OutlinedButton(onClick = exporter::selfTest, enabled = enabled, modifier = Modifier.fillMaxWidth()) { Text("Sprawd\u017a zapis i odczyt logu") }
            OutlinedButton(onClick = { preview = !preview; if (preview) exporter.refresh() }, enabled = enabled, modifier = Modifier.fillMaxWidth()) { Text("Poka\u017c / ukryj podgl\u0105d logu") }
            if (preview) {
                SelectionContainer { Text(previewText.ifEmpty { "Brak podgl\u0105du. Naci\u015bnij Sprawd\u017a zapis i odczyt." }, style = MaterialTheme.typography.bodySmall) }
                OutlinedButton(onClick = { clipboard.setText(AnnotatedString(previewText)); extraStatus = "Skopiowano tekst podgladu do schowka." }, enabled = state.preview.isNotEmpty()) { Text("Kopiuj tekst raportu") }
            }
            Button(onClick = { confirmation = "save" }, enabled = enabled, modifier = Modifier.fillMaxWidth()) { Text("Zapisz log do pliku .txt") }
            OutlinedButton(onClick = { confirmation = "share" }, enabled = enabled, modifier = Modifier.fillMaxWidth()) { Text("Udost\u0119pnij log") }
            OutlinedButton(onClick = { scope.launch {
                certificate = withContext(Dispatchers.IO) { runCatching { AndroidDiagnostics.signingReport(context) }.getOrDefault("Nie odczytano certyfikatu.") }
            } }, enabled = enabled, modifier = Modifier.fillMaxWidth()) { Text("Poka\u017c SHA-1 i SHA-256") }
            certificate?.let { SelectionContainer { Text(it, style = MaterialTheme.typography.bodySmall) } }
            TextButton(onClick = { confirmation = "clear" }, enabled = enabled) { Text("Wyczy\u015b\u0107 tylko logi") }
            if (state.waitingForPicker && !state.busy) TextButton(onClick = { exporter.save(null) }) { Text("Anuluj oczekiwanie na plik") }
        }
    }
    confirmation?.let { action ->
        AlertDialog(onDismissRequest = { confirmation = null }, title = { Text(if (action == "clear") "Usun\u0105\u0107 logi?" else "Eksport raportu") },
            text = { Text(if (action == "clear") "Historia arkuszy pozostaje bez zmian. Kopie ju\u017c wys\u0142ane lub zapisane poza aplikacj\u0105 trzeba usun\u0105\u0107 osobno."
                else "Raport zawiera techniczne zdarzenia, wersj\u0119 aplikacji i model telefonu. Eksportujesz go tylko na sw\u00f3j wyb\u00f3r.") },
            dismissButton = { TextButton(onClick = { confirmation = null }) { Text("Anuluj") } },
            confirmButton = { TextButton(onClick = {
                confirmation = null; extraStatus = ""
                when (action) {
                    "save" -> exporter.prepareSave()
                    "clear" -> exporter.clear()
                    "share" -> scope.launch {
                        try {
                            val intent = withContext(Dispatchers.IO) { AndroidDiagnostics.shareIntent(context) }
                            context.startActivity(Intent.createChooser(intent, "Udost\u0119pnij log MatKonkurs"))
                        } catch (_: Exception) { extraStatus = "Nie udost\u0119pniono pliku. U\u017cyj podgl\u0105du lub zapisu do Pobranych." }
                    }
                }
            }) { Text("Kontynuuj") } })
    }
}
