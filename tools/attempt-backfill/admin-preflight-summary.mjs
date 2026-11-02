import {isProxy} from 'node:util/types';

// Pure, dependency-free consistency gate for independently collected, read-only
// Admin inventories. The result is NEVER authority for migration or deletion.
const FAILURE_CODE = 'attempt/admin-preflight-incomplete';
const LIMIT = 20000;
function refused() {
  return Object.assign(new Error('Administrative attempt audit requires further verification.'), {
    code: FAILURE_CODE
  });
}
function insist(condition) { if (!condition) throw refused(); }
function readReport(value, names) {
  insist(value && typeof value === 'object' && !Array.isArray(value) && !isProxy(value));
  insist(Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  insist(Reflect.ownKeys(descriptors).length === names.length);
  const result = Object.create(null);
  for (const name of names) {
    const descriptor = descriptors[name];
    insist(descriptor && Object.hasOwn(descriptor, 'value') && descriptor.enumerable === true);
    result[name] = descriptor.value;
  }
  return result;
}
function count(value) {
  insist(Number.isSafeInteger(value) && value >= 0 && value <= LIMIT);
  return value;
}
function sum(...values) {
  const total = values.reduce((a, b) => a + b, 0);
  insist(Number.isSafeInteger(total) && total <= LIMIT);
  return total;
}

export function summarizeAttemptAdminPreflight(options = {}) {
  try {
    // Read own data properties inside the neutral-error boundary.
    const {legacy, versioned, mirror, skillStats} = readReport(options,
      ['legacy', 'versioned', 'mirror', 'skillStats']);
    const l = readReport(legacy, ['scanned', 'linked', 'missingStudent', 'ownerMismatch', 'reviewRequired']);
    const v = readReport(versioned, ['scanned', 'linked', 'missingStudent', 'ownerMismatch', 'reviewRequired']);
    const s = readReport(skillStats, ['scanned', 'linked', 'missingStudent', 'ownerMismatch', 'reviewRequired']);
    const m = readReport(mirror, ['scannedLegacy', 'scannedV2', 'mirrored', 'conflicting',
      'legacyOnly', 'versionedOnly', 'reviewRequired']);
    for (const report of [l, v, m, s]) {
      for (const [key, value] of Object.entries(report)) {
        if (key === 'reviewRequired') insist(typeof value === 'boolean');
        else count(value);
      }
    }
    insist(sum(l.linked, l.missingStudent, l.ownerMismatch) === l.scanned);
    insist(sum(v.linked, v.missingStudent, v.ownerMismatch) === v.scanned);
    insist(sum(s.linked, s.missingStudent, s.ownerMismatch) === s.scanned);
    insist(sum(m.mirrored, m.conflicting, m.legacyOnly) === m.scannedLegacy);
    insist(sum(m.mirrored, m.conflicting, m.versionedOnly) === m.scannedV2);
    insist(l.scanned === m.scannedLegacy && v.scanned === m.scannedV2);
    insist(l.reviewRequired === (l.missingStudent + l.ownerMismatch > 0));
    insist(v.reviewRequired === (v.missingStudent + v.ownerMismatch > 0));
    insist(s.reviewRequired === (s.missingStudent + s.ownerMismatch > 0));
    insist(m.reviewRequired === (m.conflicting + m.legacyOnly + m.versionedOnly > 0));
    return {
      scannedLegacy: l.scanned, scannedV2: v.scanned,
      mirrored: m.mirrored, conflicting: m.conflicting,
      legacyOnly: m.legacyOnly, versionedOnly: m.versionedOnly,
      missingStudentsLegacy: l.missingStudent, ownerMismatchLegacy: l.ownerMismatch,
      missingStudentsV2: v.missingStudent, ownerMismatchV2: v.ownerMismatch,
      scannedSkillStats: s.scanned, linkedSkillStats: s.linked,
      missingStudentsSkillStats: s.missingStudent, ownerMismatchSkillStats: s.ownerMismatch,
      reviewRequired: l.reviewRequired || v.reviewRequired || m.reviewRequired || s.reviewRequired,
      manualApprovalRequired: true
    };
  } catch {
    // Never reveal raw SDK errors, document paths, parent IDs or attempt data.
    throw refused();
  }
}
