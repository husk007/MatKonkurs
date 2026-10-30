// Trusted operator-only, read-only combined migration audit. This module does
// not initialize Firebase or export a callable/client endpoint. Its sequential
// scans are NOT one transactional snapshot; manual approval remains mandatory.
import {inspectLegacyAttemptAdminInventory} from './admin-legacy-inventory.mjs';
import {inspectAttemptV2AdminInventory} from './admin-v2-inventory.mjs';
import {inspectAttemptMirrorCoverage} from './admin-mirror-coverage.mjs';
import {summarizeAttemptAdminPreflight} from './admin-preflight-summary.mjs';

export async function inspectAttemptMigrationAdminPreflight(options = {}) {
  try {
    // Argument destructuring before try would execute getters and leak raw errors.
    if (!options || typeof options !== 'object' || Array.isArray(options) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(options))) {
      throw Error('invalid operator options');
    }
    const dbDescriptor = Object.getOwnPropertyDescriptor(options, 'db');
    if (!dbDescriptor || !Object.hasOwn(dbDescriptor, 'value')) {
      throw Error('invalid operator options');
    }
    const db = dbDescriptor.value;
    if (!db || typeof db.collection !== 'function' ||
        typeof db.collectionGroup !== 'function' || typeof db.doc !== 'function') {
      throw Error('invalid operator DB');
    }
    const legacy = await inspectLegacyAttemptAdminInventory({db});
    const versioned = await inspectAttemptV2AdminInventory({db});
    const mirror = await inspectAttemptMirrorCoverage({db});
    return summarizeAttemptAdminPreflight({legacy, versioned, mirror});
  } catch {
    throw Object.assign(new Error('Administrative attempt audit requires further verification.'), {
      code: 'attempt/admin-preflight-incomplete'
    });
  }
}
