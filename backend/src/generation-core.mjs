import {createHash, randomUUID} from 'node:crypto';
import {blueprintSlotSignature as slotSignature} from './blueprint-slot-signature.mjs';
import {hasDistinctChoiceIds, hasDistinctChoiceTexts, hasSafeStudentVisibleText, studentVisibleTextSignature} from './visible-choice-guard.mjs';
import {hasConsistentScoringPolicy} from './scoring-policy.mjs';
import {hasValidStructuredAnswer} from './single-choice-answer-guard.mjs';
import {hasReadablePrivateAnswer} from './private-answer-text-guard.mjs';
import {hasAsciiVisualKeys} from './visual-key-guard.mjs';
import {independentAnswersAgree} from './answer-equivalence.mjs';
import {readTransientGeneratorCode} from './provider-error-classifier.mjs';
import {createGenerationWorkBudget} from './generation-work-budget.mjs';
import {hasValidGenerationLeaseId, probeActiveGenerationLease, readGenerationClaimState} from './lease-probe.mjs';
import {hasValidReferenceFeatures} from './reference-features.mjs';
import {hasSafeApprovedIdentifier} from './approved-identifier-guard.mjs';
import {assertGeneratorRequest, assertGeneratorResponse, assertPrivateAnswerKey, canonicalGeneratorRequest, makeGeneratorError, makeGeneratorSuccess, isForbiddenGeneratorField} from '../../shared/generator-protocol.mjs';

export const GENERATOR_VERSION = 'backend-core-v1';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
const copy=x=>structuredClone(x);
const fingerprint=r=>createHash('sha256').update(canonicalGeneratorRequest(r)).digest('hex');
const PUBLIC_FORMATS = new Set(['single_choice','multiple_choice','true_false_statements',
  'numeric','short_text','open_reasoning']);
// Never forward arbitrary approved Firestore policy metadata to model ports.
const ALLOWED_POLICY_FIELDS = new Set([
  'title','questionCount','points','startPoints','maxPoints',
  'durationMinutes','instructions','rubricVersion'
]);
const boundedLabel = (v,max) => typeof v === 'string' && v.trim().length > 0 &&
  v.length <= max && !/[\x00-\x1f]/.test(v);
const boundedProse = (v,max) => typeof v === 'string' && v.trim().length > 0 &&
  v.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);
const error=(r,code,wait=null)=>makeGeneratorError(r,code,wait);

// Approved abstract metadata is untrusted until checked at the core boundary.
// Do not pass private fields or unbounded structures to any injected model port.
function safeAbstractFeatures(root) {
  let nodes = 0, characters = 0;
  const seen = new WeakSet();
  function visit(value, depth) {
    if (depth > 18 || ++nodes > 512) return false;
    if (value === null || typeof value === 'boolean') return true;
    if (typeof value === 'number') return Number.isFinite(value);
    if (typeof value === 'string') {
      characters += value.length;
      return value.length <= 8192 && characters <= 20000;
    }
    if (Array.isArray(value)) {
      if (value.length > 100 || seen.has(value)) return false;
      seen.add(value);
      return value.every(item => visit(item, depth + 1));
    }
    if (!object(value) || Object.keys(value).length > 100 || seen.has(value))
      return false;
    seen.add(value);
    for (const [key, child] of Object.entries(value)) {
      characters += key.length;
      if (isForbiddenGeneratorField(key) || characters > 20000 ||
          !visit(child, depth + 1)) return false;
    }
    return true;
  }
  return visit(root, 0);
}

