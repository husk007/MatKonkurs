// Approved profile and scoring identifiers are cohort keys, not prose.
// Reject Unicode compatibility aliases and ambiguous spacing, not just
// invisible controls: two visually equivalent identifiers must not create
// distinct scoring/ranking cohorts or select different approved profiles.
const invisible = /[\x00-\x1f\x7f-\x9f]|\p{Default_Ignorable_Code_Point}/u;
const ambiguousSpacing = /[^\S ]| {2,}/u;

export function hasSafeApprovedIdentifier(value, maxLength = 128) {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength &&
    value === value.trim() && value.normalize('NFKC') === value &&
    !ambiguousSpacing.test(value) && !invisible.test(value);
}
