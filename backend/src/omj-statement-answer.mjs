// New-generation independent verification may use the same unambiguous
// Polish/Boolean aliases that the Android OMJ scorer understands. The stored
// private answer still has its strict canonical a:T,b:N,c:T representation.
const TRUE_VALUES = new Set(['T', 'P', '1', 'TRUE', 'TAK']);
const FALSE_VALUES = new Set(['N', 'F', '0', 'FALSE', 'NIE']);
const TOKEN = /^\s*([abc])\s*[:=]\s*(T|P|1|TRUE|TAK|N|F|0|FALSE|NIE)\s*$/i;

export function canonicalOmjStatementAnswer(statements, answer) {
  if (!Array.isArray(statements) || statements.length !== 3 ||
      typeof answer !== 'string' || answer.length > 128) return null;
  const ids = statements.map(statement => statement?.id);
  if (new Set(ids).size !== 3 || !['a', 'b', 'c'].every(id => ids.includes(id))) return null;
  const parts = answer.split(/[,;]/);
  if (parts.length !== 3) return null;
  const decisions = new Map();
  for (const part of parts) {
    const match = TOKEN.exec(part);
    if (!match) return null;
    const id = match[1].toLowerCase(), value = match[2].toUpperCase();
    if (decisions.has(id)) return null;
    if (TRUE_VALUES.has(value)) decisions.set(id, 'T');
    else if (FALSE_VALUES.has(value)) decisions.set(id, 'N');
    else return null;
  }
  return decisions.size === 3 ? ['a', 'b', 'c'].map(id => decisions.get(id)).join(',') : null;
}
