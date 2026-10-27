// Mirror Android DeterministicScorer.extractOptionLetter for NEW single-choice
// keys and blind verification. Do not use this parser for multi-select IDs.
// A display-text match must still count separately: if it points to another
// choice, the caller rejects the ambiguous response.
const ANDROID_OPTION_LETTER = /^(?:odp(?:owiedź)?\.?\s*|opcja\s*)?\[?([A-E])(?:\]|\)|\.)?\s*$/iu;

export function androidSingleChoiceLetter(value) {
  if (typeof value !== 'string') return null;
  const match = ANDROID_OPTION_LETTER.exec(value.trim());
  return match === null ? null : match[1].toUpperCase();
}