function pin(result,request){
  if(!object(result)||result.approved!==true||!object(result.profile)||!object(result.policy)) return null;
  const p=result.profile,r=result.policy;
  if (Object.keys(r).some(key => !ALLOWED_POLICY_FIELDS.has(key))) return null;
  if(p.schemaVersion!=='1.0'||p.profileVersion!==request.profileVersion||
    !hasSafeApprovedIdentifier(p.profileVersion)||
    p.contestId!==request.contestId||p.editionId!==request.editionId||
    p.category!==request.category||p.stage!==request.stage||
    !Array.isArray(p.grades)||!p.grades.includes(request.grade)||
    !Array.isArray(p.questionFormats)||!p.questionFormats.length||
    p.questionFormats.length>PUBLIC_FORMATS.size||
    p.questionFormats.some(format=>!PUBLIC_FORMATS.has(format))||
    new Set(p.questionFormats).size!==p.questionFormats.length||!hasValidReferenceFeatures(p.features)||!safeAbstractFeatures(p.features)||
    !boundedLabel(p.scoringModel,128)||!hasSafeStudentVisibleText(p.scoringModel)||
    !hasSafeApprovedIdentifier(p.scoringModel)||
    !boundedProse(r.title,256)||
    !hasSafeStudentVisibleText(r.title)||
    !Number.isInteger(r.questionCount)||r.questionCount<1||r.questionCount>50||
    !Array.isArray(r.points)||r.points.length!==r.questionCount||
    !Number.isFinite(r.startPoints)||!Number.isFinite(r.maxPoints)||
    r.startPoints<0||r.maxPoints<r.startPoints) return null;
  // Reject bad approved metadata before any billable planner/writer/verifier call.
  // Mirror the bounded PublicTest contract instead of discovering an error
  // after generating a complete paper.
  if(r.points.some(x=>!Number.isFinite(x)||x<0||x>r.maxPoints)||
    !(r.durationMinutes===null||(Number.isInteger(r.durationMinutes)&&
      r.durationMinutes>=1&&r.durationMinutes<=600))||
    !(r.instructions===undefined||(Array.isArray(r.instructions)&&
      r.instructions.length<=30&&r.instructions.every(x=>boundedProse(x,2048)&&hasSafeStudentVisibleText(x))))||
    !(r.rubricVersion===undefined||r.rubricVersion===null||
      (boundedLabel(r.rubricVersion,128)&&
      hasSafeApprovedIdentifier(r.rubricVersion)))) return null;
  // The published maximum must equal start points plus all per-question maxima.
  // A mismatch would corrupt percentages/ranking before the client ever scores.
  if (!hasConsistentScoringPolicy(r)) return null;
  return {profile:p,policy:r};
}

const BLUEPRINT_FIELDS = ['skill', 'mechanism', 'formatId', 'difficulty'];
// Check an injected planner at the core boundary, before calling a paid writer.
// Never forward extra source/owner/answer metadata through a blueprint.
function pinBlueprint(plan, profile, policy) {
  if (!object(plan) || Object.keys(plan).length !== 1 ||
      !Object.hasOwn(plan, 'slots') || !Array.isArray(plan.slots) ||
      plan.slots.length !== policy.questionCount) throw Error('invalid blueprint');
  const seen = new Set();
  return {slots: plan.slots.map(slot => {
    if (!object(slot) || Object.keys(slot).length !== BLUEPRINT_FIELDS.length ||
        BLUEPRINT_FIELDS.some(key => !Object.hasOwn(slot, key)) ||
        !boundedLabel(slot.skill, 128) || !boundedLabel(slot.mechanism, 128) ||
        !hasSafeStudentVisibleText(slot.skill) || !hasSafeStudentVisibleText(slot.mechanism) ||
        !profile.questionFormats.includes(slot.formatId) ||
        !Number.isInteger(slot.difficulty) || slot.difficulty < 1 ||
        slot.difficulty > 5) throw Error('invalid blueprint slot');
    const signature = slotSignature(slot);
    if (seen.has(signature)) throw Error('duplicate blueprint slot');
    seen.add(signature);
    return {skill: slot.skill, mechanism: slot.mechanism, formatId: slot.formatId,
      difficulty: slot.difficulty};
  })};
}

