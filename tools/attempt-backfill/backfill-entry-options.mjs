// Internal boundary for the operator-only create-if-absent backfill. Untrusted
// option getters must not run before the entry point's neutral error handler.
const REQUIRED = ['ownerUid', 'legacyDocuments', 'existingV2Documents'];
const ALLOWED = new Set([...REQUIRED, 'adapter', 'write', 'approvals']);

export function readBackfillEntryOptions(options) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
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
  return values;
}
