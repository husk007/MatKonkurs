// WP-18A: owner-only settings workflow. No source bytes, URL or private draft
// are persisted, logged or published from this browser module.
import {escapeHtml as e} from './print.js';

export const SOURCE_IMPORT_ENDPOINTS = Object.freeze({url: 'sourceImportV1', upload: 'sourceUploadV1', confirm: 'sourceConfirmDraftV1'});
export const SOURCE_IMPORT_FIELDS = Object.freeze(['contestId', 'editionId', 'grade', 'category', 'stage', 'documentType']);
const CONTESTS = ['alfik', 'kangur', 'leon', 'omj', 'puchacz', 'olimpus'];
const TYPES = ['test', 'answer_key', 'solution', 'statistics', 'instructions', 'poster'];
const STAGES = ['stage-1', 'stage-2', 'stage-3'];
const PDF_LIMIT = 20 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA = /^[0-9a-f]{64}$/;
const validLabel = s => typeof s === 'string' && s.length > 0 && s.length <= 64 && /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(s);
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const exact = (v, keys) => record(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const validValue = (field, v) => v === null || ({
  contestId: () => CONTESTS.includes(v),
  editionId: () => validLabel(v) && /^20\d{2}(?:[-_]20\d{2})?$/.test(v),
  grade: () => Number.isInteger(v) && v >= 1 && v <= 8,
  category: () => validLabel(v),
  stage: () => STAGES.includes(v),
  documentType: () => TYPES.includes(v)
}[field]?.() === true);

export function assertPublicSourceDraft(raw) {
  if (!exact(raw, ['schemaVersion', 'sourceSha256', 'status', 'candidate', 'confidence', 'reviewFields', 'confirmedMetadata', 'publishReady']) ||
      raw.schemaVersion !== '1.0' || !SHA.test(raw.sourceSha256) || raw.publishReady !== false ||
      !['confirmed', 'needs_confirmation'].includes(raw.status) ||
      !exact(raw.candidate, SOURCE_IMPORT_FIELDS) || !exact(raw.confidence, SOURCE_IMPORT_FIELDS) ||
      !Array.isArray(raw.reviewFields) || raw.reviewFields.length > SOURCE_IMPORT_FIELDS.length ||
      new Set(raw.reviewFields).size !== raw.reviewFields.length ||
      raw.reviewFields.some(f => !SOURCE_IMPORT_FIELDS.includes(f)) ||
      (raw.status === 'confirmed' ? !exact(raw.confirmedMetadata, SOURCE_IMPORT_FIELDS) : raw.confirmedMetadata !== null))
    throw Error('Nieprawidłowa odpowiedź importera.');
  for (const f of SOURCE_IMPORT_FIELDS) {
    if (!validValue(f, raw.candidate[f]) ||
        !(typeof raw.confidence[f] === 'number' && Number.isFinite(raw.confidence[f]) && raw.confidence[f] >= 0 && raw.confidence[f] <= 1) ||
        (raw.status === 'confirmed' && !validValue(f, raw.confirmedMetadata[f])))
      throw Error('Nieprawidłowa odpowiedź importera.');
  }
  // Copy to avoid later mutations of an SDK-provided object.
  return {schemaVersion: '1.0', sourceSha256: raw.sourceSha256, status: raw.status,
    candidate: Object.fromEntries(SOURCE_IMPORT_FIELDS.map(f => [f, raw.candidate[f]])),
    confidence: Object.fromEntries(SOURCE_IMPORT_FIELDS.map(f => [f, raw.confidence[f]])),
    reviewFields: [...raw.reviewFields], confirmedMetadata: raw.status === 'confirmed'
      ? Object.fromEntries(SOURCE_IMPORT_FIELDS.map(f => [f, raw.confirmedMetadata[f]])) : null,
    publishReady: false};
}

export function parseSourceUrl(input) {
  if (typeof input !== 'string' || input.length < 10 || input.length > 2048 || input !== input.trim()) throw Error('Wpisz pełny adres HTTPS.');
  try {
    const u = new URL(input);
    if (u.protocol !== 'https:' || !u.hostname || u.username || u.password || u.hash) throw Error();
    return input;
  } catch { throw Error('Wpisz poprawny adres HTTPS bez danych logowania i fragmentu.'); }
}

export async function assertPdfFile(file) {
  if (!file || typeof file.slice !== 'function' || typeof file.size !== 'number' || file.size < 5 || file.size > PDF_LIMIT ||
      !['', 'application/pdf'].includes(file.type)) throw Error('Wybierz PDF o rozmiarze do 20 MB.');
  const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (bytes.length !== 5 || String.fromCharCode(...bytes) !== '%PDF-') throw Error('Plik nie ma nagłówka PDF.');
  return file;
}

function signedUpload(ticket) {
  if (!exact(ticket, ['schemaVersion', 'status', 'uploadId', 'uploadUrl', 'method', 'headers', 'expiresAtMs']) ||
      ticket.schemaVersion !== '1.0' || ticket.status !== 'issued' || !UUID.test(ticket.uploadId) ||
      ticket.method !== 'PUT' || !Number.isFinite(ticket.expiresAtMs) || ticket.expiresAtMs <= Date.now() ||
      !exact(ticket.headers, ['content-type', 'x-goog-content-length-range', 'x-goog-if-generation-match']) ||
      ticket.headers['content-type'] !== 'application/pdf' ||
      ticket.headers['x-goog-content-length-range'] !== `1,${PDF_LIMIT}` ||
       ticket.headers['x-goog-if-generation-match'] !== '0') throw Error('Nieprawidłowe uprawnienie uploadu.');
  const u = new URL(ticket.uploadUrl);
  if (u.protocol !== 'https:' || u.username || u.password || u.hash ||
      !(u.hostname === 'storage.googleapis.com' || u.hostname.endsWith('.storage.googleapis.com')))
    throw Error('Nieprawidłowy adres prywatnego uploadu.');
  return ticket;
}

export async function importSourceFile(file, {call, put = fetch, requestId} = {}) {
  await assertPdfFile(file);
  if (!UUID.test(requestId ?? '') || typeof call !== 'function' || typeof put !== 'function') throw Error('Importer jest niedostępny.');
  try {
    const ticket = signedUpload(await call(SOURCE_IMPORT_ENDPOINTS.upload, {schemaVersion:'1.0', action:'issue'}));
    const response = await put(ticket.uploadUrl, {method:'PUT', headers: ticket.headers, body:file, redirect:'error', credentials:'omit'});
    if (response?.ok !== true) throw Error();
    const result = await call(SOURCE_IMPORT_ENDPOINTS.upload,
      {schemaVersion:'1.0', action:'import', requestId, uploadId:ticket.uploadId});
    return assertPublicSourceDraft(result);
  } catch { throw Error('Import PDF nie powiódł się. Plik nie jest publikowany. Spróbuj ponownie później.'); }
}

export async function importSourceUrl(url, {call, requestId} = {}) {
  const source = parseSourceUrl(url);
  if (!UUID.test(requestId ?? '') || typeof call !== 'function') throw Error('Importer jest niedostępny.');
  try {
    return assertPublicSourceDraft(await call(SOURCE_IMPORT_ENDPOINTS.url,
      {schemaVersion:'1.0', requestId, url:source}));
  } catch { throw Error('Import adresu HTTPS nie powiódł się. Sprawdź dostępność usługi.'); }
}

export function metadataFromForm(form) {
  if (!form || typeof form.get !== 'function') throw Error('Nieprawidłowy formularz.');
  const raw = Object.fromEntries(SOURCE_IMPORT_FIELDS.map(f => [f, form.get(f)]));
  const metadata = {
    contestId: raw.contestId || null,
    editionId: raw.editionId || null,
    grade: raw.grade === '' || raw.grade == null ? null : Number(raw.grade),
    category: raw.category || null,
    stage: raw.stage || null,
    documentType: raw.documentType || null
  };
  if (SOURCE_IMPORT_FIELDS.some(f => !validValue(f, metadata[f])) ||
      metadata.contestId === null || metadata.editionId === null || metadata.grade === null || metadata.documentType === null ||
      (['omj','puchacz'].includes(metadata.contestId) && !metadata.stage))
    throw Error('Uzupełnij poprawnie konkurs, edycję, klasę, typ dokumentu i wymagany etap.');
  return metadata;
}

export async function confirmSourceDraft(draft, metadata, call) {
  const safe = assertPublicSourceDraft(draft);
  if (safe.status === 'confirmed' || !exact(metadata, SOURCE_IMPORT_FIELDS) ||
      SOURCE_IMPORT_FIELDS.some(f => !validValue(f, metadata[f])) ||
      !metadata.contestId || !metadata.editionId || !metadata.grade || !metadata.documentType ||
      (['omj','puchacz'].includes(metadata.contestId) && !metadata.stage) || typeof call !== 'function')
    throw Error('Nie można zatwierdzić tych metadanych.');
  try {
    return assertPublicSourceDraft(await call(SOURCE_IMPORT_ENDPOINTS.confirm,
      {schemaVersion:'1.0', sourceSha256:safe.sourceSha256, metadata}));
  } catch { throw Error('Nie udało się potwierdzić metadanych w prywatnym szkicu.'); }
}

const opts = (values, selected) => values.map(([v, label]) => `<option value="${e(v)}" ${v === selected ? 'selected' : ''}>${e(label)}</option>`).join('');
export function renderSourceImportPanel({enabled = false, signedIn = false, online = false, busy = false, draft = null} = {}) {
  const ready = enabled && signedIn && online && !busy;
  const current = draft ? assertPublicSourceDraft(draft) : null;
  const disabled = ready ? '' : ' disabled';
  const reason = !enabled ? 'Nowy importer nie jest jeszcze uruchomiony. Wymaga zatwierdzonego backendu, App Check i osobnej zgody na wdrożenie.' :
    !signedIn ? 'Zaloguj się na konto opiekuna.' : !online ? 'Import wymaga internetu.' : '';
  const value = f => current?.confirmedMetadata?.[f] ?? current?.candidate?.[f] ?? '';
  const review = current ? `<section class="panel"><h3>${current.status === 'confirmed' ? 'Metadane zatwierdzone' : 'Sprawdź rozpoznane metadane'}</h3>
    <p class="muted">Rozpoznanie przez AI wymaga kontroli. Wartości niepewne są oznaczone. Potwierdzenie nie publikuje profilu.</p>
    <form id="source-review-form"><fieldset ${ready && current.status !== 'confirmed' ? '' : 'disabled'}>
    ${SOURCE_IMPORT_FIELDS.map(f => `<label>${e({contestId:'Konkurs',editionId:'Edycja / rok',grade:'Klasa',category:'Kategoria',stage:'Etap',documentType:'Typ dokumentu'}[f])}${current.reviewFields.includes(f) ? ' ⚠ sprawdź' : ''}
      ${f === 'contestId' ? `<select name="${f}">${opts([['','Wybierz'], ...CONTESTS.map(c=>[c,c])],value(f))}</select>` :
      f === 'grade' ? `<select name="${f}">${opts([['','Wybierz'], ...Array.from({length:8},(_,i)=>[String(i+1),String(i+1)])],String(value(f)))}</select>` :
      f === 'stage' || f === 'documentType' ? `<select name="${f}">${opts([['','Brak / nieznany'],...(f==='stage'?STAGES:TYPES).map(x=>[x,x])],value(f))}</select>` :
      `<input name="${f}" maxlength="64" value="${e(value(f))}" autocomplete="off">`}</label>`).join('')}
    <button class="button primary" type="submit">Potwierdź metadane</button></fieldset></form>
    ${current.status === 'confirmed' ? '<p class="notice">Zatwierdzone. Publikację może wykonać wyłącznie osobny uprawniony operator po recenzji.</p>' : ''}
    </section>` : '';
  return `<section class="panel" id="source-import-panel"><h2>Wspólny importer PDF (prywatny)</h2>
    <p class="muted">Tylko narzędzie opiekuna. Nie przesyłaj danych dzieci. PDF trafia wyłącznie do prywatnego backendu; automatyczna publikacja jest wyłączona. Limit: 20 MB.</p>
    ${reason ? `<p class="notice">${e(reason)}</p>` : ''}
    <fieldset${disabled}><legend>Dodaj plik PDF</legend><form id="source-file-form"><label>Plik PDF<input type="file" name="pdf" accept=".pdf,application/pdf" required></label><button class="button" type="submit">Importuj plik</button></form></fieldset>
    <fieldset${disabled}><legend>Import z HTTPS</legend><form id="source-url-form"><label>Adres HTTPS<input name="sourceUrl" type="url" inputmode="url" autocomplete="off" required maxlength="2048" placeholder="https://…"></label><button class="button" type="submit">Importuj adres</button></form></fieldset>
    ${review}</section>`;
}
