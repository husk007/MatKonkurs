package com.example

import android.app.Application
import android.util.Log
import com.example.data.generator.AiModelRemoteConfig
import com.example.data.generator.GenerationEnvironment
import com.example.diagnostics.AndroidDiagnostics
import com.example.diagnostics.DiagnosticEvent
import com.example.diagnostics.LocalDiagnostics
import com.google.firebase.FirebaseApp

class MatKonkursApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        AndroidDiagnostics.install(this)
        try { GenerationEnvironment.install(this) }
        catch (error: Exception) { LocalDiagnostics.event(DiagnosticEvent.GENERATION_FAILED, error) }
        val firebaseApp = FirebaseApp.initializeApp(this)
        GenerationEnvironment.firebaseConfigured = firebaseApp != null
        if (firebaseApp == null) {
            LocalDiagnostics.event(DiagnosticEvent.FIREBASE_MISSING)
            Log.w(TAG, "Firebase configuration is missing. Online generation is unavailable.")
            return
        }
        LocalDiagnostics.event(DiagnosticEvent.FIREBASE_READY)
        AppCheckProviderInstaller.install()
        LocalDiagnostics.event(DiagnosticEvent.APP_CHECK_INSTALLED)
        // Async fetch only; built-in defaults are valid even before Remote Config responds.
        runCatching { AiModelRemoteConfig.install() }
            .onFailure { Log.w(TAG, "Remote Config not available: ${it.javaClass.simpleName}") }
    }
    private companion object { const val TAG = "MatKonkursApplication" }
}
