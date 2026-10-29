import { assertAttemptDocumentIdentity, validAttemptIdentity } from './attempt-identity.js';

// Preparation only: the WWW runtime still writes to legacy attempts/{attemptId}.
// A later rollout must dual-read, copy without overwriting, then enable v2 writes.
const COLLECTION = 'attemptsV2';

function migrationError() {
  return Object.assign(new Error('Migracja historii wymaga weryfikacji. Żadne dane nie zostały zmienione.'), {
    code: 'attempt/migration-preflight'
  });
}

function validSegment(part) {
  if (part === '.' || part === '..' || /^__.*__$/.test(part) || /[\u0000-\u001f\u007f]/.test(part)) return false;
  // An unpaired surrogate cannot be represented faithfully as Firestore UTF-8.
  for (const point of part) {
    const code = point.codePointAt(0);
    if (code >= 0xd800 && code <= 0xdfff) return false;
  }
  return true;
}

// The parent student document is globally identified and protected by its
// owner. Its nested attemptsV2 collection avoids collisions across pupils.
export function versionedAttemptDocumentSegments(identity) {
  try {
    const studentId = identity?.studentId;
    const attemptId = identity?.attemptId;
    if (!validAttemptIdentity({ studentId, attemptId }) ||
        !validSegment(studentId) || !validSegment(attemptId)) throw migrationError();
    return ['students', studentId, COLLECTION, attemptId];
  } catch { throw migrationError(); }
}

// Read-only preflight for a *private* legacy export. Never writes or deletes.
// Existing v2 targets require review: matching IDs do not prove equal content.
// Return only identity/path pairs, not child data or answers.
export function planLegacyAttemptBackfill(legacyDocuments, existingV2Documents, ownerUid) {
  try {
    if (typeof ownerUid !== 'string' || !ownerUid ||
        !Array.isArray(legacyDocuments) || !Array.isArray(existingV2Documents)) throw migrationError();
    const existing = new Set();
    for (const item of existingV2Documents) {
      const payload = item?.data?.payload;
      const identity = { studentId: payload?.studentId, attemptId: payload?.attemptId };
      const path = versionedAttemptDocumentSegments(identity).join('/');
      if (item.path !== path || existing.has(path)) throw migrationError();
      assertAttemptDocumentIdentity(item.data, ownerUid, identity);
      existing.add(path);
    }
    const seen = new Set(), seenLegacyIds = new Set(), toCreate = [], needsReview = [];
    for (const item of legacyDocuments) {
      const payload = item?.data?.payload;
      const identity = { studentId: payload?.studentId, attemptId: payload?.attemptId };
      const path = versionedAttemptDocumentSegments(identity).join('/');
      if (item.id !== identity.attemptId || seen.has(path) || seenLegacyIds.has(item.id)) throw migrationError();
      assertAttemptDocumentIdentity(item.data, ownerUid, identity);
      seen.add(path);
      seenLegacyIds.add(item.id);
      const entry = { legacyId: item.id, targetPath: path };
      (existing.has(path) ? needsReview : toCreate).push(entry);
    }
    return { toCreate, needsReview };
  } catch { throw migrationError(); }
}
