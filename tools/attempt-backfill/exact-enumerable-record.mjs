import {isProxy} from 'node:util/types';

// Operator-exported records must survive structuredClone without losing
// validated fields. Inspect own descriptors only; never invoke accessors.
export function hasExactEnumerableOwnDataFields(value, fields) {
  try {
    if (isProxy(value) || value === null || typeof value !== 'object' ||
        Array.isArray(value)) return false;
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return false;
    const descriptors = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(descriptors).length !== fields.length) return false;
    return fields.every(field => typeof field === 'string' &&
      Object.hasOwn(descriptors, field) &&
      Object.hasOwn(descriptors[field], 'value') &&
      descriptors[field].enumerable === true);
  } catch {
    // A revoked proxy or exotic object cannot escape through validation.
    return false;
  }
}
