import { catalog, alfikProfile, instantiate, random32, ALFIK_VERSION } from './alfik-core.js';
const labels={czas:'Czas, kalendarz i wiek',dzialania:'Działania i zależności',geometria:'Geometria',liczby:'Liczby i cyfry',logika:'Rozumowanie logiczne',miary:'Miary i ruch',pieniadze:'Pieniądze i zakupy',wzory:'Ciągi i wzory',kombinatoryka:'Systematyczne zliczanie',zbiory:'Zbiory i rozdział'};
const add=(parent,tag,text)=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node};
const selected=()=>alfikProfile(Number(document.querySelector('#grade').value));
export function publicMatrix(grade){
 const p=alfikProfile(grade),{allowedFamilies,...profile}=p;
 return {version:ALFIK_VERSION,audit:catalog.audit,rules:catalog.rules,profile,
  sources:catalog.sources.filter(s=>p.sourceIds.includes(s.id)),
  practice:{availablePatterns:allowedFamilies.length,perTier:20,policy:catalog.repetitionPolicy,selection:catalog.selectionPolicy},
  sourcePolicy:catalog.sourcePolicy};
}
function render(){
 const p=selected(),data=publicMatrix(p.grade),box=document.querySelector('#profile');box.replaceChildren();
 add(box,'h2',`Klasa ${p.grade}: format treningu ${p.edition}`);
 add(box,'p',`${p.questionCount} zadań, ${p.durationMinutes} minut, ${p.optionCount} odpowiedzi. Punkty startowe: ${p.startPoints}.`);
 add(box,'p',p.blocks.map(b=>`${b.count} zadań po ${b.points} pkt`).join(' · '));
 add(box,'p','Jedna poprawna odpowiedź. Za błąd odejmujemy 1/4 wartości pytania; brak odpowiedzi nie zmienia wyniku. Starsze arkusze mogą mieć inną liczbę pytań.');
 const a=add(box,'a','Zasady organizatora');a.href=catalog.rules.source;a.rel='noopener noreferrer';a.target='_blank';
 add(box,'p',`Źródła dla tej klasy: ${data.sources.length} arkuszy i ${p.questionPositionsReviewed} numerowanych zadań. ${p.visualRiskPositions} pozycji wymaga uwagi przy pracy z ilustracją. Wersja ${ALFIK_VERSION}.`);
 const area=document.querySelector('#sources');area.replaceChildren();const table=add(area,'table','');
 const head=add(add(table,'thead',''),'tr','');for(const label of ['Rocznik / edycja','Zadania','Odp.','Rysunki*','Metoda analizy'])add(head,'th',label);
 const tbody=add(table,'tbody','');
 for(const s of data.sources){const row=add(tbody,'tr','');
  for(const value of [s.editionId,s.questionCount,s.optionCount,s.visualRiskQuestionNumbers.length,s.classificationConfidence==='manually-reviewed'?'redakcyjna + automat':'automatyczna'])add(row,'td',String(value));
 }
 const topics=document.querySelector('#topics');topics.replaceChildren();
 const sorted=Object.entries(p.topicWeights).sort((a,b)=>b[1]-a[1]);
 add(topics,'h3','Tematy rozpoznane w treści arkuszy');
 const summary=add(topics,'ul','');
 for(const [topic,count] of sorted)add(summary,'li',`${labels[topic]||topic}: ${count} oznaczeń`);
 add(topics,'p','Oznaczenia są heurystyczne i wieloetykietowe — nie są oficjalną klasyfikacją i nie sumują się do liczby pytań. Problemy obrazkowe mogą być niedoszacowane.');
 for(const s of data.sources){
  const details=add(topics,'details',''),heading=add(details,'summary',`Edycja ${s.editionId} — ${s.questionCount} zadań`);
  const list=add(details,'ul','');for(const [topic,positions] of Object.entries(s.topics))
   add(list,'li',`${labels[topic]||topic}: nr ${positions.join(', ')}`);
  add(details,'p',`Potencjalnie obrazowe zadania nr: ${s.visualRiskQuestionNumbers.join(', ') || 'brak oznaczeń automatycznych'}.`);
  add(details,'small',`SHA-256: ${s.sha256}`);
 }
 const f=catalog.families.find(f=>p.allowedFamilies.includes(f.id)&&f.tier===2),example=instantiate(f,p.grade,4,random32(20261010));
 document.querySelector('#example').textContent=example.prompt;
 document.querySelector('#solution').textContent=example.solution;
 document.querySelector('#status').textContent=`Klasa ${p.grade}: ${data.sources.length} arkuszy / ${p.questionPositionsReviewed} pozycji, ${p.allowedFamilies.length} autorskich konstrukcji offline.`;
}
document.querySelector('#grade').addEventListener('change',render);
document.querySelector('#download').addEventListener('click',()=>{
 const p=selected(),data=JSON.stringify(publicMatrix(p.grade),null,2),url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=`MatKonkurs-Alfik-klasa-${p.grade}-matryca.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
render();
