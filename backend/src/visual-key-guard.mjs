// Generation-time guard for model-supplied, student-visible visual metadata.
// Protocol field names are ASCII; Polish and other Unicode belong in VALUES.
// Restricting keys prevents homoglyphs that visually impersonate private
// answer/solution fields while bypassing the canonical field denylist.
export function hasAsciiVisualKeys(visual) {
  if (visual === null) return true;
  if (!visual || typeof visual !== 'object' || Array.isArray(visual)) return false;
  const seen = new WeakSet();
  let nodes = 0;
  function visit(value, depth) {
    if (++nodes > 512 || depth > 18) return false;
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) return true;
    if (!value || typeof value !== 'object' || seen.has(value)) return false;
    seen.add(value);
    if (Array.isArray(value)) return value.length <= 100 &&
      value.every(item => visit(item, depth + 1));
    const entries = Object.entries(value);
    return entries.length <= 100 && entries.every(([key, child]) =>
      /^[\x20-\x7e]+$/.test(key) && visit(child, depth + 1));
  }
  return visit(visual, 0);
}
