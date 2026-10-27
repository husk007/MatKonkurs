// Keep the original backend import path for existing modules/tests.
// The shared contract and backend verification MUST use one implementation.
export {canonicalDecimalAnswer, equivalentPlainDecimals, equivalentClientNumericAnswers}
  from '../../shared/numeric-answer-equivalence.mjs';
