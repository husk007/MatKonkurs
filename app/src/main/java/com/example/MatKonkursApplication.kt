package com.example

import android.app.Application
import android.util.Log
import com.example.diagnostics.AndroidDiagnostics
import com.example.diagnostics.DiagnosticEvent
import com.example.diagnostics.LocalDiagnostics
import com.google.firebase.FirebaseApp

class MatKonkursApplication : Application() {

    override fun onCreate() {
        super.onCreate()
        // Install before Firebase/ViewModel creation so startup failures can be retained too.
        AndroidDiagnostics.install(this)
        val firebaseApp = FirebaseApp.initializeApp(this)
        if (firebaseApp == null) {
            LocalDiagnostics.event(DiagnosticEvent.FIREBASE_MISSING)
            Log.w(TAG, "Firebase configuration is missing. AI generation will use the offline fallback.")
            return
        }
        LocalDiagnostics.event(DiagnosticEvent.FIREBASE_READY)
        AppCheckProviderInstaller.install()
        LocalDiagnostics.event(DiagnosticEvent.APP_CHECK_INSTALLED)
    }

    private companion object { const val TAG = "MatKonkursApplication" }
}
