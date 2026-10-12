package com.example.data.generator

import android.util.Log
import com.google.firebase.remoteconfig.FirebaseRemoteConfig
import com.google.firebase.remoteconfig.FirebaseRemoteConfigSettings

/**
 * Remote Config is optional: embedded route defaults remain available when
 * offline or before fetch/activation. Only allowlisted model IDs are accepted.
 */
internal object AiModelRemoteConfig {
    private const val TAG = "MatKonkursAiModels"

    fun install() {
        val remote = FirebaseRemoteConfig.getInstance()
        val settings = FirebaseRemoteConfigSettings.Builder()
            .setMinimumFetchIntervalInSeconds(3600L)
            .build()
        remote.setConfigSettingsAsync(settings)
        remote.setDefaultsAsync(AiModelRouting.defaults())
        // Defaults are never dependent on the async fetch. No blocking the UI.
        remote.fetchAndActivate().addOnFailureListener { error ->
            Log.w(TAG, "Remote model configuration unavailable: ${error.javaClass.simpleName}")
        }
    }

    fun get(key: String): String = runCatching {
        FirebaseRemoteConfig.getInstance().getString(key)
    }.getOrDefault("")
}