function safeProfile(p){
  return {schemaVersion:p.schemaVersion,profileVersion:p.profileVersion,contestId:p.contestId,
    editionId:p.editionId,category:p.category,stage:p.stage,scoringModel:p.scoringModel,
    questionFormats:copy(p.questionFormats),features:copy(p.features)};
}

function build(r,p,policy,plan,data,id,time){
  if(!Array.isArray(plan?.slots)||plan.slots.length!==policy.questionCount||
     !Array.isArray(data?.questions)||data.questions.length!==policy.questionCount) throw Error('count');
  const mechanisms=new Set(),prompts=new Set(),questions=[],answers=[];
  plan.slots.forEach((slot,i)=>{
    const q=data.questions[i],a=q?.answer;
    if(!object(slot)||!object(q)||!object(a)||!text(slot.skill)||!text(slot.mechanism)||
       !p.questionFormats.includes(slot.formatId)||!Number.isInteger(slot.difficulty)||
       slot.difficulty<1||slot.difficulty>5||!text(q.prompt)||!hasSafeStudentVisibleText(q.prompt)||!text(a.correctAnswer)||
       !text(a.solution)||!hasReadablePrivateAnswer(a)||!Array.isArray(q.options)||!Array.isArray(q.statements)||
       !Array.isArray(q.subskills)||!q.subskills.every(hasSafeStudentVisibleText)||
       !hasDistinctChoiceIds(q.options)||!hasDistinctChoiceIds(q.statements)||
       !hasDistinctChoiceTexts(q.options)||
       !hasDistinctChoiceTexts(q.statements)||
       !hasValidStructuredAnswer(slot.formatId,q.options,q.statements,a.correctAnswer,p.scoringModel)||
       !(q.visual===null||(object(q.visual)&&hasAsciiVisualKeys(q.visual)))||
       !(a.rubric===null||text(a.rubric))||!object(a.distractorReasons)) throw Error('invalid');
    const m=slotSignature(slot),
      prompt=studentVisibleTextSignature(q.prompt);
    if(mechanisms.has(m)||prompts.has(prompt)) throw Error('duplicate');
    mechanisms.add(m);prompts.add(prompt);
    const qid='q'+(i+1);
    questions.push({id:qid,number:i+1,formatId:slot.formatId,prompt:q.prompt,
      options:copy(q.options),statements:copy(q.statements),points:policy.points[i],
      difficulty:slot.difficulty,skill:slot.skill,subskills:copy(q.subskills),visual:copy(q.visual)});
    answers.push({questionId:qid,correctAnswer:a.correctAnswer,solution:a.solution,
      rubric:a.rubric,distractorReasons:copy(a.distractorReasons)});
  });
  const publicTest={schemaVersion:'1.0',testId:id,contestId:r.contestId,editionId:r.editionId,
    grade:r.grade,category:r.category,stage:r.stage,mode:r.mode,title:policy.title,
    durationMinutes:policy.durationMinutes,scoringModel:p.scoringModel,profileVersion:r.profileVersion,
    generatorVersion:GENERATOR_VERSION,startPoints:policy.startPoints,maxPoints:policy.maxPoints,
    generatedAt:time,instructions:copy(policy.instructions??[]),questions,isDemoOffline:false};
  const response=makeGeneratorSuccess(r,publicTest,'backend');
  const privateAnswerKey={schemaVersion:'1.0',testId:id,profileVersion:r.profileVersion,
    scoringModel:p.scoringModel,rubricVersion:policy.rubricVersion??null,answers};
  return {response,privateAnswerKey};
}

