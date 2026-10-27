// Model completion metadata is part of the trust boundary. Valid-looking JSON
// without exactly one STOP candidate can be truncated, filtered or incomplete.
// This parser never returns the provider's raw diagnostics to the caller.
const fail = () => { throw new TypeError('Invalid model payload'); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0 &&
  value.length <= 120000 && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value);

export function parseCompletedModelResponse(response) {
  try {
    if (!object(response)) fail();
    // Snapshot the SDK metadata once. Getters and proxy traps are untrusted:
    // a second access may disagree or throw private provider diagnostics.
    const candidates = response.candidates;
    if (!Array.isArray(candidates) || candidates.length !== 1 ||
        candidates[0]?.finishReason !== 'STOP') fail();
    const value = response.text;
    if (!text(value)) fail();
    const parsed = JSON.parse(value);
    if (!object(parsed)) fail();
    return parsed;
  } catch {
    // No arbitrary SDK accessor/JSON errors must cross the backend boundary.
    fail();
  }
}
