package com.example.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.History
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.account.CloudAttemptSummary
import com.example.data.account.cloudOnlyAttempts
import com.example.data.account.localCloudConflictKeys
import com.example.data.local.AttemptEntity
import com.example.ui.viewmodel.MatKonkursViewModel

@Composable
fun HistoryScreen(
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val attempts by viewModel.allAttempts.collectAsState()
    val selected by viewModel.uiState.collectAsState()
    val cloud by viewModel.cloudHistoryState.collectAsState()
    val cloudMatchesSelection = selected.selectedStudent?.let {
        it.ownerUserId == cloud.ownerUid && it.studentId == cloud.studentId
    } == true
    val remoteOnly = if (cloudMatchesSelection) cloudOnlyAttempts(cloud.attempts,
        attempts.mapNotNull { attempt -> attempt.studentId?.let { it to attempt.id } }.toSet())
        else emptyList()
    // Compare only public score fields. Private evaluationsJson/testJson stay in Room.
    val localSummaries = if (cloudMatchesSelection) attempts.mapNotNull { attempt ->
        val studentId = attempt.studentId
        if (studentId == null || studentId != cloud.studentId) null else CloudAttemptSummary(
            attempt.id, studentId, attempt.contestId, attempt.grade,
            attempt.mode, attempt.completedAt, attempt.totalPoints,
            attempt.maxPoints.toDouble(), attempt.percentage, attempt.durationSeconds)
    } else emptyList()
    val conflictCount = if (cloudMatchesSelection)
        (cloud.conflictingKeys + localCloudConflictKeys(localSummaries, cloud.attempts)).size
        else 0

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 96.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = "Historia rozwiązanych testów",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Przeglądaj wcześniejsze próby, sprawdzaj błędy i generuj nowe podobne arkusze.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            Spacer(Modifier.height(8.dp))
            Text("Historia z chmury", style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold)
            Text("Po wybraniu profilu ucznia w Ustawieniach możesz przeglądać wyniki z innych urządzeń, także starsze strony. Szczegóły zadań pozostają lokalne.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (selected.selectedStudent != null) {
                Text("Profil: ${selected.selectedStudent?.displayName ?: ""}",
                    style = MaterialTheme.typography.bodySmall)
                OutlinedButton(onClick = { viewModel.refreshCloudHistory() }, enabled = !cloud.loading) {
                    Text("Odśwież historię w chmurze")
                }
            } else {
                Text("Aby zobaczyć historię z innych urządzeń, zaloguj się i wybierz profil ucznia w Ustawieniach.",
                    style = MaterialTheme.typography.bodySmall)
            }
            if (cloudMatchesSelection && cloud.loading) LinearProgressIndicator(Modifier.fillMaxWidth())
            if (cloudMatchesSelection && conflictCount > 0) {
                Text("Wykryto rozbieżne wyniki ($conflictCount). Historia na urządzeniu pozostaje bez zmian; " +
                    "sprzeczne podsumowania nie są automatycznie łączone. Potrzebna weryfikacja.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error)
            }
            if (cloudMatchesSelection && cloud.error != null) Text(cloud.error.orEmpty(),
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
            if (cloudMatchesSelection && cloud.hasMore) {
                OutlinedButton(
                    onClick = { viewModel.loadOlderCloudHistory() },
                    enabled = !cloud.loading && !cloud.loadingMore
                ) {
                    Text("Pokaż starsze wyniki")
                }
                if (cloud.loadingMore) LinearProgressIndicator(Modifier.fillMaxWidth())
            }
        }

        if (remoteOnly.isNotEmpty()) {
            items(remoteOnly) { summary -> CloudAttemptSummaryCard(summary) }
        }

        item {
            Text("Historia na tym urządzeniu", style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold)
        }

        if (attempts.isEmpty()) {
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 32.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f))
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Icon(
                            Icons.Default.History,
                            contentDescription = null,
                            modifier = Modifier.size(48.dp),
                            tint = MaterialTheme.colorScheme.outline
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "Brak lokalnych wyników",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Historia z innych urządzeń, jeśli dostępna, znajduje się powyżej.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.outline
                        )
                    }
                }
            }
        } else {
            items(attempts) { attempt ->
                HistoryAttemptCard(
                    attempt = attempt,
                    onClick = { viewModel.openPastAttempt(attempt) }
                )
            }
        }
    }
}

@Composable
fun HistoryAttemptCard(
    attempt: AttemptEntity,
    onClick: () -> Unit
) {
    val durationMinutes = attempt.durationSeconds / 60
    val durationSecs = attempt.durationSeconds % 60
    val dateDisplay = if (attempt.completedAt.length >= 10) attempt.completedAt.substring(0, 10) else attempt.completedAt

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() },
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = attempt.contestName,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Surface(
                        color = MaterialTheme.colorScheme.primaryContainer,
                        shape = RoundedCornerShape(4.dp)
                    ) {
                        Text(
                            text = "Kl. ${attempt.grade}",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(4.dp))

                Text(
                    text = "${attempt.studentName} • $dateDisplay • Czas: ${durationMinutes}m ${durationSecs}s",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                Spacer(modifier = Modifier.height(4.dp))

                Text(
                    text = "Punkty: ${String.format(java.util.Locale.US, "%.2f", attempt.totalPoints).replace(".00", "").replace(".", ",")} / ${attempt.maxPoints} (${String.format(java.util.Locale.US, "%.1f", attempt.percentage).replace(".", ",")}%)",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.primary
                )
            }

            Icon(
                Icons.Default.ChevronRight,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.outline
            )
        }
    }
}

/** Cloud rows contain only public score metadata; they cannot open an offline review. */
@Composable
private fun CloudAttemptSummaryCard(attempt: CloudAttemptSummary) {
    Card(modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text("${attempt.contestId} • kl. ${attempt.grade} • ${attempt.mode}",
                style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text("${attempt.completedAt.take(10)} • ${attempt.durationSeconds / 60} min",
                style = MaterialTheme.typography.bodySmall)
            Text("Wynik: ${String.format(java.util.Locale.US, "%.1f", attempt.totalPoints).replace(".", ",")} / ${attempt.maxPoints} pkt (${String.format(java.util.Locale.US, "%.1f", attempt.percentage).replace(".", ",")}%)",
                style = MaterialTheme.typography.bodyMedium)
            Text("Wynik z chmury — podgląd bez szczegółów pytań i rozwiązań.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
