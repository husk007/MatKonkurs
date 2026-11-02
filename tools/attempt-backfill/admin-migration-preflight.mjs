// Trusted operator-only, read-only combined migration audit. This module does
// not initialize Firebase or export a callable/client endpoint. Its sequential
// scans are NOT one transactional snapshot; manual approval remains mandatory.
import {inspectLegacyAttemptAdminInventory} from './admin-legacy-inventory.mjs';
import {inspectAttemptV2AdminInventory} from './admin-v2-inventory.mjs';
import {inspectAttemptMirrorCoverage} from './admin-mirror-coverage.mjs';
import {inspectLegacySkillStatsAdminInventory} from './admin-skillstats-inventory.mjs';
import {summarizeAttemptAdminPreflight} from './admin-preflight-summary.mjs';
import {readAdminEntryOptions} from './admin-entry-options.mjs';

export async function inspectAttemptMigrationAdminPreflight(options = {}) {
  try {
    // A single, exact own-data descriptor prevents hidden operator options
    // (including symbols) from silently changing the audit entry contract.
    // No getter is executed, and invalid input fails inside the neutral catch.
    const {db} = readAdminEntryOptions(options, ['db']);
    if (!db || typeof db.collection !== 'function' ||
        typeof db.collectionGroup !== 'function' || typeof db.doc !== 'function') {
      throw Error('invalid operator DB');
    }
    const legacy = await inspectLegacyAttemptAdminInventory({db});
    const versioned = await inspectAttemptV2AdminInventory({db});
    const mirror = await inspectAttemptMirrorCoverage({db});
    // A clean attempt history does not imply safe legacy skill statistics.
    const skillStats = await inspectLegacySkillStatsAdminInventory({db});
    return summarizeAttemptAdminPreflight({legacy, versioned, mirror, skillStats});
  } catch {
    throw Object.assign(new Error('Administrative attempt audit requires further verification.'), {
      code: 'attempt/admin-preflight-incomplete'
    });
  }
}
