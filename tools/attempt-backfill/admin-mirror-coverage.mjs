import {readAdminEntryOptions} from './admin-entry-options.mjs';
// Operator-only read-only preflight of legacy and v2 attempt mirror coverage.
// The caller supplies a trusted Firestore Admin SDK instance. Never import this
// module in a client or expose its internal keys/snapshots in reports.
import {isDeepStrictEqual} from 'node:util';

const LIMIT = 20000;
const FAIL = 'attempt/mirror-coverage-incomplete';
const PRIVATE_FIELDS = new Set(['correctAnswer', 'solution', 'fullSolution', 'rubric', 'answerKey', 'privateAnswerKey']);
function refuse() {
  return Object.assign(new Error('Inwentaryzacja kopii historii wymaga ponownej weryfikacji.'), {code: FAIL});
}
function insist(ok) {if (!ok) throw refuse();}
function validId(id) {
  return typeof id === 'string' && id.length > 0 && id.length <= 256 &&
    id !== '.' && id !== '..' && !id.includes('/') && !/[\u0000-\u001f\u007f]/u.test(id);
}
function copyPlain(value, budget = {left: 3000}, depth = 0) {
  insist(--budget.left >= 0 && depth <= 8);
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') {insist(Number.isFinite(value)); return value;}
  if (typeof value === 'string') {insist(value.length <= 65536); return value;}
  insist(value && typeof value === 'object');
  if (Array.isArray(value)) {
    insist(Object.getPrototypeOf(value) === Array.prototype && value.length <= 200);
    const descriptors = Object.getOwnPropertyDescriptors(value);
    insist(Object.keys(descriptors).length === value.length + 1);
    return Array.from({length: value.length}, (_, i) => {
      insist(Object.hasOwn(descriptors, String(i)) && Object.hasOwn(descriptors[String(i)], 'value'));
      return copyPlain(descriptors[String(i)].value, budget, depth + 1);
    });
  }
  insist(Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  insist(keys.length <= 64);
  const result = Object.create(null);
  for (const key of keys) {
    insist(typeof key === 'string' && key.length <= 128 &&
      key !== '__proto__' && key !== 'constructor' && key !== 'prototype' &&
      !PRIVATE_FIELDS.has(key) && Object.hasOwn(descriptors[key], 'value'));
    result[key] = copyPlain(descriptors[key].value, budget, depth + 1);
  }
  return result;
}
function version(snap) {
  const time = snap?.updateTime;
  insist(time && Number.isSafeInteger(time.seconds) &&
    Number.isInteger(time.nanoseconds) && time.nanoseconds >= 0 && time.nanoseconds < 1e9);
  return `${time.seconds}:${time.nanoseconds}`;
}
function record(snap, kind) {
  insist(snap && snap.exists === true && validId(snap.id) && typeof snap.data === 'function');
  const path = snap.ref?.path;
  if (kind === 'legacy') insist(path === `attempts/${snap.id}`);
  else {
    const parts = typeof path === 'string' ? path.split('/') : [];
    insist(parts.length === 4 && parts[0] === 'students' && validId(parts[1]) &&
      parts[2] === 'attemptsV2' && parts[3] === snap.id);
  }
  const envelope = copyPlain(snap.data());
  insist(envelope && typeof envelope.ownerUserId === 'string' && envelope.ownerUserId.length > 0 &&
    envelope.payload && envelope.payload.schemaVersion === '1.0' &&
    validId(envelope.payload.studentId) && envelope.payload.attemptId === snap.id);
  if (kind === 'v2') insist(envelope.payload.studentId === path.split('/')[1]);
  return {path, revision: version(snap),
    key: JSON.stringify([envelope.payload.studentId, snap.id]), envelope};
}
async function count(query) {
  insist(query && typeof query.count === 'function' && typeof query.stream === 'function');
  const aggregate = query.count();
  insist(aggregate && typeof aggregate.get === 'function');
  const answer = await aggregate.get();
  insist(answer && typeof answer.data === 'function');
  const n = answer.data()?.count;
  insist(Number.isSafeInteger(n) && n >= 0 && n <= LIMIT);
  return n;
}
async function scan(query, kind, total) {
  const keys = new Map(), paths = new Map();
  const iterator = query.stream();
  insist(iterator && typeof iterator[Symbol.asyncIterator] === 'function');
  for await (const snap of iterator) {
    insist(paths.size < LIMIT);
    const item = record(snap, kind);
    insist(!paths.has(item.path) && !keys.has(item.key));
    paths.set(item.path, item.revision);
    keys.set(item.key, item.envelope);
  }
  insist(paths.size === total);
  return {keys, paths};
}
async function confirm(query, kind, paths) {
  const iterator = query.stream();
  insist(iterator && typeof iterator[Symbol.asyncIterator] === 'function');
  const seen = new Set();
  for await (const snap of iterator) {
    insist(snap && snap.exists === true && validId(snap.id));
    const path = snap.ref?.path;
    if (kind === 'legacy') insist(path === `attempts/${snap.id}`);
    else {
      const bits = typeof path === 'string' ? path.split('/') : [];
      insist(bits.length === 4 && bits[0] === 'students' && validId(bits[1]) &&
        bits[2] === 'attemptsV2' && bits[3] === snap.id);
    }
    insist(paths.has(path) && !seen.has(path) && paths.get(path) === version(snap));
    seen.add(path);
  }
  insist(seen.size === paths.size);
}

// Reports only aggregated counts. Two scans and count checks are NOT a
// transaction; do not use this alone as permission to migrate or delete data.
export async function inspectAttemptMirrorCoverage(options = {}) {
  try {
    const {db} = readAdminEntryOptions(options, ['db']);
    insist(db && typeof db.collection === 'function' && typeof db.collectionGroup === 'function');
    const legacy = db.collection('attempts');
    const versioned = db.collectionGroup('attemptsV2');
    const beforeLegacy = await count(legacy), beforeV2 = await count(versioned);
    const old = await scan(legacy, 'legacy', beforeLegacy);
    const next = await scan(versioned, 'v2', beforeV2);
    await confirm(legacy, 'legacy', old.paths);
    await confirm(versioned, 'v2', next.paths);
    insist(await count(legacy) === beforeLegacy && await count(versioned) === beforeV2);
    let mirrored = 0, conflicting = 0, legacyOnly = 0, versionedOnly = 0;
    for (const [key, value] of old.keys) {
      if (!next.keys.has(key)) legacyOnly++;
      else if (isDeepStrictEqual(value, next.keys.get(key))) mirrored++;
      else conflicting++;
    }
    for (const key of next.keys.keys()) if (!old.keys.has(key)) versionedOnly++;
    return {scannedLegacy: beforeLegacy, scannedV2: beforeV2, mirrored,
      conflicting, legacyOnly, versionedOnly,
      reviewRequired: conflicting + legacyOnly + versionedOnly > 0};
  } catch {
    // Reject without leaking document paths, owner IDs, answer keys or SDK errors.
    throw refuse();
  }
}
