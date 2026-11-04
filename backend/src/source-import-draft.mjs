// WP-18A: private Admin-only draft persistence. No HTTP/Callable export.
// The caller must verify Auth/App Check and produce trusted PDF bytes + AI extraction.
import {createHash} from 'node:crypto';
import {prepareSourceImportReview} from './source-import-review.mjs';
import {assertAccountNotFenced} from './account-deletion-fence.mjs';

export const PRIVATE_SOURCE_DRAFT_SCHEMA = '1.0';
const fields = ['contestId', 'editionId', 'grade', 'category', 'stage', 'documentType'];
const metadataKeys = new Set(fields);
const failure = () => new TypeError('Private source draft rejected');
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const hasExactFields = value => plain(value) && Object.keys(value).length === fields.length &&
  fields.every(field => Object.hasOwn(value, field)) && Object.keys(value).every(key => metadataKeys.has(key));
const validUid = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const validSha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const timeString = now => {
  const time = now();
  if (!(time instanceof Date) || !Number.isFinite(time.getTime())) throw failure();
  return time.toISOString();
};

// Document IDs do not disclose a corpus hash or owner UID to a Firestore observer.
export function privateSourceDraftId(ownerUid, sourceSha256) {
  if (!validUid(ownerUid) || !validSha(sourceSha256)) throw failure();
  return createHash('sha256').update(JSON.stringify([ownerUid, sourceSha256])).digest('hex');
}

function safeMetadata(source, metadata) {
  if (!hasExactFields(metadata)) throw failure();
  const confidence = Object.fromEntries(fields.map(field => [field, 1]));
  const result = prepareSourceImportReview({source, extraction: {metadata, confidence}});
  const selected = result.candidate;
  if (selected.contestId === null || selected.editionId === null ||
      selected.grade === null || selected.documentType === null ||
      (['omj', 'puchacz'].includes(selected.contestId) && selected.stage === null)) throw failure();
  return selected;
}

const sourceOf = record => ({sha256: record.sourceSha256, sizeBytes: record.sizeBytes,
  mime: 'application/pdf', originKind: record.originKind});
const same = (a, b) => plain(a) && plain(b) &&
  fields.every(field => a[field] === b[field]);
const sameReview = (left, right) => plain(left) &&
  left.schemaVersion === right.schemaVersion &&
  left.sourceSha256 === right.sourceSha256 && left.originKind === right.originKind &&
  left.reviewStatus === right.reviewStatus && left.publishReady === right.publishReady &&
  same(left.candidate, right.candidate) && same(left.confidence, right.confidence) &&
  Array.isArray(left.reviewFields) &&
  left.reviewFields.length === right.reviewFields.length &&
  left.reviewFields.every((field, i) => field === right.reviewFields[i]);
const publicResult = record => ({
  schemaVersion: record.schemaVersion,
  sourceSha256: record.sourceSha256,
  status: record.status,
  candidate: {...record.review.candidate},
  confidence: {...record.review.confidence},
  reviewFields: [...record.review.reviewFields],
  confirmedMetadata: record.confirmedMetadata ? {...record.confirmedMetadata} : null,
  publishReady: false
});

