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

// Android DeterministicScorer.equivalentScalar handles a plain decimal with
// an optional unit, plus a conservative case/spacing fallback. Independently
// verified numeric answers must agree with that scoring behaviour rather than
// Unicode NFKC lookalikes which Android does not normalize.
const CLIENT_SCALAR = /^[ \t\r\n\v\f]*([-+]?[0-9]+(?:[.,][0-9]+)?)[ \t\r\n\v\f]*([\p{L}]+(?:\u00b2|\u00b3)?|%)?[ \t\r\n\v\f]*[.!]?[ \t\r\n\v\f]*$/u;
const CLIENT_UNIT_ALIASES = new Map([
  ...['zł', 'zl', 'pln', 'złoty', 'złote', 'złotych'].map(u => [u, 'pln']),
  ...['l', 'litr', 'litry', 'litrów'].map(u => [u, 'l']),
  ...['godzina', 'godziny', 'godzin', 'h'].map(u => [u, 'h']),
  ...['minuta', 'minuty', 'minut', 'min'].map(u => [u, 'min'])
]);
const clientScorerText = value => value.trim().toLocaleLowerCase('pl-PL')
  .replace(/[ \t\r\n\v\f]+/g, ' ').replace(/[.;]+$/u, '');

function clientScalar(value) {
  if (value.length > 128) return null;
  const matched = CLIENT_SCALAR.exec(value);
  if (!matched) return null;
  const number = canonicalDecimalAnswer(matched[1]);
  if (number === null) return null;
  const unit = matched[2]?.toLowerCase() ?? '';
  return {number, unit: CLIENT_UNIT_ALIASES.get(unit) ?? unit};
}

// Client numeric scoring considers missing units compatible but rejects two
// different explicit units. This mirrors the existing Android policy; it does
// not change the persisted schema, scoring model or older answer keys.
export function equivalentClientNumericAnswers(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' ||
      !left.trim() || !right.trim()) return false;
  if (clientScorerText(left) === clientScorerText(right)) return true;
  const a = clientScalar(left), b = clientScalar(right);
  return a !== null && b !== null && a.number === b.number &&
    (a.unit === '' || b.unit === '' || a.unit === b.unit);
}
