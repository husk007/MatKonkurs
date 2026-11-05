// WP-18A: intentionally unexported Firebase v2 callables. All private draft
// reads/writes use verified Auth UID; publication requires a fresh Admin role.
// No raw PDF, source URL, answers or rubrics pass this boundary.
export const SOURCE_REVIEW_CALLABLE_OPTIONS = Object.freeze({
  enforceAppCheck: true, timeoutSeconds: 60, memory: '256MiB', maxInstances: 3
});

const FIELDS = ['contestId', 'editionId', 'grade', 'category', 'stage', 'documentType'];
const sha = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const uid = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const exact = (value, keys) => plain(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const allowed = (data, keys) => exact(data, ['schemaVersion', ...keys]) && data.schemaVersion === '1.0';
const validMetadataShape = data => exact(data, FIELDS);

function identity(event, HttpsError) {
  const ownerUid = event?.auth?.uid;
  if (!uid(ownerUid)) throw new HttpsError('unauthenticated', 'Sign-in required');
  if (typeof event?.app?.appId !== 'string' || !event.app.appId ||
      event.app.alreadyConsumed === true)
    throw new HttpsError('permission-denied', 'Verified App Check required');
  return ownerUid;
}

function handlerFailure(HttpsError) {
  // Errors from Admin SDK and private draft validation are never returned.
  return new HttpsError('internal', 'Private source review temporarily unavailable');
}

/**
 * This only constructs callables; it does NOT export functions for deployment.
 * `redactDraft` must be the existing strict `publicDraft` allowlist.
 * `authAdmin` must be the trusted Firebase Admin Auth instance, never a client SDK.
 */
export function createFirebaseV2SourceReviewCallables({onCall, HttpsError, draftStore,
  publisher, authAdmin, redactDraft} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function' ||
      typeof draftStore?.find !== 'function' || typeof draftStore?.confirm !== 'function' ||
      typeof publisher?.publish !== 'function' || typeof authAdmin?.getUser !== 'function' ||
      typeof redactDraft !== 'function') throw new TypeError('Trusted review ports required');

  const getDraft = onCall({...SOURCE_REVIEW_CALLABLE_OPTIONS}, async event => {
    const ownerUid = identity(event, HttpsError);
    if (!allowed(event.data, ['sourceSha256']) || !sha(event.data.sourceSha256))
      throw new HttpsError('invalid-argument', 'Invalid review request');
    try {
      const draft = await draftStore.find({ownerUid, sourceSha256:event.data.sourceSha256});
      if (!draft) throw new HttpsError('not-found', 'Source draft not found');
      return redactDraft(draft);
    } catch (error) {
      if (error instanceof HttpsError && error.code === 'not-found') throw error;
      throw handlerFailure(HttpsError);
    }
  });

  const confirmDraft = onCall({...SOURCE_REVIEW_CALLABLE_OPTIONS}, async event => {
    const ownerUid = identity(event, HttpsError);
    if (!allowed(event.data, ['sourceSha256', 'metadata']) ||
        !sha(event.data.sourceSha256) || !validMetadataShape(event.data.metadata))
      throw new HttpsError('invalid-argument', 'Invalid review request');
    try {
      // Existing store transaction independently checks owner, schema and
      // deletion fence, normalizes metadata and prevents conflicting repeats.
      const result = await draftStore.confirm({ownerUid,
        sourceSha256:event.data.sourceSha256, metadata:event.data.metadata});
      return redactDraft(result);
    } catch {
      throw handlerFailure(HttpsError);
    }
  });

  const publishProfile = onCall({...SOURCE_REVIEW_CALLABLE_OPTIONS}, async event => {
    const operatorUid = identity(event, HttpsError);
    // A signed Auth token is necessary but not sufficient: check the current
    // Admin Auth user record to reject removed roles and disabled accounts.
    if (event.auth.token?.sourceProfilePublisher !== true)
      throw new HttpsError('permission-denied', 'Operator role required');
    try {
      const user = await authAdmin.getUser(operatorUid);
      if (user?.uid !== operatorUid || user.disabled !== false ||
          user.customClaims?.sourceProfilePublisher !== true)
        throw new Error('Operator role absent');
    } catch {
      throw new HttpsError('permission-denied', 'Operator role required');
    }
    const data = event.data;
    if (!allowed(data, ['ownerUid', 'sourceSha256', 'approvalId', 'profile', 'reviewed']) ||
        !uid(data.ownerUid) || !sha(data.sourceSha256) ||
        typeof data.approvalId !== 'string' ||
        !/^[A-Za-z0-9_-]{8,80}$/.test(data.approvalId) ||
        data.reviewed !== true || !plain(data.profile))
      throw new HttpsError('invalid-argument', 'Invalid publication request');
    try {
      // `operatorApproved` is server-assigned after both role checks, never
      // copied from untrusted JSON. Publisher validates the entire profile.
      const result = await publisher.publish({ownerUid:data.ownerUid,
        sourceSha256:data.sourceSha256, approvalId:data.approvalId,
        operatorApproved:true, profile:data.profile});
      if (!exact(result, ['profileId', 'status']) || !sha(result.profileId) ||
          !['published','already_published'].includes(result.status)) throw new Error('Bad result');
      return {schemaVersion:'1.0', profileId:result.profileId, status:result.status};
    } catch {
      throw handlerFailure(HttpsError);
    }
  });
  return Object.freeze({getDraft, confirmDraft, publishProfile});
}
