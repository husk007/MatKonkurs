package com.example.ui.screens

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.ui.viewmodel.MatKonkursViewModel

@Composable
fun AssessmentOverlay(viewModel: MatKonkursViewModel) {
    val state by viewModel.uiState.collectAsState()
    if (state.isAssessing) {
        AlertDialog(onDismissRequest = {}, title = { Text("Sprawdzanie odpowiedzi") }, text = {
            Column {
                CircularProgressIndicator()
                Spacer(Modifier.height(12.dp))
                Text("AI sprawdza znaczenie odpowiedzi i uzasadnienie. Punkty pojawi\u0105 si\u0119 dopiero po zako\u0144czeniu oceny.")
            }
        }, confirmButton = {}, dismissButton = {
            TextButton(onClick = viewModel::cancelAssessment) { Text("Anuluj ocen\u0119") }
        })
    } else if (state.assessmentConsentRequired) {
        AlertDialog(onDismissRequest = viewModel::cancelAssessment,
            title = { Text("Ocena opisowych odpowiedzi przez AI") },
            text = { Text("Tre\u015b\u0107 zada\u0144 i wpisane odpowiedzi zostan\u0105 wys\u0142ane do Google AI. Nie wpisuj danych osobowych. Aplikacja nie do\u0142\u0105cza nazwy ucznia ani konta.\n\nW treningu opisowym po\u0142owa punkt\u00f3w dotyczy wyniku, a po\u0142owa uzasadnienia. Kr\u00f3tka odpowied\u017a tekstowa jest oceniana za sam wynik. To punktacja treningowa, nie oficjalny wynik konkursu.") },
            confirmButton = { TextButton(onClick = viewModel::confirmAiAssessment) { Text("Oce\u0144 z AI") } },
            dismissButton = { TextButton(onClick = viewModel::cancelAssessment) { Text("Wr\u00f3\u0107 do arkusza") } })
    } else if (state.assessmentError != null) {
        AlertDialog(onDismissRequest = viewModel::cancelAssessment,
            title = { Text("Arkusz nie zosta\u0142 oceniony") }, text = { Text(state.assessmentError!!) },
            confirmButton = { TextButton(onClick = viewModel::confirmAiAssessment) { Text("Pon\u00f3w ocen\u0119") } },
            dismissButton = { TextButton(onClick = viewModel::cancelAssessment) { Text("Wr\u00f3\u0107") } })
    }
}
