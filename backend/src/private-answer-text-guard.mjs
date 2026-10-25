import {hasSafeStudentVisibleText} from './visible-choice-guard.mjs';

// Generation-time gate: private explanations become readable after a test is
// finished. Never publish them to an active client's PublicTest payload.
// Do not reinterpret or migrate historical PrivateAnswerKey v1 records.
export function hasReadablePrivateAnswer(answer) {
  if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return false;
  const reasons = answer.distractorReasons;
  return hasSafeStudentVisibleText(answer.correctAnswer) &&
    hasSafeStudentVisibleText(answer.solution) &&
    (answer.rubric === null || hasSafeStudentVisibleText(answer.rubric)) &&
    reasons !== null && typeof reasons === 'object' && !Array.isArray(reasons) &&
    Object.values(reasons).every(hasSafeStudentVisibleText);
}
