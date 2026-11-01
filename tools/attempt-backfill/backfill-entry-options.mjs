import { isProxy } from 'node:util/types';

// Internal boundary for the operator-only create-if-absent backfill. Untrusted
// option getters must not run before the entry point's neutral error handler.
const REQUIRED = ['ownerUid', 'legacyDocuments', 'existingV2Documents'];
const ALLOWED = new Set([...REQUIRED, 'adapter', 'write', 'approvals']);
const MAX_EXPORT_ROWS = 10000;

// An operator export must be an actual dense array of own data elements.
// Array.map() otherwise invokes inherited/index accessors before row validation,
// while sparse or augmented lists can hide rows or change the iteration policy.
function assertDenseExportRows(rows) {
  // Reject even transparent/revoked proxies without invoking their traps.
  // Array.isArray(proxy) and Object.getPrototypeOf(proxy) cannot provide that guarantee.
  if (isProxy(rows) || !Array.isArray(rows) || Object.getPrototypeOf(rows) !== Array.prototype) {
    throw new TypeError('Invalid backfill options');
  }
  const descriptors = Object.getOwnPropertyDescriptors(rows);
  const size = descriptors.length?.value;
  if (!Number.isSafeInteger(size) || size > MAX_EXPORT_ROWS ||
      Reflect.ownKeys(descriptors).length !== size + 1) {
    throw new TypeError('Invalid backfill options');
  }
  for (let index = 0; index < size; index++) {
    const element = descriptors[index];
    if (!element || !Object.hasOwn(element, 'value')) {
      throw new TypeError('Invalid backfill options');
    }
  }
}

export function readBackfillEntryOptions(options) {
  if (isProxy(options) || !options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Invalid backfill options');
  }
  const prototype = Object.getPrototypeOf(options);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('Invalid backfill options');
  }
  const descriptors = Object.getOwnPropertyDescriptors(options);
  const keys = Reflect.ownKeys(descriptors);
  if (!keys.every(key => typeof key === 'string' && ALLOWED.has(key)) ||
      !REQUIRED.every(key => Object.hasOwn(descriptors, key))) {
    throw new TypeError('Invalid backfill options');
  }
  const values = Object.create(null);
  for (const key of keys) {
    const descriptor = descriptors[key];
    if (!Object.hasOwn(descriptor, 'value')) {
      throw new TypeError('Invalid backfill options');
    }
    values[key] = descriptor.value;
  }
  // Validate both collections before create-only planning or any SDK access.
  // Proxies are refused before any property reflection; regular accessors are not read.
  assertDenseExportRows(values.legacyDocuments);
  assertDenseExportRows(values.existingV2Documents);
  return values;
}
