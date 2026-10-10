package com.example.diagnostics

import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Process
import androidx.core.content.FileProvider
import com.example.BuildConfig
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import java.util.UUID
import kotlin.system.exitProcess

object AndroidDiagnostics {
    @Volatile private var installed = false
    @Synchronized
    fun install(context: Context) {
        if (installed) return
        val journal = DiagnosticJournal(File(context.noBackupFilesDir, "diagnostics"))
        LocalDiagnostics.install(journal)
        val previous = Thread.getDefaultUncaughtExceptionHandler()
            ?: Thread.UncaughtExceptionHandler { _, _ -> Process.killProcess(Process.myPid()); exitProcess(10) }
        Thread.setDefaultUncaughtExceptionHandler(DiagnosticCrashHandler(journal, previous))
        installed = true
        LocalDiagnostics.event(DiagnosticEvent.APP_STARTED)
    }
    private fun safe(value: String) = value.take(80).replace(Regex("[^A-Za-z0-9 ._()-]"), "_")
    @Suppress("DEPRECATION")
    fun signingReport(context: Context): String {
        val signatures = if (Build.VERSION.SDK_INT >= 28) {
            context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_SIGNING_CERTIFICATES).signingInfo?.apkContentsSigners.orEmpty()
        } else {
            context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_SIGNATURES).signatures.orEmpty()
        }
        check(signatures.isNotEmpty()) { "Signing certificate unavailable" }
        return buildString {
            appendLine("Package: ${safe(context.packageName)}")
            signatures.forEachIndexed { index, signature ->
                appendLine("Installed signer #${index + 1} certificate:")
                for (algorithm in listOf("SHA-1", "SHA-256")) {
                    val digest = MessageDigest.getInstance(algorithm).digest(signature.toByteArray())
                    append(algorithm).append(": ")
                    appendLine(digest.joinToString(":") { "%02X".format(it.toInt() and 0xff) })
                }
            }
        }
    }
    fun report(context: Context): String {
        install(context.applicationContext)
        return buildString {
            appendLine("MatKonkurs diagnostic export v2")
            appendLine("App: ${safe(BuildConfig.VERSION_NAME)} (${BuildConfig.VERSION_CODE}), ${safe(BuildConfig.BUILD_TYPE)}")
            appendLine("Android API: ${Build.VERSION.SDK_INT}; device: ${safe(Build.MANUFACTURER)} ${safe(Build.MODEL)}")
            appendLine("This header describes the currently installed version; older events can precede an update.")
            appendLine(runCatching { signingReport(context) }.getOrDefault("Signing certificate unavailable"))
            append(LocalDiagnostics.report())
        }
    }
    private fun pending(context: Context) = File(context.noBackupFilesDir, "diagnostic-export-pending.txt")
    private fun exportDirectory(context: Context) = File(context.cacheDir, "diagnostic-exports")

    /** Prepare before opening the system picker. Survives Activity recreation/process death. */
    @Synchronized
    fun prepareSave(context: Context): Int {
        LocalDiagnostics.event(DiagnosticEvent.EXPORT_PREPARED)
        val bytes = report(context).toByteArray(Charsets.UTF_8)
        check(bytes.isNotEmpty() && bytes.size <= VerifiedLogExport.MAX_BYTES)
        val temporary = File(context.noBackupFilesDir, "diagnostic-export-pending.tmp")
        FileOutputStream(temporary).use { it.write(bytes); it.fd.sync() }
        check(temporary.renameTo(pending(context))) { "Could not prepare export" }
        return bytes.size
    }
    @Synchronized
    fun savePrepared(context: Context, uri: Uri): Int {
        val source = pending(context)
        check(source.isFile && source.length() in 1..VerifiedLogExport.MAX_BYTES.toLong())
        check(System.currentTimeMillis() - source.lastModified() <= 24L * 60 * 60 * 1000) { "Prepared export expired" }
        val bytes = source.readBytes()
        try {
            val size = VerifiedLogExport.write(bytes,
                { context.contentResolver.openOutputStream(uri, "wt") },
                { context.contentResolver.openInputStream(uri) })
            source.delete()
            LocalDiagnostics.event(DiagnosticEvent.EXPORT_WRITTEN)
            return size
        } catch (error: Exception) {
            LocalDiagnostics.event(DiagnosticEvent.EXPORT_FAILED, error)
            throw error
        }
    }
    fun discardPrepared(context: Context) {
        pending(context).delete()
        File(context.noBackupFilesDir, "diagnostic-export-pending.tmp").delete()
    }
    fun clear(context: Context) {
        LocalDiagnostics.clear()
        discardPrepared(context)
        clearExports(context)
    }
    private fun clearExports(context: Context) {
        exportDirectory(context).listFiles()?.filter { it.isFile }?.forEach { file ->
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.diagnostics", file)
            context.revokeUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            check(file.delete()) { "Could not remove diagnostic export" }
        }
    }
    fun shareIntent(context: Context): Intent {
        val text = report(context)
        clearExports(context)
        val directory = exportDirectory(context)
        check(directory.isDirectory || directory.mkdirs())
        val file = File(directory, "MatKonkurs-log-${UUID.randomUUID()}.txt")
        val bytes = text.toByteArray(Charsets.UTF_8)
        VerifiedLogExport.write(bytes, { file.outputStream() }, { file.inputStream() })
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.diagnostics", file)
        return Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_STREAM, uri)
            // Also provide the text for receivers that ignore EXTRA_STREAM.
            putExtra(Intent.EXTRA_TEXT, text.take(8000) + if (text.length > 8000) "\n[Preview only; full log is attached.]" else "")
            clipData = ClipData.newRawUri("MatKonkurs diagnostics", uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
    }
}
