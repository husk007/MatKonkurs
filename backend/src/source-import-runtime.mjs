// WP-18A: trusted, intentionally unexported composition factory for PDF URL import.
// Production caller must supply verified Firebase Functions v2 onCall/HttpsError,
// Admin Firestore and an ADC-backed Google GenAI client. This module deploys nothing.
import {createSourceImportQuota, createFirebaseV2SourceImportCallable} from './source-import-callable.mjs';
import {createSourceImportService} from './source-import-service.mjs';
import {createSourceMetadataAi} from './source-metadata-ai.mjs';
import {createPrivateSourceDraftStore} from './source-import-draft.mjs';
import {intakePdfHttps} from './source-pdf-intake.mjs';

export function createSourceImportCallableRuntime({onCall, HttpsError, db, ai,
  model = 'gemini-3.5-flash-lite', maxImportsPerHour = 2,
  receiveHttps = intakePdfHttps} = {}) {
  // All ports are constructed before registering the Callable. No missing
  // Admin SDK, model or transport may be replaced by a success-shaped stub.
  if (typeof receiveHttps !== 'function') throw new TypeError('Trusted HTTPS intake required');
  const quota = createSourceImportQuota({db, maxImportsPerHour});
  const metadataAi = createSourceMetadataAi({ai, model});
  const draftStore = createPrivateSourceDraftStore({db});
  const importer = createSourceImportService({draftStore, metadataAi, receiveHttps});
  return createFirebaseV2SourceImportCallable({onCall, HttpsError, quota, importer, draftStore});
}
