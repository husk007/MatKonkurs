// WP-18A: Admin-only, operator-approved, atomic publication of abstract profiles.
// NOT a Callable/export. No PDF bytes, URLs, source hashes or owner IDs in public documents.
import {createHash} from 'node:crypto';

const FIELDS = ['contestId', 'editionId', 'grade', 'category', 'stage', 'documentType'];
const PROFILE_FIELDS = ['schemaVersion', 'profileVersion', 'contestId', 'editionId',
  'grades', 'category', 'stage', 'scoringModel', 'questionFormats', 'features'];
const FORMATS = new Set(['single_choice', 'multiple_choice', 'true_false_statements',
  'numeric', 'short_text', 'open_reasoning']);
const CONTESTS = new Set(['alfik', 'kangur', 'leon', 'omj', 'puchacz', 'olimpus']);
const TYPES = new Set(['test', 'answer_key', 'solution', 'statistics', 'instructions', 'poster']);
const STAGES = new Set(['stage-1', 'stage-2', 'stage-3']);
const FEATURE_FAMILIES = ['skills', 'mechanisms', 'answerFormats', 'visualElements'];
const fail = () => new Error('Approved source profile publication unavailable');
const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const exact = (v, keys) => plain(v) && Object.keys(v).length === keys.length &&
  keys.every(k => Object.hasOwn(v, k));
const uid = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const sha = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const code = v => typeof v === 'string' && /^[A-Za-z0-9_.-]{1,80}$/.test(v);
const approval = v => typeof v === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(v);
const label = v => typeof v === 'string' && v.length <= 60 &&
  /^[\p{L}\p{N}][\p{L}\p{N} ._\/-]*$/u.test(v) && v === v.trim();
const ratio = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
const digest = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');

function validMetadata(m) {
  return exact(m, FIELDS) && CONTESTS.has(m.contestId) && code(m.editionId) &&
    /^20\d{2}(?:[-_]20\d{2})?$/.test(m.editionId) &&
    Number.isInteger(m.grade) && m.grade >= 1 && m.grade <= 8 &&
    (m.category === null || code(m.category)) &&
    (m.stage === null || STAGES.has(m.stage)) && TYPES.has(m.documentType) &&
    (!['omj', 'puchacz'].includes(m.contestId) || m.stage !== null);
}

function validFeatures(f) {
  if (!exact(f, ['difficultyDistribution', ...FEATURE_FAMILIES]) &&
      !exact(f, ['difficultyDistribution', ...FEATURE_FAMILIES, 'featureDistributions'])) return false;
  const d = f.difficultyDistribution;
  if (!exact(d, ['easy', 'medium', 'hard']) ||
      !['easy', 'medium', 'hard'].every(k => ratio(d[k])) ||
      Math.abs(d.easy + d.medium + d.hard - 1) > 0.000002) return false;
  for (const key of FEATURE_FAMILIES) {
    if (!Array.isArray(f[key]) || f[key].length > 20 || !f[key].every(label) ||
        new Set(f[key].map(v => v.toLowerCase())).size !== f[key].length) return false;
  }
  if (Object.hasOwn(f, 'featureDistributions')) {
    const weights = f.featureDistributions;
    if (!exact(weights, FEATURE_FAMILIES)) return false;
    for (const key of FEATURE_FAMILIES) {
      if (!plain(weights[key]) || Object.keys(weights[key]).length !== f[key].length ||
          !f[key].every(name => Object.hasOwn(weights[key], name) && ratio(weights[key][name]))) return false;
    }
    if (f.answerFormats.length &&
        Math.abs(Object.values(weights.answerFormats).reduce((a, b) => a + b, 0) - 1) >
          (f.answerFormats.length + 1) * 0.0000005) return false;
  }
  return true;
}

