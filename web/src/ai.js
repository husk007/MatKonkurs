import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { firebaseApp, appCheckConfigured, requireUser } from './firebase.js';
import { AI_MODEL, parseObject, generateVerifiedPractice, validateReference, REFERENCE_PROMPT, pdfPart } from './ai-core.js';
import { reviewDescriptive } from './answer-review.js';
import { prepareWebGeneratorRequest } from './generator-contract.ts';
import { generateSourced } from './source-profile.js';
export const enabled = import.meta.env.VITE_FIREBASE_AI_ENABLED === 'true';
export function unavailableReason() {
  if (!firebaseApp) return 'Brak konfiguracji Firebase.';
  if (!enabled) return 'AI nie jest w\u0142\u0105czone w tym buildzie. Skonfiguruj Firebase AI Logic i App Check, a nast\u0119pnie ustaw VITE_FIREBASE_AI_ENABLED=true i opublikuj stron\u0119.';
  if (!appCheckConfigured) return 'AI wymaga konfiguracji App Check strony WWW. Dodaj publiczny klucz witryny reCAPTCHA, nie prywatny klucz Gemini.';
  return '';
}
function model() {
  requireUser(); const reason = unavailableReason(); if (reason) throw Error(reason);
  return getGenerativeModel(getAI(firebaseApp, { backend: new GoogleAIBackend() }), {
    // Gemini 3.8 migration: do not send deprecated sampling parameters.
    model: AI_MODEL, generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 20000 }
  }, { timeout: 120000 });
}
export async function generate(exam, options = {}) {
  // Check selected contest against the shared wire contract. This is only staging:
  // legacy browser AI still generates locally, without a backend Callable call.
  prepareWebGeneratorRequest(exam, globalThis.crypto.randomUUID());
  const m = model(), uid = requireUser().uid;
  let storage;
  try { storage = window.localStorage; } catch { throw Error('Brak pami\u0119ci na histori\u0119 generatora.'); }
  const historyScope=exam.profile.contestId==='omj'?`omj:${exam.profile.omjMode||'test'}`:`${exam.profile.contestId}:${exam.profile.grade}:${exam.profile.stage}`;
  const key = `matkonkurs:source-generation-v1:${uid}:${historyScope}`;
  const originalCurrent = options.isCurrent || (() => true);
  const isCurrent = () => { try { return requireUser().uid === uid && originalCurrent(); } catch { return false; } };
  return generateSourced(exam, generateVerifiedPractice,
    async prompt => (await m.generateContent(prompt)).response.text(), storage, key, {...options,isCurrent});
}
export async function review(exam, answers, options) {
  const m = model();
  return reviewDescriptive(exam, answers, async prompt => (await m.generateContent(prompt)).response.text(), options);
}
export async function analyze(file) {
  const m = model(), part = await pdfPart(file);
  const response = await m.generateContent([REFERENCE_PROMPT, part]);
  return validateReference(parseObject(response.response.text()));
}
export async function probe() {
  const response = await model().generateContent('Odpowiedz tylko JSON {"ok":true}. To test polaczenia, bez danych uzytkownika.');
  if (parseObject(response.response.text()).ok !== true) throw Error('AI zwr\u00f3ci\u0142o nieprawid\u0142ow\u0105 odpowied\u017a testow\u0105.');
  return 'Firebase AI Logic: odpowied\u017a modelu ' + AI_MODEL + ' odebrana.';
}
