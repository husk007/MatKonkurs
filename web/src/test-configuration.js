// WP-14: derive a practice configuration from a versioned contest profile.
// This never treats a local training profile as a backend-approved Firestore profile.
const MODES = new Set(['short', 'ten', 'full']);
const FIELDS = new Set(['contestId', 'grade', 'stage', 'mode', 'difficulty']);
const DIFFICULTIES = new Set(['mixed', 1, 2, 3, 4, 5]);

export function resolveTestConfiguration(selection, profileFor, contests) {
  if (!selection || typeof selection !== 'object' || Array.isArray(selection) ||
      Object.keys(selection).some(key => !FIELDS.has(key)) ||
      typeof profileFor !== 'function' || !Array.isArray(contests)) {
    throw new TypeError('Nieprawidłowa konfiguracja testu.');
  }
  const {contestId, grade, stage, mode, difficulty} = selection;
  const contest = contests.find(c => c.id === contestId);
  if (!contest || !Array.isArray(contest.grades) ||
      !Number.isInteger(grade) || !contest.grades.includes(grade) ||
      typeof stage !== 'string' ||
      (contestId === 'puchacz' ? !['1', '2', '3'].includes(stage) : contestId === 'olimpus' ? !['1', 'zima'].includes(stage) : stage !== '1') ||
      !MODES.has(mode) || !DIFFICULTIES.has(difficulty) ||
      (contestId === 'puchacz' && difficulty !== 'mixed')) {
    throw new TypeError('Nieobsługiwany konkurs, klasa, etap, tryb lub trudność.');
  }
  // Re-resolve each time; do not trust stale form fields, Firestore cache,
  // caller-provided category, edition or profileVersion.
  const profile = profileFor(contestId, grade, stage);
  if (!profile || profile.contestId !== contestId || profile.grade !== grade ||
      !Number.isInteger(profile.count) || profile.count < 1 || profile.count > 500 ||
      typeof profile.profileVersion !== 'string' || !profile.profileVersion.trim() ||
      typeof profile.category !== 'string' || !profile.category.trim() ||
      typeof profile.stage !== 'string' || !profile.stage.trim() ||
      !(profile.editionId === null || typeof profile.editionId === 'string') ||
      typeof profile.scoring !== 'string' || !profile.scoring.trim()) {
    throw new TypeError('Niekompletny lub sprzeczny profil konkursu.');
  }
  const count = mode === 'full' ? profile.count : Math.min(mode === 'ten' ? 10 : 5, profile.count);
  return Object.freeze({
    contestId, grade, stage, mode, difficulty, count,
    // Advisory match only; not submitted as GeneratorRequest data.
    fullCount: profile.count, scoringModel: profile.scoring,
    // Only normalized, public settings are projected into a future GeneratorRequest.
    publicProfile: Object.freeze({contestId, grade, stage: profile.stage,
      editionId: profile.editionId, category: profile.category,
      profileVersion: profile.profileVersion}),
    // The existing offline engine uses 0 as its mixed-difficulty setting.
    localLevel: difficulty === 'mixed' ? 0 : difficulty
  });
}

export function practiceConfigurationForRequest(config) {
  if (!config || !Object.isFrozen(config) || !config.publicProfile) {
    throw new TypeError('Najpierw wybierz zweryfikowany profil.');
  }
  return {mode: config.mode, difficulty: config.difficulty, profile: {...config.publicProfile}};
}
