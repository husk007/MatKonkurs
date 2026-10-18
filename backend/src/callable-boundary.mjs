import { assertGeneratorRequest, assertGeneratorResponse, makeGeneratorError } from '../../shared/generator-protocol.mjs';

/**
 * Accept ONLY firebase-functions/v2/https onCall's verified CallableRequest.
 * Production onCall MUST configure enforceAppCheck: true and use Firebase Auth.
 * This wrapper does not authenticate arbitrary HTTP request objects or tokens.
 */
export function createCallableBoundary({ generate } = {}) {
  if (typeof generate !== 'function') throw new TypeError('Trusted generator required');

  return async function handleVerifiedCallable(event) {
    const request = event?.data;
    try {
      assertGeneratorRequest(request);
    } catch {
      // Invalid requests may lack a safe requestId, so do not manufacture a
      // generator protocol response. The v2 adapter maps this to HttpsError.
      const error = new TypeError('Invalid generator request');
      error.code = 'invalid-argument';
      throw error;
    }

    // Metadata is provided by Firebase's verified onCall transport, never by
    // fields of event.data. Do not accept a UID supplied by the caller.
    const ownerUid = event?.auth?.uid;
    if (typeof ownerUid !== 'string' || !ownerUid.trim()) {
      return makeGeneratorError(request, 'UNAUTHENTICATED');
    }
    const appId = event?.app?.appId;
    if (typeof appId !== 'string' || !appId.trim() || event.app.alreadyConsumed === true) {
      return makeGeneratorError(request, 'PERMISSION_DENIED');
    }

    try {
      const response = await generate({ ownerUid, appCheckVerified: true, request });
      return assertGeneratorResponse(request, response);
    } catch {
      // Do not expose Admin SDK, model provider or other internal errors.
      return makeGeneratorError(request, 'TEMPORARILY_UNAVAILABLE', 15);
    }
  };
}
