import { initializeApp, getApps } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, getDoc, getDocFromServer, getDocs, getDocsFromServer, setDoc, updateDoc, runTransaction, query, where, orderBy, limit, startAfter } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaV3Provider, ReCaptchaEnterpriseProvider, getToken } from 'firebase/app-check';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { readHistoryWithFallback, errorMessage, collectAccountDiagnostics } from './cloud-utils.js';
import { resolveFirebaseBootstrap } from './firebase-bootstrap.ts';
import { loadApprovedPracticeCalibration } from './approved-practice-profile.js';
import { assertSharedAttemptV1 } from '../../shared/attempt-contract.mjs';
import { runInAccountSession } from './account-session-guard.js';
import { validAttemptIdentity, assertAttemptDocumentIdentity } from './attempt-identity.js';
import { readCurrentOwnerLegacyHistory } from './legacy-history-owner-guard.js';
import {projectConfirmedStudentList} from './owned-student-list.js';
import {persistStudentProfile} from './student-profile-write.js';
import { confirmedLegacyAttemptPage } from './legacy-history-server-snapshot.js';
import { readCompleteLegacyOwnerPage } from './legacy-history-complete-query.js';
const bootstrap = resolveFirebaseBootstrap(import.meta.env);
const { config } = bootstrap;
export const { configured, databaseId, appCheckConfigured } = bootstrap;
export let firebaseApp;
let auth, db, appCheck;
export let historyReadMode = 'owner-only';
if (configured) {
  firebaseApp = getApps().find(app => app.name === '[DEFAULT]') || initializeApp(config);
  if (appCheckConfigured) appCheck = initializeAppCheck(firebaseApp, {
    provider: bootstrap.appCheckProvider === 'enterprise'
      ? new ReCaptchaEnterpriseProvider(bootstrap.appCheckSiteKey)
      : new ReCaptchaV3Provider(bootstrap.appCheckSiteKey),
    isTokenAutoRefreshEnabled: true
  });
  auth = getAuth(firebaseApp); auth.languageCode = 'pl';
  db = getFirestore(firebaseApp, databaseId);
}
// WP-15: server papers stay dormant until the owner deploys the Callables and sets the flag.
export const serverPapersEnabled = import.meta.env.VITE_SERVER_PAPERS_ENABLED === 'true';
const SERVER_CALLABLES = new Set(['generatePublicTestV1', 'attemptEvaluationV1', 'gameMasterV1', 'rankingPublicationV1']);
export async function callServer(name, payload) {
  if (!serverPapersEnabled || !configured || !SERVER_CALLABLES.has(name)) throw Error('Arkusze serwerowe są wyłączone.');
  requireUser();
  const result = await httpsCallable(getFunctions(firebaseApp), name, { timeout: 130000 })(payload);
  return result.data;
}
// WP-18A: reserved private import Callable names. No backend exports exist yet.
export const sourceImportEnabled = configured && appCheckConfigured &&
  import.meta.env.VITE_SOURCE_IMPORT_ENABLED === 'true';
const SOURCE_IMPORT_CALLABLES = new Set(['sourceImportV1', 'sourceUploadV1', 'sourceConfirmDraftV1']);
export async function callSourceImport(name, payload) {
  if (!sourceImportEnabled || !SOURCE_IMPORT_CALLABLES.has(name)) throw Error('Prywatny importer jest wyłączony.');
  requireUser();
  // The server additionally verifies Auth/App Check and owner-bound draft state.
  const result = await httpsCallable(getFunctions(firebaseApp), name, {timeout: 130000})(payload);
  return result.data;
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
    // Display only server-committed profiles owned by the current account.
    // Offline Firestore cache may still contain transferred/deleted children.
    const snap = await getDocsFromServer(query(collection(db, 'students'),
      where('ownerUserId', '==', user.uid), limit(201)));
    return projectConfirmedStudentList(snap, user.uid);
  });
}
export async function saveStudent(displayName, existing = null) {
  const user = requireUser();
  return runInAccountSession(user, () => auth?.currentUser, check =>
    persistStudentProfile({
      ownerUid: user.uid, displayName, existing,
      now: new Date().toISOString(), generateId: () => crypto.randomUUID(),
      create: (studentId, data) => setDoc(doc(db, 'students', studentId), data),
      // updateDoc cannot recreate a deleted pupil, unlike setDoc.
      update: (studentId, patch) => updateDoc(doc(db, 'students', studentId), patch),
      checkSession: check
    }));
}
export async function loadHistory() {
  const user = requireUser(), uid = user.uid, col = collection(db, 'attempts');
  const owner = where('ownerUserId', '==', uid);
  historyReadMode = 'owner-only';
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
      indexed: () => readCompleteLegacyOwnerPage({
        ownerUid: uid, attemptsCollection: col, query, where, limit, getDocsFromServer
      }),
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
  // Active WWW cloud writer now enforces shared/contracts/v1/attempt.schema.json
  // and the nested RankingCompatibility v1. Never upload answer keys here.
  try { assertSharedAttemptV1(payload); }
  catch { throw Error('Wynik nie jest zgodny z kontraktem Attempt v1. Dane lokalne pozostają zachowane.'); }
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
export async function loadApprovedPracticeProfile(config) {
  if (!db) return {status: 'fallback'};
  let timer;
  try {
    // Server-only: never trust persisted Firestore cache or expose unapproved drafts.
    return await Promise.race([
      loadApprovedPracticeCalibration(config, async id => {
        const snap = await getDocFromServer(doc(db, 'referenceProfiles', id));
        return snap.exists() ? snap.data() : null;
      }),
      new Promise(resolve => { timer = setTimeout(() => resolve({status: 'fallback'}), 2000); })
    ]);
  } finally { clearTimeout(timer); }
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
