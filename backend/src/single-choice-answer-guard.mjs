import { hasDistinctChoiceTexts, hasSafeStudentVisibleText, studentVisibleTextSignature } from './visible-choice-guard.mjs';

// Generation-time quality gate only. Do not reinterpret historical answer keys.
// A single-choice key must resolve to exactly one displayed option. The
// existing clients accept both an option ID and the text of an option.
const optionId = value => typeof value === 'string' ? value.trim().toUpperCase() : null;
const scorerText = value => value.trim().toLowerCase().replace(/\s+/gu, ' ');

export function hasUnambiguousSingleChoiceAnswer(formatId, options, correctAnswer) {
  if (formatId !== 'single_choice') return true;
  if (!Array.isArray(options) || options.length < 2 ||
      !hasDistinctChoiceTexts(options) || typeof correctAnswer !== 'string') return false;
  const answerId = optionId(correctAnswer);
  const answerText = studentVisibleTextSignature(correctAnswer);
  // The clients do not universally remove default-ignorables or apply NFKC
  // when scoring. A merely lookalike answer must not be accepted here.
  if (!answerId || !hasSafeStudentVisibleText(correctAnswer) ||
      /\p{Default_Ignorable_Code_Point}/u.test(correctAnswer)) return false;
  let matches = 0;
  for (const option of options) {
    if (typeof option?.id !== 'string' || typeof option?.text !== 'string') return false;
    const id = optionId(option.id);
    if (!id) return false;
    if (id === answerId || (studentVisibleTextSignature(option.text) === answerText &&
        scorerText(option.text) === scorerText(correctAnswer))) {
      matches++;
      if (matches > 1) return false;
    }
  }
  return matches === 1;
}
