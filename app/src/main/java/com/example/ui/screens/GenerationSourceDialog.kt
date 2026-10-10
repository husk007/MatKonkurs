package com.example.ui.screens

import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import com.example.data.generator.GenerationEnvironment
import com.example.ui.viewmodel.MatKonkursViewModel

@Composable
fun GenerationSourceDialog(viewModel: MatKonkursViewModel) {
    val error by GenerationEnvironment.failure.collectAsState()
    val exhausted by GenerationEnvironment.offlineFailure.collectAsState()
    if (exhausted) AlertDialog(
        onDismissRequest = GenerationEnvironment::clearOfflineFailure,
        title = { Text("Wykorzystano nowe wzorce Alfika") },
        text = { Text("W tej klasie zabrakło nieużytych wzorców odpowiedniej trudności. Nie utworzono kolejnej wersji tego samego zadania. Historia pozostaje bez zmian. Możesz wybrać generowanie AI.") },
        confirmButton = { TextButton(onClick = {
            GenerationEnvironment.clearOfflineFailure()
            viewModel.generateTest()
        }) { Text("Wybieram generowanie AI") } },
        dismissButton = { TextButton(onClick = GenerationEnvironment::clearOfflineFailure) { Text("Wróć") } }
    ) else if (error != null) AlertDialog(
        onDismissRequest = GenerationEnvironment::clearFailure,
        title = { Text("Nie utworzono arkusza AI") },
        text = { Text(error!! + "\n\nMożesz wybrać osobno trening OFFLINE. Ma skończoną pulę wzorców i nie gwarantuje nowych zadań bez końca.") },
        confirmButton = { TextButton(onClick = {
            GenerationEnvironment.clearFailure()
            viewModel.forceOfflineGenerate()
        }) { Text("Wybieram trening offline") } },
        dismissButton = { TextButton(onClick = GenerationEnvironment::clearFailure) { Text("Wróć") } }
    )
}
