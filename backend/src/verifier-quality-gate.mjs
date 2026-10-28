// A model may claim qualityPassed=true while admitting that some mathematics
// or a visual was not checked. Such a batch cannot justify further paid
// verification calls, even if the trusted core would later reject the paper.
// Structural validation of question IDs and answer count stays in the adapter.
export function hasConsistentVerificationOutcome(outcome) {
  try {
    if (outcome === null || typeof outcome !== 'object' ||
        typeof outcome.qualityPassed !== 'boolean' ||
        !Array.isArray(outcome.answers)) return false;
    if (outcome.qualityPassed === false) return true;
    return outcome.answers.length > 0 && outcome.answers.every(answer =>
      answer?.mathChecked === true && answer?.visualGrounded === true);
  } catch {
    // Model payloads normally come from parsed JSON; defensive failure here
    // also keeps synthetic/trusted-port accessor faults from escaping.
    return false;
  }
}
