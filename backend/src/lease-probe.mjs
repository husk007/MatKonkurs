// An expiring server-side generation lease must be checked against the
// authoritative jobs port before each billable AI stage. A missing port,
// ambiguous result or failed read is NEVER evidence of an active lease.
// A Firestore claim returns a random UUID. Reject missing or malformed tokens
// before treating a port result as authorization for a billable model call.
export const hasValidGenerationLeaseId = leaseId =>
  typeof leaseId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(leaseId);

export async function probeActiveGenerationLease(jobs, job, leaseId, withinBudget) {
  try {
    if (!hasValidGenerationLeaseId(leaseId) || typeof withinBudget !== 'function' || !withinBudget() ||
        typeof jobs?.isActive !== 'function') return false;
    const active = await jobs.isActive({...job, leaseId});
    return active === true && withinBudget();
  } catch {
    // Never propagate Firestore/SDK diagnostics into a client response.
    return false;
  }
}
