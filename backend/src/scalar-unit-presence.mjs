// Independent verification of NEW generated papers must not confuse a
// dimensioned result (5 cm) with a bare number (5). The current Android
// scorer accepts a missing unit for historical compatibility; this narrow
// generation-only check deliberately requires unit presence on both sides.
// Explicit equivalent unit spellings (5 zl / 5 PLN) are still handled by
// the shared client-scorer equivalence function after this preflight.
const SCALAR = /^[ \t\r\n\v\f]*[+-]?[0-9]+(?:[.,][0-9]+)?[ \t\r\n\v\f]*([\p{L}]+(?:\u00b2|\u00b3)?|%)?[ \t\r\n\v\f]*\.?[ \t\r\n\v\f]*$/u;

function unitPresent(value) {
  if (typeof value !== 'string' || value.length > 128) return null;
  const matched = SCALAR.exec(value);
  return matched ? Boolean(matched[1]) : null;
}

export function mismatchedScalarUnitPresence(left, right) {
  const a = unitPresent(left), b = unitPresent(right);
  return a !== null && b !== null && a !== b;
}
