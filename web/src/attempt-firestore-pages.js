import { versionedAttemptDocumentSegments } from './attempt-storage-v2.js';

// Prepared read-only Firestore SDK adapter; NOT imported by firebase.js.
// Never expose these raw snapshots to UI: feed both complete sources through
// collectCompleteOwnerAttemptSnapshots and reconcileAttemptHistoryDualRead.
// Activation requires Rules Emulator, deployed rules, backup and rollout review.
const MAX_STUDENTS = 200;
const MAX_PAGE_SIZE = 200;
const sessionErrors = new WeakSet();

function refused() {
  return Object.assign(new Error('Nie udało się bezpiecznie pobrać historii. Dane lokalne pozostają bez zmian.'), {
    code: 'attempt/sdk-read-failed'
  });
}
function changed() {
  const error = Object.assign(new Error('Konto zostało zmienione. Dane lokalne pozostają bez zmian.'), {
    code: 'session/changed'
  });
  sessionErrors.add(error);
  return error;
}
function assertSession(sessionIsCurrent) {
  let current = false;
  try { current = sessionIsCurrent() === true; } catch { /* Never trust an unreadable Auth session. */ }
  if (!current) throw changed();
}
function sdkAvailable(sdk) {
  return sdk && ['collection', 'where', 'query', 'documentId', 'orderBy', 'limit',
    'startAfter', 'getDocsFromServer'].every(name => typeof sdk[name] === 'function');
}

// A server query alone does not prove that every returned row is committed:
// Firestore can overlay local pending writes. Never certify such records as
// complete owner history, even if fromCache is false.
async function serverDocs(sdk, queryRef, sessionIsCurrent) {
  assertSession(sessionIsCurrent);
  const snapshot = await sdk.getDocsFromServer(queryRef);
  assertSession(sessionIsCurrent);
  if (!snapshot || !Array.isArray(snapshot.docs) ||
      snapshot.metadata?.fromCache !== false ||
      snapshot.metadata?.hasPendingWrites !== false ||
      snapshot.size !== snapshot.docs.length ||
      snapshot.docs.some(doc => doc?.metadata?.fromCache !== false ||
        doc?.metadata?.hasPendingWrites !== false)) throw refused();
  return snapshot.docs;
}

// Tokens are opaque, single-use and bound to this reader instance; they cannot
// be reconstructed from untrusted IDs or passed across accounts/read sessions.
function makeCursorStore() {
  const entries = new WeakMap();
  return {
    issue(state) { const token = Object.freeze({}); entries.set(token, state); return token; },
    consume(token) {
      if (token === undefined) return null;
      if ((typeof token !== 'object' || token === null) || !entries.has(token)) throw refused();
      const state = entries.get(token);
      entries.delete(token);
      return state;
    }
  };
}

function checkStudent(snapshot, ownerUid) {
  const id = snapshot?.id;
  versionedAttemptDocumentSegments({studentId: id, attemptId: 'probe'});
  if (snapshot?.ref?.path !== 'students/' + id || typeof snapshot.data !== 'function') throw refused();
  const data = snapshot.data();
  if (!data || data.studentId !== id || data.ownerUserId !== ownerUid) throw refused();
  return id;
}

function readAttemptRows(docs, studentId, ownerUid, seen) {
  return docs.map(snapshot => {
    const attemptId = snapshot?.id;
    const path = studentId === null ? 'attempts/' + attemptId :
      versionedAttemptDocumentSegments({studentId, attemptId}).join('/');
    if (typeof attemptId !== 'string' || snapshot?.ref?.path !== path ||
        typeof snapshot.data !== 'function' || seen.has(path)) throw refused();
    seen.add(path);
    const data = snapshot.data();
    if (!data || typeof data !== 'object' || data.ownerUserId !== ownerUid) throw refused();
    return studentId === null ? {id: attemptId, data} : {path, data};
  });
}