function blindVerify(result,key,publicTest){
  if(result?.qualityPassed!==true||!Array.isArray(result.answers)||
     result.answers.length!==key.answers.length||
     !Array.isArray(publicTest?.questions)) return false;
  const questions=new Map(publicTest.questions.map(q=>[q.id,q]));
  const unique=new Set();
  return key.answers.every(a=>{
    const v=result.answers.find(x=>x.questionId===a.questionId);
    const question=questions.get(a.questionId);
    if(!v||!question||unique.has(a.questionId)||v.mathChecked!==true||
       v.visualGrounded!==true||!hasSafeStudentVisibleText(v.reasoning)||!text(v.correctAnswer)) return false;
    unique.add(a.questionId);
    // Compare resolved public alternatives, never pass private keys to verifier.
    return independentAnswersAgree(question,a.correctAnswer,v.correctAnswer,key.scoringModel);
  });
}

// All ports are trusted server adapters; jobs.claim/finish must be atomic and owner-scoped.
export function createGeneratorService(ports){
  if(!ports?.profiles?.resolve||!ports?.jobs?.claim||!ports?.jobs?.finish||
     !ports?.planner?.plan||!ports?.writer?.generate||!ports?.verifier?.verify)
    throw TypeError('Missing trusted port');
  const now=ports.clock??(()=>new Date().toISOString()),id=ports.makeId??randomUUID;
  return async ({ownerUid,appCheckVerified,request})=>{
    assertGeneratorRequest(request);
    if(!text(ownerUid)) return error(request,'UNAUTHENTICATED');
    if(appCheckVerified!==true) return error(request,'PERMISSION_DENIED');
    if(request.executionMode!=='online') return error(request,'OFFLINE_ONLY');
    // Count time spent computing the fingerprint and claiming Firestore.
    // The 120s Callable timeout is enforced separately by Firebase.
    let withinBudget;
    try {withinBudget = createGenerationWorkBudget(ports.monotonicNowMs);}
    catch {return error(request,'TEMPORARILY_UNAVAILABLE',15);}
    const job={ownerUid,requestId:request.requestId,fingerprint:fingerprint(request)};
    let claim;
    try{claim=await ports.jobs.claim(job)}catch{return error(request,'TEMPORARILY_UNAVAILABLE',15)}
    const claimState = readGenerationClaimState(claim);
    if(claimState==='conflict') return error(request,'REQUEST_CONFLICT');
    if(claimState==='rate_limited') {
      const delay=claim.retryAfterSeconds;
      return error(request,'RATE_LIMITED',Number.isInteger(delay)&&delay>=1&&delay<=3600?delay:3600);
    }
    if(claimState==='pending') return error(request,'TEMPORARILY_UNAVAILABLE',3);
    if(claimState==='done'){
      try{return assertGeneratorResponse(request,claim.response)}
      catch{return error(request,'TEMPORARILY_UNAVAILABLE',15)}
    }
    if(claimState!=='claimed') return error(request,'TEMPORARILY_UNAVAILABLE',15);
    // Snapshot the claim token exactly once. Missing/malformed or throwing
    // lease accessors cannot authorize any paid model stage.
    let leaseId;
    try {leaseId = claim.leaseId;} catch {return error(request,'TEMPORARILY_UNAVAILABLE',15);}
    if (!hasValidGenerationLeaseId(leaseId))
      return error(request,'TEMPORARILY_UNAVAILABLE',15);
    // Slow Gemini stages can outlive a 90-second claim. All renewal failures
    // fail closed: a stale worker may not persist its generated answer key.
    let renewInFlight = null, renewFailed = false, stopRenewals = () => {};
    if (typeof ports.jobs.renew === 'function') {
      const period = ports.jobs.leaseHeartbeatMs ?? 30_000;
      if (!Number.isSafeInteger(period) || period < 1000 || period > 100000)
        return error(request,'TEMPORARILY_UNAVAILABLE',15);
      const schedule = ports.scheduleHeartbeat ?? ((tick, delay) => {
        const timer = setInterval(tick, delay);
        timer.unref?.();
        return () => clearInterval(timer);
      });
      try {
        const stop = schedule(() => {
          if (renewFailed || renewInFlight) return renewInFlight;
          renewInFlight = Promise.resolve()
            .then(() => ports.jobs.renew({...job, leaseId}))
            .catch(() => {renewFailed = true;})
            .finally(() => {renewInFlight = null;});
          return renewInFlight;
        }, period);
        if (typeof stop !== 'function') return error(request,'TEMPORARILY_UNAVAILABLE',15);
        stopRenewals = stop;
      } catch {return error(request,'TEMPORARILY_UNAVAILABLE',15)}
    }
    // Heartbeat failure is only one signal. If the event loop stalls long
    // enough for lease expiry, no heartbeat rejection may have been observed.
    // Re-read the authoritative Firestore lease before EVERY paid model call
    // (including each verifier batch), failing closed on lookup errors.
    const leaseHealthy = async () => {
      if (!withinBudget()) return false;
      if (renewInFlight) await renewInFlight;
      if (renewFailed || !withinBudget()) return false;
      // Missing or failing authoritative probe is never permission to bill AI.
      return probeActiveGenerationLease(ports.jobs, job, leaseId, withinBudget);
    };
    const save=async (response,privateAnswerKey=null)=>{
      try{stopRenewals();if(renewInFlight)await renewInFlight;
        if(renewFailed)return error(request,'TEMPORARILY_UNAVAILABLE',15);
        await ports.jobs.finish({...job,leaseId,request:copy(request),response,privateAnswerKey});return response}
      catch{return error(request,'TEMPORARILY_UNAVAILABLE',15)}
    };
    try {
    let found;
    try{found=await ports.profiles.resolve(copy(request))}
    catch{return error(request,'TEMPORARILY_UNAVAILABLE',15)}
    if(!found) return save(error(request,'PROFILE_NOT_FOUND'));
    const pinned=pin(found,request);
    if(!pinned) return save(error(request,'PROFILE_UNSUPPORTED'));
    const {profile:p,policy}=pinned;
    const context=safeProfile(p);
    for(let attempt=1;attempt<=2;attempt++){
      try{
        // A lease may be lost while resolving profiles or verifying a prior attempt.
        // Check before starting a new billable planner call.
        if (!(await leaseHealthy())) return error(request,'TEMPORARILY_UNAVAILABLE',15);
        const plan=pinBlueprint(await ports.planner.plan({request:copy(request),profile:copy(context),policy:copy(policy),attempt}),p,policy);
        if (!(await leaseHealthy())) return error(request,'TEMPORARILY_UNAVAILABLE',15);
        const data=await ports.writer.generate({request:copy(request),profile:copy(context),
          blueprint:copy(plan),attempt,leaseHealthy});
        if (!(await leaseHealthy())) return error(request,'TEMPORARILY_UNAVAILABLE',15);
        const paper=build(request,p,policy,plan,data,id(),now());
        // Reject malformed private material before another paid model call.
        assertPrivateAnswerKey(paper.response.publicTest, paper.privateAnswerKey);
        if (!(await leaseHealthy())) return error(request,'TEMPORARILY_UNAVAILABLE',15);
        const verification=await ports.verifier.verify({request:copy(request),
          profile:copy(context),publicTest:copy(paper.response.publicTest),attempt,
          leaseHealthy});
        if(blindVerify(verification,paper.privateAnswerKey,paper.response.publicTest))
          return save(paper.response,paper.privateAnswerKey);
      }catch(e){
        // Provider throttling is transient: do not persist a terminal job result.
        // The same requestId can reclaim the expired lease without a second quota charge.
        const transientCode = readTransientGeneratorCode(e);
        if(transientCode==='RATE_LIMITED') return error(request,'RATE_LIMITED',90);
        if(transientCode==='TEMPORARILY_UNAVAILABLE') return error(request,'TEMPORARILY_UNAVAILABLE',30);
      }
    }
    return await save(error(request,'GENERATION_FAILED'));
    } finally {
      stopRenewals();
      if(renewInFlight)await renewInFlight;
    }
  };
}
