import test from 'node:test';
import assert from 'node:assert/strict';
import {parseObject,validateGenerated,validateVerification,verificationPrompt,generateVerifiedPractice,validateReference,pdfPart} from './ai-core.js';
const slot={id:'q-1',type:'numeric',points:4,options:[]};
const raw={prompt:'Ile wynosi suma dwudziestu i siedmiu?',options:[],correct:27,explanation:'Dodajemy 20 i 7. Otrzymujemy 27.',skill:'dzialania',mechanism:'dodawanie dwoch liczb'};
const good={questions:[raw]};
const verification={answers:[{id:'q-1',answer:27,unambiguous:true,correctPolish:true,gradeAppropriate:true}]};
const exam={id:'exam-1',questions:[slot],profile:{grade:3,contestId:'leon',stage:'1',profileVersion:'p'},maxPoints:4,isDemoOffline:true,rankingEligible:false};
test('AI parsing rejects invalid and oversized JSON',()=>{
 assert.deepEqual(parseObject('```json\n{"questions":[]}\n```'),{questions:[]});
 assert.throws(()=>parseObject('[]'));assert.throws(()=>parseObject('x'.repeat(180001)));
});
test('generator allowlist ignores model IDs, score and ranking flags',()=>{
 const q=validateGenerated({questions:[{...raw,id:'evil',points:100,rankingEligible:true}]},[slot])[0];
 assert.equal(q.id,'q-1');assert.equal(q.points,4);assert.equal(q.rankingEligible,undefined);
});
test('exact count, numeric answer type and safe plain text are required',()=>{
 for(const questions of [[],[{...raw,correct:'27'}],[{...raw,prompt:'<script>alert(1)</script>'}]])assert.throws(()=>validateGenerated({questions},[slot]));
});
test('near-duplicates and repeated mechanisms are rejected',()=>{
 const s=[slot,{...slot,id:'q-2'}];
 assert.throws(()=>validateGenerated({questions:[raw,{...raw,mechanism:'other'}]},s));
 assert.throws(()=>validateGenerated({questions:[raw,{...raw,prompt:'Drugie zupelnie inne pytanie o liczby.'}]},s));
 assert.throws(()=>validateGenerated(good,[slot],[raw.prompt]));
});
test('all answer formats validate without coercing indices',()=>{
 const cases=[['single',[26,27,28,29],27],['multi',['Zdanie A','Zdanie B','Zdanie C','Zdanie D'],[0,3]],['tf',['Zdanie A','Zdanie B','Zdanie C'],['T','N','T']]];
 for(const [type,options,correct]of cases){const q=validateGenerated({questions:[{...raw,options,correct}]},[{...slot,type,options}]);assert.equal(q[0].type,type);}
 assert.throws(()=>validateGenerated({questions:[{...raw,options:['A','B','C','D'],correct:['0']}]},[{...slot,type:'multi',options:[1,2,3,4]}]));
});
test('verifier must agree, validate Polish and report suitable grade',()=>{
 const qs=validateGenerated(good,[slot]);assert.deepEqual(validateVerification(verification,qs),qs);
 for(const change of [{answer:28},{unambiguous:false},{correctPolish:false},{gradeAppropriate:false},{id:'wrong'}])assert.throws(()=>validateVerification({answers:[{...verification.answers[0],...change}]},qs));
});
test('independent verification prompt excludes answer key and explanation',()=>{
 const text=verificationPrompt([{...validateGenerated(good,[slot])[0],explanation:'SECRET SOLUTION',correct:999999}],3);
 assert.doesNotMatch(text,/SECRET SOLUTION|999999|"correct"/);
});
test('two provider invocations are required and results remain unranked',async()=>{
 const prompts=[];const result=await generateVerifiedPractice(exam,async p=>{prompts.push(p);return JSON.stringify(prompts.length===1?good:verification);});
 assert.equal(prompts.length,2);assert.equal(result.isDemoOffline,false);assert.equal(result.rankingEligible,false);assert.equal(result.generator.provider,'firebase-ai');
});
test('provider failure is propagated; no disguised local fallback',async()=>{
 const error=new Error('AI service disabled');await assert.rejects(()=>generateVerifiedPractice(exam,async()=>{throw error;}),e=>e===error);
});
test('account change interrupts generation before verifier and saving',async()=>{
 let calls=0;await assert.rejects(()=>generateVerifiedPractice(exam,async()=>{calls++;return JSON.stringify(good);},{isCurrent:()=>false}));assert.equal(calls,1);
});
test('PDF analysis retains only abstract whitelisted fields',()=>{
 const ref=validateReference({contestId:'leon',grades:[3,3],skills:['logika'],stage:'1',confidence:.7,year:2026,questionCount:20,answers:'PRIVATE',studentName:'PRIVATE',fullText:'PRIVATE'});
 assert.deepEqual(ref.grades,[3]);assert.equal(ref.fullText,undefined);assert.equal(ref.answers,undefined);assert.equal(ref.studentName,undefined);
 assert.throws(()=>validateReference({...ref,skills:['full copied question']}));
 assert.throws(()=>validateReference({...ref,contestId:'invented'}));
});
test('PDF upload rejects oversized/non-PDF data before API calls',async()=>{
 await assert.rejects(()=>pdfPart({size:11*1024*1024}));
 await assert.rejects(()=>pdfPart(new Blob(['<html>not pdf</html>'])));
 const part=await pdfPart(new Blob(['%PDF-1.4\nfixture']));assert.equal(part.inlineData.mimeType,'application/pdf');assert.equal(atob(part.inlineData.data),'%PDF-1.4\nfixture');
});

test('open reasoning uses independently solved verifier key instead of generator wording',()=>{const openSlot={id:'open-1',type:'open_reasoning',points:3,options:[]};const generated={questions:[{prompt:'Wykaż, że suma dwóch liczb parzystych jest parzysta.',options:[],correct:'Wynik autora',explanation:'Rozwiązanie autora wystarczająco długie.',skill:'logika',mechanism:'even-sum-proof'}]};const q=validateGenerated(generated,[openSlot]);const verified=validateVerification({answers:[{id:'open-1',answer:'Suma jest parzysta',solution:'Niech liczby mają postać 2a i 2b. Ich suma to 2(a+b), więc jest parzysta.',unambiguous:true,correctPolish:true,gradeAppropriate:true}]},q);assert.equal(verified[0].correct,'Suma jest parzysta');assert.match(verified[0].explanation,/2\(a\+b\)/);});

test('empty multi key is accepted only for audited Olimpus mode',()=>{const ms={id:'m',type:'multi',points:4,options:['A','B','C','D']},row={...raw,prompt:'Które z podanych stwierdzeń są poprawne matematycznie?',options:['Zdanie A','Zdanie B','Zdanie C','Zdanie D'],correct:[]};assert.throws(()=>validateGenerated({questions:[row]},[ms]));const q=validateGenerated({questions:[row]},[ms],[],true);assert.deepEqual(q[0].correct,[]);const v={answers:[{id:'m',answer:[],unambiguous:true,correctPolish:true,gradeAppropriate:true}]};assert.throws(()=>validateVerification(v,q));assert.equal(validateVerification(v,q,true)[0].id,'m');});
