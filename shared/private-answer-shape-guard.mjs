import {equivalentClientNumericAnswers} from './numeric-answer-equivalence.mjs';
import {androidSingleChoiceLetter} from './option-letter-alias.mjs';
// Only NEW private answer keys are checked at this boundary. The serialized
// PrivateAnswerKey v1 format and historical saved attempts are unchanged.
// Match the Android/WWW scorer, not an NFKC approximation of visible text.
const clientText = value => value.trim().toLowerCase().replace(/\s+/gu, ' ');
const choiceId = value => value.trim().toUpperCase();

export function hasScorerCompatiblePrivateAnswer(question, correctAnswer, scoringModel) {
  if (!question || typeof correctAnswer !== 'string' || !correctAnswer.trim()) return false;
  if (question.formatId === 'single_choice') {
    if (!Array.isArray(question.options) || question.options.length < 2) return false;
    const id = androidSingleChoiceLetter(correctAnswer) ?? choiceId(correctAnswer), visible = clientText(correctAnswer);
    // A standalone shared contract check must reject options that Android
    // scores as equivalent, even when a writer supplied a literal option ID.
    for (let i = 0; i < question.options.length; i++) {
      if (typeof question.options[i]?.id !== 'string' ||
          typeof question.options[i]?.text !== 'string') return false;
      for (let j = i + 1; j < question.options.length; j++) {
        if (typeof question.options[j]?.id !== 'string' ||
            typeof question.options[j]?.text !== 'string' ||
            equivalentClientNumericAnswers(question.options[i].text, question.options[j].text)) return false;
      }
    }
    let matches = 0;
    for (const option of question.options) {
      if (choiceId(option.id) === id || clientText(option.text) === visible ||
          equivalentClientNumericAnswers(option.text, correctAnswer)) matches++;
    }
    return matches === 1;
  }
  if (question.formatId === 'multiple_choice') {
    const options = question.options;
    if (!Array.isArray(options) || options.length < 2) return false;
    const ids = options.map(x => x?.id);
    if (ids.some(id => typeof id !== 'string' || !/^[A-Ea-e]$/.test(id))) return false;
    const allowed = new Set(ids.map(choiceId));
    if (allowed.size !== ids.length) return false;
    const selected = correctAnswer.trim();
    if (selected.toUpperCase() === 'NONE') return scoringModel === 'olimpus' &&
      allowed.size === 4 && ['A', 'B', 'C', 'D'].every(id => allowed.has(id));
    if (!/^[A-Ea-e](?:\s*,\s*[A-Ea-e])*$/.test(selected)) return false;
    const chosen = selected.split(',').map(s => choiceId(s));
    return new Set(chosen).size === chosen.length && chosen.every(id => allowed.has(id));
  }
  if (question.formatId === 'true_false_statements') {
    const statements = question.statements;
    if (!Array.isArray(statements) || statements.length !== 3 ||
        new Set(statements.map(x => x?.id)).size !== 3 ||
        !['a', 'b', 'c'].every(id => statements.some(x => x?.id === id))) return false;
    const tokens = correctAnswer.split(',');
    if (tokens.length !== 3) return false;
    const decisions = new Set();
    for (const token of tokens) {
      const match = /^\s*([abc])\s*:\s*([TN])\s*$/i.exec(token);
      if (!match || decisions.has(match[1].toLowerCase())) return false;
      decisions.add(match[1].toLowerCase());
    }
    return decisions.size === 3;
  }
  // Numeric, short text and open reasoning are verified independently by AI.
  // Structural shape validation alone must not pretend to prove their math.
  return true;
}
