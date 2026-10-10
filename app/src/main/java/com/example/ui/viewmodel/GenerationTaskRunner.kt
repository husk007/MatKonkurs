package com.example.ui.viewmodel

import com.example.diagnostics.DiagnosticEvent
import com.example.diagnostics.LocalDiagnostics
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/** Owns generation, not the exam timer or persistence. Never publishes a stale result. */
internal class GenerationTaskRunner(private val scope: CoroutineScope) {
    private val lock = Any()
    private var sequence = 0L
    private var current: Request? = null

    inner class Request internal constructor(private val token: Long) {
        internal var job: Job? = null

        // Progress may arrive from Dispatchers.IO. Invalidation and delivery are atomic.
        fun publish(action: () -> Unit) {
            synchronized(lock) {
                if (token == sequence && job?.isActive == true) action()
            }
        }
    }

    fun cancel() {
        val previous = synchronized(lock) {
            sequence++
            val old = current
            current = null
            old?.job
        }
        previous?.cancel()
    }

    fun start(
        onFailure: (Exception) -> Unit,
        onFinished: () -> Unit,
        block: suspend Request.() -> Unit
    ) {
        cancel()
        val request = synchronized(lock) { Request(sequence).also { current = it } }
        val task = scope.launch(start = CoroutineStart.LAZY) {
            LocalDiagnostics.event(DiagnosticEvent.GENERATION_STARTED)
            try {
                request.block()
                LocalDiagnostics.event(DiagnosticEvent.GENERATION_FINISHED)
            } catch (cancelled: CancellationException) {
                LocalDiagnostics.event(DiagnosticEvent.GENERATION_CANCELLED)
                throw cancelled
            } catch (error: Exception) {
                LocalDiagnostics.event(DiagnosticEvent.GENERATION_FAILED, error)
                request.publish { onFailure(error) }
            } finally {
                synchronized(lock) {
                    if (current === request) {
                        current = null
                        onFinished()
                    }
                }
            }
        }
        synchronized(lock) { request.job = task }
        task.start()
    }
}
