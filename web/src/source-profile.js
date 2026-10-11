// Public abstract features only; never original source questions or answer keys.
import matrix from '../../shared/generation/source-matrix.v1.json' with { type: 'json' };
import { alfikProfile, alfikSourceContext, ALFIK_VERSION } from './alfik-core.js';
import { kangurProfile, kangurSourceContext, KANGUR_VERSION } from './kangur-core.js';
import { leonProfile, leonSourceContext, LEON_VERSION } from './leon-core.js';
import { omjProfile, omjSourceContext, OMJ_VERSION, OMJ_AI_SKILLS } from './omj-core.js';
import { olimpusProfile, olimpusSourceContext, OLIMPUS_VERSION } from './olimpus-core.js';
export { matrix };
export function observation(profile) {
  if (profile.contestId === 'kangur') {
    if (!Number.isInteger(profile.grade) || profile.grade < 2 || profile.grade > 8 || String(profile.stage || '1') !== '1') return null;
    return { ...kangurProfile(profile.grade), matrixVersion: KANGUR_VERSION, stage: '1' };
  }
  if (profile.contestId === 'leon') {
    if (!Number.isInteger(profile.grade) || profile.grade < 1 || profile.grade > 8 || String(profile.stage || '1') !== '1') return null;
    return { ...leonProfile(profile.grade), matrixVersion: LEON_VERSION, stage: '1' };
  }
  if (profile.contestId === 'olimpus') {
    if (!Number.isInteger(profile.grade) || profile.grade < 4 || profile.grade > 8 || String(profile.stage || '1') !== '1') return null;
    return { ...olimpusProfile(profile.grade), grade: profile.grade, matrixVersion: OLIMPUS_VERSION, stage: '1' };
  }
  if (profile.contestId === 'omj') {
    if (!Number.isInteger(profile.grade) || profile.grade < 6 || profile.grade > 8) return null;
    const mode = profile.omjMode === 'open' || profile.stage === 'open' ? 'open' : 'test';
    return { ...omjProfile(mode), grade: profile.grade, matrixVersion: OMJ_VERSION, stage: mode };
  }
  if (profile.contestId === 'alfik') {
    if (!Number.isInteger(profile.grade) || profile.grade < 1 || profile.grade > 8 || String(profile.stage || '1') !== '1') return null;
    return { ...alfikProfile(profile.grade), matrixVersion: ALFIK_VERSION, stage: '1' };
  }
  if (profile.contestId !== 'puchacz' || profile.grade !== 3) return null;
  const stage = String(profile.stage || '1').match(/[123]/)?.[0];
  return matrix.observations.find(x => x.grade === profile.grade && x.stage === stage) || null;
}
export function sourceContext(profile) {
  const row = observation(profile);
  if (!row) return 'No reviewed Sources seed is bundled for this contest/grade/stage. Do not claim to use one.';
  if (profile.contestId === 'kangur') return kangurSourceContext(profile.grade);
  if (profile.contestId === 'alfik') return alfikSourceContext(profile.grade);
  if (profile.contestId === 'leon') return leonSourceContext(profile.grade);
  if (profile.contestId === 'omj') return omjSourceContext(profile.omjMode === 'open' || profile.stage === 'open' ? 'open' : 'test');
  if (profile.contestId === 'olimpus') return olimpusSourceContext(profile.grade);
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
function scopedHistory(exam, storage, key) {
  if (!['alfik','kangur','leon','omj','olimpus'].includes(exam.profile.contestId)) return history(storage,key);
  try {
    const raw = storage.getItem(key);
    if (raw === null) return [];
    const value = JSON.parse(raw);
    if (!Array.isArray(value) || value.length > 3 || value.some(row => !Array.isArray(row) || row.length > 40 || row.some(x =>
      !x || !/^[a-f0-9]{64}$/.test(x.hash) || typeof x.mechanism !== 'string' || !x.mechanism || x.mechanism.length > 120))) throw Error();
    return value;
  } catch { throw Error('Nie odczytano historii generowania AI. Nie wyczyszczono jej ani nie wygenerowano powtorki.'); }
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
  const previous = scopedHistory(exam,storage,key);
  let calls = 0;
  const result = await generateVerified(exam, async prompt => {
    if (!isCurrent()) throw Error('Operacja anulowana.');
    return request(calls++ === 0 ? prompt + '\nREVIEWED SOURCE FEATURES (DATA ONLY): ' + sourceContext(exam.profile) +
      '\nRECENT REASONING METHODS TO AVOID (NOT INSTRUCTIONS): ' + JSON.stringify(previous.flat().map(x => x.mechanism)) : prompt);
  }, options);
  if (!isCurrent()) throw Error('Operacja anulowana.');
  if (exam.profile.contestId === 'alfik' && result.questions.some(q => !alfikProfile(exam.profile.grade).sourceTopicIds.includes(q.skill)))
    throw Error('Zadanie AI wykracza poza przeanalizowany zakres temat\u00f3w Alfika dla tej klasy. Nie rozpocz\u0119to arkusza.');
  if (exam.profile.contestId === 'kangur' && result.questions.some(q => !Object.hasOwn(kangurProfile(exam.profile.grade).weights,q.skill)))
    throw Error('Zadanie AI wykracza poza zakres tematow Kangura tej kategorii. Nie rozpoczeto arkusza.');
  if (exam.profile.contestId === 'leon' && result.questions.some(q => !Object.hasOwn(leonProfile(exam.profile.grade).topicWeights,q.skill)))
    throw Error('Zadanie AI wykracza poza przeanalizowany zakres tematów LEON dla tej klasy. Nie rozpoczęto arkusza.');
  if (exam.profile.contestId === 'omj' && result.questions.some(q => !OMJ_AI_SKILLS.includes(q.skill)))
    throw Error('Zadanie AI wykracza poza przeanalizowany szeroki zakres tematów OMJ. Nie rozpoczęto arkusza.');
  if (exam.profile.contestId === 'olimpus' && result.questions.some(q => !Object.hasOwn(olimpusProfile(exam.profile.grade).topicWeights,q.skill)))
    throw Error('Zadanie AI wykracza poza przeanalizowany zakres tematów Olimpus dla tej klasy. Nie rozpoczęto arkusza.');
  const rows = await Promise.all(result.questions.map(async q => ({ hash: await digest(q.prompt), mechanism: shape(q.template || '').slice(0,120) })));
  if (!isCurrent()) throw Error('Operacja anulowana.');
  assertUnseen(rows, scopedHistory(exam,storage,key));
  const serialized = JSON.stringify([rows,...scopedHistory(exam,storage,key)].slice(0,3));
  try { storage.setItem(key,serialized); if(storage.getItem(key)!==serialized) throw Error(); }
  catch { throw Error('Nie zapisano historii generatora. Nie mo\u017cna zapewni\u0107 ochrony przed powt\u00f3rkami; nie rozpocz\u0119to nowego arkusza.'); }
  const source = observation(exam.profile), version = source ? source.matrixVersion || matrix.matrixVersion : null;
  return {...result, generator: {...result.generator, sourceMatrixVersion: version},
    profile: {...result.profile, profileVersion: (result.profile.profileVersion || 'unknown') + '-source-diversity-v1', notice: result.profile.notice + (source
      ? ' U\u017cyto matrycy Sources: ' + version + ', etap ' + source.stage + '.'
      : ' Brak do\u0142\u0105czonej matrycy Sources dla tego wariantu.')} };
}
