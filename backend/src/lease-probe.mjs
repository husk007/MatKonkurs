// An expiring server-side generation lease must be checked against the
// authoritative jobs port before each billable AI stage. A missing port,
// ambiguous result or failed read is NEVER evidence of an active lease.
export async function probeActiveGenerationLease(jobs, job, leaseId, withinBudget) {
  try {
    if (typeof withinBudget !== 'function' || !withinBudget() ||
        typeof jobs?.isActive !== 'function') return false;
    const active = await jobs.isActive({...job, leaseId});
    return active === true && withinBudget();
  } catch {
    // Never propagate Firestore/SDK diagnostics into a client response.
    return false;
  }
}
