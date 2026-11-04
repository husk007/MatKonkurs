// WP-14: read-only advisory calibration for a server-approved ReferenceProfile v1.
// Never feed the raw Firestore document or its source hashes to the local client generator.
const FORMATS = new Set(['single_choice', 'multiple_choice', 'true_false_statements', 'numeric', 'short_text', 'open_reasoning']);
const POLICY = new Set(['title', 'questionCount', 'points', 'startPoints', 'maxPoints', 'durationMinutes', 'instructions', 'rubricVersion']);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 128;
const fallback = () => Object.freeze({status: 'fallback'});

// Same ID as backend/src/firestore-ports.mjs: SHA-256(JSON.stringify([contestId, profileVersion])).
export async function approvedPracticeProfileId(config) {
  const p = config?.publicProfile;
  if (!object(p) || !text(p.contestId) || !text(p.profileVersion)) throw TypeError('Brak wersjonowanego profilu.');
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw TypeError('Bezpieczny odczyt Firestore jest niedostępny.');
  const hash = await subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([p.contestId, p.profileVersion])));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Firestore approval is necessary, but not sufficient. The selected local practice
// configuration must agree with the published version, category, grade and policy.
export function projectApprovedPracticeCalibration(config, data) {
  const chosen = config?.publicProfile, p = data?.payload, policy = data?.policy;
  if (!object(chosen) || !object(data) || data.approved !== true ||
      !object(p) || !object(policy) || data.profileVersion !== chosen.profileVersion ||
      p.schemaVersion !== '1.0' || p.contestId !== chosen.contestId ||
      p.profileVersion !== chosen.profileVersion || p.editionId !== chosen.editionId ||
      p.category !== chosen.category || p.stage !== chosen.stage ||
      !Array.isArray(p.grades) || !p.grades.includes(chosen.grade) ||
      p.scoringModel !== config.scoringModel || !text(p.scoringModel) ||
      !Array.isArray(p.questionFormats) || p.questionFormats.length < 1 ||
      p.questionFormats.length > FORMATS.size ||
      new Set(p.questionFormats).size !== p.questionFormats.length ||
      p.questionFormats.some(format => !FORMATS.has(format)) ||
      Object.keys(policy).some(key => !POLICY.has(key)) ||
      !Number.isInteger(config.fullCount) || config.fullCount < 1 || config.fullCount > 50 ||
      policy.questionCount !== config.fullCount || !Array.isArray(policy.points) ||
      policy.points.length !== policy.questionCount ||
      policy.points.some(point => typeof point !== 'number' || !Number.isFinite(point) || point < 0 || point > 1000000) ||
      !Number.isFinite(policy.startPoints) || policy.startPoints < 0 ||
      !Number.isFinite(policy.maxPoints) || policy.maxPoints <= 0 || policy.maxPoints > 1000000 ||
      Math.abs(policy.startPoints + policy.points.reduce((a, b) => a + b, 0) - policy.maxPoints) > 0.000001 ||
      !(policy.durationMinutes === null || (Number.isInteger(policy.durationMinutes) && policy.durationMinutes >= 1 && policy.durationMinutes <= 600))) {
    return fallback();
  }
  const distribution = p.features?.difficultyDistribution;
  if (!object(distribution) || Object.keys(distribution).length !== 3 ||
      !['easy', 'medium', 'hard'].every(k => typeof distribution[k] === 'number' &&
        Number.isFinite(distribution[k]) && distribution[k] >= 0 && distribution[k] <= 1) ||
      Math.abs(distribution.easy + distribution.medium + distribution.hard - 1) > 0.000002) return fallback();
  // Only an informational, bounded projection; no free-text policy, source hashes,
  // rubric or private answer material can cross this UI boundary.
  return Object.freeze({status: 'approved',
    difficulty: Object.freeze({easy: distribution.easy, medium: distribution.medium, hard: distribution.hard}),
    profileVersion: chosen.profileVersion, questionCount: policy.questionCount,
    durationMinutes: policy.durationMinutes});
}

export async function loadApprovedPracticeCalibration(config, readDocument) {
  if (typeof readDocument !== 'function') return fallback();
  try {
    const id = await approvedPracticeProfileId(config);
    return projectApprovedPracticeCalibration(config, await readDocument(id));
  } catch {
    // A denied draft, absent profile, network loss and missing App Check all
    // produce the same fail-closed LOCAL training fallback.
    return fallback();
  }
}

export function approvedCalibrationNotice(calibration) {
  if (calibration?.status !== 'approved')
    return 'Brak dostępnego, zgodnego zatwierdzonego profilu Firestore. Używany jest wyłącznie lokalny profil treningowy (bez kalibracji serwerowej).';
  const d = calibration.difficulty;
  return `Profil Firestore ${calibration.profileVersion} jest zatwierdzony i zgodny z konfiguracją. Rozkład referencyjny: łatwe ${Math.round(d.easy * 100)}%, średnie ${Math.round(d.medium * 100)}%, trudne ${Math.round(d.hard * 100)}%. Generator i punktacja pozostają lokalne; to nie jest gwarancja trudności ani egzamin serwerowy.`;
}
