import {equivalentClientNumericAnswers} from './numeric-answer-equivalence.mjs';
import {androidSingleChoiceLetter} from '../../shared/option-letter-alias.mjs';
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
        equivalentClientNumericAnswers(option.text, answer))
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

function statementDecisions(statements, answer) {
  if (!Array.isArray(statements) || statements.length !== 3 || typeof answer !== 'string') return null;
  const ids = statements.map(statement => statement?.id);
  if (new Set(ids).size !== 3 || !['a', 'b', 'c'].every(id => ids.includes(id))) return null;
  const parts = answer.split(',');
  if (parts.length !== 3) return null;
  const decisions = new Map();
  for (const part of parts) {
    const match = /^\s*([abc])\s*:\s*([TN])\s*$/i.exec(part);
    if (!match) return null;
    const id = match[1].toLowerCase();
    if (decisions.has(id)) return null;
    decisions.set(id, match[2].toUpperCase());
  }
  return decisions.size === 3 ? ['a', 'b', 'c'].map(id => decisions.get(id)).join(',') : null;
}

export function independentAnswersAgree(question, privateAnswer, verifiedAnswer, scoringModel) {
  if (!question || typeof privateAnswer !== 'string' || typeof verifiedAnswer !== 'string' ||
      !privateAnswer.trim() || !verifiedAnswer.trim()) return false;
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
      left = statementDecisions(question.statements, privateAnswer);
      right = statementDecisions(question.statements, verifiedAnswer);
      break;
    case 'numeric':
      return equivalentClientNumericAnswers(privateAnswer, verifiedAnswer);
    default:
      return normalized(privateAnswer) === normalized(verifiedAnswer);
  }
  return left !== null && left === right;
}
