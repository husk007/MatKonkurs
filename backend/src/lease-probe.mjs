import {types as nodeTypes} from 'node:util';

// An expiring server-side generation lease must be checked against the
// authoritative jobs port before each billable AI stage. A missing port,
// ambiguous result or failed read is NEVER evidence of an active lease.
// A Firestore claim returns a random UUID. Reject missing or malformed tokens
// before treating a port result as authorization for a billable model call.
export const hasValidGenerationLeaseId = leaseId =>
  typeof leaseId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(leaseId);

// Only an own lease token from the trusted claim adapter may authorize
// profile lookup or paid generation. Snapshot once; inherited or throwing
// getters and revoked proxies must not be treated as a valid claim.
export function readGenerationClaimLeaseId(claim) {
  try {
    if (claim === null || typeof claim !== 'object' ||
        !Object.hasOwn(claim, 'leaseId')) return null;
    const leaseId = claim.leaseId;
    return hasValidGenerationLeaseId(leaseId) ? leaseId : null;
  } catch {
    return null;
  }
}

// Snapshot claim.state once before deciding an idempotency/lease path.
// Faulty adapter getters and Proxies must not authorize paid model work.
const CLAIM_STATES = new Set(['conflict', 'rate_limited', 'pending', 'done', 'claimed']);
export function readGenerationClaimState(claim) {
  try {
    if (claim === null || typeof claim !== 'object' ||
        !Object.hasOwn(claim, 'state')) return null;
    const state = claim.state;
    return typeof state === 'string' && CLAIM_STATES.has(state) ? state : null;
  } catch {
    return null;
  }
}

// Quota retry metadata is advisory, not a second trust boundary. An invalid,
// inherited, volatile or throwing adapter property must not escape the service
// or expose internal Firestore diagnostics. Use the existing conservative cap.
export function readGenerationClaimRetryDelay(claim) {
  try {
    if (claim === null || typeof claim !== 'object' ||
        !Object.hasOwn(claim, 'retryAfterSeconds')) return 3600;
    const delay = claim.retryAfterSeconds;
    return Number.isInteger(delay) && delay >= 1 && delay <= 3600 ? delay : 3600;
  } catch {
    return 3600;
  }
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
