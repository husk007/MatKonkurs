// A generated multiple-choice paper must not contain visually identical
// alternatives. Keep this as a generation-time quality guard, not a v1
// persisted-contract migration for historical public tests.
// Default-ignorable Unicode characters can hide duplicate choices (e.g. 5 vs
// 5 followed by a zero-width space). Ignore them only for comparison; never
// mutate the published answer text or a historical persisted PublicTest.
// Non-rendering C0/C1/DEL controls and explicit bidi direction controls are
// not meaningful mathematical answer text. Unlike ordinary whitespace, they
// may make a choice appear different in JSON while rendering identically or
// misleadingly to a student. Keep TAB/LF/CR for legitimate multiline choices
// and keep the ZWJ/variation selectors needed by ordinary emoji sequences.
const forbiddenControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;
// Shared identity for answers and generated prompts, never a mutation of their text.
// Math symbols such as x², H₂O or ½ are not equivalent to x2, H2O
// or 1/2. NFC preserves that distinction; fold only fullwidth ASCII
// presentation aliases so ５ and 5 remain the same visible alternative.
const fullwidthAscii = /[\uFF01-\uFF5E]/gu;
export const studentVisibleTextSignature = text => text.normalize('NFC')
  .replace(fullwidthAscii, glyph => String.fromCharCode(glyph.charCodeAt(0) - 0xFEE0))
  .replace(/\p{Default_Ignorable_Code_Point}/gu, '')
  .trim().toLowerCase().replace(/\s+/gu, ' ');

// Protect generated prompts, headings and instructions using the same
// non-rendering control policy already applied to answer choices.
// A value made solely of default-ignorable marks has no student-visible text.
export function hasSafeStudentVisibleText(text) {
  return typeof text === 'string' && studentVisibleTextSignature(text).length > 0 &&
    !forbiddenControls.test(text);
}

// Answer IDs must remain unambiguous after Unicode compatibility and case
// normalization. Reject invisible ID marks; never rewrite published option IDs.
export function hasDistinctChoiceIds(options) {
  if (!Array.isArray(options)) return false;
  const seen = new Set();
  for (const option of options) {
    const id = option?.id;
    if (!hasSafeStudentVisibleText(id) ||
        /[\u0000-\u001f\u007f-\u009f]/u.test(id) ||
        /\p{Default_Ignorable_Code_Point}/u.test(id)) return false;
    const canonical = id.normalize('NFKC').trim().toUpperCase();
    if (seen.has(canonical)) return false;
    seen.add(canonical);
  }
  return true;
}

export function hasDistinctChoiceTexts(options) {
  if (!Array.isArray(options)) return false;
  const seen = new Set();
  for (const option of options) {
    if (!hasSafeStudentVisibleText(option?.text)) return false;
    const signature = studentVisibleTextSignature(option.text);
    if (!signature || seen.has(signature)) return false;
    seen.add(signature);
  }
  return true;
}
