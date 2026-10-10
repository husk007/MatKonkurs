export const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function printableHtml(session,solutions=false){
 if(solutions&&session.finishedAt===null) throw Error('Rozwiązania są dostępne po zakończeniu testu.');
 const e=escapeHtml,{exam}=session,p=exam.profile;
 const body=exam.questions.map((q,i)=>`<section><h2>Zadanie ${i+1} (${q.points} pkt)</h2><p>${e(q.prompt)}</p>${q.type==='numeric'?'<p class="space">Odpowiedź: ................................................</p>':q.options.map((x,j)=>`<p class="option">${q.type==='tf'?'[ T / N ]':String.fromCharCode(65+j)+'.'} ${e(x)}</p>`).join('')}${solutions?`<aside><strong>Rozwiązanie:</strong> ${e(q.explanation)}<p>Poprawna odpowiedź: ${e(Array.isArray(q.correct)?q.type==='tf'?q.correct.join(', '):q.correct.map(i=>String.fromCharCode(65+i)).join(', '):q.correct)}</p></aside>`:''}</section>`).join('');
 return `<!doctype html><html lang="pl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MatKonkurs - arkusz</title><style>@page{size:A4;margin:18mm}body{font:12pt/1.5 Arial,sans-serif;max-width:180mm;margin:auto;color:#142d35}h1{font-size:22pt}h2{font-size:13pt}section{break-inside:avoid;margin:8mm 0;padding-bottom:5mm;border-bottom:1px solid #ccc}.option{margin:2mm 0}.space{padding:6mm 0}aside{background:#f2f3f0;padding:4mm}header p{font-size:10pt}.toolbar{padding:12px;background:#eee}button{padding:12px;font-size:16px}@media print{.toolbar{display:none}}</style></head><body><div class="toolbar"><p>W menu przeglądarki wybierz Drukuj, a następnie Zapisz jako PDF.</p><button id="print-button">Drukuj / zapisz jako PDF</button></div><header><h1>MatKonkurs — ${e(p.contestId)}</h1><p>Klasa ${p.grade} | ${e(p.category)} | Etap ${e(p.stage)} | ${exam.questions.length} zadań</p><p>${e(p.notice)}</p><p>Wersja: ${e(p.profileVersion)}. ${solutions?'Arkusz z rozwiązaniami.':'Arkusz bez odpowiedzi.'}</p></header>${body}</body></html>`;
}
export function openPrint(session,solutions=false){
 const html=printableHtml(session,solutions);
 const win=window.open('','_blank');
 if(!win) throw Error('Przeglądarka zablokowała nowe okno. Zezwól na nie i spróbuj ponownie.');
 win.opener=null;win.document.open();win.document.write(html);win.document.close();
 win.document.getElementById('print-button').addEventListener('click',()=>win.print());
}
