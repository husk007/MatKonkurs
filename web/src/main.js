import './style.css';
import {contests,profileFor,createExam,VERSION,rankingKey} from './questions.js';
import {storageKey,readStored,writeStored,newSession,selectAnswer,finishSession,toAttempt,restoreSession,mergeHistory,summary} from './session.js';
import * as cloud from './firebase.js';
import {escapeHtml as e,openPrint} from './print.js';
const app=document.querySelector('#app');
let store;
try{store=window.localStorage;}catch{const memory=new Map();store={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};}
const state={view:'home',user:null,authReady:false,students:[],studentId:'guest',scope:'guest',contest:'leon',grade:3,stage:'1',mode:'full',session:null,history:[],rankings:[],rankKey:null,message:'',busy:false,cloudStatus:'local',profiles:[],libraryState:'loading',settings:readStored(store,'matkonkurs-settings-v2',{largeText:false,timer:false})};
let authEpoch=0;
function scopeFor(){return state.user?`${state.user.uid}:${state.studentId}`:'guest';}
function restore(){state.scope=scopeFor();state.session=restoreSession(readStored(store,storageKey(state.scope,'session'),null),state.scope);state.history=readStored(store,storageKey(state.user?.uid||'guest','history'),[]);state.history=mergeHistory(Array.isArray(state.history)?state.history:[],[]);}
function persist(){if(state.session&&!writeStored(store,storageKey(state.scope,'session'),state.session))state.message='Przeglądarka nie pozwala zapisać sesji. Nie zamykaj tej karty przed zakończeniem.';}
function historyForStudent(){return state.history.filter(x=>x?.studentId===state.studentId);}
function currentProfile(){return profileFor(state.contest,state.grade,state.stage);}
function navigate(view){state.view=view;state.message='';render();window.scrollTo(0,0);}
function button(label,action,cls='secondary',extra=''){return `<button class="button ${cls}" data-action="${action}" ${extra}>${label}</button>`;}
function setMessage(text){state.message=text;render();}
function currentQuestion(){return state.session?.exam.questions[state.session.index];}
function profileSelect(){return state.user?`<label>Profil ucznia<select id="student">${state.students.map(s=>`<option value="${e(s.studentId)}" ${s.studentId===state.studentId?'selected':''}>${e(s.displayName)}</option>`).join('')}</select></label>`:'<p class="muted">Tryb gościa: postępy zostaną tylko na tym urządzeniu.</p>';}
function home(){
 const p=currentProfile();
 return `<section class="hero"><p class="eyebrow">MATEMATYKA KROK PO KROKU</p><h1>Myśl odważnie.<br>Rozwiązuj po swojemu.</h1><p>Krótki trening lub arkusz o pełnej długości. Rozwiązuj na ekranie albo przygotuj wydruk.</p></section>
 ${state.session?`<aside class="notice">${state.session.finishedAt===null?'Masz zapisany, niedokończony arkusz.':'Ostatni arkusz jest zapisany wraz z rozwiązaniami.'} ${button(state.session.finishedAt===null?'Wróć do arkusza':'Zobacz ostatni wynik','resume')}</aside>`:''}
 <section class="panel"><h2>Twój arkusz</h2><div class="form-grid">${profileSelect()}
 <label>Konkurs<select id="contest">${contests.map(c=>`<option value="${c.id}" ${state.contest===c.id?'selected':''}>${c.name}</option>`).join('')}</select></label>
 <label>Klasa<select id="grade">${contests.find(c=>c.id===state.contest).grades.map(g=>`<option value="${g}" ${state.grade===g?'selected':''}>${g}</option>`).join('')}</select></label>
 ${state.contest==='puchacz'?`<label>Etap<select id="stage">${[1,2,3].map(i=>`<option value="${i}" ${state.stage===String(i)?'selected':''}>Etap ${i}</option>`).join('')}</select></label>`:''}
 <label>Długość<select id="mode"><option value="short" ${state.mode==='short'?'selected':''}>5 zadań</option><option value="ten" ${state.mode==='ten'?'selected':''}>10 zadań</option><option value="full" ${state.mode==='full'?'selected':''}>Pełny trening: ${p.count} zadań</option></select></label></div>
 <p>${e(p.category)}. Czas profilu: ${p.minutes} minut. ${p.type==='multi'?'Zadania z wieloma poprawnymi odpowiedziami.':p.type==='numeric'?'Wpisywanie odpowiedzi liczbowej.':p.type==='tf'?'Trzy oceny T/N w zadaniu.':'Jedna poprawna odpowiedź.'}</p>
 <p class="notice">${e(p.notice)} Wyniki tego generatora nie trafiają do rankingu centralnego.</p>
 ${button('Utwórz arkusz','start','primary',state.authReady?'':'disabled')} ${!state.user?button('Zaloguj się, aby zapisywać postępy','account'):''}</section>`;
}
function answerInputs(q,a){
 if(q.type==='numeric')return `<label>Twoja odpowiedź<input id="numeric-answer" inputmode="decimal" autocomplete="off" maxlength="100" value="${e(a??'')}"></label>`;
 if(q.type==='tf')return `<div class="answers">${q.options.map((v,i)=>`<label class="statement">${e(v)}<select data-tf="${i}"><option value="">Wybierz</option><option value="T" ${a?.[i]==='T'?'selected':''}>T — prawda</option><option value="N" ${a?.[i]==='N'?'selected':''}>N — fałsz</option></select></label>`).join('')}</div>`;
 if(q.type==='multi')return `<fieldset class="answers"><legend>Zaznacz wszystkie poprawne odpowiedzi.</legend>${q.options.map((v,i)=>`<label class="answer"><input type="checkbox" data-multi="${i}" ${a?.includes(i)?'checked':''}><strong>${String.fromCharCode(65+i)}</strong><span>${e(v)}</span></label>`).join('')}</fieldset>`;
 return `<div class="answers" role="group" aria-label="Odpowiedzi">${q.options.map((v,i)=>`<button class="answer ${String(a)===String(v)?'active':''}" data-answer="${e(v)}" aria-pressed="${String(a)===String(v)}"><strong>${String.fromCharCode(65+i)}</strong><span>${e(v)}</span></button>`).join('')}</div>`;
}
function quiz(){
 const s=state.session,q=currentQuestion();if(!s||!q)return home();
 const done=Object.keys(s.answers).filter(k=>{const a=s.answers[k];return a!==''&&a!==null&&(!Array.isArray(a)||a.some(v=>v!==''));}).length;
 return `<div class="flow-top">${button('← Zapisz i wróć','home')}<span>${e(s.exam.profile.contestId)} · klasa ${s.exam.profile.grade}</span></div>
 <div class="progress" role="progressbar" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${s.exam.questions.length}"><span style="width:${done/s.exam.questions.length*100}%"></span></div>
 <p id="clock" class="muted" aria-live="off"></p><section class="panel quiz"><p class="eyebrow">ZADANIE ${s.index+1} / ${s.exam.questions.length} · ${q.points} PKT</p><h2>${e(q.prompt)}</h2>${answerInputs(q,s.answers[q.id])}
 <div class="actions">${button('Wstecz','previous','secondary',s.index===0?'disabled':'')}${button(s.index===s.exam.questions.length-1?'Zakończ i zobacz wynik':'Dalej','next','primary')}${button('Wyczyść odpowiedź','clear')}</div><p class="muted">Możesz pominąć zadanie i do niego wrócić. Odpowiedzi zapisują się automatycznie.</p></section>
 <nav class="question-nav" aria-label="Przejdź do zadania">${s.exam.questions.map((x,i)=>`<button data-jump="${i}" class="${i===s.index?'active':''}" aria-label="Zadanie ${i+1}">${i+1}${s.answers[x.id]!==undefined?' •':''}</button>`).join('')}</nav>
 <div class="actions">${button('Arkusz do druku / PDF','print')}</div><p class="muted">${e(s.exam.profile.notice)}</p>`;
}
function answerLabel(q,a){if(a===null||a===undefined||a===''||(Array.isArray(a)&&a.length===0))return 'Brak odpowiedzi';if(q.type==='multi')return a.map(i=>String.fromCharCode(65+i)).join(', ');if(q.type==='tf')return a.map(v=>v||'—').join(', ');return String(a);}
function result(){
 const s=state.session;if(!s?.result)return home();const r=s.result;
 return `<section class="panel"><p class="eyebrow">ARKUSZ ZAKOŃCZONY</p><h1>Twój wynik</h1><p class="score">${r.totalPoints.toLocaleString('pl-PL')} <span>/ ${r.maxPoints} pkt</span></p><p>Poprawne: ${r.correctCount}. Błędne lub częściowe: ${r.wrongCount}. Pominięte: ${r.skippedCount}.</p><p>Punkty startowe: ${r.startPoints}; punkty za odpowiedzi: ${r.earnedPoints.toLocaleString('pl-PL')}.</p><p class="muted">${e(s.exam.profile.notice)}</p><div class="actions">${button('Nowy arkusz','home','primary')}${button('Arkusz bez odpowiedzi / PDF','print')}${button('Rozwiązania / PDF','print-solutions')}${button('Historia i postępy','history')}</div></section>
 <div class="review">${s.exam.questions.map((q,i)=>{const d=r.details[i];return `<article class="panel"><p class="eyebrow">Zadanie ${i+1} · ${d.correct?'Poprawnie':d.skipped?'Pominięte':'Sprawdź rozwiązanie'} · ${d.points} pkt</p><h2>${e(q.prompt)}</h2><p>Twoja odpowiedź: <strong>${e(answerLabel(q,d.answer))}</strong></p><p>Poprawna odpowiedź: <strong>${e(answerLabel(q,q.correct))}</strong></p><p>${e(q.explanation)}</p></article>`;}).join('')}</div>`;
}
function history(){
 const rows=historyForStudent(),stats=summary(rows);
 const legacy=!state.user?readStored(store,'matkonkurs-web-history',[]):[];
 return `<h1>Historia i postępy</h1>${profileSelect()}<p class="muted">${state.user?'Prywatna historia na Twoim koncie. Synchronizowane są podsumowania; szczegółowe rozwiązania ostatniego arkusza pozostają na tym urządzeniu.':'Historia gościa jest zapisana tylko w tej przeglądarce.'} ${state.user?'Status synchronizacji: '+e(state.cloudStatus)+'.':''}</p>
 <div class="stats"><div>Arkusze<strong>${stats.total}</strong></div><div>Średnia<strong>${stats.average.toFixed(0)}%</strong></div><div>Najlepszy wynik<strong>${stats.best.toFixed(0)}%</strong></div></div><p class="muted">To przegląd treningów, nie ranking. Wyników różnych konkursów i trybów nie należy traktować jako równoważnych.</p>
 <div class="actions">${state.user?button('Synchronizuj teraz','sync'):''}${button('Pobierz kopię historii JSON','export')}</div>
 ${rows.map(x=>`<article class="panel"><p class="eyebrow">${e(x.rankingKey.contestId)} · klasa ${x.rankingKey.grade} · ${e(x.rankingKey.mode)}</p><h2>${x.totalPoints} / ${x.maxPoints} pkt</h2><p>${e(new Date(x.completedAt).toLocaleString('pl-PL'))}</p><small>Profil: ${e(x.rankingKey.profileVersion)}. Trening nierankingowy.</small>${button('Usuń ten wynik','delete-attempt','plain',`data-id="${e(x.attemptId)}"`)}</article>`).join('')||'<section class="panel">Nie ma jeszcze ukończonych arkuszy dla tego profilu.</section>'}
 ${Array.isArray(legacy)&&legacy.length?`<details class="panel"><summary>Starsza historia z pierwszej wersji (${legacy.length})</summary><p>Nie jest przypisana do konta ani do rankingu.</p>${legacy.map(x=>`<p>${e(x.contest)}: ${Number(x.score)} / ${Number(x.total)} · ${e(x.date)}</p>`).join('')}</details>`:''}`;
}
function account(){
 return `<h1>Konto i profile uczniów</h1><p>Konto należy do rodzica lub opiekuna. Dla ucznia wystarczy pseudonim; nie podawaj nazwiska ani danych szkoły.</p>${!cloud.configured?'<p class="notice">Firebase nie jest skonfigurowany. Dostępny jest trening gościa.</p>':''}
 ${state.user?`<section class="panel"><p>Zalogowano: ${e(state.user.email||'konto Google')}</p>${button('Wyloguj','logout')}</section><section class="panel"><h2>Profile</h2>${state.students.map(s=>`<p>${e(s.displayName)} ${s.studentId===state.studentId?'— wybrany':''} ${button('Zmień pseudonim','rename-student','plain',`data-id="${e(s.studentId)}"`)}</p>`).join('')}<form id="student-form"><label>Pseudonim nowego ucznia<input name="displayName" required maxlength="80" autocomplete="off"></label><button class="button primary" type="submit">Dodaj profil</button></form></section>`:
 `<section class="panel">${button('Zaloguj przez Google','google','primary',cloud.configured?'':'disabled')}<p>Albo użyj e-maila i hasła do MatKonkurs:</p><form id="auth-form"><label>E-mail<input name="email" type="email" autocomplete="email" required></label><label>Hasło<input name="password" type="password" autocomplete="current-password" minlength="6" required></label><div class="actions"><button name="intent" value="login" class="button primary" ${cloud.configured?'':'disabled'}>Zaloguj</button><button name="intent" value="register" class="button secondary" ${cloud.configured?'':'disabled'}>Utwórz konto</button></div></form>${button('Przypomnij hasło','reset-password','plain')}<p class="muted">Nie wpisuj tu hasła do poczty — użyj hasła utworzonego dla tej aplikacji.</p></section>`}`;
}
function settings(){return `<h1>Ustawienia</h1><section class="panel"><label class="check"><input type="checkbox" id="large-text" ${state.settings.largeText?'checked':''}>Większy tekst</label><label class="check"><input type="checkbox" id="use-timer" ${state.settings.timer?'checked':''}>Limit czasu dla nowych pełnych arkuszy</label><p class="muted">Po upływie czasu arkusz zostanie zakończony z zapisanymi odpowiedziami.</p></section><section class="panel"><h2>Dane i materiały</h2><div class="actions">${button('Biblioteka profili','library')}${button('Kopia historii JSON','export')}${button('Konto i profile','account')}</div><p>Import referencyjnego PDF z pliku lub linku i analiza AI są jeszcze funkcjami Androida. Ich przeniesienie na WWW wymaga bezpiecznego API importu; nie wysyłamy surowych arkuszy do publicznej bazy.</p></section><section class="panel"><h2>Zakres tej wersji</h2><p>Generator: ${VERSION}. Arkusze są lokalnym treningiem. Centralny generator AI, Mistrz Gry, ocena dowodów OMJ oraz synchronizacja historii z aplikacją Android pozostają do wdrożenia.</p><p>Wyniki ucznia nie są publiczne. Udział w rankingu nie jest włączany automatycznie.</p></section>`;}
function rankings(){
 const verified=state.history.filter(x=>x.rankingEligible===true&&x.isDemoOffline===false);
 const keys=[...new Map(verified.map(x=>[JSON.stringify(x.rankingKey),x.rankingKey])).values()];
 const key=state.rankKey;
 return `<h1>Ranking centralny</h1><p>Porównywane są wyłącznie wyniki ocenione przez serwer, zgodne pod względem konkursu, edycji, klasy, kategorii, etapu, trybu, punktacji i wersji profilu.</p><div class="notice">Trening lokalny z tej wersji nie jest zgłaszany do rankingu. Publikowanie wyników wymaga wspólnego generatora i oceny po stronie serwera (WP-07, WP-08, WP-17). Nie pokazujemy fikcyjnych wyników.</div>${!state.user?button('Zaloguj się','account'):''}${keys.length?`<label>Porównaj zweryfikowany wynik<select id="ranking-key"><option value="">Wybierz</option>${keys.map((k,i)=>`<option value="${i}">${e(k.contestId)} | klasa ${k.grade} | ${e(k.mode)} | ${e(k.profileVersion)}</option>`).join('')}</select></label>`:''}${key?`<p>Filtr: ${e(key.contestId)}, klasa ${key.grade}, ${e(key.mode)}, profil ${e(key.profileVersion)}.</p>${button('Odśwież ranking','load-ranking')}${state.rankings.map((x,i)=>`<article class="panel">${i+1}. ${e(x.displayName||'Uczestnik')} — ${Number(x.percentage).toFixed(1)}%</article>`).join('')}`:''}`;
}
function library(){return `<h1>Biblioteka profili</h1><p>To abstrakcyjne informacje o konkursach, nie katalog historycznych PDF-ów.</p><section class="panel">${state.libraryState==='ready'?'Liczba wczytanych profili: '+state.profiles.length:state.libraryState==='loading'?'Wczytywanie...':state.libraryState==='unconfigured'?'Brak konfiguracji Firebase.':'Nie udało się wczytać profili. Sprawdź konfigurację, reguły i App Check.'}</section>`;}
function render(){
 document.documentElement.classList.toggle('large-text',Boolean(state.settings.largeText));
 const views={home,quiz,result,history,account,settings,rankings,library};
 app.innerHTML=`<div class="shell"><header><a class="brand" href="#" data-action="home">Mat<span>Konkurs</span></a><nav aria-label="Nawigacja">${['home','history','rankings','settings','account'].map((v,i)=>`<button class="plain ${state.view===v?'current':''}" data-action="${v}">${['Konkursy','Postępy','Ranking','Ustawienia',state.user?'Konto':'Zaloguj'][i]}</button>`).join('')}</nav></header><main>${!navigator.onLine?'<p class="notice">Brak internetu. Trening działa lokalnie; synchronizację ponowisz po odzyskaniu sieci.</p>':''}<div role="status" class="message">${e(state.message)}</div>${state.busy?'<p role="status">Trwa operacja...</p>':''}${(views[state.view]||home)()}</main><footer><strong>MatKonkurs</strong><p>Niezależny trening, nie oficjalna strona organizatorów konkursów.</p><small>${VERSION}</small></footer></div>`;
 for(const el of app.querySelectorAll('[data-action]'))el.addEventListener('click',ev=>{ev.preventDefault();runAction(el.dataset.action,el.dataset);});
 for(const id of ['contest','grade','stage','mode'])app.querySelector('#'+id)?.addEventListener('change',ev=>{state[id]=id==='grade'?Number(ev.target.value):ev.target.value;if(id==='contest'){state.stage='1';if(!contests.find(c=>c.id===state.contest).grades.includes(state.grade))state.grade=contests.find(c=>c.id===state.contest).grades[0];}render();});
 app.querySelector('#ranking-key')?.addEventListener('change',ev=>{if(ev.target.value==='')return;const verified=state.history.filter(x=>x.rankingEligible===true&&x.isDemoOffline===false);const keys=[...new Map(verified.map(x=>[JSON.stringify(x.rankingKey),x.rankingKey])).values()];state.rankKey=keys[Number(ev.target.value)];runAction('load-ranking');});
 app.querySelector('#student')?.addEventListener('change',ev=>{persist();state.studentId=ev.target.value;writeStored(store,storageKey(state.user.uid,'selected'),state.studentId);restore();render();});
 for(const el of app.querySelectorAll('[data-answer]'))el.addEventListener('click',()=>{const q=currentQuestion();selectAnswer(state.session,q.id,el.dataset.answer);persist();for(const b of app.querySelectorAll('[data-answer]')){b.classList.toggle('active',b===el);b.setAttribute('aria-pressed',String(b===el));}});
 for(const el of app.querySelectorAll('[data-multi],[data-tf],#numeric-answer'))el.addEventListener(el.matches('#numeric-answer')?'input':'change',commitCurrent);
 for(const el of app.querySelectorAll('[data-jump]'))el.addEventListener('click',()=>{commitCurrent();state.session.index=Number(el.dataset.jump);persist();render();window.scrollTo(0,0);});
 app.querySelector('#large-text')?.addEventListener('change',ev=>{state.settings.largeText=ev.target.checked;writeStored(store,'matkonkurs-settings-v2',state.settings);render();});
 app.querySelector('#use-timer')?.addEventListener('change',ev=>{state.settings.timer=ev.target.checked;writeStored(store,'matkonkurs-settings-v2',state.settings);});
 app.querySelector('#auth-form')?.addEventListener('submit',ev=>{ev.preventDefault();const data=new FormData(ev.target),intent=ev.submitter?.value;runAsync(async()=>{await (intent==='register'?cloud.registerEmail:cloud.loginEmail)(String(data.get('email')).trim(),String(data.get('password')));state.message=intent==='register'?'Konto utworzone. Sprawdź e-mail weryfikacyjny.':'Zalogowano.';});});
 app.querySelector('#student-form')?.addEventListener('submit',ev=>{ev.preventDefault();const name=new FormData(ev.target).get('displayName');runAsync(async()=>{const student=await cloud.saveStudent(name);state.students=await cloud.listStudents();state.studentId=student.studentId;writeStored(store,storageKey(state.user.uid,'selected'),student.studentId);restore();state.message='Profil zapisany.';});});
 tick();
}
function commitCurrent(){
 if(state.view!=='quiz'||state.session?.finishedAt!==null)return;
 const q=currentQuestion();let a;
 if(q.type==='numeric')a=app.querySelector('#numeric-answer')?.value??'';
 if(q.type==='multi')a=[...app.querySelectorAll('[data-multi]:checked')].map(x=>Number(x.dataset.multi));
 if(q.type==='tf')a=[...app.querySelectorAll('[data-tf]')].map(x=>x.value);
 if(a!==undefined)selectAnswer(state.session,q.id,a);persist();
}
async function runAsync(fn){if(state.busy)return;state.busy=true;state.message='';render();try{await fn();}catch(error){state.message=cloud.friendlyError(error);}finally{state.busy=false;render();}}
function queueAttempt(payload){const key=storageKey(state.user.uid,'pending'),pending=readStored(store,key,[]);writeStored(store,key,mergeHistory([payload],Array.isArray(pending)?pending:[]));}
let syncing=null;
function sync(){const uid=state.user?.uid;if(syncing?.uid===uid)return syncing.promise;const record={uid,promise:null};record.promise=syncImpl().finally(()=>{if(syncing===record)syncing=null;});syncing=record;return record.promise;}
async function syncImpl(){
 if(!state.user)return;
 const uid=state.user.uid,epoch=authEpoch,key=storageKey(uid,'pending');state.cloudStatus='synchronizowanie';
 const data=readStored(store,key,[]),pending=Array.isArray(data)?data:[];
 for(const row of pending){if(state.user?.uid!==uid)return;await cloud.saveAttempt(row,uid);const latest=readStored(store,key,[]);writeStored(store,key,latest.filter(x=>x.attemptId!==row.attemptId));}
 const remote=await cloud.loadHistory();if(state.user?.uid!==uid||epoch!==authEpoch)return;
 state.history=mergeHistory(state.history,remote);writeStored(store,storageKey(uid,'history'),state.history);state.cloudStatus='zsynchronizowano';
}
function finish(){
 const s=state.session;if(!s||s.finishedAt!==null){state.view='result';render();return;}
 commitCurrent();finishSession(s);persist();
 const payload=toAttempt(s,state.studentId);state.history=mergeHistory([payload],state.history);writeStored(store,storageKey(state.user?.uid||'guest','history'),state.history);
 if(state.user){queueAttempt(payload);state.cloudStatus='oczekuje na synchronizację';sync().then(()=>{if(state.view==='result'||state.view==='history')render();}).catch(error=>{state.cloudStatus='zapis lokalny; synchronizacja oczekuje';state.message=cloud.friendlyError(error);render();});}
 state.view='result';render();window.scrollTo(0,0);
}
function tick(){const s=state.session;if(state.view!=='quiz'||!s||s.finishedAt!==null)return;const seconds=Math.floor((Date.now()-s.startedAt)/1000),clock=app.querySelector('#clock');if(s.timeLimitSeconds){const left=Math.max(0,s.timeLimitSeconds-seconds);if(clock)clock.textContent=`Pozostały czas: ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;if(left===0)queueMicrotask(finish);}else if(clock)clock.textContent=`Czas pracy: ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;}
function runAction(action,data={}){
 if(state.busy)return;
 try{
 if(['home','history','settings','account','rankings','library'].includes(action)){commitCurrent();navigate(action);return;}
 if(action==='start'){
  if(state.user&&!state.students.some(s=>s.studentId===state.studentId)){navigate('account');setMessage('Dodaj lub wybierz profil ucznia.');return;}
  if(state.session?.finishedAt===null&&!confirm('Masz niedokończony arkusz. Zastąpić go nowym?'))return;
  const recent=readStored(store,storageKey(state.scope,'recent'),[]),exam=createExam({contestId:state.contest,grade:state.grade,stage:state.stage,mode:state.mode,recent:Array.isArray(recent)?recent:[]});
  state.session=newSession(exam,state.scope);state.session.timeLimitSeconds=state.settings.timer&&state.mode==='full'?exam.profile.minutes*60:null;writeStored(store,storageKey(state.scope,'recent'),exam.questions.map(q=>q.template));persist();navigate('quiz');return;
 }
 if(action==='resume'){navigate(state.session?.finishedAt===null?'quiz':'result');return;}
 if(action==='next'||action==='previous'){commitCurrent();if(action==='next'&&state.session.index===state.session.exam.questions.length-1){const blanks=state.session.exam.questions.filter(q=>{const a=state.session.answers[q.id];return a===undefined||a===''||(Array.isArray(a)&&(!a.length||a.some(v=>v==='')));}).length;if(blanks&&!confirm(`Arkusz zawiera nieuzupełnione odpowiedzi (${blanks}). Zakończyć mimo to?`))return;finish();return;}state.session.index=Math.max(0,Math.min(state.session.exam.questions.length-1,state.session.index+(action==='next'?1:-1)));persist();render();window.scrollTo(0,0);return;}
 if(action==='clear'){delete state.session.answers[currentQuestion().id];persist();render();return;}
 if(action==='print'||action==='print-solutions'){commitCurrent();openPrint(state.session,action==='print-solutions');return;}
 if(action==='google'){runAsync(()=>cloud.loginGoogle());return;}
 if(action==='logout'){commitCurrent();runAsync(()=>cloud.logout());return;}
 if(action==='reset-password'){const email=app.querySelector('[name="email"]')?.value?.trim();if(!email){setMessage('Wpisz e-mail w formularzu.');return;}runAsync(async()=>{await cloud.resetPassword(email);state.message='Jeżeli konto istnieje, otrzymasz wiadomość z instrukcją resetowania hasła.';});return;}
 if(action==='rename-student'){const s=state.students.find(x=>x.studentId===data.id),name=prompt('Nowy pseudonim',s?.displayName);if(!s||name===null)return;runAsync(async()=>{await cloud.saveStudent(name,s);state.students=await cloud.listStudents();});return;}
 if(action==='sync'){runAsync(sync);return;}
 if(action==='load-ranking'){runAsync(async()=>{state.rankings=await cloud.loadRankings(state.rankKey);if(!state.rankings.length)state.message='Brak porównywalnych wyników opublikowanych przez serwer.';});return;}
 if(action==='export'){const blob=new Blob([JSON.stringify({version:2,exportedAt:new Date().toISOString(),attempts:historyForStudent()},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='MatKonkurs-historia.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 if(action==='delete-attempt'){if(!confirm('Usunąć ten wynik z historii tego profilu i, po zalogowaniu, z konta?'))return;runAsync(async()=>{if(state.user){if(syncing?.uid===state.user.uid)await syncing.promise;await cloud.removeAttempt(data.id);const key=storageKey(state.user.uid,'pending');writeStored(store,key,readStored(store,key,[]).filter(x=>x.attemptId!==data.id));}state.history=state.history.filter(x=>x.attemptId!==data.id);writeStored(store,storageKey(state.user?.uid||'guest','history'),state.history);});}
 }catch(error){setMessage(cloud.friendlyError(error));}
}
restore();render();
cloud.watchUser(async user=>{
 const epoch=++authEpoch;persist();state.user=user;state.authReady=true;state.students=[];state.history=[];state.rankings=[];state.rankKey=null;state.studentId=user?'':'guest';state.session=null;state.cloudStatus=user?'wczytywanie':'local';restore();render();
 if(!user)return;
 try{const students=await cloud.listStudents();if(epoch!==authEpoch)return;state.students=students;const selected=readStored(store,storageKey(user.uid,'selected'),'');state.studentId=students.some(s=>s.studentId===selected)?selected:students[0]?.studentId||'';restore();await sync();if(epoch!==authEpoch)return;render();}catch(error){if(epoch!==authEpoch)return;state.cloudStatus='błąd połączenia';state.message=cloud.friendlyError(error);render();}
});
cloud.loadProfiles().then(x=>{state.profiles=x.items;state.libraryState=x.state;if(state.view==='library')render();});
window.addEventListener('online',()=>{if(state.user)sync().then(render).catch(error=>setMessage(cloud.friendlyError(error)));else render();});
window.addEventListener('offline',render);
window.addEventListener('pagehide',()=>{commitCurrent();persist();});
setInterval(tick,1000);
