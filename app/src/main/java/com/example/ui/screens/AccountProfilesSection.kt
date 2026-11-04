package com.example.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.data.account.AndroidStudentProfiles
import com.example.data.account.CloudStudent
import com.example.ui.viewmodel.MatKonkursViewModel
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore

/** Opt-in cloud accounts; legacy Room results and the local nickname are not migrated here. */
@Composable
fun AccountProfilesSection(viewModel: MatKonkursViewModel) {
    val context = LocalContext.current
    val examState by viewModel.uiState.collectAsState()
    val configured = remember(context) { FirebaseApp.getApps(context).isNotEmpty() }
    if (!configured) {
        Text("Konta rodzinne: skonfiguruj Firebase, aby włączyć logowanie. Trening lokalny nadal działa.")
        return
    }
    val auth = remember { FirebaseAuth.getInstance() }
    val studentsApi = remember { AndroidStudentProfiles(auth, FirebaseFirestore.getInstance()) }
    var uid by remember { mutableStateOf(auth.currentUser?.uid) }
    var students by remember { mutableStateOf<List<CloudStudent>>(emptyList()) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var alias by remember { mutableStateOf("") }
    var editingId by remember { mutableStateOf<String?>(null) }
    var editedAlias by remember { mutableStateOf("") }

    fun reload(expectedUid: String) {
        loading = true
        studentsApi.list { result ->
            if (auth.currentUser?.uid == expectedUid) {
                students = result.getOrElse { emptyList() }
                if (result.isSuccess) viewModel.reconcileCloudStudentSelection(students)
                error = result.exceptionOrNull()?.message
                loading = false
            }
        }
    }

    DisposableEffect(auth) {
        val listener = FirebaseAuth.AuthStateListener { firebaseAuth ->
            val nextUid = firebaseAuth.currentUser?.uid
            if (nextUid != uid) {
                viewModel.clearCloudStudentSelection()
                students = emptyList()
                error = null
                editingId = null
                alias = ""
                password = ""
                loading = false
                uid = nextUid
            }
        }
        auth.addAuthStateListener(listener)
        onDispose { auth.removeAuthStateListener(listener) }
    }
    LaunchedEffect(uid) {
        val expected = uid
        students = emptyList()
        if (expected != null) reload(expected)
    }

    Card {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Konto i profile uczniów (chmura)", style = MaterialTheme.typography.titleMedium)
            Text("Dane dzieci ograniczamy do pseudonimu. Historia testów z Room pozostaje lokalna i nie jest tu automatycznie łączona z kontem.", style = MaterialTheme.typography.bodySmall)
            if (uid == null) {
                OutlinedTextField(email, { email = it }, label = { Text("E-mail opiekuna") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(password, { password = it }, label = { Text("Hasło") }, singleLine = true,
                    visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(enabled = !loading && email.isNotBlank() && password.isNotBlank(), onClick = {
                        loading = true; error = null
                        auth.signInWithEmailAndPassword(email.trim(), password).addOnCompleteListener { task ->
                            password = ""; loading = false
                            if (!task.isSuccessful) error = "Logowanie nie powiodło się. Sprawdź dane konta i konfigurację Firebase Auth."
                        }
                    }) { Text("Zaloguj") }
                    OutlinedButton(enabled = !loading && email.isNotBlank() && password.length >= 6, onClick = {
                        loading = true; error = null
                        auth.createUserWithEmailAndPassword(email.trim(), password).addOnCompleteListener { task ->
                            password = ""; loading = false
                            if (!task.isSuccessful) error = "Nie udało się utworzyć konta. Sprawdź konfigurację Firebase Auth."
                        }
                    }) { Text("Utwórz konto") }
                }
            } else {
                Text("Zalogowano: ${auth.currentUser?.email ?: "konto Firebase"}")
                OutlinedButton(onClick = { auth.signOut() }) { Text("Wyloguj") }
                OutlinedTextField(alias, { alias = it }, label = { Text("Pseudonim nowego ucznia") },
                    singleLine = true, modifier = Modifier.fillMaxWidth())
                Button(enabled = !loading && alias.isNotBlank(), onClick = {
                    val expected = uid ?: return@Button
                    loading = true; error = null
                    studentsApi.create(alias) { result ->
                        if (auth.currentUser?.uid == expected) {
                            loading = false
                            if (result.isSuccess) { alias = ""; reload(expected) }
                            else error = result.exceptionOrNull()?.message
                        }
                    }
                }) { Text("Dodaj profil") }
                Text("Moje profile (z serwera):", style = MaterialTheme.typography.titleSmall)
                students.forEach { student ->
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(student.displayName)
                        if (examState.selectedStudent?.studentId == student.studentId &&
                            examState.selectedStudent?.ownerUserId == uid) {
                            Text("Wybrany do kolejnego testu", style = MaterialTheme.typography.bodySmall)
                        } else {
                            TextButton(enabled = !loading && auth.currentUser?.uid == uid,
                                onClick = { viewModel.useCloudStudent(student) }) {
                                Text("Użyj do nowego testu")
                            }
                        }
                        if (editingId == student.studentId) {
                            OutlinedTextField(editedAlias, { editedAlias = it }, singleLine = true, label = { Text("Nowy pseudonim") })
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(enabled = !loading && editedAlias.isNotBlank(), onClick = {
                                    val expected = uid ?: return@Button
                                    loading = true; error = null
                                    studentsApi.rename(student, editedAlias) { result ->
                                        if (auth.currentUser?.uid == expected) {
                                            loading = false
                                            if (result.isSuccess) {
                                                if (examState.selectedStudent?.studentId == student.studentId) {
                                                    viewModel.clearCloudStudentSelection()
                                                }
                                                editingId = null; reload(expected)
                                            }
                                            else error = result.exceptionOrNull()?.message
                                        }
                                    }
                                }) { Text("Zapisz") }
                                TextButton(onClick = { editingId = null }) { Text("Anuluj") }
                            }
                        } else {
                            TextButton(onClick = { editingId = student.studentId; editedAlias = student.displayName }) { Text("Zmień pseudonim") }
                        }
                    }
                }
                if (!loading) TextButton(onClick = { reload(uid ?: return@TextButton) }) { Text("Odśwież listę") }
                Text("Wybierz profil przed testem. Nowe wyniki są wysyłane do chmury po odzyskaniu połączenia; podsumowania z innych urządzeń sprawdzisz w Historii. Starsze wyniki pozostają lokalne.", style = MaterialTheme.typography.bodySmall)
                Text("Usuwanie konta i profili wraz z powiązaną historią wymaga osobnego, bezpiecznego procesu serwerowego.", style = MaterialTheme.typography.bodySmall)
            }
            if (loading) LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
        }
    }
}
