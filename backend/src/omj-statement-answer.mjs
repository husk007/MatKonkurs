// New-generation independent verification may use the same unambiguous
// Polish/Boolean aliases that the Android OMJ scorer understands. The stored
// private answer still has its strict canonical a:T,b:N,c:T representation.
const TRUE_VALUES = new Set(['T', 'P', '1', 'TRUE', 'TAK']);
const FALSE_VALUES = new Set(['N', 'F', '0', 'FALSE', 'NIE']);
// Match one complete labelled decision at a time. A blind verifier may
// separate decisions with spaces (Android accepts this), commas or semicolons.
// Never infer missing IDs or interpret concatenated/partial answers.
const TOKEN = /^\s*([abc])\s*[:=]\s*(TRUE|FALSE|TAK|NIE|[TP1NF0])/i;
const SEPARATOR = /^(?:\s*[,;]\s*|\s+)/u;

export function canonicalOmjStatementAnswer(statements, answer) {
  if (!Array.isArray(statements) || statements.length !== 3 ||
      typeof answer !== 'string' || answer.length > 128) return null;
  const ids = statements.map(statement => statement?.id);
  if (new Set(ids).size !== 3 || !['a', 'b', 'c'].every(id => ids.includes(id))) return null;
  const decisions = new Map();
  let cursor = 0;
  for (let index = 0; index < 3; index++) {
    const match = TOKEN.exec(answer.slice(cursor));
    if (!match) return null;
    const id = match[1].toLowerCase(), value = match[2].toUpperCase();
    if (decisions.has(id)) return null;
    if (TRUE_VALUES.has(value)) decisions.set(id, 'T');
    else if (FALSE_VALUES.has(value)) decisions.set(id, 'N');
    else return null;
    cursor += match[0].length;
    if (index < 2) {
      const separator = SEPARATOR.exec(answer.slice(cursor));
      if (!separator) return null;
      cursor += separator[0].length;
    }
  }
  return decisions.size === 3 && answer.slice(cursor).trim() === ''
    ? ['a', 'b', 'c'].map(id => decisions.get(id)).join(',') : null;
}
