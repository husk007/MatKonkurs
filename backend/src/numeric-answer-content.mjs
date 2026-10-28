// For newly generated numeric questions, pure words are not numerical evidence.
// The legacy Android-compatible scorer deliberately compares matching text;
// do not weaken historical scoring or infer actual mathematical correctness.
const EXACT_CONSTANT = /^[+\-\u2212]?\s*(?:\u03c0|e|\u221e)$/u;
// A numeral embedded in prose (e.g. "owoc5") is not a numeric answer.
// This is still only a lexical preflight, not an expression parser.
const NUMERIC_PREFIX = /^[+\-\u2212]?\s*(?:[0-9]|\u221a\s*(?:[0-9]|\u03c0)|[([]\s*[+\-\u2212]?\s*(?:[0-9]|\u03c0|e)|(?:\u03c0|e)\s*[\/^*+\-]\s*[0-9])/u;
// Do not treat an unfinished operation as a validated numeric answer.
const TRAILING_OPERATOR = /[+\-\u2212*/^=:\u00d7\u00f7\u00b7]\s*$/u;
const VARIABLE_ASSIGNMENT = /^[A-Za-z]\s*=\s*[+\-\u2212]?\s*(?:[0-9]|\u221a\s*(?:[0-9]|\u03c0)|\u03c0|e|\u221e)/u;

// A prefix match is not sufficient when a numeric expression contains
// unmatched parentheses or brackets (e.g. an unfinished coordinate).
// Keep the check lexical and bounded; do not evaluate expressions.
function hasBalancedDelimiters(answer) {
  const stack = [];
  for (const char of answer) {
    if (char === '(' || char === '[') stack.push(char);
    else if (char === ')' || char === ']') {
      const expected = char === ')' ? '(' : '[';
      if (stack.pop() !== expected) return false;
    }
  }
  return stack.length === 0;
}

export function hasNumericAnswerContent(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  const answer = value.trim();
  return answer.length > 0 && !TRAILING_OPERATOR.test(answer) && hasBalancedDelimiters(answer) && (EXACT_CONSTANT.test(answer) ||
    (/[0-9]/u.test(answer) && (NUMERIC_PREFIX.test(answer) || VARIABLE_ASSIGNMENT.test(answer))));
}
