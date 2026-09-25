package com.example

import android.app.Application
import android.util.Log
import com.google.firebase.FirebaseApp

class MatKonkursApplication : Application() {

    override fun onCreate() {
        super.onCreate()

        val firebaseApp = FirebaseApp.initializeApp(this)
        if (firebaseApp == null) {
            Log.w(TAG, "Firebase configuration is missing. AI generation will use the offline fallback.")
            return
        }

        AppCheckProviderInstaller.install()
    }

    private companion object {
        const val TAG = "MatKonkursApplication"
    }
}
