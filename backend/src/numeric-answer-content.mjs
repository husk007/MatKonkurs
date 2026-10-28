// For newly generated numeric questions, pure words are not numerical evidence.
// The legacy Android-compatible scorer deliberately compares matching text;
// do not weaken historical scoring or infer actual mathematical correctness.
// New numeric answers must be scoreable by clients, not merely render as numbers.
// Preserve TAB/LF/CR in multiline quantities; reject invisible format and control marks.
const HIDDEN_NUMERIC_MARK = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]|\p{Default_Ignorable_Code_Point}/u;
// Reject markup, code-like delimiters, and pictographs masquerading as a
// numeric answer. Common mathematical punctuation, units and ° remain valid.
// This is a lexical quality gate, not HTML escaping or a math expression parser.
const NONMATH_ANSWER_MARKS = /[<>{}@#\x22\x27\x60\x5c]|\p{Extended_Pictographic}/u;
const EXACT_CONSTANT = /^[+\-\u2212]?\s*(?:\u03c0|e|\u221e)$/u;
// A numeral embedded in prose (e.g. "owoc5") is not a numeric answer.
// This is still only a lexical preflight, not an expression parser.
const NUMERIC_PREFIX = /^[+\-\u2212]?\s*(?:[0-9]|\u221a\s*(?:[0-9]|\u03c0)|[([]\s*[+\-\u2212]?\s*(?:[0-9]|\u03c0|e)|(?:\u03c0|e)\s*[\/^*+\-]\s*[0-9])/u;
// Do not treat an unfinished operation as a validated numeric answer.
const TRAILING_OPERATOR = /[+\-\u2212*/^=:\u00d7\u00f7\u00b7]\s*$/u;
// Reject an operator followed by an incompatible second operator, or a
// multi-letter prose token pretending to be an arithmetic operand. Preserve
// unary +/- signs and function calls such as sin(1); this is not a parser.
const INVALID_INTERIOR_OPERATOR = /[+\-\u2212*/^=:\u00d7\u00f7\u00b7]\s*[*/^=:\u00d7\u00f7\u00b7]/u;
const PROSE_AFTER_OPERATOR = /[+\-\u2212*/^=:\u00d7\u00f7\u00b7]\s*[\p{L}]{2,}[\p{N}]*(?![\p{L}\p{N}_])(?!\s*\()/u;
const VARIABLE_ASSIGNMENT = /^[A-Za-z]\s*=\s*[+\-\u2212]?\s*(?:[0-9]|\u221a\s*(?:[0-9]|\u03c0)|\u03c0|e|\u221e)/u;

// Accept a *small* set of common symbolic numeric answers without treating
// arbitrary model prose or unfinished expressions as mathematical evidence.
// Deliberately anchored: √(2)secret and π+owoc must never pass.
const SIMPLE_RADICAL = /^(?:[A-Za-z]\s*=\s*)?[+\-\u2212]?\s*\u221a\s*(?:\(\s*(?:[0-9]+(?:[.,][0-9]+)?|\u03c0|e)\s*\)|\u03c0|e)$/u;
const SYMBOLIC_EXPRESSION = /^(?:[A-Za-z]\s*=\s*)?[+\-\u2212]?\s*(?:\u03c0|e)(?:\s*[+*/^:\-\u2212]\s*(?:\u03c0|e))*$/u;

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
  if (typeof value !== 'string' || value.length > 2048 ||
      (HIDDEN_NUMERIC_MARK.test(value) || NONMATH_ANSWER_MARKS.test(value))) return false;
  const answer = value.trim();
  return answer.length > 0 && !TRAILING_OPERATOR.test(answer) &&
    !INVALID_INTERIOR_OPERATOR.test(answer) && !PROSE_AFTER_OPERATOR.test(answer) &&
    hasBalancedDelimiters(answer) && (EXACT_CONSTANT.test(answer) ||
    SIMPLE_RADICAL.test(answer) || SYMBOLIC_EXPRESSION.test(answer) ||
    (/[0-9]/u.test(answer) && (NUMERIC_PREFIX.test(answer) || VARIABLE_ASSIGNMENT.test(answer))));
}
