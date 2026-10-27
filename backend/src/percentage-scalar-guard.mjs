// For NEW generation and independent verification only. The legacy Android
// numeric scorer treats an absent unit as compatible with %, although 5%
// is a ratio of 0.05, not the unitless number 5. Keep the old parity helper
// unchanged for historical results; fail closed at the generation boundary.
const PERCENT_SCALAR = /^[ \t\r\n\v\f]*[+-]?[0-9]+(?:[.,][0-9]+)?[ \t\r\n\v\f]*%[ \t\r\n\v\f]*\.?[ \t\r\n\v\f]*$/u;

export function isPercentScalar(value) {
  return typeof value === 'string' && value.length <= 128 && PERCENT_SCALAR.test(value);
}

export function mismatchedPercentScalar(left, right) {
  return isPercentScalar(left) !== isPercentScalar(right);
}
