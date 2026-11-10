// Shared checker for tests: every simple equation "a op b = c" in a generated explanation must be true.
const OPS = {'+': (a, b) => a + b, '-': (a, b) => a - b, '−': (a, b) => a - b, '×': (a, b) => a * b,
  '·': (a, b) => a * b, '*': (a, b) => a * b, ':': (a, b) => a / b, '/': (a, b) => a / b};
const EQ = /(?<![\d.,])(-?\d+(?:[.,]\d+)?)\s*([+\-−×·*:/])\s*(\d+(?:[.,]\d+)?)\s*=\s*(-?\d+(?:[.,]\d+)?)(?![\d×·*:/+\-])/g;
export function contradictions(text) {
  const found = [];
  for (const sentence of String(text ?? '').split(/(?<=[.;])\s+/)) {
    if (/razy/.test(sentence)) continue; // prose such as "dwa razy 5 + 4 = 14"
    for (const m of sentence.matchAll(EQ)) {
      const before = sentence.slice(Math.max(0, m.index - 3), m.index);
      const after = sentence.slice(m.index + m[0].length);
      if (/[+\-−×·*:/(]\s*$/.test(before) || /^\s*[+\-−×·*:/]/.test(after)) continue; // part of a longer chain
      const [a, b, r] = [m[1], m[3], m[4]].map(x => Number(x.replace(',', '.')));
      if (Math.abs(OPS[m[2]](a, b) - r) > 1e-9) found.push(m[0]);
    }
  }
  return found;
}
