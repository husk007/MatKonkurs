package com.example.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.model.GeneratedTest
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.PrintMode
import com.example.ui.viewmodel.Screen

/** Teacher/guardian bulk tool: several different, never-attempted papers, print-only. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BulkPrintPreviewScreen(
    tests: List<GeneratedTest>,
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var confirmSolutions by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        modifier = modifier,
        topBar = {
            TopAppBar(
                title = { Text("${tests.size} arkuszy do druku", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = { viewModel.navigateTo(Screen.Home) }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Wróć")
                    }
                }
            )
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(innerPadding).padding(horizontal = 16.dp),
            contentPadding = PaddingValues(top = 16.dp, bottom = 48.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Text(
                    text = "Wygenerowano ${tests.size} różnych arkuszy (${tests.firstOrNull()?.contestName ?: ""}, " +
                        "klasa ${tests.firstOrNull()?.grade ?: ""}). Żaden nie został zapisany w historii ucznia.",
                    style = MaterialTheme.typography.bodyMedium
                )
            }
            item {
                Button(
                    onClick = { launchAndroidPrintBatch(context, tests, PrintMode.WITHOUT_ANSWERS) },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Print, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("DRUKUJ / PDF WSZYSTKIE (BEZ ODPOWIEDZI)", fontWeight = FontWeight.Bold, maxLines = 1)
                }
            }
            item {
                OutlinedButton(
                    onClick = { confirmSolutions = true },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Print, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("POBIERZ KLUCZ ODPOWIEDZI (PDF)", maxLines = 1)
                }
            }
            items(tests.size) { i ->
                Surface(shape = RoundedCornerShape(10.dp), color = MaterialTheme.colorScheme.surfaceVariant) {
                    Text(
                        text = "Arkusz ${i + 1}/${tests.size} \u2022 ${tests[i].questions.size} zada\u0144",
                        modifier = Modifier.padding(10.dp),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }
    }

    if (confirmSolutions) {
        AlertDialog(
            onDismissRequest = { confirmSolutions = false },
            icon = { Icon(Icons.Default.WarningAmber, contentDescription = null) },
            title = { Text("Klucz odpowiedzi") },
            text = { Text("Ten plik zawiera rozwiązania wszystkich arkuszy. Nie rozdawaj go uczniom — drukuj tylko dla siebie.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmSolutions = false
                    launchAndroidPrintBatch(context, tests, PrintMode.WITH_SOLUTIONS)
                }) { Text("Drukuj klucz") }
            },
            dismissButton = { TextButton(onClick = { confirmSolutions = false }) { Text("Anuluj") } }
        )
    }
}
