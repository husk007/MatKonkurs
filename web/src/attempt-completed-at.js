// Attempt v1 requires a date-time instant. Do not rely on Date.parse's
// normalization of invalid calendar dates or lexicographic timezone ordering.
// Accept RFC3339 timestamps with a mandatory offset and optional fractional
// seconds, preserving fractional precision when comparing archival records.
const TIMESTAMP = /^([0-9]{4})-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])[Tt]([01][0-9]|2[0-3]):([0-5][0-9]):([0-5][0-9])(?:\.([0-9]+))?([Zz]|([+-])([01][0-9]|2[0-3]):([0-5][0-9]))$/;

function parseInstant(value) {
  if (typeof value !== 'string' || value.length > 64) return null;
  const match = TIMESTAMP.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year === 0) return null;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day) return null;
  date.setUTCHours(Number(match[4]), Number(match[5]), Number(match[6]), 0);
  if (!Number.isFinite(date.getTime())) return null;
  const offset = match[8].toUpperCase() === 'Z' ? 0 :
    (match[9] === '+' ? 1 : -1) * (Number(match[10]) * 60 + Number(match[11]));
  return { seconds: date.getTime() / 1000 - offset * 60, fraction: match[7] ?? '' };
}

export function isValidAttemptCompletedAt(value) {
  return parseInstant(value) !== null;
}

// Ascending chronological order. Equal instants remain equal even if their
// offsets or fractional trailing zeros differ. The caller can reverse it.
export function compareAttemptCompletedAt(left, right) {
  const a = parseInstant(left);
  const b = parseInstant(right);
  if (a === null || b === null) throw new TypeError('Invalid attempt completion timestamp');
  if (a.seconds !== b.seconds) return a.seconds < b.seconds ? -1 : 1;
  const width = Math.max(a.fraction.length, b.fraction.length);
  const af = a.fraction.padEnd(width, '0');
  const bf = b.fraction.padEnd(width, '0');
  return af === bf ? 0 : af < bf ? -1 : 1;
}
