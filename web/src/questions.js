// Audited contests use their category/grade source bank; other contests stay unchanged.
import * as legacy from './generic-questions.js';
import {catalog,alfikProfile,selectAlfik,ALFIK_VERSION} from './alfik-core.js';
import {alfikVisual} from './alfik-visual.js';
import {kangurProfile,selectKangur,KANGUR_VERSION} from './kangur-core.js';
import {catalog as leonCatalog,leonProfile,selectLeon,LEON_VERSION} from './leon-core.js';
import {omjProfile,selectOmjTest,selectOmjOpen,OMJ_VERSION} from './omj-core.js';
import {olimpusProfile,selectOlimpus,olimpusSingleChoice,OLIMPUS_VERSION} from './olimpus-core.js';
import {catalog as logikaCatalog,logikaLevel,selectLogika,LOGIKA_VERSION} from './logika-core.js';
import {catalog as fenekCatalog,selectFenek,FENEK_VERSION} from './fenek-core.js';
import {sourceVisual,visualTargetFull} from './source-visual.js';
export {VERSION,contests,counted,normalNumber,sameAnswer,score,evaluateExam,rankingKey} from './generic-questions.js';
export function profileFor(contestId,grade,stage='1'){
  const omjOpen=contestId==='omj'&&(String(stage).toLowerCase()==='open'||String(stage).toLowerCase().includes('otwarte'));
  const profile=legacy.profileFor(contestId,grade,omjOpen||(contestId==='olimpus'&&String(stage)==='zima')?'1':stage);
  if(contestId==='kangur'){
    if(String(stage)!=='1')throw Error('Kangur nie ma wybranego etapu.');
    const p=kangurProfile(Number(grade));
    return {...profile,count:p.count,options:5,minutes:75,profileVersion:KANGUR_VERSION,category:p.name,visualTargetFull:visualTargetFull('kangur',Number(grade),p.name),
      editionId:'practice-sources-2023-2025',sourceIds:p.sourceIds,
      notice:'Kangur: autorski trening na podstawie trzech arkuszy tej kategorii z lat 2023-2025. Bank lokalny jest ograniczony; kolejne arkusze rotuja konstrukcje (nigdy z poprzedniego arkusza) z nowymi liczbami. Nie odtwarza wszystkich zadan obrazkowych ani nie potwierdza regulaminu nowej edycji.'};
  }
  if(contestId==='leon'){
    if(String(stage)!=='1')throw Error('LEON nie ma wybranego etapu.');
    const p=leonProfile(Number(grade));
    return {...profile,count:p.count,options:4,minutes:p.durationMinutes,type:'multi',scoring:'unit',profileVersion:LEON_VERSION,visualTargetFull:visualTargetFull('leon',Number(grade),'1'),
      editionId:'2025-spring-source-practice',sourceIds:p.sourceIds,
      notice:'LEON: trening z jednego dostarczonego arkusza Wiosna 2025 dla tej klasy. Liczba zadań i A-D pochodzą ze źródła; 45 minut pozostaje ustawieniem treningowym, bo PDF nie podaje czasu. Źródło miesza zadania z jedną i kilkoma poprawnymi odpowiedziami; lokalny bank jest samowystarczalnym podzbiorem z jedną poprawną odpowiedzią.'};
  }
  if(contestId==='logika'){
    if(String(stage)!=='1')throw Error('Logika nie ma wybranego etapu.');
    const p=logikaCatalog.profile,level=logikaLevel(Number(grade));
    return {...profile,count:p.questionCount,options:p.optionCount,minutes:p.durationMinutes,type:'multi',scoring:'decisions',
      profileVersion:LOGIKA_VERSION,editionId:'logika-2026-27-practice',category:`Poziom ${level} (kl. ${p.levels[level][0]}–${p.levels[level].at(-1)})`,stage:'1',visualTargetFull:0,
      notice:'Olimpus Logika (Olimpiada Zadań Logicznych): 26 pytań, 4 odpowiedzi A-D, z których poprawna jest jedna, dwie, trzy lub wszystkie, 45 minut. Start 104 pkt, +1/-1 za każdą decyzję, pominięte pytanie 0 pkt (maks. 208). Zadania autorskie, zgodne z regulaminem 2026/27.'};
  }
  if(contestId==='fenek'){
    if(String(stage)!=='1')throw Error('Fenek nie ma wybranego etapu.');
    const p=fenekCatalog.profile;
    return {...profile,count:p.questionCount,options:p.optionCount,minutes:p.durationMinutes,type:'multi',scoring:'fenek',
      profileVersion:FENEK_VERSION,editionId:'fenek-2026-27-practice',category:`Fenek – klasa ${grade}`,stage:'1',visualTargetFull:0,
      notice:'Fenek (Ogólnopolski Konkurs Przedmiotowy): 24 zadania zamknięte A-D i 45 minut. Większość zadań ma jedną poprawną odpowiedź; część poleceń każe zaznaczyć wszystkie poprawne — może ich być zero, jedna, kilka albo wszystkie cztery. Punkt za zadanie tylko wtedy, gdy zaznaczono wyłącznie poprawne opcje (i tylko je); start 0 pkt, maks. 24. Zadania autorskie, wzorowane na publicznie opisanym formacie i regulaminie 2026/27, bez kopiowania PDF-ów arkuszy.'};
  }
  if(contestId==='olimpus'){
    if(!['1','zima'].includes(String(stage)))throw Error('Olimpus nie ma wybranego etapu.');
    const p=olimpusProfile(Number(grade));
    // Regulamin 2026/27, sesja zimowa: 30 pytań jednokrotnego wyboru A-D, 80 min, start 30 pkt, +1/-1/0.
    if(String(stage)==='zima')return {...profile,count:p.count,options:4,minutes:80,type:'single',scoring:'plusminus',
      profileVersion:OLIMPUS_VERSION,editionId:'winter-2026-27-practice',category:'Matematyka · sesja zimowa',stage:'zima',
      sourceIds:p.sourceIds,visualTargetFull:p.visualTargetFull,
      notice:'Olimpus matematyka, sesja zimowa: 30 pytań jednokrotnego wyboru A-D i 80 minut (regulamin 2026/27). Start 30 pkt, +1 za poprawną odpowiedź, -1 za błędną, 0 za brak odpowiedzi. Treści z banku sesji jesiennej dla tej klasy.'};
    return {...profile,count:p.count,options:p.optionCount,minutes:p.durationMinutes,type:'multi',scoring:'decisions',
      profileVersion:OLIMPUS_VERSION,editionId:'autumn-2026-source-profile',category:'Matematyka · sesja jesienna',stage:'1',
      sourceIds:p.sourceIds,visualTargetFull:p.visualTargetFull,
      notice:'Olimpus matematyka: profil 2026 ma 30 pytań, 4 decyzje A-D i 80 minut. Żadna, jedna, kilka albo wszystkie odpowiedzi mogą być poprawne. Wstrzymanie się od całego pytania daje 0 pkt; trening odwzorowuje 120 pkt startowych oraz +1/-1 za każdą decyzję. Matryca treści korzysta z dostarczonych arkuszy 2024 i 2025 dla tej klasy.'};
  }
  if(contestId==='omj'){
    if(Number(grade)<6||Number(grade)>8)throw Error('Nieobsługiwana klasa OMJ.');
    const mode=omjOpen?'open':'test',p=omjProfile(mode);
    return {...profile,count:p.questionCount,options:mode==='test'?3:0,minutes:p.durationMinutes,
      type:mode==='test'?'tf':'open_reasoning',scoring:mode==='test'?'omj':'omj_open',
      profileVersion:OMJ_VERSION,editionId:mode==='test'?'22-test-2026-source':'21-open-2025-source',
      category:mode==='test'?'Część testowa':'Zadania otwarte I stopnia',stage:mode,omjMode:mode,sourceIds:[p.sourceId],
      notice:mode==='test'
        ?'OMJ: źródłowy profil XXII 2026 — 15 zadań, po trzy decyzje T/N, 75 minut. Matryca jest wspólna dla klas 6–8; klasa steruje tylko trudnością treningu.'
        :'OMJ: najnowszy kompletny dostarczony profil otwarty to XXI 2025 — 7 zadań, 100 minut i skala 3/1/0. Ocena AI jest treningowa, nie oficjalna.'};
  }
  if(contestId==='puchacz')return {...profile,visualTargetFull:visualTargetFull('puchacz',Number(grade),String(stage))};
  if(contestId!=='alfik')return profile;
  const p=alfikProfile(Number(grade));
  return {...profile,count:p.questionCount,options:p.optionCount,minutes:p.durationMinutes,
    profileVersion:ALFIK_VERSION,editionId:p.edition,visualTargetFull:p.visualTargetFull,
    notice:'Alfik: trening oparty na wszystkich dost\u0119pnych arkuszach szko\u0142y podstawowej z w\u0142a\u015bciwej klasy, z rozdzieleniem rocznik\u00f3w. Aktualny format 2026/27. Bank lokalny jest sko\u0144czony; po wykorzystaniu nowych wzorc\u00f3w wybierz AI. Nie odtwarza wszystkich rysunkowych zada\u0144 konkursu.',
    sourceIds:p.sourceIds};
}
function pointsFor(count){return Array.from({length:count},(_,i)=>3+Math.min(2,Math.floor(i*3/count)))}
export function makeQuestions(contestId,grade,count=5,seed=Date.now(),settings={}){
  if(contestId==='kangur'){
    const p=profileFor(contestId,grade,settings.stage||'1');
    if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawidlowa liczba zadan Kangura.');
    const hints=[...new Set((settings.recent||[]).map(x=>String(x).replace(/^kangur:/,'')))].filter(id=>kangurProfile(Number(grade)).familyIds.includes(id));
    return selectKangur(Number(grade),pointsFor(count),Number(seed),hints.length?[hints]:[],settings.level||0)
      .map((r,i)=>({id:`${KANGUR_VERSION}-${Number(seed)}-${i}`,type:'single',points:r.points,template:'kangur:'+r.family,
        skill:r.topic,prompt:r.prompt,visual:sourceVisual('kangur',r.family,r.values,r.prompt),correct:r.answer,numericCorrect:r.answer,options:r.options,explanation:r.solution}));
  }
  if(contestId==='leon'){
    const p=profileFor(contestId,grade,settings.stage||'1');
    if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawidłowa liczba zadań LEON.');
    const hints=[...new Set((settings.recent||[]).map(x=>String(x).replace(/^leon:/,'')))].filter(id=>leonProfile(Number(grade)).familyIds.includes(id));
    return selectLeon(Number(grade),count,Number(seed),hints.length?[hints]:[],settings.level||0)
      .map((r,i)=>({id:LEON_VERSION+'-'+Number(seed)+'-'+i,type:'single',points:1,template:'leon:'+r.family,skill:r.topic,prompt:r.prompt,visual:sourceVisual('leon',r.family,r.values,r.prompt),correct:r.answer,numericCorrect:r.answer,options:r.options,explanation:r.solution}));
  }
  if(contestId==='olimpus'){
    const p=profileFor(contestId,grade,settings.stage||'1');
    if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawidłowa liczba zadań Olimpus.');
    if(p.stage==='zima')return selectOlimpus(Number(grade),count,Number(seed),[],settings.level||0)
      .map((r,i)=>({id:OLIMPUS_VERSION+'-'+Number(seed)+'-'+i,type:'single',points:1,template:'olimpus:'+r.family,
        skill:r.topic,prompt:r.prompt,visual:sourceVisual('olimpus',r.family,r.values,r.prompt),...olimpusSingleChoice(r.answer,Number(seed)+i),numericCorrect:r.answer,explanation:r.solution}));
    return selectOlimpus(Number(grade),count,Number(seed),[],settings.level||0)
      .map((r,i)=>({id:OLIMPUS_VERSION+'-'+Number(seed)+'-'+i,type:'multi',points:4,template:'olimpus:'+r.family,
        skill:r.topic,prompt:r.prompt,visual:sourceVisual('olimpus',r.family,r.values,r.prompt),correct:r.correct,numericCorrect:r.answer,options:r.options,explanation:r.solution}));
  }
  if(contestId==='logika'){
    const p=profileFor(contestId,grade,'1');
    if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawidłowa liczba zadań Logiki.');
    return selectLogika(Number(grade),count,Number(seed),[]).map((r,i)=>({id:LOGIKA_VERSION+'-'+Number(seed)+'-'+i,type:'multi',points:4,template:'logika:'+r.family,
      skill:r.topic,prompt:r.prompt,correct:r.correct,numericCorrect:r.answer,options:r.options,explanation:r.solution}));
  }
  if(contestId==='fenek'){
    const p=profileFor(contestId,grade,'1');
    if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawidłowa liczba zadań Fenka.');
    return selectFenek(Number(grade),count,Number(seed),[]).map((r,i)=>({id:FENEK_VERSION+'-'+Number(seed)+'-'+i,type:'multi',points:1,template:'fenek:'+r.family,
      skill:r.topic,prompt:r.prompt,correct:r.correct,numericCorrect:r.answer,options:r.options,explanation:r.solution}));
  }
  if(contestId==='omj'){
    const p=profileFor(contestId,grade,settings.stage||'1');
    if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawidłowa liczba zadań OMJ.');
    if(p.omjMode==='open')return selectOmjOpen(Number(grade),count,Number(seed),[],settings.level||0)
      .map((r,i)=>({id:OMJ_VERSION+'-open-'+Number(seed)+'-'+i,type:'open_reasoning',points:3,template:'omj-open:'+r.family,
        skill:r.topic,prompt:r.prompt,visual:sourceVisual('omj',r.family,r.values||{},r.prompt),correct:r.answer,options:[],explanation:r.solution}));
    return selectOmjTest(Number(grade),count,Number(seed),[],settings.level||0)
      .map((r,i)=>({id:OMJ_VERSION+'-test-'+Number(seed)+'-'+i,type:'tf',points:1,template:'omj-test:'+r.family,
        skill:r.topic,prompt:r.prompt,visual:sourceVisual('omj',r.family,r.values||{},r.prompt),correct:r.truth.map(v=>v?'T':'N'),numericCorrect:r.answer,options:r.statements,explanation:r.solution}));
  }
  if(contestId!=='alfik')return legacy.makeQuestions(contestId,grade,count,seed,settings);
  const p=profileFor(contestId,grade,settings.stage||'1');
  if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawid\u0142owa liczba zada\u0144 Alfika.');
  const hints=(settings.recent||[]).map(x=>String(x).replace(/^alfik:/,''));
  const validHints=[...new Set(hints)].filter(id=>catalog.profiles.find(x=>x.grade===Number(grade)).allowedFamilies.includes(id));
  const rows=selectAlfik(Number(grade),pointsFor(count),seed,validHints.length?[validHints]:[],settings.level||0);
  return rows.map((r,i)=>({id:`${ALFIK_VERSION}-${Number(seed)}-${i}`,type:'single',points:r.points,template:'alfik:'+r.family,
    skill:r.topic,prompt:r.prompt,visual:alfikVisual(r),correct:r.answer,numericCorrect:r.answer,options:r.options,explanation:r.solution}));
}
export function createExam(config){
  if(!['alfik','kangur','leon','omj','olimpus','logika','fenek'].includes(config.contestId))return legacy.createExam(config);
  const {contestId,grade,mode='short',stage='1',seed=Date.now(),level=0}=config;
  if(!['short','ten','full'].includes(mode))throw Error('Nieobs\u0142ugiwany tryb');
  const profile=profileFor(contestId,grade,stage),count=mode==='full'?profile.count:mode==='ten'?Math.min(10,profile.count):Math.min(5,profile.count);
  // AI receives provisional slots only; offline history is reserved in newSession.
  let questions=makeQuestions(contestId,Number(grade),count,seed,{stage,level});
  if(contestId==='leon'){
    // Regulamin 2026/27 dopuszcza zadania otwarte i za 2 pkt: w pełnym arkuszu trzy ostatnie są otwarte (liczba) po 2 pkt.
    const open=mode==='full'?leonCatalog.openTasks.count:0;
    questions=questions.map((q,i)=>i>=count-open?{...q,type:'numeric',points:leonCatalog.openTasks.points,numericCorrect:q.correct,options:[]}
      :{...q,type:'multi',numericCorrect:q.correct,correct:[q.options.indexOf(q.correct)]});
  }
  const startPoints=['alfik','kangur'].includes(contestId)?count:contestId==='olimpus'?(profile.stage==='zima'?count:count*4):contestId==='logika'?count*4:0;
  return {id:globalThis.crypto?.randomUUID?.()||`${seed}-${Math.random()}`,version:legacy.VERSION,profile,mode,
    questions,startPoints,maxPoints:startPoints+questions.reduce((sum,q)=>sum+q.points,0),rankingEligible:false,
    isDemoOffline:true,...(contestId==='kangur'?{kangurSeed:Number(seed),kangurLevel:level}:contestId==='alfik'?{alfikSeed:Number(seed),alfikLevel:level}:contestId==='leon'?{leonSeed:Number(seed),leonLevel:level}:contestId==='omj'?{omjSeed:Number(seed),omjLevel:level}:contestId==='logika'?{logikaSeed:Number(seed)}:contestId==='fenek'?{fenekSeed:Number(seed)}:{olimpusSeed:Number(seed),olimpusLevel:level})};
}
