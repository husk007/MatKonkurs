package com.example.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.data.generator.AndroidPrivateSourceImporter
import com.example.data.generator.PrivateSourceImportProtocol
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.functions.FirebaseFunctions
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.launch

/** WP-18A: settings-only private source intake. Not a replacement for the Room importer. */
@Composable
fun AndroidPrivateSourceImportSection() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val enabled = AndroidPrivateSourceImporter.ENABLED
    // Do not initialize a Firebase client without approved backend deployment.
    val auth = remember(enabled) {
        if (enabled) runCatching { FirebaseAuth.getInstance() }.getOrNull() else null
    }
    val client = remember(auth, enabled) {
        if (enabled && auth != null) runCatching {
            AndroidPrivateSourceImporter(context.applicationContext, auth, FirebaseFunctions.getInstance())
        }.getOrNull() else null
    }
    var ownerUid by remember { mutableStateOf(auth?.currentUser?.uid) }
    var busy by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var sourceUrl by remember { mutableStateOf("") }
    var draft by remember { mutableStateOf<PrivateSourceImportProtocol.Draft?>(null) }
    var metadataInput by remember {
        mutableStateOf(PrivateSourceImportProtocol.fields.associateWith { "" })
    }
    DisposableEffect(auth) {
        if (auth == null) {
            onDispose { }
        } else {
            val listener = FirebaseAuth.AuthStateListener { a ->
                if (ownerUid != a.currentUser?.uid) {
                    ownerUid = a.currentUser?.uid
                    draft = null
                    sourceUrl = ""
                    metadataInput = PrivateSourceImportProtocol.fields.associateWith { "" }
                    error = null
                    status = null
                }
            }
            auth.addAuthStateListener(listener)
            onDispose { auth.removeAuthStateListener(listener) }
        }
    }

    fun beginImport(block: suspend (AndroidPrivateSourceImporter, String) -> PrivateSourceImportProtocol.Draft) {
        val uid = ownerUid ?: return
        val importer = client ?: return
        if (busy) return
        scope.launch {
            busy = true
            error = null
            status = null
            draft = null
            try {
                val result = block(importer, uid)
                if (auth?.currentUser?.uid == uid) {
                    draft = result
                    val candidate = result.confirmedMetadata ?: result.candidate
                    metadataInput = candidate.toWire().mapValues { (_, value) -> value?.toString() ?: "" }
                    status = if (result.status == "confirmed") "Metadane juz zatwierdzone." else
                        "Sprawdz rozpoznane metadane i zatwierdz je."
                }
            } catch (_: Exception) {
                if (auth?.currentUser?.uid == uid) error = "Import nie powiodl sie. Plik nie zostal opublikowany."
            } finally { busy = false }
        }
    }

    val pdfPicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null && enabled) beginImport { importer, uid -> importer.importFile(uid, uri) }
    }
    val ready = enabled && client != null && ownerUid != null && !busy
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Wspolny importer PDF (prywatny)", style = MaterialTheme.typography.titleMedium)
            Text(
                "Narzedzie opiekuna: PDF z urzadzenia lub HTTPS. Arkusze sa prywatne, a publikacja wymaga osobnej zgody operatora.",
                style = MaterialTheme.typography.bodySmall
            )
            if (!enabled) {
                Text(
                    "Nowy importer jest wylaczony do czasu wdrozenia Firebase, App Check, Storage i zgody wlasciciela. Dotychczasowy importer lokalny pozostaje dostepny ponizej.",
                    style = MaterialTheme.typography.bodySmall
                )
            } else if (ownerUid == null) {
                Text("Zaloguj sie na konto opiekuna.", style = MaterialTheme.typography.bodySmall)
            }
            OutlinedButton(onClick = { pdfPicker.launch(arrayOf("application/pdf")) },
                enabled = ready, modifier = Modifier.fillMaxWidth()) {
                Text("Wybierz PDF (maks. 20 MB)")
            }
            OutlinedTextField(value = sourceUrl, onValueChange = { sourceUrl = it },
                label = { Text("Adres HTTPS PDF") }, singleLine = true,
                enabled = ready, modifier = Modifier.fillMaxWidth())
            Button(onClick = {
                beginImport { importer, uid -> importer.importUrl(uid, sourceUrl) }
            }, enabled = ready && sourceUrl.isNotBlank(), modifier = Modifier.fillMaxWidth()) {
                Text("Analizuj adres HTTPS")
            }
            if (busy) LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            status?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
            draft?.let { current ->
                Text(if (current.status == "confirmed") "Metadane zatwierdzone" else
                    "Rozpoznane metadane - popraw i zatwierdz", style = MaterialTheme.typography.titleSmall)
                val labels = listOf(
                    "contestId" to "Konkurs: alfik/kangur/leon/omj/puchacz/olimpus",
                    "editionId" to "Edycja: 2026 lub 2025-2026",
                    "grade" to "Klasa (1-8)",
                    "category" to "Kategoria (opcjonalnie)",
                    "stage" to "Etap: stage-1/stage-2/stage-3 (OMJ i Puchacz wymagany)",
                    "documentType" to "Typ: test/answer_key/solution/statistics/instructions/poster"
                )
                for ((field, label) in labels) {
                    OutlinedTextField(
                        value = metadataInput[field].orEmpty(),
                        onValueChange = { value -> metadataInput = metadataInput + (field to value) },
                        label = { Text(label) },
                        supportingText = if (field in current.reviewFields) ({ Text("Sprawdz to pole") }) else null,
                        enabled = ready && current.status != "confirmed", singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                Button(onClick = {
                    val uid = ownerUid ?: return@Button
                    val importer = client ?: return@Button
                    if (busy) return@Button
                    scope.launch {
                        busy = true
                        error = null
                        try {
                            val metadata = PrivateSourceImportProtocol.reviewMetadata(metadataInput)
                            val confirmed = importer.confirm(uid, current, metadata)
                            if (auth?.currentUser?.uid == uid) {
                                draft = confirmed
                                status = "Metadane zatwierdzone. Publikacja wymaga osobnej recenzji operatora."
                            }
                        } catch (_: Exception) {
                            if (auth?.currentUser?.uid == uid) error = "Nie udalo sie zatwierdzic metadanych. Sprawdz pola i usluge."
                        } finally { busy = false }
                    }
                }, enabled = ready && current.status == "needs_confirmation", modifier = Modifier.fillMaxWidth()) {
                    Text("Potwierdz metadane (bez publikacji)")
                }
            }
        }
    }
}
