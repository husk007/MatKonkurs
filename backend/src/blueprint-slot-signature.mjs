// One canonical slot identity for the Gemini adapter and trusted generator core.
// Encode tuple elements instead of joining with a delimiter that labels may contain.
// Strip default-ignorable marks for identity only: they must not make two
// visually identical planner slots look like different mathematical mechanisms.
const canonical = value => value.normalize('NFKC')
  .replace(/\p{Default_Ignorable_Code_Point}/gu, '')
  .trim().toLowerCase().replace(/\s+/gu, ' ');

export function blueprintSlotSignature(slot) {
  return JSON.stringify([
    canonical(slot.skill), canonical(slot.mechanism), slot.formatId
  ]);
}
