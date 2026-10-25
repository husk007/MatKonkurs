// Numeric verification may use a Polish comma or a decimal dot even when
// the writer used the other separator. Compare only plain finite decimals;
// never evaluate expressions, guess units, or round floating-point values.
// This guard applies to new generation, not previously stored answer keys.
const SIMPLE_DECIMAL = /^([+-]?)([0-9]+)(?:[.,]([0-9]+))?$/;

export function canonicalDecimalAnswer(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  // A bounded lexical comparison avoids BigInt/Number precision and work on
  // unusually long model outputs. Other formats stay on the strict fallback.
  if (text.length === 0 || text.length > 128) return null;
  const match = SIMPLE_DECIMAL.exec(text);
  if (!match) return null;
  const integer = match[2].replace(/^0+(?=\d)/, '');
  const fraction = (match[3] ?? '').replace(/0+$/, '');
  const negative = match[1] === '-' && (integer !== '0' || fraction.length > 0);
  return `${negative ? '-' : ''}${integer}${fraction ? '.' + fraction : ''}`;
}

export function equivalentPlainDecimals(left, right) {
  const a = canonicalDecimalAnswer(left), b = canonicalDecimalAnswer(right);
  return a !== null && b !== null && a === b;
}
