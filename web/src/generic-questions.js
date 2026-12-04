import {isVisualFamily,scaledVisualTarget,sourceVisual} from './source-visual.js';
import puchaczFormat from '../../shared/generation/puchacz.v1.json' with {type:'json'};
export {puchaczFormat};
const roman=n=>[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((out,[v,sym])=>{while(n>=v){out+=sym;n-=v}return out},'');
// Original practice material. Local fallback only; never eligible for central rankings.
export const VERSION = 'web-practice-2.0';
export const contests = [
 {id:'kangur',name:'Kangur',grades:[2,3,4,5,6,7,8],label:'Logika i geometria'},
 {id:'alfik',name:'Alfik',grades:[1,2,3,4,5,6,7,8],label:'Rachunki i rozumowanie'},
 {id:'leon',name:'LEON',grades:[1,2,3,4,5,6,7,8],label:'Matematyka szkolna'},
 {id:'puchacz',name:'Puchacz Piotr',grades:[1,2,3],label:'Odpowiedzi otwarte'},
 {id:'omj',name:'OMJ',grades:[6,7,8],label:'Trening odpowiedzi T/N'},
 {id:'olimpus',name:'Olimpus',grades:[4,5,6,7,8],label:'Matematyka · sesja jesienna'},
 {id:'logika',name:'Olimpus Logika',grades:[1,2,3,4,5,6,7,8],label:'Zadania logiczne'},
 {id:'fenek',name:'Fenek',grades:[1,2,3,4],label:'Zadania zamknięte A-D'}
];
export function counted(n,one,few,many) {
 const a=Math.abs(n), t=a%100;
 return `${n} ${a===1?one:a%10>=2&&a%10<=4&&!(t>=12&&t<=14)?few:many}`;
}
export function profileFor(contestId,grade,stage='1') {
 grade=Number(grade);
 if(!contests.some(c=>c.id===contestId&&c.grades.includes(grade))) throw Error('Nieobsługiwana klasa');
 if(!['1','2','3'].includes(String(stage)) || (contestId!=='puchacz'&&String(stage)!=='1')) throw Error('Nieobsługiwany etap');
 let count=20,minutes=45,options=4,type='single',category=`Klasa ${grade}`,scoring='unit';
 if(contestId==='kangur'){count=grade===2?21:grade<=4?24:30;minutes=75;options=5;scoring='quarter';category=grade===2?'Żaczek':grade<=4?'Maluch':grade<=6?'Beniamin':'Kadet';}
 if(contestId==='alfik'){count=grade===1?21:grade===2?24:grade===3?27:30;minutes=75;options=grade===1?4:5;scoring='quarter';}
 if(contestId==='leon') type='multi';
 if(contestId==='puchacz'){count=({'1':[8,9,9],'2':[9,8,10],'3':[11,9,11]})[String(stage)][grade-1];minutes=60;type='numeric';}
 if(contestId==='omj'){count=15;minutes=75;type='tf';scoring='omj';category='Test I stopnia';}
 if(contestId==='olimpus'){count=30;minutes=80;options=4;type='multi';scoring='decisions';category=`Matematyka · klasa ${grade}`;}
 return {contestId,grade,stage:contestId==='puchacz'?String(stage):'1',category,count,minutes,options,type,scoring,
  visualTargetFull:contestId==='puchacz'?scaledVisualTarget('puchacz',grade,String(stage),count,count):0,
  profileVersion:VERSION,editionId:contestId==='olimpus'?'2026-27':contestId==='puchacz'?'2026':contestId==='omj'?'test-2026':'reference-2025',
  notice:contests.find(c=>c.id===contestId).name+' — autorski profil treningowy. Generator lokalny ma ograniczoną trudność i nie odtwarza oficjalnego konkursu.'+(contestId==='leon'?' LEON: 20 zadań i 45 minut to niepotwierdzone parametry treningowe.':'')+(contestId==='puchacz'?' Odpowiedzi liczbowe oceniane automatycznie; punkty zadań (2–12, razem 33–68) jak w arkuszach archiwalnych.':'')};
}
function rng(seed){let s=Number(seed)>>>0;return n=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return Math.floor(s/4294967296*n);};}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const q=(template,skill,prompt,correct,explanation)=>({template,skill,prompt,correct,explanation});
function templates(g,r){
 const a=3+r(g===1?5:g<=3?12:25), b=2+r(g===1?3:7), c=2+r(5), n=4+r(8);
 const books=counted(n,'książkę','książki','książek');
 const cards=counted(b,'kartkę','kartki','kartek');
 return [
 q('missing-total','dzialania',`W pudełku są klocki: czerwonych jest ${a}, a niebieskich ${b}. Dokładamy klocki zielone. Ile zielonych klocków trzeba dołożyć, aby wszystkich klocków było ${a+b+c}?`,c,`Najpierw ${a} + ${b} = ${a+b}. Obliczamy brakującą liczbę klocków: ${a+b+c} − ${a+b} = ${c}.`),
 q('gaps','logika',`Ustawiono ${books} w rzędzie. Między każdą parą sąsiednich książek włożono ${cards}. Ile kartek włożono łącznie?`,(n-1)*b,`Przerw jest o jedną mniej niż książek: ${n} − 1 = ${n-1}. Zatem (${n} − 1) × ${b} = ${(n-1)*b}.`),
 q('unknown-addend','dzialania',`Dwie liczby dają razem ${a+b}. Jedna z nich to ${a}. Jaka jest druga liczba?`,b,`${a+b} − ${a} = ${b}.`),
 q('comparison','porownania',`Ola zdobyła ${a+b} pkt, a Jan ${a} pkt. O ile więcej punktów zdobyła Ola?`,b,`Porównujemy wyniki: ${a+b} − ${a} = ${b}.`),
 q('inverse-gift','dzialania',`Po oddaniu ${b} naklejek Mai zostało ${a}. Ile naklejek miała przed oddaniem?`,a+b,`Odtwarzamy stan początkowy: ${a} + ${b} = ${a+b}.`),
 q('age','czas',`Iga ma ${counted(b+2,'rok','lata','lat')}. Jej brat jest od niej starszy o ${counted(c,'rok','lata','lat')}. Ile lat będzie miał brat za 2 lata?`,b+c+4,`Wiek brata: ${b+2} + ${c} = ${b+c+2}. Za 2 lata: ${b+c+4}.`),
 q('queue','logika',`Adam stoi w kolejce na ${a+1}. miejscu. Za nim ustawiono ${counted(b,'osobę','osoby','osób')}. Ile osób jest w kolejce, licząc także Adama?`,a+b+1,`Liczymy osoby z przodu, Adama i osoby z tyłu: ${a} + 1 + ${b} = ${a+b+1}.`),
 q('sequence','wzory',`Liczby rosną zawsze o tyle samo: ${a}, ${a+b}, ${a+2*b}, … Jaka liczba będzie następna?`,a+3*b,`Krok wynosi ${b}. ${a+2*b} + ${b} = ${a+3*b}.`),
 q('cycle','wzory',`Figury powtarzają się w kolejności: koło, trójkąt, kwadrat, koło, trójkąt, kwadrat, … Ile kwadratów jest wśród pierwszych ${3*c} figur?`,c,`W każdej pełnej grupie trzech figur jest jeden kwadrat. ${3*c} : 3 = ${c}.`),
 q('change','pieniadze',`Zakupy kosztowały ${a} zł. Mama zapłaciła ${a+b} zł. Ile złotych reszty dostała?`,b,`${a+b} − ${a} = ${b} zł.`),
 q('calendar','czas',`Festyn jest ${n}. dnia miesiąca. Przygotowania zaczynają się 3 dni wcześniej. Którego dnia miesiąca zaczynają się przygotowania?`,n-3,`Cofamy się o 3 dni: ${n} − 3 = ${n-3}.`),
 q('clock','czas',`Zajęcia zaczynają się o 9:00 i trwają ${counted(c,'pełną godzinę','pełne godziny','pełnych godzin')}. O której godzinie się kończą? Podaj sam numer godziny.`,9+c,`9 + ${c} = ${9+c}, czyli ${9+c}:00.`),
 q('cuts','logika',`Tasiemkę przecięto nożyczkami w ${c} różnych miejscach. Na ile kawałków się rozpadła?`,c+1,`Każde cięcie zwiększa liczbę kawałków o 1: 1 + ${c} = ${c+1}.`),
 q('balance','logika',`Na jednej szalce wagi leżą dwa jednakowe woreczki, a na drugiej odważnik ${2*b} kg. Waga stoi równo. Ile kilogramów waży jeden woreczek?`,b,`Dwa jednakowe woreczki ważą ${2*b} kg, więc jeden waży ${b} kg.`),
 q('perimeter','geometria',`Prostokąt ma boki długości ${b} cm i ${c} cm. Ile centymetrów ma jego obwód?`,2*(b+c),`Dodajemy cztery boki: ${b} + ${c} + ${b} + ${c} = ${2*(b+c)} cm.`),
 q('square','geometria',`Kwadrat ułożono z czterech jednakowych patyczków. Jeden patyczek ma ${c} cm. Ile centymetrów mają wszystkie patyczki razem?`,4*c,`${c} + ${c} + ${c} + ${c} = ${4*c} cm.`),
 q('grid','geometria',`Na tablicy narysowano kropki w ${b} rzędach, po ${counted(c,'kropce','kropki','kropek')} w każdym rzędzie. Ile kropek jest na tablicy?`,b*c,`Mnożymy liczbę rzędów przez liczbę kropek w rzędzie: ${b} × ${c} = ${b*c}.`),
 q('coins','pieniadze',`W portmonetce są tylko monety dwuzłotowe. Razem są warte ${2*b} zł. Ile jest monet?`,b,`Każda moneta to 2 zł: ${2*b} : 2 = ${b}.`),
 q('overlap','zbiory',`Dzieci odpowiadały, jakie owoce lubią. Jabłka lubi ${counted(a+c,'dziecko','dzieci','dzieci')}, gruszki ${counted(b+c,'dziecko','dzieci','dzieci')}, a ${counted(c,'dziecko lubi','dzieci lubi','dzieci lubi')} i jabłka, i gruszki. Ile dzieci lubi co najmniej jeden z tych owoców?`,a+b+c,`Dodajemy liczby wskazań: ${a+c} + ${b+c}. Osoby lubiące oba owoce policzono wtedy dwa razy. Odejmujemy ${c}: otrzymujemy ${a+b+c}.`),
 q('legs','logika',`W zagrodzie są ${counted(c,'kura','kury','kur')} i jeden pies. Ile nóg mają razem te zwierzęta?`,2*c+4,`Liczba nóg kur: ${c} × 2 = ${2*c}. Pies ma 4 nogi. Razem ${2*c+4}.`),
 q('choices','kombinatoryka',`Ola ma ${counted(b,'koszulkę','koszulki','koszulek')} i ${counted(c,'czapkę','czapki','czapek')}. Strój to jedna koszulka i jedna czapka. Ile różnych strojów może ułożyć?`,b*c,`Do każdej z ${b} koszulek można dobrać jedną z ${c} czapek. ${b} × ${c} = ${b*c}.`),
 q('number-line','liczby',`Pionek stoi na liczbie ${a}. Przesunięto go o ${counted(b,'miejsce','miejsca','miejsc')} w prawo, a potem o 2 miejsca w lewo. Na jakiej liczbie stoi?`,a+b-2,`${a} + ${b} − 2 = ${a+b-2}.`),
 q('even','liczby',`Jaka jest najmniejsza liczba parzysta większa od ${2*n}?`,2*n+2,`Kolejne liczby parzyste różnią się o 2: ${2*n} + 2 = ${2*n+2}.`),
 q('digits','liczby',`Cyfra dziesiątek pewnej liczby to ${c}, a cyfra jedności to ${b}. Jaka to liczba?`,10*c+b,`Wartość cyfry dziesiątek to ${10*c}. Dodajemy ${b}: ${10*c+b}.`),
 q('equal-sharing','dzialania',`Rozdzielono ${counted(b*c,'koralik','koraliki','koralików')} po równo do ${c} pudełek. Ile koralików jest w każdym pudełku?`,b,`${b*c} : ${c} = ${b}.`),
 q('containers','logika',`W jednym pudełku można umieścić najwyżej ${counted(b,'piłkę','piłki','piłek')}. Ile pudełek potrzeba co najmniej na ${counted(b*c+1,'piłkę','piłki','piłek')}?`,c+1,`W ${c} pełnych pudełkach mieści się razem ${counted(b*c,'piłka','piłki','piłek')}. Dla ostatniej potrzeba jeszcze jednego: ${c+1}.`),
 q('unit-conversion','miary',`Sznurek ma ${c} m i ${b} cm. Ile to centymetrów?`,100*c+b,`1 m = 100 cm. ${c} × 100 + ${b} = ${100*c+b} cm.`),
 q('round-trip','miary',`Z domu do parku jest ${a*10} m, a z parku do sklepu ${b*10} m. Ile metrów przejdzie Ala, gdy pójdzie przez park do sklepu i wróci tą samą drogą do domu?`,20*(a+b),`W jedną stronę: ${a*10} + ${b*10} = ${10*(a+b)} m. Tam i z powrotem: 2 × ${10*(a+b)} = ${20*(a+b)} m.`),
 q('double-transfer','logika',`W pierwszym pudełku jest ${counted(a+b,'klocek','klocki','klocków')}, a w drugim ${a-b+10}. Przeniesiono ${counted(b,'klocek','klocki','klocków')} z pierwszego do drugiego. Ile klocków jest teraz w pierwszym pudełku?`,a,`Z pierwszego pudełka ubyło ${b}: ${a+b} − ${b} = ${a}.`),
 q('hidden-rule','wzory',`Maszyna podwaja wrzuconą liczbę, a potem dodaje 1. Jaki wynik da po wrzuceniu liczby ${a}?`,2*a+1,`Najpierw 2 × ${a} = ${2*a}, a potem ${2*a} + 1 = ${2*a+1}.`),
 q('symmetric','geometria',`Kartkę złożono na pół. Zrobiono ${counted(c,'dziurkę','dziurki','dziurek')} przez obie warstwy, z dala od zgięcia. Ile dziurek widać po rozłożeniu kartki?`,2*c,`Każde przebicie daje dwie dziurki po rozłożeniu. ${c} × 2 = ${2*c}.`),
 q('borders','logika',`Kwadratowa rabatka ma w każdym narożniku jeden kamień. Na każdym boku, między narożnikami, ułożono jeszcze ${counted(c,'kamień','kamienie','kamieni')}. Ile kamieni jest razem?`,4*c+4,`Cztery kamienie narożne liczymy osobno. Pozostałe to cztery grupy, każda o liczebności ${c}: 4 + 4 × ${c} = ${4*c+4}.`),
 q('before-number','liczby',`Jaka liczba stoi tuż przed liczbą ${a+b}, gdy liczymy 1, 2, 3, …?`,a+b-1,`Odejmujemy 1: ${a+b} − 1 = ${a+b-1}.`),
 q('staircase','logika',`Schody mają ${counted(a+b,'stopień','stopnie','stopni')}. Kuba stoi na ${a}. stopniu. Ile stopni musi jeszcze pokonać, aby wejść na górę?`,b,`${a+b} − ${a} = ${b}.`),
 q('pairing','zbiory',`Na stole jest ${counted(a+2,'kubek','kubki','kubków')} i ${counted(a,'talerzyk','talerzyki','talerzyków')}. Pod każdy kubek trzeba podłożyć jeden talerzyk. Ilu talerzyków brakuje?`,2,`${a+2} − ${a} = 2.`),
 q('triangle-count','geometria',`Na kartce narysowano ${counted(c,'trójkąt','oddzielne trójkąty','oddzielnych trójkątów')}. Ile boków mają razem wszystkie trójkąty?`,3*c,`Dodajemy 3 boki dla każdego trójkąta: ${c} × 3 = ${3*c}.`),
 q('return-to-start','logika',`Robot przeszedł po prostej ${counted(b+c,'krok','kroki','kroków')} do przodu, a potem ${counted(b,'krok','kroki','kroków')} do tyłu. Ile kroków do tyłu musi zrobić, aby wrócić do punktu startu?`,c,`Odległość od startu wyrażona w krokach wynosi ${b+c} − ${b} = ${c}.`),
 q('same-total','dzialania',`Liczba książek na pierwszej półce wynosi ${a}, a na drugiej ${b}. Przełożono jedną książkę z pierwszej półki na drugą. Ile książek jest teraz na obu półkach razem?`,a+b,`Przekładanie nie zmienia sumy: ${a} + ${b} = ${a+b}.`)
 // Owner report 2026-11-11: grade 3 needs grade-3 arithmetic (times table, money in groszy, time, measures).
 ,(()=>{const x=3+r(7),y=3+r(7);return q('g3-times','dzialania',`Oblicz ${x} · ${y}.`,x*y,`${x} · ${y} = ${x*y}.`)})()
 ,(()=>{const x=3+r(4),y=3+r(6),z=1+r(x-1),n=x*y+z;return q('g3-remainder','dzialania',`${counted(n,'cukierek','cukierki','cukierków')} rozdzielono po równo między ${x} dzieci tak, aby każde dostało jak najwięcej. Ile cukierków zostało?`,z,`Każde dziecko dostało ${y}, rozdano ${x} · ${y} = ${x*y}, zostało ${n} − ${x*y} = ${z}.`)})()
 ,(()=>{const zl=1+r(4),gr=10*(1+r(9)),p=100*zl+gr;return q('g3-change','pieniadze',`Sok kosztuje ${zl} zł ${gr} gr. Płacimy banknotem 10 zł. Ile groszy reszty dostaniemy?`,1000-p,`10 zł = 1000 gr, sok kosztuje ${p} gr, reszta: 1000 − ${p} = ${1000-p} gr.`)})()
 ,(()=>{const h=1+r(2),m=5*(1+r(11));return q('g3-minutes','czas',`Wycieczka trwała ${h} h i ${m} min. Ile to minut?`,60*h+m,`1 h = 60 min, więc ${h} · 60 + ${m} = ${60*h+m} min.`)})()
 ,(()=>{const m=1+r(4),cm=10+r(80);return q('g3-meters','miary',`Skakanka ma ${m} m ${cm} cm. Ile to centymetrów?`,100*m+cm,`1 m = 100 cm, więc ${m} m ${cm} cm = ${100*m+cm} cm.`)})()
 ,(()=>{const x=3+r(10),k=2+r(4);return q('g3-times-more','porownania',`Ola przeczytała ${counted(x,'książkę','książki','książek')}, a Kuba ${k} razy więcej. Ile książek przeczytał Kuba?`,x*k,`${x} · ${k} = ${x*k}.`)})()
 ,(()=>{const x=3+r(7),y=3+r(7);return q('g3-window','liczby',`Jaką liczbę trzeba wpisać w okienko: ${x} · [ ] = ${x*y}?`,y,`${x*y} : ${x} = ${y}.`)})()
 ,(()=>{const x=120+r(300),y=110+r(300);return q('g3-hundreds','dzialania',`Oblicz ${x+y} − ${y}.`,x,`${x+y} − ${y} = ${x}.`)})()
 ,(()=>{const k=2+r(7),d=[2,3,4,5][r(4)],m=1+r(d-1),whole=d*k;return q('fraction-of','ulamki',`Ile wynosi ${m}/${d} liczby ${whole}?`,m*k,`1/${d} liczby ${whole} to ${whole} : ${d} = ${k}, więc ${m}/${d} to ${m} · ${k} = ${m*k}.`)})()
 ,(()=>{const v=12+r(78),t=roman(v);return q('roman-number','liczby',`Liczbę zapisano znakami rzymskimi: ${t}. Zapisz ją cyframi arabskimi.`,v,`${t} = ${v}.`)})()
 ];
}
export function makeQuestions(contestId,grade,count=5,seed=Date.now(),settings={}){
 const p=profileFor(contestId,grade,settings.stage||'1');
 if(!Number.isInteger(count)||count<1||count>30) throw Error('Liczba zadań musi mieścić się w zakresie 1–30.');
 const r=rng(seed), recent=new Set(settings.recent||[]);
 // Distinct mechanisms, not only distinct numbers. Keep recent templates last.
 let pool=shuffle(templates(Number(grade),r),r);
 // Keep advanced concepts out of the youngest grade's short/full training.
 if(Number(grade)===1) pool=pool.filter(x=>!['overlap','unit-conversion','choices','containers','borders','grid','perimeter','symmetric','fraction-of','roman-number'].includes(x.template));
 if(Number(grade)===2) pool=pool.filter(x=>x.template!=='roman-number');
 if(Number(grade)<3) pool=pool.filter(x=>!['g3-times','g3-remainder','g3-change','g3-minutes','g3-meters','g3-times-more','g3-window','g3-hundreds'].includes(x.template));
 if(Number(grade)===3) pool.sort((x,y)=>Number(['g3-times','g3-remainder','g3-change','g3-minutes','g3-meters','g3-times-more','g3-window','g3-hundreds'].includes(y.template))-Number(['g3-times','g3-remainder','g3-change','g3-minutes','g3-meters','g3-times-more','g3-window','g3-hundreds'].includes(x.template))); // grade-3 tasks first
 if(count>pool.length) throw Error('Brak wystarczającej liczby różnych zadań dla tej klasy.');
 pool.sort((a,b)=>Number(recent.has(a.template))-Number(recent.has(b.template)));
 if(contestId==='puchacz'){
  const target=scaledVisualTarget('puchacz',Number(grade),String(settings.stage||'1'),count,p.count);
  const visual=pool.filter(x=>isVisualFamily(x.template)).slice(0,target),used=new Set(visual.map(x=>x.template));
  // Grade 3 archive papers include fractions and Roman numerals: keep one of each in every full paper.
  const required=Number(grade)===3&&count>=target+2?pool.filter(x=>['fraction-of','roman-number'].includes(x.template)&&!used.has(x.template)):[];
  for(const x of required)used.add(x.template);
  pool=[...visual,...required,...pool.filter(x=>!used.has(x.template))];
  if(visual.length<target)throw Error('Brak wystarczającej liczby nowych konstrukcji obrazkowych Puchacza. Wybierz AI.');
 }
 const numberOfOptions=settings.options||4;
 return pool.slice(0,count).map((x,i)=>{
  const alternatives=new Set([x.correct]);let d=1;
  while(alternatives.size<numberOfOptions){const value=x.correct+(d%2?d:-d);if(value>=0) alternatives.add(value);d++;}
  return {...x,id:`${VERSION}-${Number(seed)}-${i}`,visual:contestId==='puchacz'?sourceVisual('puchacz',x.template,{},x.prompt):undefined,options:shuffle([...alternatives],r)};
 });
}
export function normalNumber(value){
 if(typeof value==='number') return Number.isFinite(value)?value:null;
 if(typeof value!=='string') return null;
 const s=value.trim().replace(',','.').replace(/−/g,'-');
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)) return null;
 const n=Number(s);return Number.isFinite(n)?n:null;
}
export function sameAnswer(a,b){
 if(Array.isArray(b)) return Array.isArray(a)&&a.length===b.length&&[...a].sort().every((v,i)=>v===[...b].sort()[i]);
 const n=normalNumber(a); return n!==null&&n===normalNumber(b);
}
export function score(questions,answers){return questions.reduce((n,q,i)=>n+(sameAnswer(answers[i],q.correct)?1:0),0);}
export function createExam({contestId,grade,stage='1',mode='short',seed=Date.now(),recent=[]}){
 if(!['short','ten','full'].includes(mode)) throw Error('Nieobsługiwany tryb');
 const p=profileFor(contestId,grade,stage), count=mode==='full'?p.count:Math.min(mode==='ten'?10:5,p.count);
 const qs=makeQuestions(contestId,grade,count,seed,{stage,options:p.options,recent});
 for(const [i,x] of qs.entries()){
  x.type=p.type;
  x.points=p.scoring==='quarter'?3+Math.floor(i*3/count):p.scoring==='decisions'?4:contestId==='puchacz'?puchaczFormat.schedules[p.stage][String(p.grade)][i]:1;
  if(p.type==='multi'||p.type==='tf'){
   const z=x.correct;
   const claims=[['Wynik jest liczbą parzystą.',z%2===0],['Wynik jest większy od '+(z-1)+'.',true],['Wynik jest mniejszy od '+(z-2)+'.',false],['Wynik jest równy '+z+'.',true]];
   x.numericCorrect=z;
   const selected=shuffle(claims,rng(Number(seed)+i*101));
   if(p.type==='tf') selected.splice(3);
   x.options=selected.map(v=>v[0]);
   x.correct=p.type==='tf'?selected.map(v=>v[1]?'T':'N'):selected.flatMap((v,j)=>v[1]?[j]:[]);
   x.prompt+=' '+(p.type==='tf'?'Oceń każde zdanie o wyniku: T albo N.':'Zaznacz wszystkie prawdziwe zdania o wyniku.');
  }
 }
 const startPoints=p.scoring==='quarter'?count:p.scoring==='decisions'?count*4:0;
 return {id:globalThis.crypto?.randomUUID?.()||`${seed}-${Math.random()}`,version:VERSION,profile:p,mode,questions:qs,startPoints,maxPoints:startPoints+qs.reduce((n,q)=>n+q.points,0),rankingEligible:false,isDemoOffline:true};
}
export function evaluateExam(exam,answers){
 const details=exam.questions.map(x=>{
  const a=answers[x.id];
  const skipped=a===undefined||a===null||a===''||(Array.isArray(a)&&(a.length===0||a.every(v=>v==='')));
  let points=0,correct=false;
  if(!skipped){
   if(x.type==='tf'){
    const right=x.correct.reduce((n,v,i)=>n+(a?.[i]===v?1:0),0);correct=right===3;points=right===3?1:right===2?0.5:0;
   }else if(exam.profile.scoring==='fenek'){
    const sel=a==='NONE'?[]:Array.isArray(a)?a:[];
    correct=x.correct.length===0?sel.length===0:(sel.length>0&&sel.every(j=>x.correct.includes(j)));
    points=correct?x.points:0;
   }else{
    correct=sameAnswer(a,x.correct);
    if(exam.profile.scoring==='decisions'){points=x.options.reduce((n,_,j)=>n+(((Array.isArray(a)&&a.includes(j))===x.correct.includes(j))?1:-1),0);correct=points===x.options.length;}
    else points=correct?x.points:exam.profile.scoring==='quarter'?-x.points/4:exam.profile.scoring==='plusminus'?-x.points:0;
   }
  }
  return {id:x.id,answer:a??null,correct,skipped,points};
 });
 const earnedPoints=details.reduce((n,x)=>n+x.points,0),totalPoints=exam.startPoints+earnedPoints;
 return {details,startPoints:exam.startPoints,earnedPoints,totalPoints,maxPoints:exam.maxPoints,percentage:Math.max(0,Math.min(100,100*totalPoints/exam.maxPoints)),correctCount:details.filter(x=>x.correct).length,skippedCount:details.filter(x=>x.skipped).length,wrongCount:details.filter(x=>!x.correct&&!x.skipped).length,totalQuestions:exam.questions.length};
}
export function rankingKey(exam){const p=exam.profile;return {schemaVersion:'1.0',contestId:p.contestId,editionId:p.editionId,grade:p.grade,category:p.category,stage:p.stage,mode:exam.mode,scoringModel:`practice-${p.scoring}`,profileVersion:p.profileVersion};}
