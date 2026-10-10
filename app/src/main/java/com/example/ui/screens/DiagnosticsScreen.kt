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
import androidx.compose.ui.unit.dp
import com.example.diagnostics.AndroidDiagnostics
import com.example.ui.viewmodel.MatKonkursViewModel
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** Keeps the existing settings and imports intact, with a dedicated diagnostic subpage. */
@Composable
fun SettingsWithDiagnostics(viewModel: MatKonkursViewModel, modifier: Modifier = Modifier) {
    var diagnosticsOpen by rememberSaveable { mutableStateOf(false) }
    if (diagnosticsOpen) {
        BackHandler { diagnosticsOpen = false }
        DiagnosticsScreen(onBack = { diagnosticsOpen = false }, modifier = modifier)
    } else {
        Column(modifier.fillMaxSize()) {
            Box(Modifier.weight(1f)) { SettingsScreen(viewModel) }
            FilledTonalButton(
                onClick = { diagnosticsOpen = true },
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp)
            ) { Text("Dziennik b\u0142\u0119d\u00f3w i odciski SHA") }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiagnosticsScreen(onBack: () -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf<String?>(null) }
    var confirmation by remember { mutableStateOf<String?>(null) }
    var certificate by remember { mutableStateOf<String?>(null) }
    var crashPresent by remember { mutableStateOf<Boolean?>(null) }

    // Exceptions are shown without exposing raw paths, provider messages or account details.
    fun perform(block: suspend () -> Unit) {
        if (busy) return
        busy = true
        status = null
        scope.launch {
            try { block() }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { status = "Operacja nie powiod\u0142a si\u0119. Sprawd\u017a wolne miejsce i spr\u00f3buj ponownie." }
            finally { busy = false }
        }
    }

    LaunchedEffect(Unit) {
        try {
            val report = withContext(Dispatchers.IO) { AndroidDiagnostics.report(context) }
            crashPresent = report.contains("=== LAST UNCAUGHT EXCEPTION ===")
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { status = "Nie uda\u0142o si\u0119 odczyta\u0107 dziennika." }
    }

    val save = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri ->
        if (uri != null) perform {
            withContext(Dispatchers.IO) {
                val report = AndroidDiagnostics.report(context)
                checkNotNull(context.contentResolver.openOutputStream(uri, "wt"))
                    .bufferedWriter(Charsets.UTF_8).use { it.write(report) }
            }
            status = "Zapisano log we wskazanym miejscu. Mo\u017cesz do\u0142\u0105czy\u0107 ten plik do zg\u0142oszenia."
        }
    }

    Column(modifier.fillMaxSize()) {
        TopAppBar(title = { Text("Dziennik b\u0142\u0119d\u00f3w") }, navigationIcon = {
            IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, contentDescription = "Wr\u00f3\u0107") }
        })
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Zapis lokalny jest w\u0142\u0105czony", style = MaterialTheme.typography.titleMedium)
            Text("Aplikacja zapisuje etapy generowania, b\u0142\u0119dy i dost\u0119pny stos awarii. " +
                "Log pozostaje w prywatnej pami\u0119ci telefonu i nie jest automatycznie wysy\u0142any. " +
                "Nie zawiera tre\u015bci zada\u0144, odpowiedzi, nazw uczni\u00f3w, token\u00f3w ani komunikat\u00f3w wyj\u0105tk\u00f3w.")
            Text("Maksymalnie 4 pliki po 128 KiB oraz ostatnia awaria. Pliki starsze ni\u017c 7 dni s\u0105 usuwane przy odczycie lub zapisie.")
            if (crashPresent == true) Text("Zachowano raport nieobs\u0142u\u017conego b\u0142\u0119du. Wyeksportuj go przed czyszczeniem.", color = MaterialTheme.colorScheme.error)
            Text("Raport eksportu zawiera wersj\u0119 aplikacji, model telefonu, wersj\u0119 Androida i publiczne odciski certyfikatu. " +
                "Nag\u0142e zabicie procesu przez system lub brak miejsca mo\u017ce uniemo\u017cliwi\u0107 zapis awarii.")
            if (busy) LinearProgressIndicator(Modifier.fillMaxWidth())
            status?.let { Text(it) }
            Button(onClick = { confirmation = "save" }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("Zapisz log do pliku .txt") }
            OutlinedButton(onClick = { confirmation = "share" }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("Udost\u0119pnij log") }
            OutlinedButton(onClick = {
                perform { certificate = withContext(Dispatchers.IO) { AndroidDiagnostics.signingReport(context) } }
            }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("Poka\u017c SHA-1 i SHA-256") }
            certificate?.let {
                Text("To certyfikat aktualnie zainstalowanej aplikacji, nie suma pliku APK.")
                SelectionContainer { Text(it, style = MaterialTheme.typography.bodySmall) }
            }
            TextButton(onClick = { confirmation = "clear" }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("Wyczy\u015b\u0107 lokalne logi") }
        }
    }
    confirmation?.let { action ->
        AlertDialog(
            onDismissRequest = { confirmation = null },
            title = { Text(if (action == "clear") "Wyczy\u015bci\u0107 dziennik?" else "Eksport danych diagnostycznych") },
            text = { Text(if (action == "clear")
                "Usuni\u0119te zostan\u0105 tylko lokalne logi i kopia udost\u0119pniania. Historia arkuszy pozostaje bez zmian. Kopie ju\u017c zapisane lub wys\u0142ane trzeba usun\u0105\u0107 osobno."
                else "Raport zawiera czas zdarze\u0144, b\u0142\u0119dy techniczne, wersj\u0119 aplikacji i dane modelu telefonu. Zapis lub udost\u0119pnienie nast\u0105pi dopiero po Twoim wyborze.") },
            dismissButton = { TextButton(onClick = { confirmation = null }) { Text("Anuluj") } },
            confirmButton = { TextButton(onClick = {
                confirmation = null
                when (action) {
                    "save" -> try { save.launch("MatKonkurs-log-${System.currentTimeMillis()}.txt") }
                        catch (_: Exception) { status = "Nie uda\u0142o si\u0119 otworzy\u0107 wyboru pliku." }
                    "share" -> perform {
                        val intent = withContext(Dispatchers.IO) { AndroidDiagnostics.shareIntent(context) }
                        context.startActivity(Intent.createChooser(intent, "Udost\u0119pnij log MatKonkurs"))
                    }
                    "clear" -> perform {
                        withContext(Dispatchers.IO) { AndroidDiagnostics.clear(context) }
                        crashPresent = false
                        status = "Lokalne logi usuni\u0119te. Nowe zdarzenia b\u0119d\u0105 nadal zapisywane."
                    }
                }
            }) { Text(if (action == "clear") "Wyczy\u015b\u0107" else "Kontynuuj") } }
        )
    }
}
