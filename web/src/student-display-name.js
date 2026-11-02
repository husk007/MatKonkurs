// A pupil alias is shown in selectors, exports and print views. Invisible
// formatting and control characters can make distinct pupils look identical.
// Preserve ordinary Unicode (including Polish accents and emoji sequences).
const UNSAFE_FORMATTING = /[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060\u2066-\u2069\ufeff]/u;

function invalid() {
  return new TypeError('Pseudonim musi mieć od 1 do 80 czytelnych znaków.');
}

export function validatedStudentDisplayName(value) {
  if (typeof value !== 'string' || UNSAFE_FORMATTING.test(value)) throw invalid();
  const name = value.trim();
  if (!name || name.length > 80) throw invalid();
  // Reject malformed UTF-16 without rejecting valid surrogate pairs (emoji).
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
  return name;
}
