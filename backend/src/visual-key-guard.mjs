import {isForbiddenGeneratorField} from '../../shared/generator-protocol.mjs';
// Generation-time guard for model-supplied, student-visible visual metadata.
// Protocol field names are ASCII; Polish and other Unicode belong in VALUES.
// Restricting keys prevents homoglyphs that visually impersonate private
// answer/solution fields while bypassing the canonical field denylist.
// Reject private-field aliases and over-budget values before a visual can
// advance to the shared PublicTest validator. Shared validation remains the
// authoritative last boundary and independently repeats these constraints.
export function hasAsciiVisualKeys(visual) {
  if (visual === null) return true;
  if (!visual || typeof visual !== 'object' || Array.isArray(visual)) return false;
  const seen = new WeakSet();
  const budget = {nodes: 512, characters: 20000};
  function visit(value, depth) {
    if (depth > 18 || --budget.nodes < 0) return false;
    if (value === null || typeof value === 'boolean') return true;
    if (typeof value === 'number') return Number.isFinite(value);
    if (typeof value === 'string') {
      budget.characters -= value.length;
      return value.length <= 8192 && budget.characters >= 0;
    }
    if (!value || typeof value !== 'object' || seen.has(value)) return false;
    seen.add(value);
    if (Array.isArray(value)) return value.length <= 100 &&
      value.every(item => visit(item, depth + 1));
    const entries = Object.entries(value);
    if (entries.length > 100) return false;
    return entries.every(([key, child]) => {
      if (!/^[\x20-\x7e]+$/.test(key) || isForbiddenGeneratorField(key)) return false;
      budget.characters -= key.length;
      return budget.characters >= 0 && visit(child, depth + 1);
    });
  }
  return visit(visual, 0);
}
