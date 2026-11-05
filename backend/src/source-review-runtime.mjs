// WP-18A: composition only, never a deployed Firebase Functions export.
// The deployment operator must explicitly bind and approve these callables.
import {createPrivateSourceDraftStore} from './source-import-draft.mjs';
import {createSourceProfilePublisher} from './source-profile-publication.mjs';
import {publicDraft} from './source-import-callable.mjs';
import {createFirebaseV2SourceReviewCallables} from './source-review-callables.mjs';

export function createSourceReviewCallableRuntime({onCall, HttpsError, db, authAdmin} = {}) {
  const draftStore = createPrivateSourceDraftStore({db});
  const publisher = createSourceProfilePublisher({db});
  return createFirebaseV2SourceReviewCallables({
    onCall, HttpsError, draftStore, publisher, authAdmin, redactDraft:publicDraft
  });
}
