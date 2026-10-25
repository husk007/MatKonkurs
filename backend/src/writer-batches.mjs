// A writer response includes private solutions. Limit billable output per call;
// preflight ALL chunks before invoking the first model, with no partial paper.
export const MAX_WRITER_QUESTIONS_PER_BATCH = 5;
export const MAX_WRITER_BATCHES = 10;

export function planWriterBatches(slots, fitsInputBudget) {
  if (!Array.isArray(slots) || slots.length < 1 || slots.length > 50 ||
      typeof fitsInputBudget !== 'function') {
    throw new TypeError('Invalid writer blueprint');
  }
  const batches = [];
  let current = [];
  for (const slot of slots) {
    const candidate = [...current, slot];
    if (candidate.length <= MAX_WRITER_QUESTIONS_PER_BATCH && fitsInputBudget(candidate) === true) {
      current = candidate;
      continue;
    }
    if (current.length === 0) throw new TypeError('Writer input exceeds batch budget');
    batches.push(current);
    if (batches.length >= MAX_WRITER_BATCHES || fitsInputBudget([slot]) !== true) {
      throw new TypeError('Writer input exceeds batch budget');
    }
    current = [slot];
  }
  if (current.length) batches.push(current);
  if (batches.length > MAX_WRITER_BATCHES) {
    throw new TypeError('Writer input exceeds batch budget');
  }
  return batches;
}