function sanitizedProfile(profile, metadata, createdAt) {
  if (!exact(profile, PROFILE_FIELDS) || profile.schemaVersion !== '1.0' ||
      !code(profile.profileVersion) || profile.contestId !== metadata.contestId ||
      profile.editionId !== metadata.editionId ||
      !Array.isArray(profile.grades) || profile.grades.length !== 1 ||
      profile.grades[0] !== metadata.grade || profile.category !== metadata.category ||
      profile.stage !== metadata.stage || !code(profile.scoringModel) ||
      !Array.isArray(profile.questionFormats) || profile.questionFormats.length < 1 ||
      profile.questionFormats.length > FORMATS.size ||
      new Set(profile.questionFormats).size !== profile.questionFormats.length ||
      !profile.questionFormats.every(f => FORMATS.has(f)) || !validFeatures(profile.features)) throw fail();
  // Construct a fresh schema-v1 payload: no operator/client-supplied extra fields.
  // A source hash is not needed to read the abstract profile and remains private.
  return {schemaVersion: '1.0', profileVersion: profile.profileVersion,
    contestId: metadata.contestId, editionId: metadata.editionId,
    grades: [metadata.grade], category: metadata.category, stage: metadata.stage,
    scoringModel: profile.scoringModel, questionFormats: [...profile.questionFormats],
    sourceHashes: [], features: JSON.parse(JSON.stringify(profile.features)), createdAt};
}

export function createSourceProfilePublisher({db, now = () => new Date()} = {}) {
  if (typeof db?.collection !== 'function' || typeof db?.runTransaction !== 'function' ||
      typeof now !== 'function') throw new TypeError('Trusted Firestore Admin port required');
  return Object.freeze({
    async publish({ownerUid, sourceSha256, approvalId, operatorApproved, profile} = {}) {
      if (!uid(ownerUid) || !sha(sourceSha256) || !approval(approvalId) ||
          operatorApproved !== true) throw fail();
      const draftId = digest([ownerUid, sourceSha256]);
      const draftRef = db.collection('privateSourceImportDrafts').doc(draftId);
      const fenceRef = db.collection('accountDeletionJobs').doc(ownerUid);
      return db.runTransaction(async tx => {
        // Firestore transactions retry if the deletion fence is added concurrently.
        const fence = await tx.get(fenceRef);
        if (fence?.exists !== false) throw fail();
        const snap = await tx.get(draftRef);
        const draft = snap?.exists ? snap.data() : null;
        if (draft?.schemaVersion !== '1.0' || draft.ownerUid !== ownerUid ||
            draft.sourceSha256 !== sourceSha256 || draft.status !== 'confirmed' ||
            draft.publishReady !== false || !validMetadata(draft.confirmedMetadata) ||
            draft.confirmedMetadata.documentType !== 'test') throw fail();
        const metadata = draft.confirmedMetadata;
        const profileId = digest([metadata.contestId, profile?.profileVersion]);
        const profileRef = db.collection('referenceProfiles').doc(profileId);
        const published = await tx.get(profileRef);
        const previous = draft.publication;
        if (previous !== undefined &&
            (!exact(previous, ['profileId', 'profileVersion', 'approvalId', 'approvedAt']) ||
              previous.profileId !== profileId || previous.profileVersion !== profile?.profileVersion ||
              previous.approvalId !== approvalId || typeof previous.approvedAt !== 'string')) throw fail();
        if (Boolean(previous) !== Boolean(published?.exists)) throw fail();
        const timestamp = previous ? previous.approvedAt : now().toISOString();
        if (!/^\d{4}-\d{2}-\d{2}T/.test(timestamp)) throw fail();
        const payload = sanitizedProfile(profile, metadata, timestamp);
        if (previous) {
          const existing = published.data();
          if (!exact(existing, ['approved', 'profileVersion', 'payload', 'approvedAt']) ||
              existing.approved !== true || existing.profileVersion !== payload.profileVersion ||
              existing.approvedAt !== timestamp ||
              JSON.stringify(existing.payload) !== JSON.stringify(payload)) throw fail();
          return {profileId, status: 'already_published'};
        }
        const publicRecord = {approved: true, profileVersion: payload.profileVersion,
          payload, approvedAt: timestamp};
        tx.create(profileRef, publicRecord);
        tx.update(draftRef, {publication: {profileId, profileVersion: payload.profileVersion,
          approvalId, approvedAt: timestamp}, updatedAt: timestamp});
        return {profileId, status: 'published'};
      });
    }
  });
}
