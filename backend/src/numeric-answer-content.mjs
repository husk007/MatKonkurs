// For newly generated numeric questions, pure words are not numerical evidence.
// The legacy Android-compatible scorer deliberately compares matching text;
// do not weaken historical scoring or infer actual mathematical correctness.
const EXACT_CONSTANT = /^[+\-\u2212]?\s*(?:\u03c0|e|\u221e)$/u;

export function hasNumericAnswerContent(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  const answer = value.trim();
  return answer.length > 0 && (/[0-9]/u.test(answer) || EXACT_CONSTANT.test(answer));
}
