// Runtime check for text that reaches an active student's PublicTest.
// Preserve original UTF-8 text; normalization is only for comparison.
const NON_RENDERING_CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;
const DEFAULT_IGNORABLE = /\p{Default_Ignorable_Code_Point}/gu;
// Fullwidth ASCII is presentation-only; NFKC would also fold mathematical
// superscripts, subscripts and fractions (x²/x2, H₂O/H2O, ½/1/2).
// Keep the student-visible choice signature aligned with the backend guard.
const FULLWIDTH_ASCII = /[\uFF01-\uFF5E]/gu;

export function publicVisibleTextSignature(value) {
  return typeof value === 'string' ? value.normalize('NFC')
    .replace(FULLWIDTH_ASCII, glyph => String.fromCharCode(glyph.charCodeAt(0) - 0xFEE0))
    .replace(DEFAULT_IGNORABLE, '').trim().toLowerCase().replace(/\s+/gu, ' ') : '';
}

export function hasSafePublicText(value) {
  return typeof value === 'string' && publicVisibleTextSignature(value).length > 0 &&
    !NON_RENDERING_CONTROLS.test(value);
}

export function hasDistinctPublicChoices(values) {
  if (!Array.isArray(values)) return false;
  const ids = new Set(), texts = new Set();
  for (const option of values) {
    const id = option?.id, text = option?.text;
    if (typeof id !== 'string' || typeof text !== 'string' ||
        !hasSafePublicText(id) || !hasSafePublicText(text) ||
        /[\u0000-\u001f\u007f-\u009f]/u.test(id) ||
        /\p{Default_Ignorable_Code_Point}/u.test(id)) return false;
    const canonicalId = id.normalize('NFKC').trim().toUpperCase();
    const canonicalText = publicVisibleTextSignature(text);
    if (ids.has(canonicalId) || texts.has(canonicalText)) return false;
    ids.add(canonicalId);
    texts.add(canonicalText);
  }
  return true;
}
