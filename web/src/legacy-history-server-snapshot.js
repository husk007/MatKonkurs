import {isValidPublicLegacyAttemptShape} from './legacy-public-attempt-shape.js';
// Legacy Firestore query results may include local pending writes even when a
// server read was requested. Validate every page BEFORE exposing its payloads.
// This is a client-side gate, not a replacement for Firestore Rules.
const MAX_QUERY_ROWS = 501; // Indexed history includes a 501st sentinel.

// Keep these allowlists in sync with the shared Attempt v1 and
// RankingCompatibilityKey v1 schemas. No private key, solution, or arbitrary
// legacy extension may be forwarded to the active WWW history/UI.
const ATTEMPT_FIELDS = new Set([
  'schemaVersion', 'attemptId', 'studentId', 'testId', 'rankingKey',
  'startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage',
  'correctCount', 'wrongCount', 'skippedCount', 'totalQuestions',
  'durationSeconds', 'completedAt', 'isDemoOffline', 'rankingEligible', 'source'
]);
const RANKING_FIELDS = new Set([
  'schemaVersion', 'contestId', 'editionId', 'grade', 'category',
  'stage', 'mode', 'scoringModel', 'profileVersion'
]);
const ENVELOPE_FIELDS = new Set(['ownerUserId', 'payload']);

function refused() {
  return Object.assign(new Error('Nie udalo sie bezpiecznie potwierdzic historii. Dane lokalne pozostaja bez zmian.'), {
    code: 'history/owner-review-required'
  });
}

// Copy only own enumerable data fields. Reject unknown fields instead of
// silently propagating private answer keys or source material into app state.
// This is a payload boundary, not Firestore access control or full v1 validation.
function detachedRecord(input, allowedFields) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw refused();
  const output = {};
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== 'string' || !allowedFields.has(key)) throw refused();
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value') || !descriptor.enumerable) throw refused();
    output[key] = descriptor.value;
  }
  return output;
}

export function detachedPublicLegacyAttempt(payload) {
  const clean = detachedRecord(payload, ATTEMPT_FIELDS);
  // Other Attempt v1 fields are scalar. Reject objects capable of carrying
  // nested private fields, even under an otherwise permitted property name.
  for (const [key, value] of Object.entries(clean)) {
    if (key === 'rankingKey') continue;
    if (!['string', 'number', 'boolean'].includes(typeof value) ||
        (typeof value === 'number' && !Number.isFinite(value))) throw refused();
  }
  if (Object.hasOwn(clean, 'rankingKey')) {
    clean.rankingKey = detachedRecord(clean.rankingKey, RANKING_FIELDS);
    for (const value of Object.values(clean.rankingKey)) {
      if (value !== null &&
          (!['string', 'number'].includes(typeof value) ||
            (typeof value === 'number' && !Number.isFinite(value)))) throw refused();
    }
  }
  // Versioned records must satisfy the complete public v1 contract; older
  // records retain a conservative present-field compatibility check.
  if (!isValidPublicLegacyAttemptShape(clean)) throw refused();
  return clean;
}

export function confirmedLegacyAttemptPage(snapshot, ownerUid) {
  try {
    // Read once: SDK and fake QuerySnapshot implementations may differ in how
    // they materialize docs, and callbacks may mutate an existing array.
    const docs = snapshot?.docs;
    if (typeof ownerUid !== 'string' || !ownerUid ||
        !Array.isArray(docs) ||
        !Number.isSafeInteger(snapshot.size) ||
        snapshot.size !== docs.length || snapshot.size > MAX_QUERY_ROWS ||
        snapshot.metadata?.fromCache !== false ||
        snapshot.metadata?.hasPendingWrites !== false) throw refused();

    // Preflight the entire page before accessing any document data. This
    // prevents a later pending document from contaminating an earlier read.
    const ids = new Set();
    const verified = [];
    for (const doc of docs) {
      if (!doc || typeof doc.id !== 'string' || !doc.id ||
          doc.ref?.path !== 'attempts/' + doc.id ||
          typeof doc.data !== 'function' ||
          doc.metadata?.fromCache !== false ||
          doc.metadata?.hasPendingWrites !== false ||
          ids.has(doc.id)) throw refused();
      ids.add(doc.id);
      verified.push({doc, id: doc.id, data: doc.data});
    }

    const payloads = [];
    for (const {doc, id, data} of verified) {
      if (doc.id !== id || doc.ref?.path !== 'attempts/' + id ||
          doc.data !== data || doc.metadata?.fromCache !== false ||
          doc.metadata?.hasPendingWrites !== false) throw refused();
      const envelope = detachedRecord(data.call(doc), ENVELOPE_FIELDS);
      if (envelope.ownerUserId !== ownerUid ||
          !Object.hasOwn(envelope, 'payload')) throw refused();
      const payload = detachedPublicLegacyAttempt(envelope.payload);
      if (payload.attemptId !== id ||
          typeof payload.studentId !== 'string' || !payload.studentId) throw refused();
      payloads.push(payload);
    }
    // A later data() callback must not invalidate a previously verified row
    // or replace another row after the page-level preflight.
    if (docs.length !== verified.length || snapshot.size !== verified.length ||
        snapshot.metadata?.fromCache !== false ||
        snapshot.metadata?.hasPendingWrites !== false) throw refused();
    for (let i = 0; i < verified.length; i++) {
      const {doc, id, data} = verified[i];
      if (docs[i] !== doc || doc.id !== id ||
          doc.ref?.path !== 'attempts/' + id || doc.data !== data ||
          doc.metadata?.fromCache !== false ||
          doc.metadata?.hasPendingWrites !== false) throw refused();
    }
    return payloads;
  } catch {
    // Firestore SDK errors and hostile accessors must not reveal identities,
    // file paths or raw data to the UI.
    throw refused();
  }
}
