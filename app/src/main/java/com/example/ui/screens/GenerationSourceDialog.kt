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
    if (error != null) AlertDialog(
        onDismissRequest = GenerationEnvironment::clearFailure,
        title = { Text("Nie utworzono arkusza AI") },
        text = { Text(error!! + "\n\nMo\u017cesz wybra\u0107 osobno trening OFFLINE. Ma sko\u0144czon\u0105 pul\u0119 mechanizm\u00f3w i nie gwarantuje nowych zada\u0144 bez ko\u0144ca.") },
        confirmButton = { TextButton(onClick = {
            GenerationEnvironment.clearFailure()
            viewModel.forceOfflineGenerate()
        }) { Text("Wybieram trening offline") } },
        dismissButton = { TextButton(onClick = GenerationEnvironment::clearFailure) { Text("Wr\u00f3\u0107") } }
    )
}
