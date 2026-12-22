import { renderVisual } from './visual.js';
export const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const solutionAnswer=q=>q.type==='multi'&&Array.isArray(q.correct)&&q.correct.length===0?'żadna z A-D':Array.isArray(q.correct)?q.type==='tf'?q.correct.join(', '):q.correct.map(i=>String.fromCharCode(65+i)).join(', '):q.correct;
// A locally saved result is not authoritative, but its internal accounting must
// be complete before the legacy client offers a solutions-only export.
const samePoints = (a, b) => Number.isFinite(a) && Number.isFinite(b)
  && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
function completedResultMatchesExam(session) {
  const exam = session?.exam;
  const questions = exam?.questions;
  const result = session?.result;
  if (!Number.isFinite(session?.startedAt) || session.startedAt <= 0
      || !Number.isFinite(session?.finishedAt) || session.finishedAt < session.startedAt
      || !Array.isArray(questions) || questions.length === 0
      || !questions.every(q => q && typeof q.id === 'string' && q.id.length > 0
        && Number.isFinite(q.points) && q.points > 0)
      || new Set(questions.map(q => q.id)).size !== questions.length
      || !Number.isFinite(exam.startPoints) || exam.startPoints < 0
      || !Number.isFinite(exam.maxPoints) || exam.maxPoints <= 0
      || !samePoints(exam.maxPoints, exam.startPoints + questions.reduce((n, q) => n + q.points, 0))
      || !result || typeof result !== 'object' || Array.isArray(result)
      || !Array.isArray(result.details) || result.details.length !== questions.length
      || result.totalQuestions !== questions.length || !samePoints(result.maxPoints, exam.maxPoints)
      || !samePoints(result.startPoints, exam.startPoints)
      || !['correctCount', 'skippedCount', 'wrongCount'].every(key =>
        Number.isInteger(result[key]) && result[key] >= 0)) return false;

  // Descriptive practice records partial credit separately from wrong answers.
  // Older deterministic results have no partialCount and keep their original
  // accounting. Never reinterpret an incomplete scoring snapshot as completed.
  const hasPartialCount = Object.hasOwn(result, 'partialCount');
  if (hasPartialCount &&
      (!Number.isInteger(result.partialCount) || result.partialCount < 0)) return false;
  let earned = 0, correct = 0, skipped = 0, wrong = 0, partial = 0;
  for (const [index, q] of questions.entries()) {
    const detail = result.details[index];
    if (!detail || detail.id !== q.id || typeof detail.correct !== 'boolean'
        || typeof detail.skipped !== 'boolean' || (detail.correct && detail.skipped)
        || !Number.isFinite(detail.points)
        || detail.points < -q.points || detail.points > q.points
        || (detail.skipped && detail.points !== 0)
        || (detail.correct && !samePoints(detail.points, q.points))) return false;
    const isPartial = detail.partial === true;
    if ((hasPartialCount && typeof detail.partial !== 'boolean') ||
        (detail.partial !== undefined && typeof detail.partial !== 'boolean') ||
        (!hasPartialCount && isPartial) ||
        (isPartial && (detail.correct || detail.skipped ||
          !(detail.points > 0 && detail.points < q.points)))) return false;
    earned += detail.points;
    if (detail.correct) correct++;
    else if (detail.skipped) skipped++;
    else if (isPartial) partial++;
    else wrong++;
  }
  const total = exam.startPoints + earned;
  const percentage = Math.max(0, Math.min(100, 100 * total / exam.maxPoints));
  return correct === result.correctCount && skipped === result.skippedCount
    && wrong === result.wrongCount && (!hasPartialCount || partial === result.partialCount)
    && samePoints(result.earnedPoints, earned)
    && samePoints(result.totalPoints, total) && samePoints(result.percentage, percentage);
}
function examBodyHtml(exam,solutions){
 const e=escapeHtml;
 return exam.questions.map((q,i)=>`<section><h2>Zadanie ${i+1} (${e(q.points)} pkt)</h2><p>${e(q.prompt)}</p>${renderVisual(q.visual)}${['numeric','open_reasoning','short_text'].includes(q.type)?'<p class="space">Odpowied\u017a: ................................................</p>':`<div class="options">${q.options.map((x,j)=>`<p class="option">${q.type==='tf'?'[ T / N ]':String.fromCharCode(65+j)+'.'} ${e(x)}</p>`).join('')}</div>`}${q.type==='open_reasoning'&&!solutions?'<p class="space">Uzasadnienie: ..............................................</p>':''}${solutions?`<aside><strong>Rozwi\u0105zanie:</strong> ${e(q.explanation)}<p>Poprawna odpowied\u017a: ${e(solutionAnswer(q))}</p></aside>`:''}</section>`).join('');
}
// Short options (single-choice letters, numbers) pack side by side; a long option/statement
// simply doesn't fit the row and wraps onto its own line, so this is safe for both A-D choice
// lists and longer true/false claims without telling them apart.
const PRINT_STYLE='@page{size:A4;margin:18mm}body{font:12pt/1.5 Arial,sans-serif;max-width:180mm;margin:auto;color:#142d35}h1{font-size:22pt}h2{font-size:13pt}section{break-inside:avoid;margin:8mm 0;padding-bottom:5mm;border-bottom:1px solid #ccc}.options{display:flex;flex-wrap:wrap;column-gap:8mm;row-gap:1mm}.option{margin:1mm 0}.space{padding:6mm 0}aside{background:#f2f3f0;padding:4mm}header p{font-size:10pt}.toolbar{padding:12px;background:#eee}button{padding:12px;font-size:16px}@media print{.toolbar{display:none}}.sheet+.sheet{page-break-before:always}';
export function printableHtml(session,solutions=false){
 // Local WWW sessions keep their legacy answer key in memory. The export layer
 // must not unlock that key when a saved session lacks valid completion evidence.
 // This is a client-side safety check, NOT server-side answer-key isolation.
 if (solutions && !completedResultMatchesExam(session))
   throw Error('Rozwiązania są dostępne po zakończeniu testu.');
 const e=escapeHtml,{exam}=session,p=exam.profile,body=examBodyHtml(exam,solutions);
 return `<!doctype html><html lang="pl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MatKonkurs - arkusz</title><style>${PRINT_STYLE}</style></head><body><div class="toolbar"><p>W menu przegl\u0105darki wybierz Drukuj, a nast\u0119pnie Zapisz jako PDF.</p><button id="print-button">Drukuj / zapisz jako PDF</button></div><header><h1>MatKonkurs - ${e(p.contestId)}</h1><p>Klasa ${e(p.grade)} | ${e(p.category)} | Etap ${e(p.stage)} | ${exam.questions.length} zada\u0144</p><p>${e(p.notice)}</p><p>Wersja: ${e(p.profileVersion)}. ${solutions?'Arkusz z rozwi\u0105zaniami.':'Arkusz bez odpowiedzi.'}</p></header>${body}</body></html>`;
}
export function openPrint(session,solutions=false){
 const html=printableHtml(session,solutions);
 const win=window.open('','_blank');
 if(!win) throw Error('Przegl\u0105darka zablokowa\u0142a nowe okno. Zezw\u00f3l na nie i spr\u00f3buj ponownie.');
 win.opener=null;win.document.open();win.document.write(html);win.document.close();
 win.document.getElementById('print-button').addEventListener('click',()=>win.print());
}
// Bulk export: several freshly generated, never-attempted papers for printing a class
// set. There is no active attempt to protect here (see AGENTS.md answer-key isolation:
// that rule guards a student's in-progress test, not an unused master copy), so the
// answer-key variant needs no completed-session check.
export function batchPrintableHtml(exams,solutions=false){
 const e=escapeHtml;
 if(!Array.isArray(exams)||!exams.length) throw Error('Brak arkuszy do wydrukowania.');
 const sheets=exams.map((exam,i)=>{const p=exam.profile;
   return `<article class="sheet"><header><h1>MatKonkurs - ${e(p.contestId)} (arkusz ${i+1}/${exams.length})</h1><p>Klasa ${e(p.grade)} | ${e(p.category)} | Etap ${e(p.stage)} | ${exam.questions.length} zada\u0144</p><p>Imi\u0119 i nazwisko: ..............................................................</p></header>${examBodyHtml(exam,solutions)}</article>`;
 }).join('');
 return `<!doctype html><html lang="pl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MatKonkurs - arkusze</title><style>${PRINT_STYLE}</style></head><body><div class="toolbar"><p>${exams.length} r\u00f3\u017cnych arkuszy. W menu przegl\u0105darki wybierz Drukuj, a nast\u0119pnie Zapisz jako PDF.</p><button id="print-button">Drukuj / zapisz jako PDF</button></div>${sheets}</body></html>`;
}
export function openBatchPrint(exams,solutions=false){
 const html=batchPrintableHtml(exams,solutions);
 const win=window.open('','_blank');
 if(!win) throw Error('Przegl\u0105darka zablokowa\u0142a nowe okno. Zezw\u00f3l na nie i spr\u00f3buj ponownie.');
 win.opener=null;win.document.open();win.document.write(html);win.document.close();
 win.document.getElementById('print-button').addEventListener('click',()=>win.print());
}
