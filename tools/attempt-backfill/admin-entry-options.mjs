import { isProxy } from 'node:util/types';

// Internal boundary for trusted operator-only entrypoints. Reading a caller's
// properties with destructuring in the parameter list executes accessors before
// the caller's neutral catch block; only own data descriptors are permitted.
export function readAdminEntryOptions(options, required) {
  // A proxy can spoof descriptors and execute traps during reflection; fail before
  // Object.getPrototypeOf or Object.getOwnPropertyDescriptors is invoked.
  if (isProxy(options) || !options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Invalid operator options');
  }
  const prototype = Object.getPrototypeOf(options);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('Invalid operator options');
  }
  const descriptors = Object.getOwnPropertyDescriptors(options);
  if (Reflect.ownKeys(descriptors).length !== required.length) {
    throw new TypeError('Invalid operator options');
  }
  const values = Object.create(null);
  for (const key of required) {
    const descriptor = descriptors[key];
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) {
      throw new TypeError('Invalid operator options');
    }
    values[key] = descriptor.value;
  }
  return values;
}
