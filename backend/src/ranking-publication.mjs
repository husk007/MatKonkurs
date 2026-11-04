// WP-17: trusted, opt-in ranking publication of SERVER-scored attempts.
// Public `rankings` entries carry only the pupil pseudonym, the full
// compatibility key and scores — no owner/pupil/attempt identifiers. A private
// `rankingPublications` record lets the owner withdraw and lets account
// deletion find the entry. Intentionally unexported Callable factory.
import {createHash} from 'node:crypto';
import {assertAccountNotFenced} from './account-deletion-fence.mjs';

export const RANKING_PUBLICATION_CALLABLE_OPTIONS = Object.freeze({
  enforceAppCheck: true, timeoutSeconds: 30, memory: '256MiB', maxInstances: 3
});
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const KEY_FIELDS = ['contestId', 'editionId', 'grade', 'category', 'stage', 'mode', 'scoringModel', 'profileVersion'];
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const rankingEntryId = (ownerUid, attemptId) => digest(['ranking', ownerUid, attemptId]);
const sessionId = (ownerUid, attemptId) => digest([ownerUid, attemptId]);
const rec = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const finite = v => typeof v === 'number' && Number.isFinite(v);

/** Only a complete, backend-scored, non-demo Attempt v1 may be ranked. */
export function rankingEntryFromAttempt(attempt, displayName, publishedAtIso) {
  const key = attempt?.rankingKey;
  if (!rec(attempt) || attempt.source !== 'shared-v1' || attempt.isDemoOffline !== false || !rec(key) ||
      key.schemaVersion !== '1.0' || !KEY_FIELDS.every(k => Object.hasOwn(key, k)) ||
      !finite(attempt.percentage) || attempt.percentage < 0 || attempt.percentage > 100 ||
      !finite(attempt.totalPoints) || !finite(attempt.maxPoints) || attempt.maxPoints <= 0 ||
      typeof displayName !== 'string' || !displayName.trim() || displayName.length > 80) return null;
  return {schemaVersion: '1.0', rankingKey: Object.fromEntries([['schemaVersion', '1.0'], ...KEY_FIELDS.map(k => [k, key[k]])]),
    rankingEligible: true, isDemoOffline: false, displayName: displayName.trim(),
    percentage: attempt.percentage, totalPoints: attempt.totalPoints, maxPoints: attempt.maxPoints,
    completedAt: attempt.completedAt, publishedAt: publishedAtIso};
}

export function createRankingPublicationPort({db, clock = () => Date.now()} = {}) {
  if (typeof db?.runTransaction !== 'function' || typeof db?.collection !== 'function')
    throw new TypeError('Trusted Firestore Admin SDK required');
  const ref = (collection, id) => db.collection(collection).doc(id);
  const check = ({ownerUid, attemptId}) => {
    if (!ID.test(ownerUid ?? '') || !ID.test(attemptId ?? '')) throw new TypeError('Invalid ranking request');
  };

  async function publish({ownerUid, attemptId}) {
    check({ownerUid, attemptId});
    const entryId = rankingEntryId(ownerUid, attemptId);
    return db.runTransaction(async tx => {
      await assertAccountNotFenced({db, tx, ownerUid});
      const sessionSnap = await tx.get(ref('attemptSessions', sessionId(ownerUid, attemptId)));
      const session = sessionSnap.exists ? sessionSnap.data() : null;
      if (session?.ownerUid !== ownerUid || session.attemptId !== attemptId || session.status !== 'finished' ||
          session.attempt?.attemptId !== attemptId || session.attempt.studentId !== session.studentId)
        return {schemaVersion: '1.0', status: 'not_eligible'};
      const studentSnap = await tx.get(ref('students', session.studentId));
      const student = studentSnap.exists ? studentSnap.data() : null;
      const existing = await tx.get(ref('rankingPublications', entryId));
      if (student?.ownerUserId !== ownerUid || student.studentId !== session.studentId)
        return {schemaVersion: '1.0', status: 'not_eligible'};
      if (existing.exists) return {schemaVersion: '1.0', status: 'published'};
      const now = new Date(clock()).toISOString();
      const entry = rankingEntryFromAttempt(session.attempt, student.displayName, now);
      if (!entry) return {schemaVersion: '1.0', status: 'not_eligible'};
      tx.create(ref('rankings', entryId), entry);
      tx.create(ref('rankingPublications', entryId), {schemaVersion: '1.0', ownerUid,
        studentId: session.studentId, attemptId, publishedAt: now});
      return {schemaVersion: '1.0', status: 'published'};
    });
  }

  /** Owner withdraws consent: the public entry and its private record are removed together. */
  async function withdraw({ownerUid, attemptId}) {
    check({ownerUid, attemptId});
    const entryId = rankingEntryId(ownerUid, attemptId);
    return db.runTransaction(async tx => {
      const pub = await tx.get(ref('rankingPublications', entryId));
      if (!pub.exists || pub.data()?.ownerUid !== ownerUid || pub.data().attemptId !== attemptId)
        return {schemaVersion: '1.0', status: 'not_published'};
      tx.delete(ref('rankings', entryId));
      tx.delete(ref('rankingPublications', entryId));
      return {schemaVersion: '1.0', status: 'withdrawn'};
    });
  }
  return Object.freeze({publish, withdraw});
}

export function createRankingPublicationCallable({onCall, HttpsError, db, clock} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function')
    throw new TypeError('Verified Firebase v2 callable dependencies required');
  const port = createRankingPublicationPort({db, clock});
  return onCall({...RANKING_PUBLICATION_CALLABLE_OPTIONS}, async event => {
    const ownerUid = event?.auth?.uid;
    if (typeof ownerUid !== 'string' || !ID.test(ownerUid)) throw new HttpsError('unauthenticated', 'Authentication required');
    if (typeof event?.app?.appId !== 'string' || !event.app.appId.trim() || event.app.alreadyConsumed === true)
      throw new HttpsError('permission-denied', 'App Check required');
    const d = event?.data;
    if (!rec(d) || Object.keys(d).length !== 3 || d.schemaVersion !== '1.0' ||
        !['publish', 'withdraw'].includes(d.action) || !ID.test(d.attemptId ?? ''))
      throw new HttpsError('invalid-argument', 'Invalid ranking request');
    try { return await port[d.action]({ownerUid, attemptId: d.attemptId}); }
    catch { throw new HttpsError('internal', 'Ranking publication unavailable'); }
  });
}
