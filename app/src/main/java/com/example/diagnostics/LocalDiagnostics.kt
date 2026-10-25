package com.example.diagnostics

import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

/** Bounded queue; ordinary disk writes never block the UI or the generator. */
object LocalDiagnostics {
    @Volatile private var journal: DiagnosticJournal? = null
    private val failures = AtomicInteger()
    private val executor = ThreadPoolExecutor(1, 1, 0, TimeUnit.MILLISECONDS,
        ArrayBlockingQueue(64), { task -> Thread(task, "MatKonkursDiagnostics").apply { isDaemon = true } },
        ThreadPoolExecutor.AbortPolicy())

    fun install(value: DiagnosticJournal) { journal = value }

    fun event(event: DiagnosticEvent, error: Throwable? = null, context: DiagnosticContext? = null) {
        val target = journal ?: return
        try {
            executor.execute {
                try { target.write(event, error, context = context) }
                catch (_: Throwable) { failures.incrementAndGet() }
            }
        } catch (_: Throwable) { failures.incrementAndGet() }
    }

    /** Call on an IO dispatcher, not on the UI thread. Failures are reported by the screen. */
    fun report(): String {
        val target = checkNotNull(journal) { "Diagnostics not initialized" }
        return executor.submit<String> { target.report() + "\nLogging failures/dropped events: ${failures.get()}\n" }
            .get(10, TimeUnit.SECONDS)
    }

    fun clear() {
        val target = checkNotNull(journal) { "Diagnostics not initialized" }
        executor.submit { target.clear(); failures.set(0) }.get(10, TimeUnit.SECONDS)
    }
}
