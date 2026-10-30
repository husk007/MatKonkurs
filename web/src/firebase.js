import { initializeApp, getApps } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, getDoc, getDocs, getDocsFromServer, setDoc, runTransaction, query, where, orderBy, limit, startAfter } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaV3Provider, ReCaptchaEnterpriseProvider, getToken } from 'firebase/app-check';
import { readHistoryWithFallback, assertHistorySnapshotSize, HISTORY_SYNC_MAX_ROWS, errorMessage, collectAccountDiagnostics } from './cloud-utils.js';
import { runInAccountSession } from './account-session-guard.js';
import { validAttemptIdentity, assertAttemptDocumentIdentity } from './attempt-identity.js';
import { readCurrentOwnerLegacyHistory } from './legacy-history-owner-guard.js';
import { confirmedLegacyAttemptPage } from './legacy-history-server-snapshot.js';
const env = import.meta.env;
const config = { apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID };
export const configured = Object.values(config).every(Boolean);
export const databaseId = env.VITE_FIRESTORE_DATABASE_ID || '(default)';
export const appCheckConfigured = !!env.VITE_APPCHECK_RECAPTCHA_SITE_KEY;
export let firebaseApp;
let auth, db, appCheck;
export let historyReadMode = 'indexed';
if (configured) {
  firebaseApp = getApps().find(app => app.name === '[DEFAULT]') || initializeApp(config);
  if (appCheckConfigured) appCheck = initializeAppCheck(firebaseApp, {
    provider: env.VITE_APPCHECK_PROVIDER === 'enterprise'
      ? new ReCaptchaEnterpriseProvider(env.VITE_APPCHECK_RECAPTCHA_SITE_KEY)
      : new ReCaptchaV3Provider(env.VITE_APPCHECK_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true
  });
  auth = getAuth(firebaseApp); auth.languageCode = 'pl';
  db = getFirestore(firebaseApp, databaseId);
}
export function requireUser() { if (!auth?.currentUser) throw Error('Zaloguj si\u0119 najpierw.'); return auth.currentUser; }
function requireAuth() { if (!auth) throw Error('Brak konfiguracji Firebase.'); return auth; }
export function watchUser(callback) { if (!auth) { queueMicrotask(() => callback(null)); return () => {}; } return onAuthStateChanged(auth, callback); }
export function loginGoogle() { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(requireAuth(), p); }
export function loginEmail(email, password) { return signInWithEmailAndPassword(requireAuth(), email, password); }
export async function registerEmail(email, password) { const r = await createUserWithEmailAndPassword(requireAuth(), email, password); await sendEmailVerification(r.user); return r; }
export function resetPassword(email) { return sendPasswordResetEmail(requireAuth(), email); }
export function logout() { return signOut(requireAuth()); }
export async function listStudents() {
  const user = requireUser();
  return runInAccountSession(user, () => auth?.currentUser, async () => {
    const snap = await getDocs(query(collection(db, 'students'), where('ownerUserId', '==', user.uid)));
    return snap.docs.map(d => d.data()).filter(s => s.ownerUserId === user.uid && typeof s.studentId === 'string')
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  });
}
export async function saveStudent(displayName, existing = null) {
  const user = requireUser(), name = String(displayName).trim();
  if (!name || name.length > 80) throw Error('Pseudonim musi mie\u0107 od 1 do 80 znak\u00f3w.');
  if (existing && existing.ownerUserId !== user.uid) throw Error('Nieprawid\u0142owy w\u0142a\u015bciciel profilu.');
  const studentId = existing?.studentId || crypto.randomUUID(), now = new Date().toISOString();
  const data = { schemaVersion: '1.0', studentId, ownerUserId: user.uid, displayName: name, createdAt: existing?.createdAt || now, updatedAt: now };
  return runInAccountSession(user, () => auth?.currentUser, async () => {
    await setDoc(doc(db, 'students', studentId), data);
    return data;
  });
}
export async function loadHistory() {
  const user = requireUser(), uid = user.uid, col = collection(db, 'attempts');
  const owner = where('ownerUserId', '==', uid);
  historyReadMode = 'indexed';
  const payloads = snap => confirmedLegacyAttemptPage(snap, uid);
  // Legacy Firestore rules still allow historical owner reads. Do not publish
  // a history payload unless the student is CURRENTLY owned by this account.
  // Server-only roster checks are a client safety gate, not a Rules fix.
  return readCurrentOwnerLegacyHistory({
    ownerUid: uid,
    isCurrent: () => auth?.currentUser === user,
    fetchStudentRoster: () => getDocsFromServer(query(collection(db, 'students'),
      where('ownerUserId', '==', uid), limit(201))),
    fetchLegacyAttempts: () => readHistoryWithFallback({
      stillCurrent: () => auth?.currentUser === user,
      onFallback: () => { historyReadMode = 'owner-only'; },
      indexed: async () => {
        // One extra document is a sentinel: never silently truncate a larger
        // collection before reconciliation with the local/pending history.
        const snap = await getDocsFromServer(query(col, owner, orderBy('payload.completedAt', 'desc'), limit(HISTORY_SYNC_MAX_ROWS + 1)));
        assertHistorySnapshotSize(snap.size); // Check before filtering malformed documents.
        return payloads(snap);
      },
      page: async cursor => {
        // Default document-ID ordering supports cursor pagination with a single
        // owner filter. No composite index and no unscoped collection read.
        const constraints = [owner, limit(100)];
        if (cursor) constraints.push(startAfter(cursor));
        const snap = await getDocsFromServer(query(col, ...constraints));
        return { rows: payloads(snap), cursor: snap.docs.at(-1), hasMore: snap.size === 100 };
      }
    })
  });
}
export async function saveAttempt(payload, expectedUid) {
  const user = requireUser();
  if (user.uid !== expectedUid) throw Error('Konto zosta\u0142o zmienione. Zapis wstrzymano.');
  if (!payload || typeof payload.isDemoOffline !== 'boolean' || payload.rankingEligible !== false) throw Error('Przegl\u0105darka nie mo\u017ce publikowa\u0107 wynik\u00f3w rankingowych.');
  if (!validAttemptIdentity(payload)) throw Error('Nieprawidłowy identyfikator wyniku. Dane lokalne pozostają zachowane.');
  return runInAccountSession(user, () => auth?.currentUser, async check => {
    const student = await getDoc(doc(db, 'students', payload.studentId));
    check();
    if (!student.exists() || student.data().ownerUserId !== user.uid) throw Error('Profil nie nale\u017cy do tego konta.');
    const ref = doc(db, 'attempts', payload.attemptId);
    try {
      // The Rules update gate atomically prevents overwriting a different
      // pupil's legacy document, even when two clients race on one attemptId.
      await setDoc(ref, { ownerUserId: user.uid, payload });
    } catch (error) {
      check();
      // A normal missing document cannot be pre-read under current Rules.
      // Diagnose an actual collision only after a failed atomic write.
      let existing;
      try { existing = await getDoc(ref); } catch { /* Keep original SDK error. */ }
      check();
      if (existing?.exists()) assertAttemptDocumentIdentity(existing.data(), user.uid, payload);
      throw error;
    }
  });
}
export async function removeAttempt(attemptId, studentId) {
  const identity = { attemptId, studentId };
  if (!validAttemptIdentity(identity)) throw Error('Nieprawidłowy identyfikator wyniku.');
  const user = requireUser(), ref = doc(db, 'attempts', attemptId);
  return runInAccountSession(user, () => auth?.currentUser, async check =>
    runTransaction(db, async transaction => {
      // A read/delete transaction prevents a racing delete and recreation of
      // this legacy ID under another pupil between the ownership check and write.
      check();
      const snap = await transaction.get(ref);
      check();
      if (!snap.exists()) return;
      assertAttemptDocumentIdentity(snap.data(), user.uid, identity);
      transaction.delete(ref);
    }));
}
export async function loadRankings(key) {
  const user = requireUser(), filters = [where('rankingEligible', '==', true), where('isDemoOffline', '==', false)];
  for (const k of ['contestId', 'editionId', 'grade', 'category', 'stage', 'mode', 'scoringModel', 'profileVersion']) {
    if (!(k in key)) throw Error('Niepe\u0142ny klucz rankingu.');
    filters.push(where('rankingKey.' + k, '==', key[k]));
  }
  return runInAccountSession(user, () => auth?.currentUser, async () =>
    (await getDocs(query(collection(db, 'rankings'), ...filters, orderBy('percentage', 'desc'), limit(50)))).docs.map(d => d.data()));
}
export async function loadProfiles() {
  if (!db) return { items: [], state: 'unconfigured' };
  try {
    const snap = await getDocs(query(collection(db, 'reference_library_v1'), limit(300)));
    return { items: snap.docs.map(d => d.data()).filter(p => p.schemaVersion === 1 && p.isConfirmed === true && /^[a-fA-F0-9]{64}$/.test(p.contentHash || '')), state: 'ready' };
  } catch (error) { return { items: [], state: 'error', message: errorMessage(error) }; }
}
export function diagnostics() {
  return collectAccountDiagnostics({
    currentUser: () => auth?.currentUser ?? null,
    projectId: config.projectId, databaseId,
    hasAppCheck: !!appCheck, probeAppCheck: () => getToken(appCheck, false),
    listStudents, loadHistory, historyMode: () => historyReadMode
  });
}
export const friendlyError = errorMessage;
