import path from 'node:path';

const CONTEST_ALIASES = [
  { id: 'alfik', re: /(^|[\\/\s._-])alfik([\\/\s._-]|$)|\bAM[-_ ]?20\d{2}[-_ ]?\d\b/i },
  { id: 'kangur', re: /(^|[\\/\s._-])kangur([\\/\s._-]|$)|\b[zmbk]_20\d{2}\b/i },
  { id: 'leon', re: /(^|[\\/\s._-])leon([\\/\s._-]|$)|MATEMATYKA\s*Klasa\s*\d/i },
  { id: 'puchacz', re: /puchacz|mathriders|\bppkl\d/i },
  { id: 'omj', re: /(^|[\\/\s._-])omj([\\/\s._-]|$)|olimpiad[ay]\s+matematyczn[ae]\s+junior|\betap[_ -]?demo\b/i },
  { id: 'olimpus', re: /olimpus/i }
];

const KANGUR_LEVELS = {
  z: { level: 'zaczek', grade: 2 },
  m: { level: 'maluch', grade: null },
  b: { level: 'beniamin', grade: null },
  k: { level: 'kadet', grade: null }
};

function normalizeText(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\\/g, '/')
    .toLowerCase();
}

function firstMatch(text, expressions) {
  for (const re of expressions) {
    const match = text.match(re);
    if (match) return match;
  }
  return null;
}

function detectContest(text) {
  const hits = CONTEST_ALIASES.filter(({ re }) => re.test(text)).map(({ id }) => id);
  return hits.length === 1 ? hits[0] : null;
}

function detectEdition(text) {
  const season = firstMatch(text, [/(20\d{2})\s*[-_/]\s*(20\d{2})/]);
  if (season) {
    return {
      season: `${season[1]}-${season[2]}`,
      year: Number(season[2])
    };
  }

  const year = firstMatch(text, [/(?:^|[^0-9])(20\d{2})(?:[^0-9]|$)/]);
  if (year) return { season: null, year: Number(year[1]) };
  return { season: null, year: null };
}

function detectGrade(text, contestId) {
  const direct = firstMatch(text, [
    /(?:klasa|kl|grade)[\s._-]*([1-8])(?:\D|$)/,
    /\bppkl([1-3])\b/,
    /\bam[-_ ]?20\d{2}[-_ ]?([1-8])(?:\D|$)/
  ]);
  if (direct) return Number(direct[1]);

  if (contestId === 'alfik') {
    const alfikSuffix = text.match(/\bam[-_ ]?20\d{2}[-_ ]?([1-8])(?:\D|$)/);
    if (alfikSuffix) return Number(alfikSuffix[1]);
  }

  return null;
}

function detectLevel(text, contestId) {
  if (contestId === 'kangur') {
    const named = [
      ['zaczek', /zaczek|żaczek/i],
      ['maluch', /maluch/i],
      ['beniamin', /beniamin/i],
      ['kadet', /kadet/i]
    ].find(([, re]) => re.test(text));
    if (named) return named[0];
    const short = text.match(/(?:^|[/\s._-])([zmbk])_20\d{2}(?:\D|$)/i);
    if (short) return KANGUR_LEVELS[short[1].toLowerCase()].level;
  }

  if (contestId === 'omj') return 'junior';
  return null;
}

function detectStage(text, contestId) {
  if (contestId === 'puchacz') {
    const match = firstMatch(text, [/_e([123])(?:\D|$)/, /etap[\s._-]*([123])(?:\D|$)/]);
    return match ? `stage-${match[1]}` : null;
  }

  if (contestId === 'omj') {
    const arabic = firstMatch(text, [/(?:^|[/\s._-])([123])\s*etap(?:\D|$)/, /etap[\s._-]*([123])(?:\D|$)/, /stopien[\s._-]*([123])(?:\D|$)/]);
    if (arabic) return `stage-${arabic[1]}`;
    const roman = firstMatch(text, [/(?:^|[/\s._-])(i{1,3})[\s._-]*stopien(?:\D|$)/]);
    if (roman) return `stage-${roman[1].length}`;
    if (/1etap_demo|etap_demo/.test(text)) return 'stage-1';
  }
  return null;
}

function detectDocumentType(text, contestId) {
  if (/odpowied|answer[ _-]?key|klucz/.test(text)) return 'answer_key';
  if (/rozwiaz|solution/.test(text)) return 'solution';
  if (/statyst|wyniki/.test(text)) return 'statistics';
  if (/instruk|regulamin/.test(text)) return 'instructions';
  if (/plakat|poster/.test(text)) return 'poster';

  const basename = path.posix.basename(text);
  const knownExamPatterns = {
    alfik: /\bam[-_ ]?20\d{2}[-_ ]?[1-8].*\.pdf$/,
    kangur: /\b[zmbk]_20\d{2}.*\.pdf$/,
    leon: /matematyka.*klasa\s*[1-8].*\.pdf$/,
    puchacz: /\bppkl[1-3].*_e[123]_.*\.pdf$/,
    omj: /1etap_demo\.pdf$|test.*\.pdf$|zadani.*\.pdf$/
  };
  if (contestId && knownExamPatterns[contestId]?.test(basename)) return 'test';
  return null;
}

function inferKangurGrade(text, contestId, level, grade) {
  if (contestId !== 'kangur' || grade !== null) return grade;
  if (level === 'zaczek') return 2;
  return null;
}

export function recognizeSourcePath(relativePath) {
  const normalized = normalizeText(relativePath);
  const contestId = detectContest(normalized);
  const { season, year } = detectEdition(normalized);
  const level = detectLevel(normalized, contestId);
  const grade = inferKangurGrade(normalized, contestId, level, detectGrade(normalized, contestId));
  const stage = detectStage(normalized, contestId);
  const documentType = detectDocumentType(normalized, contestId);

  const missing = [];
  if (!contestId) missing.push('contestId');
  if (!documentType) missing.push('documentType');
  if (!season && !year) missing.push('season/year');
  if (!grade && !level) missing.push('grade/level');

  const recognized = contestId !== null && documentType !== null;

  return {
    recognized,
    contestId,
    season,
    year,
    grade,
    level,
    stage,
    documentType,
    recognition: {
      confidence: recognized ? 'pattern' : 'unknown',
      missing
    }
  };
}
