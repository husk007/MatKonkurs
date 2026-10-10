package com.example.ui.viewmodel

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.diagnostics.AndroidDiagnostics
import com.example.diagnostics.DiagnosticEvent
import com.example.diagnostics.LocalDiagnostics
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** Activity-owned: a Compose subpage/configuration change cannot cancel an open document write. */
class DiagnosticExportViewModel(app: Application) : AndroidViewModel(app) {
    data class State(val busy: Boolean = false, val pickerRequest: Long = 0,
        val waitingForPicker: Boolean = false, val preview: String = "", val status: String = "")
    private val _state = MutableStateFlow(State())
    val state = _state.asStateFlow()
    private val context get() = getApplication<Application>()
    private val operations = Mutex()
    init { refresh() }
    private fun run(enqueue: Boolean = false, block: suspend () -> Unit) {
        if (_state.value.busy && !enqueue) return
        _state.value = _state.value.copy(busy = true, status = "")
        viewModelScope.launch { operations.withLock {
            try { block() }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (error: Exception) {
                LocalDiagnostics.event(DiagnosticEvent.EXPORT_FAILED, error)
                _state.value = _state.value.copy(status = "Nie potwierdzono zapisu. Plik docelowy mo\u017ce by\u0107 pusty lub niepe\u0142ny. U\u017cyj Podgl\u0105du albo zapisz ponownie w Pobranych.", waitingForPicker = false)
            } finally { _state.value = _state.value.copy(busy = false) }
        } }
    }
    fun refresh() = run {
        val text = withContext(Dispatchers.IO) { AndroidDiagnostics.report(context) }
        _state.value = _state.value.copy(preview = text, status = "Odczytano ${text.toByteArray(Charsets.UTF_8).size} bajt\u00f3w raportu.")
    }
    fun selfTest() = run {
        val text = withContext(Dispatchers.IO) {
            AndroidDiagnostics.install(context)
            LocalDiagnostics.event(DiagnosticEvent.DIAGNOSTIC_SELF_TEST)
            AndroidDiagnostics.report(context)
        }
        check(text.contains("DIAGNOSTIC_SELF_TEST"))
        _state.value = _state.value.copy(preview = text, status = "Test zapisu i odczytu: OK.")
    }
    fun prepareSave() = run {
        val bytes = withContext(Dispatchers.IO) { AndroidDiagnostics.prepareSave(context) }
        _state.value = _state.value.copy(pickerRequest = System.nanoTime(), waitingForPicker = true, status = "Przygotowano $bytes bajt\u00f3w. Wybierz miejsce zapisu.")
    }
    fun pickerLaunched() { _state.value = _state.value.copy(pickerRequest = 0) }
    fun save(uri: Uri?) {
        if (uri == null) {
            _state.value = _state.value.copy(waitingForPicker = false, status = "Anulowano wyb\u00f3r pliku.")
            return
        }
        run(enqueue = true) {
            val bytes = withContext(Dispatchers.IO) { AndroidDiagnostics.savePrepared(context, uri) }
            _state.value = _state.value.copy(waitingForPicker = false,
                status = "Zapisano i ponownie odczytano $bytes bajt\u00f3w. Zawarto\u015b\u0107 pliku jest zgodna z raportem.")
        }
    }
    fun clear() = run {
        withContext(Dispatchers.IO) { AndroidDiagnostics.clear(context) }
        _state.value = _state.value.copy(preview = "", status = "Logi usuni\u0119te. Historia zada\u0144 pozosta\u0142a bez zmian.")
    }
}
