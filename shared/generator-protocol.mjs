// WP-06 shared generator protocol; Android uses the corresponding language-neutral JSON Schemas.
export const GENERATOR_SCHEMA_VERSION = '1.0';
const RF = ['schemaVersion','requestId','contestId','editionId','grade','category','stage','mode','difficulty','profileVersion','executionMode'];
const TF = ['schemaVersion','testId','contestId','editionId','grade','category','stage','mode','title','durationMinutes','scoringModel','profileVersion','generatorVersion','startPoints','maxPoints','generatedAt','instructions','questions','isDemoOffline'];
const QF = ['id','number','formatId','prompt','options','statements','points','difficulty','skill','subskills','visual'];
const BAD = new Set(['correctAnswer','solution','fullSolution','rubric','scoringRubric','distractorReasons','answerKey','privateAnswerKey','sourcePath','sourceUrl','sourcePdf','studentName']);
const MESSAGES = Object.freeze({
  INVALID_REQUEST: 'Invalid generator request.',
  UNAUTHENTICATED: 'Authentication required.',
  PERMISSION_DENIED: 'Access denied.',
  PROFILE_NOT_FOUND: 'Requested profile not found.',
  PROFILE_UNSUPPORTED: 'Profile version is not supported.',
  REQUEST_CONFLICT: 'Request identifier already used with different parameters.',
  RATE_LIMITED: 'Too many requests.',
  TEMPORARILY_UNAVAILABLE: 'Generation service temporarily unavailable.',
  GENERATION_FAILED: 'Unable to generate a valid test.',
  OFFLINE_ONLY: 'Offline generation must run locally.'
});
const RETRYABLE = new Set(['RATE_LIMITED','TEMPORARILY_UNAVAILABLE']);
const rec = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, max=128) => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\x00-\x1f]/.test(v);
const nullable = v => v === null || str(v,64);
const fail = () => {throw new TypeError('Invalid generator contract payload');};
const keys = (v,allowed,required) => rec(v) && Object.keys(v).every(k=>allowed.includes(k)) && required.every(k=>Object.hasOwn(v,k));
function safe(value) {
  if(Array.isArray(value)) {value.forEach(safe);return;}
  if(!rec(value)) return;
  for(const [key,child] of Object.entries(value)) {
    if(BAD.has(key)) fail();
    safe(child);
  }
}
export function assertGeneratorRequest(r) {
  if(!keys(r,RF,RF) || r.schemaVersion!=='1.0' ||
     !/^[A-Za-z0-9_-]{12,128}$/.test(r.requestId??'') ||
     !/^[a-z][a-z0-9_-]{1,63}$/.test(r.contestId??'') ||
     !nullable(r.editionId) || !nullable(r.category) || !nullable(r.stage) ||
     !Number.isInteger(r.grade) || r.grade<1 || r.grade>12 ||
     !str(r.mode,64) || !str(r.profileVersion,128) ||
     !(r.difficulty==='mixed' || (Number.isInteger(r.difficulty) && r.difficulty>=1 && r.difficulty<=5)) ||
     !['online','offline'].includes(r.executionMode)) fail();
  return r;
}
export function canonicalGeneratorRequest(r) {
  assertGeneratorRequest(r);
  // Same scoped requestId + different canonical parameters => REQUEST_CONFLICT.
  return JSON.stringify(RF.filter(k=>k!=='requestId').map(k=>[k,r[k]]));
}
function assertPublicTest(r,t,origin) {
  if(!keys(t,TF,TF) || t.schemaVersion!=='1.0' ||
     !str(t.testId) || !str(t.scoringModel) || !str(t.generatorVersion) ||
     !Array.isArray(t.questions) || t.questions.length===0 ||
     typeof t.isDemoOffline!=='boolean' || t.isDemoOffline!==(origin==='offline')) fail();
  for(const k of ['contestId','editionId','grade','category','stage','mode','profileVersion']) if(t[k]!==r[k]) fail();
  for(const q of t.questions) {
    if(!keys(q,QF,QF) || !str(q.id) || !Array.isArray(q.options) ||
       !Array.isArray(q.statements) || !Array.isArray(q.subskills)) fail();
  }
  safe(t);
}
export function makeGeneratorSuccess(r,publicTest,origin='backend') {
  assertGeneratorRequest(r);
  if(!['backend','offline'].includes(origin) ||
      (r.executionMode==='online' && origin!=='backend') ||
      (r.executionMode==='offline' && origin!=='offline')) fail();
  assertPublicTest(r,publicTest,origin);
  return {schemaVersion:'1.0',requestId:r.requestId,status:'ok',origin,publicTest};
}
export function makeGeneratorError(r,code,retryAfterSeconds=null) {
  assertGeneratorRequest(r);
  if(!Object.hasOwn(MESSAGES,code)) fail();
  const retryable=RETRYABLE.has(code);
  if(!retryable && retryAfterSeconds!==null) fail();
  if(retryAfterSeconds!==null && (!Number.isInteger(retryAfterSeconds) ||
     retryAfterSeconds<1 || retryAfterSeconds>3600)) fail();
  return {schemaVersion:'1.0',requestId:r.requestId,status:'error',
    error:{code,message:MESSAGES[code],retryable,retryAfterSeconds}};
}
export function assertGeneratorResponse(r,response) {
  assertGeneratorRequest(r);
  if(!rec(response) || response.schemaVersion!=='1.0' || response.requestId!==r.requestId) fail();
  if(response.status==='ok') {
    if(!keys(response,['schemaVersion','requestId','status','origin','publicTest'],
       ['schemaVersion','requestId','status','origin','publicTest'])) fail();
    makeGeneratorSuccess(r,response.publicTest,response.origin);
  } else if(response.status==='error') {
    if(!keys(response,['schemaVersion','requestId','status','error'],
       ['schemaVersion','requestId','status','error']) ||
       !keys(response.error,['code','message','retryable','retryAfterSeconds'],
       ['code','message','retryable','retryAfterSeconds'])) fail();
    const expected=makeGeneratorError(r,response.error.code,response.error.retryAfterSeconds);
    for(const k of ['code','message','retryable','retryAfterSeconds'])
      if(response.error[k]!==expected.error[k]) fail();
  } else fail();
  safe(response);
  return response;
}
