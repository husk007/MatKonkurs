// One canonical slot identity for the Gemini adapter and trusted generator core.
// Encode tuple elements instead of joining with a delimiter that labels may contain.
const canonical = value => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ');

export function blueprintSlotSignature(slot) {
  return JSON.stringify([
    canonical(slot.skill), canonical(slot.mechanism), slot.formatId
  ]);
}