/** Never accept source/extraction from client JSON: this is an internal Admin port. */
export function createPrivateSourceDraftStore({db, now = () => new Date()} = {}) {
  if (typeof db?.collection !== 'function' || typeof db?.runTransaction !== 'function' ||
      typeof now !== 'function') throw new TypeError('Trusted Firestore Admin port required');
  const doc = (ownerUid, sourceSha256) =>
    db.collection('privateSourceImportDrafts').doc(privateSourceDraftId(ownerUid, sourceSha256));
  return {
    // Admin-only read for idempotent re-import; never expose this as a direct
    // client Firestore query. Owners cannot enumerate other owners' drafts.
    async find({ownerUid, sourceSha256} = {}) {
      if (!validUid(ownerUid) || !validSha(sourceSha256)) throw failure();
      const snap = await doc(ownerUid, sourceSha256).get();
      if (typeof snap?.exists !== 'boolean') throw failure();
      if (!snap.exists) return null;
      const record = snap.data();
      if (record?.schemaVersion !== PRIVATE_SOURCE_DRAFT_SCHEMA ||
          record.ownerUid !== ownerUid || record.sourceSha256 !== sourceSha256 ||
          record.publishReady !== false ||
          !['needs_confirmation', 'confirmed'].includes(record.status) ||
          !plain(record.review) || !plain(record.review.candidate) ||
          !plain(record.review.confidence) || !Array.isArray(record.review.reviewFields) ||
          (record.status === 'confirmed' && !plain(record.confirmedMetadata)) ||
          (record.status === 'needs_confirmation' && record.confirmedMetadata !== null)) throw failure();
      return publicResult(record);
    },
    async create({ownerUid, source, extraction} = {}) {
      if (!validUid(ownerUid)) throw failure();
      const review = prepareSourceImportReview({source, extraction});
      const ref = doc(ownerUid, review.sourceSha256);
      const timestamp = timeString(now);
      return db.runTransaction(async tx => {
        // A deletion fence placed during AI work must also block the final
        // draft commit; checking only at Callable quota-claim is not enough.
        await assertAccountNotFenced({db, tx, ownerUid});
        const snap = await tx.get(ref);
        if (snap.exists) {
          const previous = snap.data();
          if (previous?.schemaVersion !== PRIVATE_SOURCE_DRAFT_SCHEMA ||
              previous.ownerUid !== ownerUid || previous.sourceSha256 !== review.sourceSha256 ||
              previous.sizeBytes !== source.sizeBytes || previous.originKind !== source.originKind ||
              !['needs_confirmation', 'confirmed'].includes(previous.status) ||
              previous.publishReady !== false || !plain(previous.review) ||
              !sameReview(previous.review, review)) throw failure();
          return publicResult(previous); // same SHA + identical metadata = idempotent
        }
        const record = {schemaVersion: PRIVATE_SOURCE_DRAFT_SCHEMA, ownerUid,
          sourceSha256: review.sourceSha256, sizeBytes: source.sizeBytes,
          originKind: source.originKind, review, status: 'needs_confirmation',
          confirmedMetadata: null, publishReady: false,
          createdAt: timestamp, updatedAt: timestamp};
        tx.create(ref, record); // creates only, never overwrites a conflicting SHA
        return publicResult(record);
      });
    },
    async confirm({ownerUid, sourceSha256, metadata} = {}) {
      if (!validUid(ownerUid) || !validSha(sourceSha256)) throw failure();
      const ref = doc(ownerUid, sourceSha256);
      return db.runTransaction(async tx => {
        // A deletion fence placed during AI work must also block the final
        // draft commit; checking only at Callable quota-claim is not enough.
        await assertAccountNotFenced({db, tx, ownerUid});
        const snap = await tx.get(ref);
        if (!snap.exists) throw failure();
        const record = snap.data();
        if (record?.schemaVersion !== PRIVATE_SOURCE_DRAFT_SCHEMA ||
            record.ownerUid !== ownerUid || record.sourceSha256 !== sourceSha256 ||
            record.publishReady !== false ||
            !['needs_confirmation', 'confirmed'].includes(record.status)) throw failure();
        const confirmed = safeMetadata(sourceOf(record), metadata);
        if (record.status === 'confirmed') {
          if (!record.confirmedMetadata || !same(record.confirmedMetadata, confirmed)) throw failure();
          return publicResult(record); // repeated same confirmation is idempotent
        }
        const updated = {...record, status: 'confirmed', confirmedMetadata: confirmed,
          updatedAt: timeString(now), publishReady: false};
        tx.update(ref, {status: 'confirmed', confirmedMetadata: confirmed,
          updatedAt: updated.updatedAt, publishReady: false});
        return publicResult(updated);
      });
    }
  };
}
