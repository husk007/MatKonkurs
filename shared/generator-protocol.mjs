import {hasSafePublicText, hasDistinctPublicChoices} from './public-visible-text-guard.mjs';
import {hasScorerCompatiblePublicIds} from './public-format-ids.mjs';
import {hasScorerCompatiblePrivateAnswer} from './private-answer-shape-guard.mjs';
// WP-06 shared generator protocol; Android uses the corresponding language-neutral JSON Schemas.
export const GENERATOR_SCHEMA_VERSION = '1.0';
const RF = ['schemaVersion','requestId','contestId','editionId','grade','category','stage','mode','difficulty','profileVersion','executionMode'];
const TF = ['schemaVersion','testId','contestId','editionId','grade','category','stage','mode','title','durationMinutes','scoringModel','profileVersion','generatorVersion','startPoints','maxPoints','generatedAt','instructions','questions','isDemoOffline'];
const QF = ['id','number','formatId','prompt','options','statements','points','difficulty','skill','subskills','visual'];
const BAD = new Set(['correctAnswer','solution','fullSolution','rubric','scoringRubric','distractorReasons','answerKey','privateAnswerKey','sourcePath','sourceUrl','sourcePdf','studentName','studentEmail','privateKey','apiKey','sourceContent',
  'sourceText','answer','answerText','answerValue','answerLetter',
  'expectedAnswer','correctOption','correctOptionId','correctChoice',
  'correctChoiceId','correctIndex','correctOptionIndex','isCorrect',
  'isAnswer','correctValue','solutionText','answerExplanation','ownerUid','ownerUserId','studentId','credentials']);
// Shared privacy boundary for PublicTest and server-side model payloads.
// Treat answer/correct-choice hints nested in client-visible visual metadata
// as private too, even if the model avoids the literal correctAnswer key.
// Canonicalize field names (case, separators and Unicode width), not values.
const fieldSignature = key => key.normalize('NFKC').replace(/[^a-z0-9]/gi, '').toLowerCase();
const PRIVATE_FIELD_SIGNATURES = new Set(
  [...BAD, '__proto__', 'constructor', 'prototype'].map(fieldSignature)
);
export const isForbiddenGeneratorField = key => typeof key === 'string' &&
  PRIVATE_FIELD_SIGNATURES.has(fieldSignature(key));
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
const prose = (v,max=4096) => typeof v === 'string' && v.trim().length > 0 &&
  v.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);
