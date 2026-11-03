package com.example.data.account

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Source
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

/** Firebase Student v1. Owner is always derived from the current Auth session, never from UI input. */
data class CloudStudent(val studentId: String, val ownerUserId: String, val displayName: String)

private fun timestampUtc(): String = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT)
    .apply { timeZone = TimeZone.getTimeZone("UTC") }.format(Date())

class AndroidStudentProfiles(
    private val auth: FirebaseAuth,
    private val firestore: FirebaseFirestore
) {
    private fun owner(): String = auth.currentUser?.uid ?: error("Brak zalogowanego konta.")

    fun list(onDone: (Result<List<CloudStudent>>) -> Unit) {
        val uid = try { owner() } catch (e: IllegalStateException) {
            onDone(Result.failure(e)); return
        }
        firestore.collection("students").whereEqualTo("ownerUserId", uid).limit(201)
            .get(Source.SERVER).addOnCompleteListener { task ->
                if (auth.currentUser?.uid != uid) {
                    onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas odczytu.")))
                    return@addOnCompleteListener
                }
                if (!task.isSuccessful) {
                    onDone(Result.failure(IllegalStateException("Nie udało się pobrać profili.")))
                    return@addOnCompleteListener
                }
                try {
                    val snapshot = task.result ?: error("Brak odpowiedzi serwera.")
                    check(!snapshot.metadata.isFromCache && !snapshot.metadata.hasPendingWrites())
                    check(snapshot.documents.size <= 200) { "Za dużo profili; wymagana stronicowana lista." }
                    val students = snapshot.documents.map { doc ->
                        check(!doc.metadata.isFromCache && !doc.metadata.hasPendingWrites())
                        val id = doc.getString("studentId") ?: error("Brak studentId")
                        val ownerId = doc.getString("ownerUserId") ?: error("Brak ownerUserId")
                        val name = doc.getString("displayName") ?: error("Brak displayName")
                        check(doc.id == id && ownerId == uid && doc.getString("schemaVersion") == "1.0")
                        check(name.isNotBlank() && name.length <= 80)
                        check(!doc.getString("createdAt").isNullOrBlank() && !doc.getString("updatedAt").isNullOrBlank())
                        CloudStudent(id, ownerId, name)
                    }
                    onDone(Result.success(students.sortedBy { it.displayName }))
                } catch (_: Exception) {
                    onDone(Result.failure(IllegalStateException("Nieprawidłowa odpowiedź listy profili.")))
                }
            }
    }

    fun create(rawName: String, onDone: (Result<Unit>) -> Unit) {
        val uid: String
        val name: String
        try { uid = owner(); name = validatedStudentAlias(rawName) }
        catch (e: IllegalArgumentException) { onDone(Result.failure(e)); return }
        catch (e: IllegalStateException) { onDone(Result.failure(e)); return }
        val id = UUID.randomUUID().toString()
        val now = timestampUtc()
        val ref = firestore.collection("students").document(id)
        val payload = mapOf(
            "schemaVersion" to "1.0", "studentId" to id, "ownerUserId" to uid,
            "displayName" to name, "createdAt" to now, "updatedAt" to now
        )
        firestore.runTransaction { transaction ->
            check(!transaction.get(ref).exists()) { "Kolizja identyfikatora profilu." }
            transaction.set(ref, payload)
            Unit
        }.addOnCompleteListener { task ->
            if (auth.currentUser?.uid != uid) {
                onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas zapisu.")))
            } else if (task.isSuccessful) onDone(Result.success(Unit))
            else onDone(Result.failure(IllegalStateException("Nie udało się zapisać profilu.")))
        }
    }

    fun rename(student: CloudStudent, rawName: String, onDone: (Result<Unit>) -> Unit) {
        val uid: String
        val name: String
        try {
            uid = owner()
            require(student.ownerUserId == uid && student.studentId.isNotBlank()) { "Nieprawidłowy właściciel." }
            name = validatedStudentAlias(rawName)
        } catch (e: IllegalArgumentException) { onDone(Result.failure(e)); return }
        catch (e: IllegalStateException) { onDone(Result.failure(e)); return }
        firestore.collection("students").document(student.studentId)
            .update(mapOf("displayName" to name, "updatedAt" to timestampUtc()))
            .addOnCompleteListener { task ->
                if (auth.currentUser?.uid != uid) {
                    onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas edycji.")))
                } else if (task.isSuccessful) onDone(Result.success(Unit))
                else onDone(Result.failure(IllegalStateException("Nie udało się zmienić pseudonimu.")))
            }
    }
}
