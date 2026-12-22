// Owner requirement 2026-12: generate several different, non-repeating offline papers
// in one go (for a teacher/guardian to print a class set). The actual non-repeat
// guarantee for alfik/kangur/leon/omj/olimpus/logika/fenek lives in newSession's
// commitXxx step (history-based family rotation, see e.g. alfik-core.js:commitAlfik),
// not in createExam itself — so each paper here goes through the same newSession path
// a normal single "Rozpocznij trening" run would, exactly like
// offline-mass-generation.test.js proves for a long single-scope series.
// A throwaway in-memory store is used so bulk printing never touches (or is limited
// by) the student's own saved rotation history for that contest/grade.
import {createExam} from './questions.js';
import {newSession} from './session.js';

export const MIN_BULK_COUNT = 2;
export const MAX_BULK_COUNT = 30;

function memoryStorage() {
  const m = new Map();
  return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v))};
}

export function generateUniquePapers(config, count) {
  if (!config || typeof config !== 'object') throw new TypeError('Nieprawidłowa konfiguracja arkusza.');
  if (!Number.isInteger(count) || count < MIN_BULK_COUNT || count > MAX_BULK_COUNT)
    throw new Error(`Liczba arkuszy musi być liczbą całkowitą od ${MIN_BULK_COUNT} do ${MAX_BULK_COUNT}.`);
  const storage = memoryStorage(), base = Date.now(), scope = 'bulk-print';
  const exams = [];
  for (let i = 0; i < count; i++) {
    const exam = createExam({contestId: config.contestId, grade: config.grade, stage: config.stage,
      mode: config.mode, level: config.localLevel, seed: base + i * 7919});
    const session = newSession(exam, scope, base + i, storage);
    exams.push(session.exam);
  }
  return {exams};
}
