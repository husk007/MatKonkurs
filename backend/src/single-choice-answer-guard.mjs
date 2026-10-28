import {equivalentClientNumericAnswers} from './numeric-answer-equivalence.mjs';
import {hasAmbiguousScalarBang} from './factorial-scalar-guard.mjs';
import {mismatchedScalarUnitPresence} from './scalar-unit-presence.mjs';
import {hasNumericAnswerContent} from './numeric-answer-content.mjs';
import {isPercentScalar, mismatchedPercentScalar} from './percentage-scalar-guard.mjs';
import {androidSingleChoiceLetter} from '../../shared/option-letter-alias.mjs';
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
  // Android's legacy scalar parser treats 5! as 5 (and 5cm! as 5cm).
  // Never publish a NEW answer/options set with that mathematical ambiguity.
  if (options.some(option => hasAmbiguousScalarBang(option?.text)) ||
      hasAmbiguousScalarBang(correctAnswer)) return false;
  // Existing Android equivalentScalar can score visually different answers
  // as identical (e.g. 5, 5 cm, 5.0 or 5 zł / 5 PLN). Reject ambiguous
  // alternatives before publishing a NEW single-choice paper.
  for (let i = 0; i < options.length; i++) {
    for (let j = i + 1; j < options.length; j++) {
      if (equivalentClientNumericAnswers(options[i].text, options[j].text)) return false;
    }
  }
  const answerId = androidSingleChoiceLetter(correctAnswer) ?? optionId(correctAnswer);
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
    // Apply the same numeric/unit equivalence as the independent verifier.
    // It must still identify exactly one option: a unitless key can otherwise
    // alias two choices carrying different explicit units.
    if (id === answerId || (studentVisibleTextSignature(option.text) === answerText &&
        scorerText(option.text) === scorerText(correctAnswer)) ||
        (!mismatchedPercentScalar(option.text, correctAnswer) &&
         !mismatchedScalarUnitPresence(option.text, correctAnswer) &&
         equivalentClientNumericAnswers(option.text, correctAnswer))) {
      matches++;
      if (matches > 1) return false;
    }
  }
  return matches === 1;
}

// A generated private key must be readable by the existing Android scoring
// protocol. Enforce only on NEW server-generated papers, not persisted keys.
export function hasValidStructuredAnswer(formatId, options, statements, correctAnswer, scoringModel) {
  if (formatId === 'single_choice')
    return hasUnambiguousSingleChoiceAnswer(formatId, options, correctAnswer);
  if (formatId === 'multiple_choice') {
    if (!Array.isArray(options) || options.length < 2 || typeof correctAnswer !== 'string')
      return false;
    // Android's multi-select scorer interprets single ASCII letter IDs.
    // Current Android scoring recognizes only A-E option letters.
    const ids = options.map(option => option?.id);
    if (ids.some(id => typeof id !== 'string' || !/^[A-Ea-e]$/.test(id))) return false;
    const allowed = new Set(ids.map(id => id.toUpperCase()));
    if (allowed.size !== ids.length) return false;
    const answer = correctAnswer.trim();
    if (answer.toUpperCase() === 'NONE')
      return scoringModel === 'olimpus' && allowed.size === 4 &&
        ['A', 'B', 'C', 'D'].every(id => allowed.has(id));
    if (!/^[A-Ea-e](?:\s*,\s*[A-Ea-e])*$/.test(answer)) return false;
    const chosen = answer.split(',').map(id => id.trim().toUpperCase());
    return new Set(chosen).size === chosen.length && chosen.every(id => allowed.has(id));
  }
  if (formatId === 'true_false_statements') {
    // Current OMJ-compatible client scores exactly a/b/c with T/N judgements.
    if (!Array.isArray(statements) || statements.length !== 3 ||
        typeof correctAnswer !== 'string') return false;
    const ids = statements.map(statement => statement?.id);
    if (new Set(ids).size !== 3 || !['a', 'b', 'c'].every(id => ids.includes(id)))
      return false;
    const tokens = correctAnswer.split(',').map(token => token.trim());
    if (tokens.length !== 3) return false;
    const seen = new Set();
    for (const token of tokens) {
      const match = /^([abc])\s*:\s*([TN])$/i.exec(token);
      if (!match) return false;
      const id = match[1].toLowerCase();
      if (seen.has(id)) return false;
      seen.add(id);
    }
    return seen.size === 3;
  }
  if (formatId === 'numeric')
    return hasNumericAnswerContent(correctAnswer) && !hasAmbiguousScalarBang(correctAnswer) &&
      !isPercentScalar(correctAnswer);
  return true;
}
