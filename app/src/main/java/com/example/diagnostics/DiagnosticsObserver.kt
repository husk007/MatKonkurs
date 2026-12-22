package com.example.diagnostics

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.Screen
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

/** Observe only fixed event categories, never serialize a Screen, pupil state or error text. */
@Composable
fun ObserveDiagnostics(viewModel: MatKonkursViewModel) {
    LaunchedEffect(viewModel) {
        launch {
            viewModel.currentScreen.map { screen ->
                when (screen) {
                    is Screen.Home -> DiagnosticEvent.SCREEN_HOME
                    is Screen.Exam -> DiagnosticEvent.SCREEN_EXAM
                    is Screen.Result -> DiagnosticEvent.SCREEN_RESULT
                    is Screen.History -> DiagnosticEvent.SCREEN_HISTORY
                    is Screen.Leaderboard -> DiagnosticEvent.SCREEN_RANKING
                    is Screen.Stats -> DiagnosticEvent.SCREEN_STATS
                    is Screen.Sources -> DiagnosticEvent.SCREEN_SOURCES
                    is Screen.Settings -> DiagnosticEvent.SCREEN_SETTINGS
                    is Screen.PrintPreview -> DiagnosticEvent.SCREEN_PRINT
                    is Screen.BulkPrintPreview -> DiagnosticEvent.SCREEN_PRINT
                    is Screen.Generating -> when {
                        screen.message.contains("offline", ignoreCase = true) -> DiagnosticEvent.OFFLINE_FALLBACK
                        screen.step == 1 -> DiagnosticEvent.STAGE_PLAN
                        screen.step == 2 -> DiagnosticEvent.STAGE_GENERATE
                        screen.step == 3 -> DiagnosticEvent.STAGE_VERIFY
                        else -> DiagnosticEvent.STAGE_READY
                    }
                }
            }.distinctUntilChanged().collect { LocalDiagnostics.event(it) }
        }
        launch {
            viewModel.referenceLibrarySyncState.map {
                when {
                    it.isSyncing -> DiagnosticEvent.SYNC_STARTED
                    it.errorMessage != null -> DiagnosticEvent.SYNC_FAILED
                    else -> DiagnosticEvent.SYNC_FINISHED
                }
            }.distinctUntilChanged().collect { LocalDiagnostics.event(it) }
        }
        launch {
            viewModel.referenceImportState.map {
                when {
                    it.isImporting -> DiagnosticEvent.IMPORT_STARTED
                    it.errorMessage != null -> DiagnosticEvent.IMPORT_FAILED
                    else -> DiagnosticEvent.IMPORT_FINISHED
                }
            }.distinctUntilChanged().collect { LocalDiagnostics.event(it) }
        }
    }
}
