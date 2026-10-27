// New-generation-only guard. Android's legacy scalar scorer treats a final
// exclamation mark as optional punctuation, although 5! can mean factorial
// (120), not 5. Reject these ambiguous scalar strings before accepting a
// new public option/private key or the blind verifier's numeric conclusion.
// Do not change historical stored answers or the shared Android parity helper.
const SCALAR_WITH_BANG = /^\s*[+-]?[0-9]+(?:[.,][0-9]+)?\s*(?:[\p{L}]+(?:\u00b2|\u00b3)?|%)?\s*!\s*$/u;

export function hasAmbiguousScalarBang(value) {
  return typeof value === 'string' && SCALAR_WITH_BANG.test(value);
}
