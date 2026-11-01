import { isDeepStrictEqual } from 'node:util';
import { isProxy } from 'node:util/types';
import {readAdminEntryOptions} from './admin-entry-options.mjs';
import {readBackfillEntryOptions} from './backfill-entry-options.mjs';
import { assertAttemptDocumentIdentity } from '../../web/src/attempt-identity.js';
import { isCoherentAttemptScore, isCoherentAttemptPointBreakdown } from '../../web/src/attempt-score-integrity.js';
import { isValidAttemptCompletedAt } from '../../web/src/attempt-completed-at.js';
import { planLegacyAttemptBackfill, versionedAttemptDocumentSegments } from '../../web/src/attempt-storage-v2.js';

// Privileged operator library, not a CLI or client entry point. No Firebase
// Admin credentials, network access or writes are initialized on import.
const ATTEMPT_FIELDS = [
  'schemaVersion', 'attemptId', 'studentId', 'testId', 'rankingKey',
  'startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage',
  'correctCount', 'wrongCount', 'skippedCount', 'totalQuestions',
  'durationSeconds', 'completedAt', 'isDemoOffline', 'rankingEligible', 'source'
];
const RANKING_FIELDS = [
  'schemaVersion', 'contestId', 'editionId', 'grade', 'category', 'stage',
  'mode', 'scoringModel', 'profileVersion'
];
const SOURCES = new Set(['android-room-v3', 'web-history-v0', 'shared-v1']);

function refuse() {
  return Object.assign(new Error('Migracja historii wymaga przeglądu. Nie wykonano kolejnego zapisu.'), {
    code: 'attempt/backfill-review-required'
  });
}
function ensure(value) { if (!value) throw refuse(); }

// Reject accessors, prototypes, symbols and extra fields before copying any
// legacy payload into an owner-readable location. Admin SDK bypasses Rules.
function exactRecord(value, fields) {
  ensure(!isProxy(value) && value !== null && typeof value === 'object' && !Array.isArray(value));
  const proto = Object.getPrototypeOf(value);
  ensure(proto === Object.prototype || proto === null);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  ensure(keys.length === fields.length);
  for (const field of fields) {
    ensure(Object.hasOwn(descriptors, field) && Object.hasOwn(descriptors[field], 'value'));
  }
  return value;
}
function finiteNumber(n) { return typeof n === 'number' && Number.isFinite(n); }
function nonempty(s) { return typeof s === 'string' && s.length > 0; }

function assertSafeEnvelope(envelope, ownerUid, identity) {
  exactRecord(envelope, ['ownerUserId', 'payload']);
  const p = exactRecord(envelope.payload, ATTEMPT_FIELDS);
  const r = exactRecord(p.rankingKey, RANKING_FIELDS);
  // Check data descriptors before identity checks touch nested values.
  assertAttemptDocumentIdentity(envelope, ownerUid, identity);
  ensure(p.schemaVersion === '1.0' && p.rankingEligible === false &&
    typeof p.isDemoOffline === 'boolean' && SOURCES.has(p.source) &&
    nonempty(p.testId) && isValidAttemptCompletedAt(p.completedAt));
  ensure(r.schemaVersion === '1.0' && nonempty(r.contestId) &&
    Number.isInteger(r.grade) && r.grade >= 1 && r.grade <= 12 &&
    nonempty(r.mode) && nonempty(r.scoringModel) && nonempty(r.profileVersion) &&
    [r.editionId, r.category, r.stage].every(v => v === null || typeof v === 'string'));
  ensure(['startPoints','earnedPoints','totalPoints','maxPoints','percentage'].every(f => finiteNumber(p[f])) &&
    p.maxPoints >= 0 && p.percentage >= 0 && p.percentage <= 100);
  ensure(['correctCount','wrongCount','skippedCount','totalQuestions','durationSeconds'].every(f =>
    Number.isSafeInteger(p[f]) && p[f] >= 0) &&
    p.correctCount + p.wrongCount + p.skippedCount === p.totalQuestions);
  // Keep privileged create-only migration aligned with the future dual-read:
  // do not copy archival scores that the validated reader would reject.
  ensure(isCoherentAttemptScore(p) && isCoherentAttemptPointBreakdown(p));
  ensure(versionedAttemptDocumentSegments(identity).join('/') ===
    ['students', identity.studentId, 'attemptsV2', identity.attemptId].join('/'));
}

// Reject own accessors in imported rows before dereferencing their fields.
// Admin SDK objects must be converted to plain records before this boundary.
function validatedSourceRow(source, ownerUid) {
  exactRecord(source, ['id', 'data']);
  const data = exactRecord(source.data, ['ownerUserId', 'payload']);
  const payload = exactRecord(data.payload, ATTEMPT_FIELDS);
  exactRecord(payload.rankingKey, RANKING_FIELDS);
  const identity = {studentId: payload.studentId, attemptId: payload.attemptId};
  assertSafeEnvelope(data, ownerUid, identity);
  ensure(source.id === identity.attemptId);
  return {id: source.id, data, identity};
}

