package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import com.example.ui.screens.*
import com.example.ui.theme.MatKonkursTheme
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.Screen
import com.google.firebase.Firebase
import com.google.firebase.appcheck.appCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory
import com.google.firebase.initialize

class MainActivity : ComponentActivity() {

    private val viewModel: MatKonkursViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Firebase.initialize(this)
        Firebase.appCheck.installAppCheckProviderFactory(
            if (BuildConfig.DEBUG) {
                DebugAppCheckProviderFactory.getInstance()
            } else {
                PlayIntegrityAppCheckProviderFactory.getInstance()
            }
        )
        enableEdgeToEdge()
        setContent {
            MatKonkursTheme {
                MatKonkursApp(viewModel)
            }
        }
    }
}

@Composable
fun MatKonkursApp(viewModel: MatKonkursViewModel) {
    val currentScreen by viewModel.currentScreen.collectAsState()

    // Handle back button logically
    BackHandler(enabled = currentScreen !is Screen.Home) {
        when (currentScreen) {
            is Screen.Exam -> viewModel.showSubmitDialog(true)
            else -> viewModel.navigateTo(Screen.Home)
        }
    }

    val showBottomNav = currentScreen !is Screen.Exam && 
        currentScreen !is Screen.Generating && 
        currentScreen !is Screen.PrintPreview && 
        currentScreen !is Screen.Result

    Scaffold(
        modifier = Modifier.fillMaxSize(),
        bottomBar = {
            if (showBottomNav) {
                NavigationBar {
                    NavigationBarItem(
                        selected = currentScreen is Screen.Home,
                        onClick = { viewModel.navigateTo(Screen.Home) },
                        icon = { Icon(Icons.Default.AddCircleOutline, contentDescription = "Nowy test") },
                        label = { Text("Nowy test") }
                    )
                    NavigationBarItem(
                        selected = currentScreen is Screen.History,
                        onClick = { viewModel.navigateTo(Screen.History) },
                        icon = { Icon(Icons.Default.History, contentDescription = "Historia") },
                        label = { Text("Historia") }
                    )
                    NavigationBarItem(
                        selected = currentScreen is Screen.Leaderboard,
                        onClick = { viewModel.navigateTo(Screen.Leaderboard) },
                        icon = { Icon(Icons.Default.EmojiEvents, contentDescription = "Ranking") },
                        label = { Text("Ranking") }
                    )
                    NavigationBarItem(
                        selected = currentScreen is Screen.Stats,
                        onClick = { viewModel.navigateTo(Screen.Stats) },
                        icon = { Icon(Icons.Default.Insights, contentDescription = "Postępy") },
                        label = { Text("Postępy") }
                    )
                    NavigationBarItem(
                        selected = currentScreen is Screen.Sources,
                        onClick = { viewModel.navigateTo(Screen.Sources) },
                        icon = { Icon(Icons.Default.MenuBook, contentDescription = "Źródła") },
                        label = { Text("Źródła") }
                    )
                }
            }
        }
    ) { innerPadding ->
        when (val screen = currentScreen) {
            is Screen.Home -> HomeScreen(viewModel, modifier = Modifier.padding(innerPadding))
            is Screen.Generating -> GeneratingScreen(generatingState = screen, viewModel = viewModel, modifier = Modifier.padding(innerPadding))
            is Screen.Exam -> ExamScreen(viewModel)
            is Screen.Result -> ResultScreen(screen.testResult, viewModel, modifier = Modifier.padding(innerPadding))
            is Screen.History -> HistoryScreen(viewModel, modifier = Modifier.padding(innerPadding))
            is Screen.Leaderboard -> LeaderboardScreen(viewModel, modifier = Modifier.padding(innerPadding))
            is Screen.Stats -> StatsScreen(viewModel, modifier = Modifier.padding(innerPadding))
            is Screen.Sources -> SourcesScreen(modifier = Modifier.padding(innerPadding))
            is Screen.PrintPreview -> PrintPreviewScreen(
                test = screen.test,
                initialMode = screen.mode,
                allowSolutions = screen.allowSolutions,
                viewModel = viewModel,
                modifier = Modifier.padding(innerPadding)
            )
        }
    }
}
