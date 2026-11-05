package com.example.data.generator

import android.content.Context
import android.net.Uri
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.functions.FirebaseFunctions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.ByteArrayOutputStream
import java.util.UUID
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/**
 * WP-18A: owner-only client of NOT-DEPLOYED Callable contracts. Separate from
 * legacy local PDF/Room importer. No source bytes/URLs are persisted or logged.
 * Explicitly disabled until owner approves Firebase deploy, App Check, IAM and CORS.
 */
class AndroidPrivateSourceImporter(
    private val context: Context,
    private val auth: FirebaseAuth,
    private val functions: FirebaseFunctions,
    private val http: OkHttpClient = OkHttpClient.Builder()
        .followRedirects(false)
        .followSslRedirects(false)
        .callTimeout(30, TimeUnit.SECONDS)
        .build()
) {
    companion object {
        const val ENABLED = false
        const val IMPORT_CALLABLE = "sourceImportV1"
        const val UPLOAD_CALLABLE = "sourceUploadV1"
        const val CONFIRM_CALLABLE = "sourceConfirmDraftV1"
    }

    private fun checkOwner(uid: String) {
        check(ENABLED) { "Nowy importer wymaga zatwierdzonego wdrozenia." }
        check(uid.isNotBlank() && auth.currentUser?.uid == uid) { "Konto opiekuna zmienilo sie." }
    }

    private suspend fun call(uid: String, name: String, data: Map<String, Any?>): Any? {
        checkOwner(uid)
        val reply = suspendCancellableCoroutine<Any?> { cont ->
            functions.getHttpsCallable(name).call(data).addOnCompleteListener { task ->
                if (cont.isActive) {
                    if (task.isSuccessful) cont.resume(task.result?.data)
                    else cont.resumeWithException(IllegalStateException("Prywatny importer jest niedostepny."))
                }
            }
        }
        checkOwner(uid) // Do not show a private draft after account switch.
        return reply
    }

    suspend fun importUrl(uid: String, url: String): PrivateSourceImportProtocol.Draft {
        val safeUrl = PrivateSourceImportProtocol.requireHttpsSourceUrl(url)
        val raw = call(uid, IMPORT_CALLABLE, mapOf(
            "schemaVersion" to PrivateSourceImportProtocol.VERSION,
            "requestId" to UUID.randomUUID().toString(), "url" to safeUrl
        ))
        return requireNotNull(PrivateSourceImportProtocol.parseDraft(raw)) {
            "Serwer zwrocil nieprawidlowy szkic."
        }
    }

    suspend fun importFile(uid: String, uri: Uri): PrivateSourceImportProtocol.Draft {
        checkOwner(uid)
        val bytes = withContext(Dispatchers.IO) { readBoundedPdf(uri) }
        checkOwner(uid)
        val ticketRaw = call(uid, UPLOAD_CALLABLE, mapOf(
            "schemaVersion" to PrivateSourceImportProtocol.VERSION, "action" to "issue"
        ))
        val ticket = requireNotNull(PrivateSourceImportProtocol.parseUploadTicket(ticketRaw, System.currentTimeMillis())) {
            "Serwer zwrocil nieprawidlowe uprawnienie uploadu."
        }
        withContext(Dispatchers.IO) {
            checkOwner(uid)
            val request = Request.Builder().url(ticket.url)
                .header("content-type", "application/pdf")
                .header("x-goog-content-length-range", PrivateSourceImportProtocol.UPLOAD_HEADERS_RANGE)
                .header("x-goog-if-generation-match", PrivateSourceImportProtocol.UPLOAD_HEADERS_CREATE_ONLY)
                .put(bytes.toRequestBody("application/pdf".toMediaType())).build()
            // Signed URL: no Firebase user token, no cookies, no redirects.
            http.newCall(request).execute().use { response ->
                check(response.isSuccessful && !response.isRedirect) { "Nie udalo sie wyslac PDF." }
            }
        }
        checkOwner(uid)
        val raw = call(uid, UPLOAD_CALLABLE, mapOf(
            "schemaVersion" to PrivateSourceImportProtocol.VERSION, "action" to "import",
            "requestId" to UUID.randomUUID().toString(), "uploadId" to ticket.uploadId
        ))
        return requireNotNull(PrivateSourceImportProtocol.parseDraft(raw)) {
            "Serwer zwrocil nieprawidlowy szkic."
        }
    }

    suspend fun confirm(uid: String, draft: PrivateSourceImportProtocol.Draft,
                        metadata: PrivateSourceImportProtocol.Metadata): PrivateSourceImportProtocol.Draft {
        checkOwner(uid)
        require(draft.status == "needs_confirmation" && metadata.complete() &&
            PrivateSourceImportProtocol.parseMetadata(metadata.toWire()) != null)
        val raw = call(uid, CONFIRM_CALLABLE, mapOf(
            "schemaVersion" to PrivateSourceImportProtocol.VERSION,
            "sourceSha256" to draft.sourceSha256, "metadata" to metadata.toWire()
        ))
        val next = PrivateSourceImportProtocol.parseDraft(raw)
        require(next?.sourceSha256 == draft.sourceSha256 && next.status == "confirmed") {
            "Nieprawidlowe potwierdzenie metadanych."
        }
        return next
    }

    private fun readBoundedPdf(uri: Uri): ByteArray {
        val type = context.contentResolver.getType(uri)
        require(type == null || type == "application/pdf") { "Wybierz plik PDF." }
        val stream = context.contentResolver.openInputStream(uri)
            ?: error("Nie mozna odczytac wybranego dokumentu.")
        val output = ByteArrayOutputStream()
        stream.use { input ->
            val buffer = ByteArray(16 * 1024)
            while (true) {
                val n = input.read(buffer)
                if (n == -1) break
                if (n == 0) continue
                require(output.size() + n <= PrivateSourceImportProtocol.MAX_PDF_BYTES) {
                    "PDF przekracza limit 20 MB."
                }
                output.write(buffer, 0, n)
            }
        }
        return PrivateSourceImportProtocol.requirePdf(output.toByteArray())
    }
}
