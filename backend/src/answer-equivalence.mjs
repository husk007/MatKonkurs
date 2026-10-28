import {equivalentClientNumericAnswers} from './numeric-answer-equivalence.mjs';
import {hasAmbiguousScalarBang} from './factorial-scalar-guard.mjs';
import {mismatchedScalarUnitPresence} from './scalar-unit-presence.mjs';
import {hasNumericAnswerContent} from './numeric-answer-content.mjs';
import {isPercentScalar, mismatchedPercentScalar} from './percentage-scalar-guard.mjs';
import {androidSingleChoiceLetter} from '../../shared/option-letter-alias.mjs';
import {canonicalOmjStatementAnswer} from './omj-statement-answer.mjs';
// Independent verification compares what an existing client would score,
// not the presentation order of a set or the writer's choice of ID vs text.
// Never expose a private answer key to the verifier to obtain equivalence.
// Descriptive math is not NFKC-safe: x² and x2 (or m² and m2) differ.
// Preserve glyphs; case and surrounding/duplicate whitespace are only
// conservative presentation tolerance, not mathematical equivalence.
const normalized = value => value.trim().toLowerCase().replace(/\s+/gu, ' ');
const scorerText = value => value.trim().toLowerCase().replace(/\s+/gu, ' ');
const optionId = value => value.trim().toUpperCase();

function selectedOption(options, answer) {
  if (!Array.isArray(options) || typeof answer !== 'string' || !answer.trim()) return null;
  const id = androidSingleChoiceLetter(answer) ?? optionId(answer), text = scorerText(answer);
  const matches = [];
  for (const option of options) {
    if (typeof option?.id !== 'string' || typeof option?.text !== 'string') return null;
    // A blind verifier may spell a displayed numeric option differently than
    // the writer (e.g. 5 cm / 5cm or 5 zł / 5 PLN). Match only what the
    // existing Android scalar scorer accepts, and require one unique option.
    // This also fails closed for old papers with score-equivalent choices.
    if (optionId(option.id) === id || scorerText(option.text) === text ||
        (!mismatchedPercentScalar(option.text, answer) &&
         !mismatchedScalarUnitPresence(option.text, answer) &&
         equivalentClientNumericAnswers(option.text, answer)))
      matches.push(optionId(option.id));
  }
  return matches.length === 1 ? matches[0] : null;
}

function selectedIds(options, answer, scoringModel) {
  if (!Array.isArray(options) || options.length < 2 || typeof answer !== 'string') return null;
  const ids = options.map(option => option?.id);
  if (ids.some(id => typeof id !== 'string' || !/^[A-Ea-e]$/.test(id))) return null;
  const allowed = new Set(ids.map(id => id.toUpperCase()));
  if (allowed.size !== ids.length) return null;
  const candidate = answer.trim();
  if (candidate.toUpperCase() === 'NONE') {
    return scoringModel === 'olimpus' && allowed.size === 4 &&
      ['A', 'B', 'C', 'D'].every(id => allowed.has(id)) ? 'NONE' : null;
  }
  if (!/^[A-Ea-e](?:\s*,\s*[A-Ea-e])*$/.test(candidate)) return null;
  const selected = candidate.split(',').map(id => id.trim().toUpperCase());
  if (new Set(selected).size !== selected.length || selected.some(id => !allowed.has(id)))
    return null;
  return selected.sort().join(',');
}

export function independentAnswersAgree(question, privateAnswer, verifiedAnswer, scoringModel) {
  if (!question || typeof privateAnswer !== 'string' || typeof verifiedAnswer !== 'string' ||
      !privateAnswer.trim() || !verifiedAnswer.trim()) return false;
  // The Android scalar scorer accepts a trailing ! as punctuation even
  // though 5! means factorial. A blind verifier must never validate a NEW
  // numeric/choice paper on that false equivalence.
  if (question.formatId === 'numeric' || question.formatId === 'single_choice') {
    if (hasAmbiguousScalarBang(privateAnswer) || hasAmbiguousScalarBang(verifiedAnswer))
      return false;
    if (question.formatId === 'single_choice' && Array.isArray(question.options) &&
        question.options.some(option => hasAmbiguousScalarBang(option?.text))) return false;
  }
  let left, right;
  switch (question.formatId) {
    case 'single_choice':
      left = selectedOption(question.options, privateAnswer);
      right = selectedOption(question.options, verifiedAnswer);
      break;
    case 'multiple_choice':
      left = selectedIds(question.options, privateAnswer, scoringModel);
      right = selectedIds(question.options, verifiedAnswer, scoringModel);
      break;
    case 'true_false_statements':
      left = canonicalOmjStatementAnswer(question.statements, privateAnswer);
      right = canonicalOmjStatementAnswer(question.statements, verifiedAnswer);
      break;
    case 'numeric':
      // Legacy Android considers 5% equal to 5; independent math verification must not.
      // Percentage-valued numeric keys are refused during new-paper generation.
      return hasNumericAnswerContent(privateAnswer) && hasNumericAnswerContent(verifiedAnswer) &&
        !isPercentScalar(privateAnswer) && !isPercentScalar(verifiedAnswer) &&
        !mismatchedScalarUnitPresence(privateAnswer, verifiedAnswer) &&
        equivalentClientNumericAnswers(privateAnswer, verifiedAnswer);
    case 'short_text':
    case 'open_reasoning':
      return normalized(privateAnswer) === normalized(verifiedAnswer);
    default:
      // Unknown/missing format must not pass independent verification.
      return false;
  }
  return left !== null && left === right;
}
