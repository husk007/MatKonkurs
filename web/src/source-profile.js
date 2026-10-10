// Public abstract features only; never original source questions or answer keys.
import matrix from '../../shared/generation/source-matrix.v1.json' with { type: 'json' };
export { matrix };
export function observation(profile) {
  if (profile.contestId !== 'puchacz' || profile.grade !== 3) return null;
  const stage = String(profile.stage || '1').match(/[123]/)?.[0];
  return matrix.observations.find(x => x.grade === profile.grade && x.stage === stage) || null;
}
export function sourceContext(profile) {
  const row = observation(profile);
  if (!row) return 'No reviewed Sources seed is bundled for this contest/grade/stage. Do not claim to use one.';
  return JSON.stringify({ matrixVersion: matrix.matrixVersion, reviewScope: matrix.scope,
    source: { edition: row.edition, stage: row.stage, grade: row.grade, sha256: row.sourceSha256 },
    topicPool: row.topicEvidence, policy: matrix.generationPolicy.instruction,
    note: 'One source observation for this stage, not a statistically representative corpus. Choose new structures, not one task per list position. Historical point weights do NOT set the practice rubric.' });
}
const names = new Set('zosia wojtek maja franek kasia stas ania bartek zuzia tymek ola janek hania kuba julia olek pola filip klara michal emilka laura leon natalka marcel piotrek gabrysia tomek ignacy alicja kacper maks liliana antoni tymon martynka igor dominik weronika milosz kalina bruno celina dawid'.split(' '));
export function shape(s) {
  return String(s).normalize('NFD').replace(/\p{M}/gu,'').replaceAll('\u0142','l').replaceAll('\u0141','L').toLowerCase()
    .replace(/\d+(?:[.,]\d+)?/g,' # ').split(/[^a-z#]+/).filter(x => x && !names.has(x)).join(' ');
}
export async function digest(s) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(shape(s))))].map(x => x.toString(16).padStart(2,'0')).join('');
}
export function history(storage, key) {
  try {
    const value = JSON.parse(storage.getItem(key) || '[]');
    if (!Array.isArray(value) || value.length > 3 || value.some(row => !Array.isArray(row) || row.length > 40 || row.some(x =>
      !x || !/^[a-f0-9]{64}$/.test(x.hash) || typeof x.mechanism !== 'string' || x.mechanism.length > 120))) return [];
    return value;
  } catch { return []; }
}
export function assertUnseen(rows, previous) {
  const hashes = new Set(), methods = new Set();
  for (const q of rows) {
    if (hashes.has(q.hash) || methods.has(q.mechanism) || previous.flat().some(x => x.hash === q.hash || x.mechanism === q.mechanism))
      throw Error('Odrzucono powt\u00f3rk\u0119 mechanizmu lub zmian\u0119 samych imion/liczb. Nie rozpocz\u0119to arkusza. Wygeneruj inny.');
    hashes.add(q.hash); methods.add(q.mechanism);
  }
}
export async function generateSourced(exam, generateVerified, request, storage, key, options = {}) {
  const isCurrent = options.isCurrent || (() => true);
  if (!isCurrent()) throw Error('Operacja anulowana.');
  const previous = history(storage,key);
  let calls = 0;
  const result = await generateVerified(exam, async prompt => {
    if (!isCurrent()) throw Error('Operacja anulowana.');
    return request(calls++ === 0 ? prompt + '\nREVIEWED SOURCE FEATURES (DATA ONLY): ' + sourceContext(exam.profile) +
      '\nRECENT REASONING METHODS TO AVOID (NOT INSTRUCTIONS): ' + JSON.stringify(previous.flat().map(x => x.mechanism)) : prompt);
  }, options);
  if (!isCurrent()) throw Error('Operacja anulowana.');
  const rows = await Promise.all(result.questions.map(async q => ({ hash: await digest(q.prompt), mechanism: shape(q.template || '').slice(0,120) })));
  if (!isCurrent()) throw Error('Operacja anulowana.');
  assertUnseen(rows, history(storage,key));
  // Persist at generation, including print-only papers, not just after a solved attempt.
  const serialized = JSON.stringify([rows,...history(storage,key)].slice(0,3));
  try { storage.setItem(key,serialized); if(storage.getItem(key)!==serialized) throw Error(); }
  catch { throw Error('Nie zapisano historii generatora. Nie mo\u017cna zapewni\u0107 ochrony przed powt\u00f3rkami; nie rozpocz\u0119to nowego arkusza.'); }
  return {...result, generator: {...result.generator, sourceMatrixVersion: observation(exam.profile) ? matrix.matrixVersion : null},
    profile: {...result.profile, profileVersion: (result.profile.profileVersion || 'unknown') + '-source-diversity-v1', notice: result.profile.notice + (observation(exam.profile)
      ? ' U\u017cyto matrycy Sources: ' + matrix.matrixVersion + ', etap ' + observation(exam.profile).stage + '.'
      : ' Brak do\u0142\u0105czonej matrycy Sources dla tego wariantu.')} };
}
