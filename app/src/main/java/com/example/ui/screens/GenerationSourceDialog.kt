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
        title = { Text("Wykorzystano nowe wzorce tej kategorii") },
        text = { Text("W tej kategorii zabrak\u0142o nieu\u017cytych wzorc\u00f3w odpowiedniej trudno\u015bci. Nie utworzono kolejnej wersji tego samego zadania. Historia pozostaje bez zmian. Mo\u017cesz wybra\u0107 generowanie AI.") },
        confirmButton = { TextButton(onClick = {
            GenerationEnvironment.clearOfflineFailure()
            viewModel.retryAiAfterOfflineExhaustion()
        }) { Text("Wybieram generowanie AI") } },
        dismissButton = { TextButton(onClick = GenerationEnvironment::clearOfflineFailure) { Text("Wr\u00f3\u0107") } }
    ) else if (error != null) AlertDialog(
        onDismissRequest = GenerationEnvironment::clearFailure,
        title = { Text("Nie utworzono arkusza AI") },
        text = { Text(error!! + "\n\nMo\u017cesz wybra\u0107 osobno trening OFFLINE. Ma sko\u0144czon\u0105 pul\u0119 wzorc\u00f3w i nie gwarantuje nowych zada\u0144 bez ko\u0144ca.") },
        confirmButton = { TextButton(onClick = {
            GenerationEnvironment.clearFailure()
            viewModel.retryOfflineAfterAiFailure()
        }) { Text("Wybieram trening offline") } },
        dismissButton = { TextButton(onClick = GenerationEnvironment::clearFailure) { Text("Wr\u00f3\u0107") } }
    )
}
