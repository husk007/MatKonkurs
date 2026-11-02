// A pupil alias is shown in selectors, exports and print views. Invisible
// formatting and control characters can make distinct pupils look identical.
// Preserve normal Unicode text and emoji including safe ZWJ/variation sequences.
const INVISIBLE = /[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Cc}\p{Zl}\p{Zp}]/u;
const PICTOGRAPHIC = /\p{Extended_Pictographic}/u;
const EMOJI_MODIFIER = /\p{Emoji_Modifier}/u;

function invalid() {
  return new TypeError('Pseudonim musi mieć od 1 do 80 czytelnych znaków.');
}

function validEmojiJoiner(chars, index) {
  let previous = index - 1;
  while (previous >= 0 &&
      (EMOJI_MODIFIER.test(chars[previous]) ||
       chars[previous] === '\ufe0e' || chars[previous] === '\ufe0f')) previous--;
  return previous >= 0 && PICTOGRAPHIC.test(chars[previous]) &&
    PICTOGRAPHIC.test(chars[index + 1] ?? '');
}

function validEmojiVariation(chars, index) {
  const previous = chars[index - 1];
  return previous !== undefined &&
    (PICTOGRAPHIC.test(previous) ||
      ('0123456789#*'.includes(previous) && chars[index + 1] === '\u20e3'));
}

export function validatedStudentDisplayName(value) {
  if (typeof value !== 'string') throw invalid();
  const rawName = value.trim();
  // Enforce the existing input-size limit before canonical composition.
  if (!rawName || rawName.length > 80) throw invalid();
  const name = rawName.normalize('NFC');
  // Reject unpaired UTF-16 surrogates, not legitimate non-BMP emoji.
  for (let i = 0; i < name.length; i++) {
    const unit = name.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      if (++i === name.length) throw invalid();
      const low = name.charCodeAt(i);
      if (low < 0xdc00 || low > 0xdfff) throw invalid();
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      throw invalid();
    }
  }
  // Unicode default-ignorable and formatting classes include soft hyphens,
  // bidi markers, invisible separators and tag characters missing from small
  // hand-maintained lists. Retain emoji ZWJ and presentation selectors only
  // where adjacent code points form a real emoji sequence.
  // Inspect the raw input so trim() cannot erase leading/trailing BOM markers.
  const chars = Array.from(value);
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    if (!INVISIBLE.test(char)) continue;
    if (char === '\u200d' && validEmojiJoiner(chars, i)) continue;
    if ((char === '\ufe0e' || char === '\ufe0f') && validEmojiVariation(chars, i)) continue;
    throw invalid();
  }
  return name;
}
