package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.FilterList
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.AttemptEntity
import com.example.data.model.ContestType
import com.example.ui.viewmodel.MatKonkursViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LeaderboardScreen(
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()

    var filterContestId by remember(uiState.filterContestId) {
        mutableStateOf(uiState.filterContestId ?: "all")
    }
    var filterGrade by remember(uiState.filterGrade) {
        mutableStateOf(uiState.filterGrade ?: 0) // 0 means all grades
    }
    var filterMode by remember(uiState.filterMode) {
        mutableStateOf(uiState.filterMode ?: "all") // "all", "full", "quick", "mistake_training"
    }

    val leaderboardFlow = remember(filterContestId, filterGrade, filterMode) {
        val cId = if (filterContestId == "all") null else filterContestId
        val g = if (filterGrade == 0) null else filterGrade
        val m = if (filterMode == "all") null else filterMode
        viewModel.getLeaderboardFlow(cId, g, m)
    }
    val entries by leaderboardFlow.collectAsState(initial = emptyList())

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 96.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    Icons.Default.EmojiEvents,
                    contentDescription = null,
                    modifier = Modifier.size(36.dp),
                    tint = Color(0xFFEAB308)
                )
                Spacer(modifier = Modifier.width(12.dp))
                Column {
                    Text(
                        text = "Ranking Treningowy",
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Prywatny ranking rodzinny na tym urządzeniu",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // Local Storage Info Banner
        item {
            Surface(
                color = Color(0xFFDCFCE7),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        Icons.Default.CheckCircle,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                        tint = Color(0xFF16A34A)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "💾 Ranking zapisuje się lokalnie na Twoim urządzeniu (baza Room/SQLite).",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Medium,
                        color = Color(0xFF14532D)
                    )
                }
            }
        }

        // Filters: Contest
        item {
            Text(
                text = "Konkurs",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(4.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                item {
                    FilterChip(
                        selected = filterContestId == "all",
                        onClick = { filterContestId = "all" },
                        label = { Text("Wszystkie") }
                    )
                }
                items(ContestType.entries) { contest ->
                    val isSel = filterContestId == contest.id
                    FilterChip(
                        selected = isSel,
                        onClick = { filterContestId = contest.id },
                        label = { Text(contest.shortName) }
                    )
                }
            }
        }

        // Filters: Grade
        item {
            Text(
                text = "Klasa",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(4.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                item {
                    FilterChip(
                        selected = filterGrade == 0,
                        onClick = { filterGrade = 0 },
                        label = { Text("Wszystkie") }
                    )
                }
                (1..8).forEach { g ->
                    item {
                        FilterChip(
                            selected = filterGrade == g,
                            onClick = { filterGrade = g },
                            label = { Text("Klasa $g") }
                        )
                    }
                }
            }
        }

        // Filters: Mode
        item {
            Text(
                text = "Tryb testu",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(4.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                item {
                    FilterChip(
                        selected = filterMode == "all",
                        onClick = { filterMode = "all" },
                        label = { Text("Wszystkie") }
                    )
                }
                item {
                    FilterChip(
                        selected = filterMode == "full",
                        onClick = { filterMode = "full" },
                        label = { Text("Pełny arkusz") }
                    )
                }
                item {
                    FilterChip(
                        selected = filterMode == "quick",
                        onClick = { filterMode = "quick" },
                        label = { Text("Szybki trening") }
                    )
                }
                item {
                    FilterChip(
                        selected = filterMode == "mistake_training",
                        onClick = { filterMode = "mistake_training" },
                        label = { Text("Trening błędów") }
                    )
                }
            }
        }

        // Table Header
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
                shape = RoundedCornerShape(8.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("#", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, modifier = Modifier.width(28.dp))
                    Text("Uczeń / Konkurs", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1.8f))
                    Text("Punkty", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    Text("Wynik", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(0.9f))
                    Text("Czas", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(0.8f))
                }
            }
        }

        // Entries
        if (entries.isEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f))
                ) {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = "Brak zapisanych wyników dla wybranych filtrów.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.outline
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        OutlinedButton(
                            onClick = {
                                filterContestId = "all"
                                filterGrade = 0
                                filterMode = "all"
                            }
                        ) {
                            Text("Pokaż wszystkie zapisane wyniki")
                        }
                    }
                }
            }
        } else {
            itemsIndexed(entries) { index, entry ->
                val isCurrentStudent = entry.studentName.equals(uiState.studentName, ignoreCase = true)
                val durationMin = entry.durationSeconds / 60
                val durationSec = entry.durationSeconds % 60
                val timeStr = String.format("%d:%02d", durationMin, durationSec)

                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = if (isCurrentStudent) MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.45f)
                        else MaterialTheme.colorScheme.surface
                    ),
                    border = androidx.compose.foundation.BorderStroke(
                        width = if (isCurrentStudent) 1.5.dp else 1.dp,
                        color = if (isCurrentStudent) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.outlineVariant
                    )
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        // Rank position
                        val rankColor = when (index) {
                            0 -> Color(0xFFEAB308)
                            1 -> Color(0xFF94A3B8)
                            2 -> Color(0xFFB45309)
                            else -> MaterialTheme.colorScheme.onSurface
                        }
                        Text(
                            text = "${index + 1}.",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = rankColor,
                            modifier = Modifier.width(28.dp)
                        )

                        // Name and contest info
                        Column(modifier = Modifier.weight(1.8f)) {
                            Text(
                                text = entry.studentName,
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = if (isCurrentStudent) FontWeight.Bold else FontWeight.Medium
                            )
                            val modeLabel = when (entry.mode) {
                                "quick" -> "Szybki"
                                "mistake_training" -> "Błędy"
                                "practice" -> "Ćwiczenie"
                                "open_training" -> "Otwarte"
                                else -> "Pełny"
                            }
                            val dateLabel = entry.completedAt.take(10)
                            Text(
                                text = "${entry.contestName} • Kl. ${entry.grade} • $dateLabel • $modeLabel",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.outline,
                                maxLines = 1
                            )
                        }

                        // Points
                        val pointsFormatted = String.format(java.util.Locale.US, "%.1f", entry.totalPoints)
                            .replace(".0", "")
                            .replace(".", ",")
                        Text(
                            text = "$pointsFormatted / ${entry.maxPoints}",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.weight(1f)
                        )

                        // Percentage
                        Text(
                            text = "${entry.percentage.toInt()}%",
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.Bold,
                            color = if (entry.percentage >= 70) Color(0xFF16A34A) else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(0.9f)
                        )

                        // Duration
                        Text(
                            text = timeStr,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.weight(0.8f)
                        )
                    }
                }
            }
        }
    }
}
