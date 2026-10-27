// Approved profile and scoring identifiers are cohort keys, not prose.
// Disallow invisible/control code points that could split otherwise identical
// client-visible profiles or travel into a trusted model prompt.
const invisible = /[\x00-\x1f\x7f-\x9f]|\p{Default_Ignorable_Code_Point}/u;

export function hasSafeApprovedIdentifier(value, maxLength = 128) {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength &&
    value.trim().length > 0 && !invisible.test(value);
}
