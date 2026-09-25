package com.example

import android.content.Context
import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.appcheck.appCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.initialize

object AppCheckInitializer {
    fun install(context: Context) {
        try {
            Firebase.initialize(context) ?: return
            Firebase.appCheck.installAppCheckProviderFactory(
                DebugAppCheckProviderFactory.getInstance()
            )
        } catch (e: Exception) {
            Log.w("MatKonkurs", "Firebase/App Check unavailable; AI will use offline fallback.", e)
        }
    }
}
