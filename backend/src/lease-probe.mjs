import {types as nodeTypes} from 'node:util';

// An expiring server-side generation lease must be checked against the
// authoritative jobs port before each billable AI stage. A missing port,
// ambiguous result or failed read is NEVER evidence of an active lease.
// A Firestore claim returns a random UUID. Reject missing or malformed tokens
// before treating a port result as authorization for a billable model call.
export const hasValidGenerationLeaseId = leaseId =>
  typeof leaseId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(leaseId);

// Claim results are internal adapter data, not an authority to execute
// arbitrary accessors or Proxy traps. The real Firestore port returns plain
// object literals. Inspect a single own enumerable data descriptor without
// evaluating a getter; reject class instances and inherited values.
function ownClaimField(claim, key) {
  if (claim === null || typeof claim !== 'object' || Array.isArray(claim) ||
      nodeTypes.isProxy(claim)) return null;
  const prototype = Object.getPrototypeOf(claim);
  if (prototype !== Object.prototype && prototype !== null) return null;
  const descriptor = Object.getOwnPropertyDescriptor(claim, key);
  return descriptor?.enumerable && Object.hasOwn(descriptor, 'value')
    ? descriptor.value : null;
}

// Only an own validated lease token from the trusted claim adapter may
// authorize profile lookup or paid generation. A getter cannot mint one.
export function readGenerationClaimLeaseId(claim) {
  try {
    const leaseId = ownClaimField(claim, 'leaseId');
    return hasValidGenerationLeaseId(leaseId) ? leaseId : null;
  } catch { return null; }
}

// A volatile or inherited state must never choose a billable execution path.
const CLAIM_STATES = new Set(['conflict', 'rate_limited', 'pending', 'done', 'claimed']);
export function readGenerationClaimState(claim) {
  try {
    const state = ownClaimField(claim, 'state');
    return typeof state === 'string' && CLAIM_STATES.has(state) ? state : null;
  } catch { return null; }
}

// Advisory quota retry metadata follows the same no-getters policy, falling
// back to the existing conservative delay without leaking adapter diagnostics.
export function readGenerationClaimRetryDelay(claim) {
  try {
    const delay = ownClaimField(claim, 'retryAfterSeconds');
    return Number.isInteger(delay) && delay >= 1 && delay <= 3600 ? delay : 3600;
  } catch { return 3600; }
}

// The Admin adapter supplies a plain jobs port with an own method. Resolve
// the checker once, without invoking any accessor/Proxy trap: a changing
// getter must not substitute a permissive callback for a real lease read.
function ownLeaseChecker(jobs) {
  if (jobs === null || typeof jobs !== 'object' || nodeTypes.isProxy(jobs)) return null;
  const prototype = Object.getPrototypeOf(jobs);
  if (prototype !== Object.prototype && prototype !== null) return null;
  const descriptor = Object.getOwnPropertyDescriptor(jobs, 'isActive');
  if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value') ||
      typeof descriptor.value !== 'function') return null;
  return descriptor.value;
}

export async function probeActiveGenerationLease(jobs, job, leaseId, withinBudget) {
  try {
    if (!hasValidGenerationLeaseId(leaseId) || typeof withinBudget !== 'function' || !withinBudget())
      return false;
    const check = ownLeaseChecker(jobs);
    if (!check) return false;
    // Preserve the original method receiver for trusted Admin SDK ports.
    const active = await check.call(jobs, {...job, leaseId});
    return active === true && withinBudget();
  } catch {
    // Never propagate Firestore/SDK diagnostics into a client response.
    return false;
  }
}
