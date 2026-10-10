import { catalog, alfikProfile, instantiate, random32, ALFIK_VERSION } from './alfik-core.js';
const labels = {czas:'Czas i kalendarz',dzialania:'Dzia\u0142ania i zale\u017cno\u015bci liczbowe',geometria:'Geometria',liczby:'Liczby i zapis pozycyjny',logika:'Rozumowanie logiczne',miary:'Miary',pieniadze:'Pieni\u0105dze',wzory:'Regularno\u015bci i wzory',kombinatoryka:'Systematyczne liczenie',zbiory:'Zbiory i cz\u0119\u015bci wsp\u00f3lne'};
const add = (parent,tag,text) => {const node=document.createElement(tag);node.textContent=text;parent.append(node);return node};
function selected() { return alfikProfile(Number(document.querySelector('#grade').value)); }
export function publicMatrix(grade) {
 const p=alfikProfile(grade),{allowedFamilies,...profile}=p;
 return {version:ALFIK_VERSION,audit:catalog.audit,rules:catalog.rules,profile,
  sources:catalog.sources.filter(s=>p.sourceIds.includes(s.id)),
  practice:{availablePatterns:allowedFamilies.length,perTier:20,policy:catalog.repetitionPolicy},sourcePolicy:catalog.sourcePolicy};
}
function render() {
 const p=selected(), data=publicMatrix(p.grade), box=document.querySelector('#profile');box.replaceChildren();
 add(box,'h2',`Klasa ${p.grade}: bie\u017c\u0105cy format ${p.edition}`);
 add(box,'p',`${p.questionCount} zada\u0144, ${p.durationMinutes} minut, ${p.optionCount} odpowiedzi do wyboru. Punkty pocz\u0105tkowe: ${p.startPoints}.`);
 add(box,'p',p.blocks.map(b=>`${b.count} zada\u0144 po ${b.points} pkt`).join(' / '));
 add(box,'p','Jedna poprawna odpowied\u017a. Za b\u0142\u0119dn\u0105 odejmuje si\u0119 1/4 warto\u015bci zadania; pomini\u0119cie nie zmienia punkt\u00f3w.');
 const a=add(box,'a','Regulamin organizatora');a.href=catalog.rules.source;a.rel='noopener noreferrer';a.target='_blank';
 add(box,'p',`Wersja danych: ${ALFIK_VERSION}. Dwa \u017ar\u00f3d\u0142a dla wybranej klasy; bez mieszania szko\u0142y podstawowej z liceum.`);
 const sourceArea=document.querySelector('#sources');sourceArea.replaceChildren();
 const table=add(sourceArea,'table',''),thead=add(table,'thead',''),head=add(thead,'tr','');
 for(const label of ['Edycja','Zadania','Odpowiedzi','Minuty'])add(head,'th',label);
 const body=add(table,'tbody','');
 for(const s of data.sources){const row=add(body,'tr','');for(const value of [s.edition,s.questionCount,s.optionCount,s.durationMinutes])add(row,'td',String(value))}
 const topics=document.querySelector('#topics');topics.replaceChildren();
 for(const s of data.sources){
  add(topics,'h3',`Alfik ${s.edition}, klasa ${s.grade}`);const list=add(topics,'ul','');
  for(const [topic,positions] of Object.entries(s.topics))add(list,'li',`${labels[topic]||topic}: zadania ${positions.join(', ')}`);
  add(topics,'small',`SHA-256: ${s.sha256}`);
 }
 const f=catalog.families.find(f=>p.allowedFamilies.includes(f.id)&&f.tier===2),example=instantiate(f,p.grade,4,random32(20261010));
 document.querySelector('#example').textContent=example.prompt;
 document.querySelector('#solution').textContent=example.solution;
 document.querySelector('#status').textContent=`Klasa ${p.grade}: wczytano ${data.sources.length} sprawdzone arkusze oraz ${p.allowedFamilies.length} wzorc\u00f3w autorskich.`;
}
document.querySelector('#grade').addEventListener('change',render);
document.querySelector('#download').addEventListener('click',()=>{
 const p=selected(),data=JSON.stringify(publicMatrix(p.grade),null,2);
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');
 a.href=url;a.download=`MatKonkurs-Alfik-klasa-${p.grade}-matryca.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
render();
