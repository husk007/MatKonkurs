import { sortLegacyHistoryNewestFirst } from './legacy-history-chronology.js';

// Pure helpers: no credentials, SDK globals, network calls or UI side effects.
// SDK diagnostics are untrusted. A throwing getter, revoked Proxy or object
// with a custom toString must never replace an auth/index error or reach the UI.
const INDEX_DIAGNOSTIC = /(?:requires? an index|index.*(?:building|not ready)|create_composite)/i;
export const HISTORY_SYNC_MAX_ROWS = 500;
function historyTooLarge() {
  return Object.assign(new Error('Historia jest zbyt duża do bezpiecznego pobrania. Dane lokalne pozostają bez zmian.'), {
    code: 'history/too-large'
  });
}
// Called also on the *unfiltered* Firestore query size: otherwise an invalid
// envelope in the sentinel window could conceal later valid attempts.
export function assertHistorySnapshotSize(count) {
  if (!Number.isSafeInteger(count) || count < 0 || count > HISTORY_SYNC_MAX_ROWS) throw historyTooLarge();
}
function safeErrorCode(error) {
  try {
    const value = error?.code;
    return typeof value === 'string' && value.length <= 256
      ? value.replace(/^firestore\//, '') : '';
  } catch { return ''; }
}
function safeErrorMessage(error) {
  try {
    const value = error?.message;
    return typeof value === 'string' && value.length <= 2048 ? value : '';
  } catch { return ''; }
}
export function isIndexError(error) {
  const code = safeErrorCode(error);
  return code === 'failed-precondition' && INDEX_DIAGNOSTIC.test(safeErrorMessage(error));
}

export async function readHistoryWithFallback({ indexed, page, stillCurrent = () => true, onFallback = () => {}, maxPages = 20 }) {
  // A query can complete after the user has signed out or changed accounts.
  // The indexed path needs the same ownership fence as fallback pagination.
  const assertCurrent = () => {
    if (!stillCurrent()) throw Object.assign(new Error('Konto zostało zmienione.'), { code: 'session/changed' });
  };
  assertCurrent();
  try {
    const rows = await indexed();
    assertCurrent();
    if (!Array.isArray(rows)) throw historyTooLarge();
    assertHistorySnapshotSize(rows.length);
    return rows;
  } catch (error) {
    assertCurrent();
    if (!isIndexError(error)) throw error;
    assertCurrent();
  }
  assertCurrent();
  onFallback();
  const rows = [];
  let cursor;
  for (let i = 0; i < maxPages; i++) {
    assertCurrent();
    const next = await page(cursor);
    assertCurrent();
    if (!next || typeof next !== 'object' || !Array.isArray(next.rows) ||
        typeof next.hasMore !== 'boolean') throw historyTooLarge();
    assertHistorySnapshotSize(rows.length + next.rows.length);
    rows.push(...next.rows);
    if (!next.hasMore) return sortLegacyHistoryNewestFirst(rows);
    if (next.cursor === undefined || next.cursor === cursor) throw new Error('Nieprawid\u0142owy kursor historii.');
    cursor = next.cursor;
  }
  throw Object.assign(new Error('Historia jest zbyt du\u017ca do odczytu zast\u0119pczego. Poczekaj na zbudowanie indeksu. Dane lokalne pozostaj\u0105 bez zmian.'), { code: 'history/index-required' });
}

// Only a short allowlist of SDK codes may appear in the Settings diagnostic.
// Raw provider codes can include private paths, identifiers or token fragments.
const PUBLIC_DIAGNOSTIC_CODES = new Set([
  'auth/operation-not-allowed', 'auth/unauthorized-domain',
  'auth/popup-blocked', 'auth/popup-closed-by-user',
  'auth/invalid-credential', 'auth/email-already-in-use',
  'auth/weak-password', 'auth/invalid-email',
  'auth/too-many-requests', 'auth/network-request-failed',
  'permission-denied', 'failed-precondition', 'unavailable',
  'resource-exhausted', 'history/index-required', 'history/too-large', 'session/changed', 'attempt/collision', 'student/not-confirmed'
]);
export function diagnosticErrorCode(error) {
  const code = safeErrorCode(error);
  if (PUBLIC_DIAGNOSTIC_CODES.has(code)) return code;
  if (/^app.?check\//i.test(code)) return 'app-check';
  if (/^(?:ai|vertexAI)\//.test(code)) return 'ai';
  return 'unknown';
}

// This pure coordinator is intentionally independent of the Firebase SDK.
// Discard account-specific results when a user changes during an await.
export async function collectAccountDiagnostics({
  currentUser, projectId, databaseId, hasAppCheck,
  probeAppCheck, listStudents, loadHistory, historyMode
}) {
  const initialUser = currentUser();
  const assertCurrent = () => {
    if (currentUser() !== initialUser) {
      throw Object.assign(new Error('Konto zostało zmienione.'), {code: 'session/changed'});
    }
  };
  const checks = {
    project: projectId || 'brak', database: databaseId,
    auth: initialUser ? 'zalogowano' : 'brak konta',
    appCheck: hasAppCheck ? 'skonfigurowano' : 'brak konfiguracji'
  };
  if (hasAppCheck) {
    try {
      await probeAppCheck();
      assertCurrent();
      checks.appCheck = 'token potwierdzony';
    } catch (error) {
      assertCurrent();
      checks.appCheck = errorMessage(error);
    }
  }
  try {
    checks.students = (await listStudents()).length;
    assertCurrent();
    await loadHistory();
    assertCurrent();
    checks.history = historyMode();
  } catch (error) {
    assertCurrent();
    checks.databaseError = errorMessage(error);
    checks.code = diagnosticErrorCode(error);
  }
  assertCurrent();
  return checks;
}

export function errorMessage(error) {
  // Snapshot the error code only once. A volatile SDK accessor cannot cause
  // a second, contradictory classification in the same UI operation.
  const code = safeErrorCode(error);
  if (code === 'failed-precondition' && INDEX_DIAGNOSTIC.test(safeErrorMessage(error))) return 'Indeks historii nie jest jeszcze gotowy. Sprawd\u017a stan indeks\u00f3w Firestore w konsoli.';
  const messages = {
    'auth/operation-not-allowed': 'W Firebase Authentication trzeba w\u0142\u0105czy\u0107 wybran\u0105 metod\u0119 logowania.',
    'auth/unauthorized-domain': 'Dodaj domen\u0119 tej strony do dozwolonych domen Firebase Authentication.',
    'auth/popup-blocked': 'Przegl\u0105darka blokuje okno Google. Zezw\u00f3l na nie lub zaloguj si\u0119 e-mailem.',
    'auth/popup-closed-by-user': 'Okno logowania zosta\u0142o zamkni\u0119te.',
    'auth/invalid-credential': 'Nieprawid\u0142owy e-mail lub has\u0142o.',
    'auth/email-already-in-use': 'Ten adres ma ju\u017c konto. Zaloguj si\u0119 lub zresetuj has\u0142o.',
    'auth/weak-password': 'Has\u0142o nie spe\u0142nia wymaga\u0144 Firebase.',
    'auth/invalid-email': 'Sprawd\u017a wpisany adres e-mail.',
    'auth/too-many-requests': 'Zbyt wiele pr\u00f3b. Spr\u00f3buj ponownie p\u00f3\u017aniej.',
    'auth/network-request-failed': 'Brak po\u0142\u0105czenia. Spr\u00f3buj ponownie.',
    'permission-denied': 'Baza odm\u00f3wi\u0142a dost\u0119pu. Sprawd\u017a konto, regu\u0142y Firestore i App Check. To nie jest b\u0142\u0105d certyfikatu SHA strony WWW.',
    'failed-precondition': 'Firestore zwr\u00f3ci\u0142 failed-precondition. Sam kod nie wskazuje przyczyny. Sprawd\u017a istnienie bazy (default), jej stan i diagnostyk\u0119; nie zmieniaj regu\u0142 na publiczne.',
    'unavailable': 'Baza jest chwilowo niedost\u0119pna. Dane lokalne zosta\u0142y zachowane.',
    'resource-exhausted': 'Wyczerpano limit us\u0142ugi. Spr\u00f3buj ponownie p\u00f3\u017aniej.',
    'history/index-required': 'Historia jest zbyt du\u017ca do odczytu bez indeksu. Poczekaj na zbudowanie indeksu Firestore. Dane lokalne pozosta\u0142y bez zmian.',
    'history/too-large': 'Historia przekroczyła bezpieczny limit pobierania. Dane lokalne pozostały bez zmian. Wymagane jest pełne stronicowanie.',
    'session/changed': 'Konto zosta\u0142o zmienione. Wynik operacji nie zosta\u0142 przypisany do nowego konta.',
    'attempt/collision': 'Wynik o tym identyfikatorze należy do innego profilu ucznia. Nie nadpisano historii. Dane lokalne pozostają zachowane.',
    'student/not-confirmed': 'Profil został zapisany, ale nie jest jeszcze potwierdzony na serwerze. Odśwież listę profili.'
  };
  if (Object.hasOwn(messages, code)) return messages[code];
  if (/app.?check|attestation/i.test(code + ' ' + safeErrorMessage(error))) return 'App Check nie potwierdzi\u0142 aplikacji. Sprawd\u017a rejestracj\u0119 aplikacji i konfiguracj\u0119 dostawcy; nie wy\u0142\u0105czaj ochrony.';
  if (/^(?:ai|vertexAI)\//.test(code)) return 'Us\u0142uga AI odrzuci\u0142a wywo\u0142anie. Sprawd\u017a w\u0142\u0105czenie Firebase AI Logic, App Check, dost\u0119pno\u015b\u0107 modelu i limity.';
  // SDK error fields may contain private PDF paths, account data or tokens.
  // Show only recognized, static diagnostics; never echo arbitrary provider text.
  return 'Operacja nie powiod\u0142a si\u0119. Dane lokalne zosta\u0142y zachowane. Sprawd\u017a po\u0142\u0105czenie i spr\u00f3buj ponownie.';
}

// A failed upload must not prevent reading already saved history. A failed read
// must never replace local history with an empty array. Always leave busy state.
export async function synchronizeAccount({ isCurrent, pending, save, acknowledge, load, merge, status }) {
  if (!isCurrent()) return;
  status('synchronizowanie');
  let firstError;
  try {
    for (const row of pending()) {
      if (!isCurrent()) return;
      try { await save(row); if (!isCurrent()) return; acknowledge(row); }
      catch (error) { firstError ||= error; }
    }
    if (!isCurrent()) return;
    const remote = await load();
    if (!isCurrent()) return;
    merge(remote);
    if (firstError) throw firstError;
    status('zsynchronizowano');
  } catch (error) {
    if (isCurrent()) status('b\u0142\u0105d synchronizacji; dane lokalne zachowane');
    throw error;
  }
}