// Client SDK primitives are injected from firebase/firestore, not installed anew.
// No collectionGroup queries: v2 is read only under server-verified students.
// Deleted student parents can leave orphaned v2 records; audit before rollout.
// Every read includes ownerUserId == ownerUid so Firestore Rules can prove it.
// Opt-in current-students legacy pagination prepares a future rules cutover;
// it is NOT enabled by the app and does not establish Rules compatibility.
export async function prepareOwnerAttemptSdkPageReaders({
  db, sdk, ownerUid, sessionIsCurrent, pageSize = 100, legacyReadScope = 'all-owner'
} = {}) {
  async function safe(work) {
    try { assertSession(sessionIsCurrent); return await work(); }
    catch (error) {
      if (sessionErrors.has(error)) throw changed();
      if (typeof sessionIsCurrent === 'function') assertSession(sessionIsCurrent);
      throw refused(); // Never leak SDK paths, user identifiers or provider messages.
    }
  }
  return safe(async () => {
    if (!db || typeof ownerUid !== 'string' || !ownerUid || ownerUid.length > 256 ||
        typeof sessionIsCurrent !== 'function' || !Number.isInteger(pageSize) ||
        pageSize < 1 || pageSize > MAX_PAGE_SIZE || !sdkAvailable(sdk) ||
        !['all-owner', 'current-students'].includes(legacyReadScope)) throw refused();
    const ownerFilter = () => sdk.where('ownerUserId', '==', ownerUid);
    const orderById = () => sdk.orderBy(sdk.documentId());
    // Fetch every student on the server in one bounded owner-only query.
    // If the upper bound is reached, reject instead of omitting a child.
    const studentsQuery = () => sdk.query(
      sdk.collection(db, 'students'), ownerFilter(), sdk.limit(MAX_STUDENTS + 1)
    );
    const students = await serverDocs(sdk, studentsQuery(), sessionIsCurrent);
    if (students.length > MAX_STUDENTS) throw refused();
    const ids = students.map(row => checkStudent(row, ownerUid));
    if (new Set(ids).size !== ids.length) throw refused();
    ids.sort();

    const legacyCursors = makeCursorStore();
    const versionedCursors = makeCursorStore();
    const seenLegacy = new Set();
    const seenVersioned = new Set();
    const scope = ({ownerUid: askedOwner}) => {
      if (askedOwner !== ownerUid) throw refused();
    };
    const queryPage = async (collectionPath, after, studentId = null) => {
      const constraints = [ownerFilter()];
      if (studentId !== null) constraints.push(sdk.where('payload.studentId', '==', studentId));
      constraints.push(orderById(), sdk.limit(pageSize + 1));
      if (after !== null) constraints.push(sdk.startAfter(after));
      const docs = await serverDocs(sdk, sdk.query(collectionPath, ...constraints), sessionIsCurrent);
      if (docs.length > pageSize + 1) throw refused();
      return docs;
    };
    const fetchLegacyPage = args => safe(async () => {
      scope(args ?? {});
      const state = legacyCursors.consume(args?.cursor);
      if (legacyReadScope === 'all-owner') {
        // Backwards-compatible owner-only query shape: it still matches former pupils.
        // Never use it as proof of CURRENT ownership or future Rules access.
        const docs = await queryPage(sdk.collection(db, 'attempts'), state);
        const page = docs.slice(0, pageSize);
        const rows = readAttemptRows(page, null, ownerUid, seenLegacy);
        const hasMore = docs.length > pageSize;
        return hasMore ? {rows, hasMore, cursor: legacyCursors.issue(page.at(-1))} : {rows, hasMore};
      }
      // Prepared per-pupil query shape: owner and CURRENT pupil equality are
      // both explicit. It deliberately excludes transferred/orphaned pupils;
      // a separate privileged inventory must account for them before cutover.
      const position = state ?? {index: 0, after: null};
      for (let index = position.index; index < ids.length; index++) {
        const studentId = ids[index];
        const after = index === position.index ? position.after : null;
        const docs = await queryPage(sdk.collection(db, 'attempts'), after, studentId);
        if (!docs.length) continue;
        const page = docs.slice(0, pageSize);
        const rows = readAttemptRows(page, null, ownerUid, seenLegacy);
        // A stubbed/malfunctioning SDK must not bypass the query's pupil filter.
        // Inspect own values only; never execute a getter from a private row.
        for (const row of rows) {
          const payload = Object.getOwnPropertyDescriptor(row.data, 'payload');
          if (!payload || !Object.hasOwn(payload, 'value') ||
              !payload.value || typeof payload.value !== 'object') throw refused();
          const subject = Object.getOwnPropertyDescriptor(payload.value, 'studentId');
          if (!subject || !Object.hasOwn(subject, 'value') || subject.value !== studentId) throw refused();
        }
        const moreInStudent = docs.length > pageSize;
        const hasMore = moreInStudent || index + 1 < ids.length;
        const next = moreInStudent ? {index, after: page.at(-1)} : {index: index + 1, after: null};
        return hasMore ? {rows, hasMore, cursor: legacyCursors.issue(next)} : {rows, hasMore};
      }
      return {rows: [], hasMore: false};
    });
    const fetchVersionedPage = args => safe(async () => {
      scope(args ?? {});
      const state = versionedCursors.consume(args?.cursor) ?? {index: 0, after: null};
      for (let index = state.index; index < ids.length; index++) {
        const studentId = ids[index];
        const after = index === state.index ? state.after : null;
        const docs = await queryPage(sdk.collection(db, 'students', studentId, 'attemptsV2'), after);
        if (docs.length === 0) continue; // Empty student does not make the union incomplete.
        const page = docs.slice(0, pageSize);
        const rows = readAttemptRows(page, studentId, ownerUid, seenVersioned);
        const moreInStudent = docs.length > pageSize;
        const hasMore = moreInStudent || index + 1 < ids.length;
        const next = moreInStudent ? {index, after: page.at(-1)} : {index: index + 1, after: null};
        return hasMore ? {rows, hasMore, cursor: versionedCursors.issue(next)} : {rows, hasMore};
      }
      return {rows: [], hasMore: false};
    });
    // The initial student list can become stale while pages are fetched.
    // A final server query rejects child deletion, reassignment or addition,
    // including an equal-sized replacement. This is not an atomic snapshot.
    const confirmStudentRoster = attemptStudentIds => safe(async () => {
      const expected = new Set(ids);
      // A matching ownerUserId on a legacy attempt does not establish current
      // student ownership. Require every validated subject in this roster.
      if (!Array.isArray(attemptStudentIds) ||
          !attemptStudentIds.every(studentId => typeof studentId === 'string' &&
            expected.has(studentId))) throw refused();
      const fresh = await serverDocs(sdk, studentsQuery(), sessionIsCurrent);
      if (fresh.length !== ids.length) throw refused();
      const confirmed = new Set();
      for (const row of fresh) {
        const id = checkStudent(row, ownerUid);
        if (!expected.has(id) || confirmed.has(id)) throw refused();
        confirmed.add(id);
      }
      if (confirmed.size !== expected.size) throw refused();
      return true;
    });
    return {fetchLegacyPage, fetchVersionedPage, confirmStudentRoster};
  });
}
