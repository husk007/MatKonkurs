import {isProxy} from 'node:util/types';

// Read only own, enumerable data descriptors from an untrusted Admin snapshot.
// A validated structuredClone of the attempted write is the trusted template.
// Do not use deep equality on a raw snapshot: Node can invoke its getters.
function exactDataTree(actual, expected) {
  if (expected === null || typeof expected !== 'object') {
    return Object.is(actual, expected);
  }
  if (isProxy(actual) || !actual || typeof actual !== 'object' || Array.isArray(actual) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(actual))) return false;
  const descriptors = Object.getOwnPropertyDescriptors(actual);
  const keys = Object.keys(expected);
  if (Reflect.ownKeys(descriptors).length !== keys.length) return false;
  return keys.every(key => {
    const descriptor = Object.hasOwn(descriptors, key) ? descriptors[key] : null;
    return descriptor && descriptor.enumerable === true &&
      Object.hasOwn(descriptor, 'value') && exactDataTree(descriptor.value, expected[key]);
  });
}

export function matchesOwnAttemptSnapshot(actual, validatedExpected) {
  try {
    return exactDataTree(actual, validatedExpected);
  } catch {
    // No SDK exception, proxy trap, or private source data may escape here.
    return false;
  }
}
