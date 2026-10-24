// A generated multiple-choice paper must not contain visually identical
// alternatives. Keep this as a generation-time quality guard, not a v1
// persisted-contract migration for historical public tests.
const canonical = text => text.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ');

export function hasDistinctChoiceTexts(options) {
  if (!Array.isArray(options)) return false;
  const seen = new Set();
  for (const option of options) {
    if (typeof option?.text !== 'string' || !option.text.trim()) return false;
    const signature = canonical(option.text);
    if (seen.has(signature)) return false;
    seen.add(signature);
  }
  return true;
}
