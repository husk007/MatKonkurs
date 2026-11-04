package com.example.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.FitnessCenter
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.local.SkillStatEntity
import com.example.ui.viewmodel.MatKonkursViewModel

@Composable
fun StatsScreen(
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val stats by viewModel.skillStats.collectAsState()
    val selected by viewModel.uiState.collectAsState()
    val cloud by viewModel.cloudSkillStatsState.collectAsState()
    val deltas by viewModel.cloudSkillDeltaState.collectAsState()
    val showDeltas = selected.selectedStudent?.let {
        it.ownerUserId == deltas.ownerUid && it.studentId == deltas.studentId
    } == true
    val showCloud = selected.selectedStudent?.let {
        it.ownerUserId == cloud.ownerUid && it.studentId == cloud.studentId
    } == true
    val attempts by viewModel.allAttempts.collectAsState()

    val totalTests = attempts.size
    val totalQuestions = attempts.sumOf { it.totalQuestions }
    val totalCorrect = attempts.sumOf { it.correctCount }
    val accuracy = if (totalQuestions > 0) ((totalCorrect.toDouble() / totalQuestions) * 100).toInt() else 0

    val wellDoneSkills = stats.filter { stat ->
        stat.attempts >= 2 && (stat.correct.toDouble() / stat.attempts) >= 0.7
    }
    val needsPracticeSkills = stats.filter { stat ->
        stat.wrong > 0 && (stat.correct.toDouble() / stat.attempts) < 0.7
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 96.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Overall Dashboard Card
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(20.dp)
                ) {
                    Text(
                        text = "Postępy na tym urządzeniu",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceAround
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = totalTests.toString(),
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Text("Rozwiązane testy", style = MaterialTheme.typography.labelSmall)
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = totalQuestions.toString(),
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Text("Rozwiązane zadania", style = MaterialTheme.typography.labelSmall)
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = "$accuracy%",
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF16A34A)
                            )
                            Text("Skuteczność", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }
        }

        item {
            Text("Statystyki umiejętności z chmury", style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold)
            Text("Tylko potwierdzone dane wybranego ucznia. Nie są dodawane do lokalnych liczników i nie uruchamiają treningu błędów.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (selected.selectedStudent == null) {
                Text("Wybierz profil ucznia w Ustawieniach, aby zobaczyć statystyki z innego urządzenia.",
                    style = MaterialTheme.typography.bodySmall)
            } else {
                OutlinedButton(onClick = { viewModel.refreshCloudSkillStats() }, enabled = !cloud.loading) {
                    Text("Odśwież statystyki z chmury")
                }
            }
            if (showCloud && cloud.loading) LinearProgressIndicator(Modifier.fillMaxWidth())
            if (showCloud && cloud.error != null) Text(cloud.error.orEmpty(),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error)
            if (showCloud && !cloud.loading && cloud.error == null && cloud.stats.isEmpty()) {
                Text("Brak potwierdzonych statystyk tego ucznia w chmurze.",
                    style = MaterialTheme.typography.bodySmall)
            }
        }
        if (showCloud) {
            items(cloud.stats) { stat ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("${stat.skillId} • ${stat.contestId}, kl. ${stat.grade}",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold)
                        Text("Próby: ${stat.attempts} • Poprawne: ${stat.correct} • Pomyłki: ${stat.wrong} • Pominięte: ${stat.skipped}",
                            style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        item {
            Text("Nowe wyniki umiejętności z innych urządzeń",
                style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text("Tylko ostatnie maksymalnie 20 prób przypisanych do wybranego ucznia. " +
                "To statystyki poglądowe, bez starych prób i bez łączenia z licznikami Room ani rankingiem.",
                style = MaterialTheme.typography.bodySmall)
            if (selected.selectedStudent == null) {
                Text("Aby odczytać wyniki, wybierz ucznia w Ustawieniach.",
                    style = MaterialTheme.typography.bodySmall)
            } else {
                OutlinedButton(onClick = { viewModel.refreshCloudSkillDeltas() },
                    enabled = !deltas.loading) {
                    Text("Pobierz statystyki nowych prób")
                }
            }
            if (showDeltas && deltas.loading) LinearProgressIndicator(Modifier.fillMaxWidth())
            if (showDeltas && deltas.error != null) Text(deltas.error.orEmpty(),
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
            if (showDeltas && deltas.loaded) {
                Text("Sprawdzono prób: ${deltas.examinedAttempts}. " +
                    "Bez zapisanych delt (starsze próby): ${deltas.attemptsWithoutDeltas}. " +
                    if (deltas.hasOlderAttempts) "Są także starsze próby poza tym zestawieniem."
                    else "Nie ma dalszych prób w chmurze.",
                    style = MaterialTheme.typography.bodySmall)
                if (deltas.totals.isEmpty()) Text("Brak nowych, potwierdzonych statystyk.",
                    style = MaterialTheme.typography.bodySmall)
            }
        }
        if (showDeltas && deltas.loaded) {
            items(deltas.totals) { stat ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("${stat.skillLabel} • ${stat.contestId}, kl. ${stat.grade}",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold)
                        Text("Zadania: ${stat.attempts} • Poprawne: ${stat.correct} • " +
                            "Pomyłki: ${stat.wrong} • Pominięte: ${stat.skipped}",
                            style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        // Trening błędów quick action button
        item {
            Button(
                onClick = { viewModel.generateMistakeTraining() },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.secondary),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Default.FitnessCenter, contentDescription = null)
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "URUCHOM TRENING BŁĘDÓW",
                    fontWeight = FontWeight.Bold
                )
            }
        }

        // Section: "Dobrze idzie"
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.CheckCircle, contentDescription = null, tint = Color(0xFF16A34A))
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Dobrze idzie",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
            }
        }

        if (wellDoneSkills.isEmpty()) {
            item {
                Text(
                    text = "Rozwiąż jeszcze kilka testów, aby odblokować opanowane umiejętności!",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.outline,
                    modifier = Modifier.padding(start = 28.dp)
                )
            }
        } else {
            items(wellDoneSkills) { skill ->
                SkillBadgeCard(skill = skill, isPositive = true)
            }
        }

        // Section: "Warto poćwiczyć"
        item {
            Spacer(modifier = Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.TrendingUp, contentDescription = null, tint = MaterialTheme.colorScheme.tertiary)
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Warto poćwiczyć",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
            }
        }

        if (needsPracticeSkills.isEmpty()) {
            item {
                Text(
                    text = "Świetna robota! Brak umiejętności wymagających natychmiastowej poprawy.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.outline,
                    modifier = Modifier.padding(start = 28.dp)
                )
            }
        } else {
            items(needsPracticeSkills) { skill ->
                SkillBadgeCard(
                    skill = skill,
                    isPositive = false,
                    onPracticeClick = { viewModel.practiceSpecificSkill(skill.skillName) }
                )
            }
        }
    }
}

@Composable
fun SkillBadgeCard(
    skill: SkillStatEntity,
    isPositive: Boolean,
    onPracticeClick: (() -> Unit)? = null
) {
    val rate = if (skill.attempts > 0) ((skill.correct.toDouble() / skill.attempts) * 100).toInt() else 0
    val cardColor = if (isPositive) Color(0xFF16A34A).copy(alpha = 0.1f) else MaterialTheme.colorScheme.surface

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = cardColor),
        border = androidx.compose.foundation.BorderStroke(
            width = 1.dp,
            color = if (isPositive) Color(0xFF16A34A).copy(alpha = 0.4f) else MaterialTheme.colorScheme.outlineVariant
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = skill.skillName,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "Próby: ${skill.attempts} • Poprawne: ${skill.correct} • Pomyłki: ${skill.wrong} ($rate%)",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            if (onPracticeClick != null) {
                OutlinedButton(
                    onClick = onPracticeClick,
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                ) {
                    Text("Ćwicz", style = MaterialTheme.typography.labelSmall)
                }
            }
        }
    }
}