const finiteNonnegative = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const FORMAT_IDS = new Set(['single_choice','multiple_choice','true_false_statements','numeric','short_text','open_reasoning']);
const OPTION_FIELDS = ['id','text'];
function validOptions(values,max) {
  return Array.isArray(values) && values.length <= max &&
    values.every(v => keys(v,OPTION_FIELDS,OPTION_FIELDS) && str(v.id,64) && prose(v.text,2048)) &&
    hasDistinctPublicChoices(values);
}
function validTimestamp(s) {
  if(typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s)) return false;
  const d=new Date(s);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,19)===s.slice(0,19);
}
const fail = () => {throw new TypeError('Invalid generator contract payload');};
const keys = (v,allowed,required) => rec(v) && Object.keys(v).every(k=>allowed.includes(k)) && required.every(k=>Object.hasOwn(v,k));
// PublicTest is a client-facing contract: bound every visual regardless of
// which trusted writer port produced it. The per-graphic limits prevent a
// deeply nested or oversized model output from reaching Android or WWW.
function assertBoundedVisual(root) {
  const budget = {nodes: 512, characters: 20000};
  function visit(value, depth) {
    if (depth > 18 || --budget.nodes < 0) fail();
    if (value === null || typeof value === 'boolean') return;
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) fail();
      return;
    }
    if (typeof value === 'string') {
      budget.characters -= value.length;
      if (value.length > 8192 || budget.characters < 0) fail();
      return;
    }
    if (Array.isArray(value)) {
      if (value.length > 100) fail();
      for (const child of value) visit(child, depth + 1);
      return;
    }
    if (!rec(value)) fail();
    const entries = Object.entries(value);
    if (entries.length > 100) fail();
    for (const [key, child] of entries) {
      // Field names are protocol ASCII; natural-language Unicode belongs in values.
      // Reject lookalike private fields that NFKC alone cannot canonicalize.
      if (!/^[\x20-\x7e]+$/.test(key) || isForbiddenGeneratorField(key)) fail();
      budget.characters -= key.length;
      if (budget.characters < 0) fail();
      visit(child, depth + 1);
    }
  }
  visit(root, 0);
}
function safe(value) {
  if(Array.isArray(value)) {value.forEach(safe);return;}
  if(!rec(value)) return;
  for(const [key,child] of Object.entries(value)) {
    if(isForbiddenGeneratorField(key)) fail();
    safe(child);
  }
}
export function assertGeneratorRequest(r) {
  // RegExp.test coerces numbers/objects; wire identifiers must be strings.
  if(!keys(r,RF,RF) || r.schemaVersion!=='1.0' ||
     typeof r.requestId !== 'string' ||
     !/^[A-Za-z0-9_-]{12,128}$/.test(r.requestId) ||
     typeof r.contestId !== 'string' ||
     !/^[a-z][a-z0-9_-]{1,63}$/.test(r.contestId) ||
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
// PublicTest is persisted in both tests/{id} and generationJobs.response.
// Allow headroom for Firestore's 1 MiB limit and envelope fields.
const PUBLIC_TEST_MAX_UTF8_BYTES = 600_000;
function assertPublicTest(r,t,origin) {
  if(!keys(t,TF,TF) || t.schemaVersion!=='1.0' ||
     !str(t.testId) || !prose(t.title,256) || !hasSafePublicText(t.title) ||
     !str(t.scoringModel) || !str(t.generatorVersion) ||
     !(t.durationMinutes===null ||
       (Number.isInteger(t.durationMinutes) && t.durationMinutes>=1 && t.durationMinutes<=600)) ||
     !finiteNonnegative(t.startPoints) || !finiteNonnegative(t.maxPoints) ||
     t.startPoints>t.maxPoints || !validTimestamp(t.generatedAt) ||
     !Array.isArray(t.instructions) || t.instructions.length>30 ||
     t.instructions.some(x=>!prose(x,2048) || !hasSafePublicText(x)) ||
     !Array.isArray(t.questions) || t.questions.length===0 || t.questions.length>500 ||
     typeof t.isDemoOffline!=='boolean' || t.isDemoOffline!==(origin==='offline')) fail();
  for(const k of ['contestId','editionId','grade','category','stage','mode','profileVersion'])
    if(t[k]!==r[k]) fail();
  const ids=new Set();
  for(const [index,q] of t.questions.entries()) {
    if(!keys(q,QF,QF) || !str(q.id) || ids.has(q.id) ||
       !Number.isInteger(q.number) || q.number!==index+1 ||
       !FORMAT_IDS.has(q.formatId) || !prose(q.prompt) || !hasSafePublicText(q.prompt) ||
       !validOptions(q.options,20) || !validOptions(q.statements,100) ||
       !hasScorerCompatiblePublicIds(q.formatId, q.options, q.statements) ||
       !finiteNonnegative(q.points) || q.points>t.maxPoints ||
       !Number.isInteger(q.difficulty) || q.difficulty<1 || q.difficulty>5 ||
       !str(q.skill,128) || !hasSafePublicText(q.skill) || !Array.isArray(q.subskills) || q.subskills.length>30 ||
       q.subskills.some(x=>!str(x,128) || !hasSafePublicText(x)) ||
       !(q.visual===null || rec(q.visual))) fail();
    if((q.formatId==='single_choice'||q.formatId==='multiple_choice') && q.options.length<2) fail();
    if(q.formatId==='true_false_statements' && q.statements.length===0) fail();
    if(!['single_choice','multiple_choice'].includes(q.formatId) && q.options.length) fail();
    if(q.formatId!=='true_false_statements' && q.statements.length) fail();
    if (q.visual !== null) assertBoundedVisual(q.visual);
    ids.add(q.id);
  }
  // Individual graphics may be valid while a 50-question paper exceeds 1 MiB.
  // Reject it before another model call or a trusted Firestore transaction.
  if (new TextEncoder().encode(JSON.stringify(t)).length >
      PUBLIC_TEST_MAX_UTF8_BYTES) fail();
  safe(t);
}


// Private reason identifiers are later looked up as option keys. A malicious
 // model must not use invisible aliases, prototype names or private metadata
 // field names as distractor keys. This is a new-key gate, not a data migration.
export function hasSafePrivateReasonKeys(value) {
  if (!rec(value)) return false;
  const names = Object.keys(value);
  if (names.length > 20) return false;
  const seen = new Set();
  for (const name of names) {
    if (!str(name, 64) ||
        /[\x7f-\x9f]|\p{Default_Ignorable_Code_Point}/u.test(name) ||
        isForbiddenGeneratorField(name)) return false;
    const canonical = name.normalize('NFKC').trim().toUpperCase();
    if (seen.has(canonical)) return false;
    seen.add(canonical);
  }
  return true;
}

const PRIVATE_KEY_FIELDS = ['schemaVersion', 'testId', 'profileVersion',
  'scoringModel', 'rubricVersion', 'answers'];
const PRIVATE_ANSWER_FIELDS = ['questionId', 'correctAnswer', 'solution',
  'rubric', 'distractorReasons'];
// Headroom under Firestore's 1 MiB single-document limit.
const PRIVATE_KEY_MAX_UTF8_BYTES = 600_000;
const boundedReasons = v => hasSafePrivateReasonKeys(v) &&
  Object.values(v).every(reason => prose(reason, 2048) && hasSafePublicText(reason));

/** Validate the backend-only v1 key AND bind it to its public paper. */
export function assertPrivateAnswerKey(publicTest, answerKey) {
  if (!rec(publicTest) || publicTest.schemaVersion !== '1.0' ||
      !Array.isArray(publicTest.questions) ||
      !keys(answerKey, PRIVATE_KEY_FIELDS, PRIVATE_KEY_FIELDS) ||
      answerKey.schemaVersion !== '1.0' ||
      answerKey.testId !== publicTest.testId ||
      answerKey.profileVersion !== publicTest.profileVersion ||
      answerKey.scoringModel !== publicTest.scoringModel ||
      !(answerKey.rubricVersion === null || str(answerKey.rubricVersion, 128)) ||
      !Array.isArray(answerKey.answers) ||
      answerKey.answers.length !== publicTest.questions.length) fail();
  for (const [index, answer] of answerKey.answers.entries()) {
    if (!keys(answer, PRIVATE_ANSWER_FIELDS, PRIVATE_ANSWER_FIELDS) ||
        answer.questionId !== publicTest.questions[index]?.id ||
        !prose(answer.correctAnswer, 2048) || !hasSafePublicText(answer.correctAnswer) ||
        !hasScorerCompatiblePrivateAnswer(publicTest.questions[index], answer.correctAnswer, answerKey.scoringModel) ||
        !prose(answer.solution, 8192) || !hasSafePublicText(answer.solution) ||
        !(answer.rubric === null || (prose(answer.rubric, 4096) && hasSafePublicText(answer.rubric))) ||
        !boundedReasons(answer.distractorReasons)) fail();
  }
  // UTF-8 byte length, not JavaScript code-unit count (emoji are multibyte).
  if (new TextEncoder().encode(JSON.stringify(answerKey)).length >
      PRIVATE_KEY_MAX_UTF8_BYTES) fail();
  return answerKey;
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
