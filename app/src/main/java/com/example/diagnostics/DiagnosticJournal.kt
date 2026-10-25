package com.example.diagnostics

import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Collections
import java.util.IdentityHashMap
import java.util.Locale
import java.util.TimeZone

/** No free-form messages: callers cannot accidentally write a prompt, name or token. */
enum class DiagnosticEvent {
    APP_STARTED, FIREBASE_READY, FIREBASE_MISSING, APP_CHECK_INSTALLED,
    GENERATION_STARTED, GENERATION_FINISHED, GENERATION_CANCELLED, GENERATION_FAILED,
    AI_REQUEST_STARTED, AI_REQUEST_FINISHED, AI_REQUEST_FAILED, GENERATION_QUALITY_REJECTED,
    STAGE_PLAN, STAGE_GENERATE, STAGE_VERIFY, STAGE_READY, OFFLINE_FALLBACK,
    SCREEN_HOME, SCREEN_EXAM, SCREEN_RESULT, SCREEN_HISTORY, SCREEN_RANKING,
    SCREEN_STATS, SCREEN_SOURCES, SCREEN_SETTINGS, SCREEN_PRINT,
    SYNC_STARTED, SYNC_FINISHED, SYNC_FAILED, IMPORT_STARTED, IMPORT_FINISHED, IMPORT_FAILED,
    REVIEW_STARTED, REVIEW_FINISHED, REVIEW_CANCELLED, REVIEW_FAILED,
    REVIEW_BATCH_STARTED, REVIEW_BATCH_FINISHED,
    DIAGNOSTIC_SELF_TEST, EXPORT_PREPARED, EXPORT_WRITTEN, EXPORT_FAILED,
    UNCAUGHT_EXCEPTION
}

object SafeDiagnosticTrace {
    private fun symbol(value: String): String =
        value.takeIf { it.length <= 200 && it.matches(Regex("[A-Za-z0-9_.$<>/-]+")) } ?: "[omitted]"
    fun format(error: Throwable): String = buildString {
        val seen = Collections.newSetFromMap(IdentityHashMap<Throwable, Boolean>())
        var current: Throwable? = error
        var depth = 0
        while (current != null && depth++ < 8 && seen.add(current)) {
            append(if (depth == 1) "type=" else "cause=")
            appendLine(symbol(current.javaClass.name))
            for (frame in current.stackTrace.take(24)) {
                append(" at ").append(symbol(frame.className)).append('.')
                    .append(symbol(frame.methodName)).append('(')
                    .append(symbol(frame.fileName ?: "UnknownSource"))
                    .append(':').append(frame.lineNumber).appendLine(')')
            }
            current = current.cause
        }
        appendLine("Exception messages, suppressed exceptions and user data omitted.")
    }.take(12_000)
}

class DiagnosticJournal(
    private val directory: File, private val maxBytes: Int = 128 * 1024,
    private val fileCount: Int = 4, private val retentionMs: Long = 7L * 24 * 60 * 60 * 1000,
    private val clock: () -> Long = System::currentTimeMillis
) {
    init { require(maxBytes >= 1024 && fileCount in 1..8 && retentionMs > 0) }
    private fun file(index: Int) = File(directory, "events-$index.log")
    private val crash get() = File(directory, "last-crash.txt")
    private fun files() = (0 until fileCount).map(::file) + crash
    private fun prepare() {
        check(directory.isDirectory || directory.mkdirs()) { "Diagnostic directory unavailable" }
        val cutoff = clock() - retentionMs
        files().filter { it.exists() && it.lastModified() < cutoff }.forEach {
            check(it.delete()) { "Diagnostic retention failed" }
        }
        File(directory, "last-crash.tmp").delete()
    }
    @Synchronized
    fun write(event: DiagnosticEvent, error: Throwable? = null, fatal: Boolean = false, context: DiagnosticContext? = null) {
        prepare()
        val timestamp = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT)
            .apply { timeZone = TimeZone.getTimeZone("UTC") }.format(clock())
        val entry = buildString {
            append(timestamp).append(' ').append(event.name)
            context?.safeFields()?.takeIf { it.isNotEmpty() }?.let { append(' ').append(it) }
            appendLine()
            if (error != null) append(SafeDiagnosticTrace.format(error))
        }.toByteArray(Charsets.UTF_8).let { it.copyOf(minOf(it.size, maxBytes / 2)) }
        if (fatal) {
            val temporary = File(directory, "last-crash.tmp")
            FileOutputStream(temporary).use { it.write(entry); it.fd.sync() }
            check(temporary.renameTo(crash)) { "Crash report unavailable" }
            crash.setLastModified(clock())
        }
        if (file(0).length() + entry.size > maxBytes) {
            if (file(fileCount - 1).exists()) check(file(fileCount - 1).delete())
            for (index in fileCount - 2 downTo 0) {
                if (file(index).exists()) check(file(index).renameTo(file(index + 1)))
            }
        }
        FileOutputStream(file(0), true).use { it.write(entry) }
        file(0).setLastModified(clock())
    }
    @Synchronized
    fun report(): String {
        prepare()
        return buildString {
            appendLine("MatKonkurs local diagnostics v2 (UTC)")
            appendLine("No automatic upload. No exception messages, answers, account IDs or tokens.")
            if (crash.isFile) { appendLine("\n=== LAST UNCAUGHT EXCEPTION ==="); append(readBounded(crash)) }
            appendLine("\n=== RECENT EVENTS ===")
            var anyEvents = false
            for (index in fileCount - 1 downTo 0) if (file(index).isFile) {
                val text = readBounded(file(index))
                if (text.isNotEmpty()) { anyEvents = true; append(text) }
            }
            if (!anyEvents) appendLine("No retained events. Use the in-app diagnostic self-test; this does not mean an export error.")
        }
    }
    private fun readBounded(file: File): String = file.inputStream().use {
        val buffer = ByteArray(maxBytes)
        var count = 0
        while (count < buffer.size) {
            val read = it.read(buffer, count, buffer.size - count)
            if (read <= 0) break
            count += read
        }
        String(buffer, 0, count, Charsets.UTF_8)
    }
    @Synchronized
    fun clear() {
        for (item in files() + File(directory, "last-crash.tmp")) {
            if (item.exists()) check(item.delete()) { "Could not remove diagnostic file" }
        }
    }
}
class DiagnosticCrashHandler(private val journal: DiagnosticJournal, private val delegate: Thread.UncaughtExceptionHandler) : Thread.UncaughtExceptionHandler {
    override fun uncaughtException(thread: Thread, error: Throwable) {
        try { journal.write(DiagnosticEvent.UNCAUGHT_EXCEPTION, error, fatal = true) }
        catch (_: Throwable) { }
        finally { delegate.uncaughtException(thread, error) }
    }
}
