// A generated multiple-choice paper must not contain visually identical
// alternatives. Keep this as a generation-time quality guard, not a v1
// persisted-contract migration for historical public tests.
// Default-ignorable Unicode characters can hide duplicate choices (e.g. 5 vs
// 5 followed by a zero-width space). Ignore them only for comparison; never
// mutate the published answer text or a historical persisted PublicTest.
const canonical = text => text.normalize('NFKC')
  .replace(/\p{Default_Ignorable_Code_Point}/gu, '')
  .trim().toLowerCase().replace(/\s+/gu, ' ');

export function hasDistinctChoiceTexts(options) {
  if (!Array.isArray(options)) return false;
  const seen = new Set();
  for (const option of options) {
    if (typeof option?.text !== 'string' || !option.text.trim()) return false;
    const signature = canonical(option.text);
    if (!signature || seen.has(signature)) return false;
    seen.add(signature);
  }
  return true;
}
