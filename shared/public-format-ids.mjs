// The shared PublicTest boundary must enforce the same ID semantics as the
// Android/WWW scorer, even when a producer bypasses the Gemini writer.
// Do not mutate stored or client-visible IDs; reject incompatible new papers.
const MULTI_ID = /^[A-Ea-e]$/;

export function hasScorerCompatiblePublicIds(formatId, options, statements) {
  if (formatId === 'multiple_choice') {
    if (!Array.isArray(options) || options.length < 2 || options.length > 5) return false;
    const ids = new Set();
    for (const option of options) {
      const id = option?.id;
      if (typeof id !== 'string' || !MULTI_ID.test(id)) return false;
      const canonical = id.toUpperCase();
      if (ids.has(canonical)) return false;
      ids.add(canonical);
    }
    return true;
  }
  if (formatId === 'true_false_statements') {
    if (!Array.isArray(statements) || statements.length !== 3) return false;
    const ids = statements.map(statement => statement?.id);
    return new Set(ids).size === 3 && ['a', 'b', 'c'].every(id => ids.includes(id));
  }
  return true;
}