function validatedExistingV2Row(source) {
  exactRecord(source, ['path', 'data']);
  const data = exactRecord(source.data, ['ownerUserId', 'payload']);
  const payload = data.payload;
  ensure(!isProxy(payload) && payload !== null && typeof payload === 'object' && !Array.isArray(payload));
  const proto = Object.getPrototypeOf(payload);
  ensure(proto === Object.prototype || proto === null);
  const descriptors = Object.getOwnPropertyDescriptors(payload);
  for (const name of ['studentId', 'attemptId']) {
    ensure(Object.hasOwn(descriptors, name) && Object.hasOwn(descriptors[name], 'value'));
  }
  return {path: source.path, data};
}

// Never run writes without separate backup, Rules Emulator, deployment and
// authorization evidence. For a real migration, adapter.createV2 MUST be
// createAtomicOwnerFencedV2Writer(db): its transaction reads current student
// ownership, unchanged legacy source and absent target before tx.create.
// Generic createV2 test doubles are not production-safe. Never set/upsert/delete.
export async function copyLegacyAttemptsCreateOnly(options = {}) {
  try {
    // Resolve only own data descriptors inside the neutral error boundary.
    const {ownerUid, legacyDocuments, existingV2Documents, adapter,
      write = false, approvals = null} = readBackfillEntryOptions(options);
    // Snapshot the private export synchronously, before the first adapter await.
    // A caller/SDK may otherwise mutate the same objects during preflight.
    ensure(Array.isArray(legacyDocuments));
    const baseline = legacyDocuments.map(source => {
      const {id, data} = validatedSourceRow(source, ownerUid);
      return structuredClone({id, data});
    });
    const safeExisting = existingV2Documents.map(validatedExistingV2Row);
    const plan = planLegacyAttemptBackfill(baseline, safeExisting, ownerUid);
    const initialById = new Map(baseline.map(source => [source.id, source]));
    const counts = { planned: plan.toCreate.length, needsReview: plan.needsReview.length, created: 0, dryRun: true };
    if (write !== true) return counts;
    // Flags are a manual operator acknowledgement, not emulator/backup evidence.
    // Do not execute accessors embedded in an untrusted approval object.
    const flags = readAdminEntryOptions(approvals,
      ['backupReviewed', 'rulesEmulatorPassed', 'rulesDeployed', 'operatorAuthorized']);
    ensure(plan.needsReview.length === 0 && flags.backupReviewed === true &&
      flags.rulesEmulatorPassed === true && flags.rulesDeployed === true &&
      flags.operatorAuthorized === true);
    ensure(adapter && typeof adapter.getLegacy === 'function' &&
      typeof adapter.getV2 === 'function' && typeof adapter.getStudentOwner === 'function' &&
      typeof adapter.createV2 === 'function');
    // A late invalid source, foreign owner or existing v2 target must not
    // cause writes of earlier candidates solely because of batch ordering.
    // This is a preflight, NOT an atomic multi-document transaction.
    const verifyCandidate = async candidate => {
      const original = initialById.get(candidate.legacyId);
      ensure(original !== undefined);
      const fresh = validatedSourceRow(await adapter.getLegacy(candidate.legacyId), ownerUid);
      ensure(fresh.id === candidate.legacyId);
      const {identity} = fresh;
      ensure(versionedAttemptDocumentSegments(identity).join('/') === candidate.targetPath);
      // Admin SDK bypasses Rules: verify the actual student document owner.
      ensure((await adapter.getStudentOwner(identity.studentId)) === ownerUid);
      // Refuse edited sources or unexpected destinations.
      ensure(isDeepStrictEqual(original, structuredClone({ id: fresh.id, data: fresh.data })));
      ensure((await adapter.getV2(candidate.targetPath)) === null);
      // Never pass a mutable SDK/caller reference to the privileged writer.
      return structuredClone(original.data);
    };
    // All deterministic conflicts are checked before the very first create.
    for (const candidate of plan.toCreate) await verifyCandidate(candidate);
    for (const candidate of plan.toCreate) {
      // The preflight can become stale. Recheck each record immediately before
      // atomic doc.create; a concurrent failure can still leave prior creates.
      const data = await verifyCandidate(candidate);
      const result = await adapter.createV2(candidate.targetPath, data);
      ensure(result === true);
      counts.created += 1;
    }
    return { ...counts, dryRun: false };
  } catch {
    // SDK failures may contain paths, UIDs or private payloads.
    throw refuse();
  }
}
