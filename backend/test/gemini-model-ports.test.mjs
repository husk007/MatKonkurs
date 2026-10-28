import test from 'node:test';
import assert from 'node:assert/strict';
import {createGeminiModelPorts, selectModelTier, DEFAULT_MODEL_ROUTES}
  from '../src/gemini-model-ports.mjs';

const request = (overrides = {}) => ({schemaVersion: '1.0', requestId: 'req_backend_2026_AAAAA1',
  contestId: 'kangur', editionId: '2026', grade: 3, category: 'Maluch',
  stage: null, mode: 'practice', difficulty: 'mixed', profileVersion: 'kangur-v1',
  executionMode: 'online', ...overrides});
const profile = () => ({schemaVersion: '1.0', contestId: 'kangur', editionId: '2026',
  grade: 3, profileVersion: 'kangur-v1', questionFormats: ['numeric'], features: {}});
const policy = () => ({title: 'Zestaw', questionCount: 1, points: [1],
  maxPoints: 1, startPoints: 0});
const plan = () => ({slots: [{skill: 'arytmetyka', mechanism: 'suma',
  formatId: 'numeric', difficulty: 2}]});
const generated = () => ({questions: [{prompt: 'Ile wynosi 2 + 3?',
  options: [], statements: [], subskills: [], visual: null,
  answer: {correctAnswer: '5', solution: '2 + 3 = 5', rubric: null,
    distractorReasons: {}}}]});
const publicTest = () => ({schemaVersion: '1.0', testId: 'paper-1',
  questions: [{id: 'q1', prompt: 'Ile wynosi 2 + 3?', visual: null}]});
const verification = () => ({qualityPassed: true, answers: [{questionId: 'q1',
  correctAnswer: '5', mathChecked: true, visualGrounded: true,
  reasoning: 'Dodajemy dwa i trzy.'}]});
function harness(responses) {
  const calls = [];
  const ai = {models: {generateContent: async query => {
    calls.push(structuredClone(query));
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify(next)};
  }}};
  return {ports: createGeminiModelPorts({ai}), calls};
}

test('tiers retain Basic/Advanced/OMJ Flash quality floor', () => {
  assert.equal(selectModelTier(request()), 'basic');
  assert.equal(selectModelTier(request({contestId:'kangur',grade:5})), 'advanced');
  assert.equal(selectModelTier(request({mode:'open_training'})), 'advanced');
  assert.equal(selectModelTier(request({contestId:'omj',grade:7})), 'olympiad');
  assert.equal(DEFAULT_MODEL_ROUTES.olympiad.verifier, 'gemini-3.8-flash');
});

test('three model calls use pinned routes, JSON schemas and no automatic continuation', async () => {
  const h = harness([plan(), generated(), verification()]);
  const p = await h.ports.planner.plan({request:request(),profile:profile(),policy:policy(),attempt:1});
  const g = await h.ports.writer.generate({request:request(),profile:profile(),blueprint:p,attempt:1});
  const v = await h.ports.verifier.verify({request:request(),profile:profile(),publicTest:publicTest(),attempt:1});
  assert.equal(g.questions[0].answer.correctAnswer, '5');
  assert.equal(v.answers[0].correctAnswer, '5');
  assert.deepEqual(h.calls.map(c=>c.model), ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite']);
  for(const c of h.calls){
    assert.equal(c.config.responseMimeType,'application/json');
    assert.ok(c.config.responseJsonSchema);
    assert.equal(c.config.automaticContinuation,false);
  }
  assert.equal(h.calls[2].contents.includes('correctAnswer'),false);
  assert.equal(h.calls[2].contents.includes('solution'),false);
  assert.equal(h.calls[2].contents.includes('rubric'),false);
});

test('advanced and OMJ verifier cannot silently use a Lite model', async () => {
  const h=harness([verification(), verification()]);
  await h.ports.verifier.verify({request:request({grade:6}), profile:profile(),publicTest:publicTest(),attempt:1});
  await h.ports.verifier.verify({request:request({contestId:'omj',grade:7}),profile:profile(),publicTest:publicTest(),attempt:1});
  assert.deepEqual(h.calls.map(c=>c.model),['gemini-3.8-flash','gemini-3.8-flash']);
  const ai={models:{generateContent:async()=>({})}};
  assert.throws(()=>createGeminiModelPorts({ai,routes:{...DEFAULT_MODEL_ROUTES,
    olympiad:{planner:'gemini-3.5-flash-lite', writer:'gemini-3.8-flash',verifier:'gemini-3.8-flash'}}}),/Invalid/);
});

test('planner rejects additional slots, duplicate mechanisms and formats beyond profile', async () => {
  for(const invalid of [{slots:[...plan().slots, ...plan().slots]},
    {slots:[{...plan().slots[0],formatId:'open_reasoning'}]},
    {slots:[{...plan().slots[0],privateAnswerKey:'secret'}]}]) {
    const h=harness([invalid]);
    await assert.rejects(h.ports.planner.plan({request:request(),profile:profile(),policy:policy(),attempt:1}),/Invalid/);
  }
});

test('writer rejects wrong counts, unexpected fields and inconsistent choice rendering', async () => {
  for(const invalid of [{questions:[]},
    {questions:[{...generated().questions[0],sourcePdf:'secret'}]},
    {questions:[{...generated().questions[0],options:[{id:'A',text:'yes'}]}]}]) {
    const h=harness([invalid]);
    await assert.rejects(h.ports.writer.generate({request:request(),profile:profile(),blueprint:plan(),attempt:1}),/Invalid/);
  }
});

test('independent verifier rejects repeated IDs and missing answers', async () => {
  for(const invalid of [{qualityPassed:true,answers:[]},
    {qualityPassed:true,answers:[{...verification().answers[0],questionId:'q2'}]},
    {qualityPassed:true,answers:[{...verification().answers[0],fullSolution:'private'}]}]) {
    const h=harness([invalid]);
    await assert.rejects(h.ports.verifier.verify({request:request(),profile:profile(),publicTest:publicTest(),attempt:1}),/Invalid/);
  }
});

test('private values and sources never enter model prompt', async () => {
  for(const extra of [{sourcePath:'/Sources/file.pdf'}, {correctAnswer:'5'},
    {sourceContent:'historical problem'}, {ownerUid:'child'}]) {
    const h=harness([plan()]);
    await assert.rejects(h.ports.planner.plan({request:request(),profile:{...profile(),features:extra},policy:policy(),attempt:1}),/Invalid/);
    assert.equal(h.calls.length,0);
  }
});

test('oversized prompt rejected before any paid call', async () => {
  const h=harness([plan()]);
  await assert.rejects(h.ports.planner.plan({request:request(),profile:{...profile(),features:{note:'x'.repeat(8200)}},policy:policy(),attempt:1}),/Invalid/);
  assert.equal(h.calls.length,0);
});

test('provider 429 and 503 preserve only safe codes', async () => {
  for(const [status, expected] of [[429,'RATE_LIMITED'],[503,'TEMPORARILY_UNAVAILABLE']]) {
    const e=Object.assign(Error('SECRET_PROVIDER_URL'),{status});
    const h=harness([e]);
    await assert.rejects(h.ports.planner.plan({request:request(),profile:profile(),policy:policy(),attempt:1}),
      error=>error.code===expected&&!error.message.includes('SECRET'));
  }
});

test('wrapped fetch transport causes preserve retryability without exposing diagnostics', async () => {
  const transient = new TypeError('fetch failed https://secret.private/token', {
    cause: Object.assign(new Error('inner credentials'), {code: 'ETIMEDOUT'})
  });
  const h = harness([transient]);
  await assert.rejects(h.ports.planner.plan({
    request: request(), profile: profile(), policy: policy(), attempt: 1
  }), error => error.code === 'TEMPORARILY_UNAVAILABLE' &&
    error.message === 'Model provider temporarily unavailable' &&
    !error.message.includes('secret.private'));
  assert.equal(h.calls.length, 1);

  const permanent = Object.assign(new Error('authentication denied'), {
    status: 401,
    cause: Object.assign(new Error('irrelevant timeout'), {code: 'ETIMEDOUT'})
  });
  const p = harness([permanent]);
  await assert.rejects(p.ports.planner.plan({
    request: request(), profile: profile(), policy: policy(), attempt: 1
  }), error => error instanceof TypeError && error.code === undefined &&
    error.message === 'Model request failed');
  assert.equal(p.calls.length, 1);
});

test('non-STOP responses, malformed JSON and overly verbose output fail closed', async () => {
  const ai={models:{generateContent:async()=>({candidates:[{finishReason:'MAX_TOKENS'}],text:JSON.stringify(plan())})}};
  await assert.rejects(createGeminiModelPorts({ai}).planner.plan({request:request(),profile:profile(),policy:policy(),attempt:1}),/Invalid/);
  const malformed={models:{generateContent:async()=>({text:'not json'})}};
  await assert.rejects(createGeminiModelPorts({ai:malformed}).planner.plan({request:request(),profile:profile(),policy:policy(),attempt:1}),/Invalid/);
});

test('invalid transport or model route cannot register',()=>{
  assert.throws(()=>createGeminiModelPorts(),/Trusted/);
  assert.throws(()=>createGeminiModelPorts({ai:{models:{generateContent:()=>{}}},
    routes:{...DEFAULT_MODEL_ROUTES,basic:{planner:'unreviewed-model',writer:'gemini-3.8-flash',verifier:'gemini-3.8-flash'}}}),/Invalid/);
});

test('model writer rejects secret metadata and oversized graphics before public build', async () => {
  const forbiddenVisuals = [
    {geometry: {lines: [{correctAnswer: '5'}]}},
    {elements: [{ownerUid: 'secret-parent'}]},
    {source: {sourceText: 'private PDF content'}},
    {labels: {studentId: 'private-child'}},
    {marks: {ownerUserId: 'private-owner'}},
    {fields: {credentials: 'private-credential'}},
    {cells: Array(101).fill('x')}
  ];
  for (const visual of forbiddenVisuals) {
    const h = harness([{questions: [{...generated().questions[0], visual}]}]);
    await assert.rejects(
      h.ports.writer.generate({request: request(), profile: profile(), blueprint: plan(), attempt: 1}),
      /Invalid model payload/
    );
    assert.equal(h.calls.length, 1);
  }
});

test('model writer preserves bounded original visual data without private fields', async () => {
  const visual = {type: 'number_line', ticks: [0, 1, 2],
    points: [{value: 1, label: 'A'}]};
  const h = harness([{questions: [{...generated().questions[0], visual}]}]);
  const output = await h.ports.writer.generate({
    request: request(), profile: profile(), blueprint: plan(), attempt: 1
  });
  assert.deepEqual(output.questions[0].visual, visual);
});

test('custom Advanced Lite verifier override is refused before any model call', () => {
  const ai = {models: {generateContent: async () => ({})}};
  assert.throws(() => createGeminiModelPorts({ai, routes: {
    ...DEFAULT_MODEL_ROUTES,
    advanced: {...DEFAULT_MODEL_ROUTES.advanced, verifier: 'gemini-3.5-flash-lite'}
  }}), /Invalid model payload/);
});

test('mutating caller-owned routes after registration cannot redirect model calls', async () => {
  const models = [];
  const routes = structuredClone(DEFAULT_MODEL_ROUTES);
  const ai = {models: {generateContent: async args => {
    models.push(args.model);
    return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify(
      args.contents.includes('"task":"verifier"') ? verification() : plan()
    )};
  }}};
  const ports = createGeminiModelPorts({ai, routes});
  routes.basic.planner = 'unreviewed-model';
  routes.advanced.verifier = 'gemini-3.5-flash-lite';
  routes.olympiad.planner = 'gemini-3.5-flash-lite';

  await ports.planner.plan({request: request(), profile: profile(), policy: policy(), attempt: 1});
  await ports.verifier.verify({request: request({grade: 6}),
    profile: profile(), publicTest: publicTest(), attempt: 1});
  await ports.planner.plan({request: request({contestId: 'omj', grade: 7}),
    profile: profile(), policy: policy(), attempt: 1});
  assert.deepEqual(models, ['gemini-3.5-flash-lite',
    'gemini-3.8-flash', 'gemini-3.8-flash']);
});

test('transient provider HTTP, gRPC and transport errors stay retryable and sanitized', async () => {
  const scenarios = [
    [{status: 408}, 'TEMPORARILY_UNAVAILABLE'],
    [{status: 500}, 'TEMPORARILY_UNAVAILABLE'],
    [{status: 502}, 'TEMPORARILY_UNAVAILABLE'],
    [{status: 504}, 'TEMPORARILY_UNAVAILABLE'],
    [{status: 'RESOURCE_EXHAUSTED'}, 'RATE_LIMITED'],
    [{code: 'RESOURCE_EXHAUSTED'}, 'RATE_LIMITED'],
    [{status: 'UNAVAILABLE'}, 'TEMPORARILY_UNAVAILABLE'],
    [{code: 'DEADLINE_EXCEEDED'}, 'TEMPORARILY_UNAVAILABLE'],
    [{code: 'ETIMEDOUT'}, 'TEMPORARILY_UNAVAILABLE'],
    [{code: 'ECONNRESET'}, 'TEMPORARILY_UNAVAILABLE'],
    [{code: 'EAI_AGAIN'}, 'TEMPORARILY_UNAVAILABLE']
  ];
  for (const [details, expected] of scenarios) {
    const providerError = Object.assign(Error('PRIVATE_PROVIDER_URL SECRET_KEY'), details);
    const h = harness([providerError]);
    await assert.rejects(
      h.ports.planner.plan({request: request(), profile: profile(), policy: policy(), attempt: 1}),
      error => error.code === expected &&
        error.message === 'Model provider temporarily unavailable' &&
        !error.message.includes('PRIVATE_PROVIDER_URL')
    );
    assert.equal(h.calls.length, 1);
  }
});

test('numeric gRPC status codes are retryable without leaking provider details', async () => {
  const cases = [
    [{code: 8}, 'RATE_LIMITED'], // RESOURCE_EXHAUSTED
    [{status: 8}, 'RATE_LIMITED'],
    [{statusCode: 8}, 'RATE_LIMITED'],
    [{code: '8'}, 'RATE_LIMITED'],
    [{code: 4}, 'TEMPORARILY_UNAVAILABLE'], // DEADLINE_EXCEEDED
    [{status: 4}, 'TEMPORARILY_UNAVAILABLE'],
    [{code: 14}, 'TEMPORARILY_UNAVAILABLE'], // UNAVAILABLE
    [{statusCode: '14'}, 'TEMPORARILY_UNAVAILABLE']
  ];
  for (const [details, expected] of cases) {
    const providerError = Object.assign(Error('PRIVATE_PROVIDER_URL SECRET_KEY'), details);
    const h = harness([providerError]);
    await assert.rejects(
      h.ports.planner.plan({request: request(), profile: profile(), policy: policy(), attempt: 1}),
      error => error.code === expected &&
        error.message === 'Model provider temporarily unavailable' &&
        !error.message.includes('PRIVATE_PROVIDER_URL')
    );
    assert.equal(h.calls.length, 1);
  }
  for (const grpcCode of [3, 7, 16]) { // INVALID_ARGUMENT, PERMISSION_DENIED, UNAUTHENTICATED
    const h = harness([Object.assign(Error('PRIVATE_PROVIDER_URL'), {code: grpcCode})]);
    await assert.rejects(
      h.ports.planner.plan({request: request(), profile: profile(), policy: policy(), attempt: 1}),
      error => error instanceof TypeError && error.code === undefined &&
        error.message === 'Model request failed'
    );
    assert.equal(h.calls.length, 1);
  }
});

test('permanent provider authorization and input failures remain sanitized, not retryable', async () => {
  for (const details of [{status: 400}, {status: 401}, {status: 403},
    {status: 422}, {code: 'INVALID_ARGUMENT'}]) {
    const providerError = Object.assign(Error('PRIVATE_PROVIDER_URL SECRET_KEY'), details);
    const h = harness([providerError]);
    await assert.rejects(
      h.ports.planner.plan({request: request(), profile: profile(), policy: policy(), attempt: 1}),
      error => error instanceof TypeError && error.code === undefined &&
        error.message === 'Model request failed'
    );
    assert.equal(h.calls.length, 1);
  }
});

test('model input rejects case/separator variants of private profile keys before paid calls', async () => {
  for (const field of ['SOURCE-TEXT', 'student_name', 'Correct Answer',
    'scoring_rubric', 'owner.uid']) {
    const h = harness([plan()]);
    await assert.rejects(h.ports.planner.plan({
      request: request(), profile: {...profile(), features: {metadata: {[field]: 'private'}}},
      policy: policy(), attempt: 1
    }), /Invalid model payload/);
    assert.equal(h.calls.length, 0);
  }
});

test('model graphics cannot smuggle disguised private field names', async () => {
  for (const field of ['Correct_Answer', 'SOURCE-TEXT', 'owner_uid',
    'ＦｕｌｌＳｏｌｕｔｉｏｎ', 'private.answer.key', 'student-id']) {
    const h = harness([{questions: [{...generated().questions[0],
      visual: {labels: [{[field]: 'private'}]}}]}]);
    await assert.rejects(h.ports.writer.generate({
      request: request(), profile: profile(), blueprint: plan(), attempt: 1
    }), /Invalid model payload/);
    assert.equal(h.calls.length, 1);
  }
});

test('large public paper is independently verified in ordered budgeted batches', async () => {
  const paper = {...publicTest(), questions: Array.from({length: 24}, (_, i) => ({
    id: 'q' + (i + 1), prompt: 'Oblicz ' + 'x'.repeat(2500), visual: null
  }))};
  const calls = [];
  const ai = {models: {generateContent: async args => {
    calls.push(args);
    const part = JSON.parse(args.contents).input.publicTest;
    return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify({
      qualityPassed: true, answers: part.questions.map(q => ({
        questionId: q.id, correctAnswer: '5', mathChecked: true,
        visualGrounded: true, reasoning: 'Zweryfikowano niezaleznie.'
      }))
    })};
  }}};
  const response = await createGeminiModelPorts({ai}).verifier.verify({
    request: request(), profile: profile(), publicTest: paper, attempt: 1
  });
  assert.ok(calls.length > 1);
  assert.ok(calls.length <= 8);
  assert.ok(calls.every(call => call.contents.length <= 40000));
  assert.ok(calls.every(call => !call.contents.includes('correctAnswer') &&
    !call.contents.includes('solution') && !call.contents.includes('rubric')));
  assert.equal(response.qualityPassed, true);
  assert.deepEqual(response.answers.map(a => a.questionId), paper.questions.map(q => q.id));
});

test('contradictory successful verifier batch stops before charging subsequent batches', async () => {
  for (const failedCheck of ['mathChecked', 'visualGrounded']) {
    const paper = {...publicTest(), questions: Array.from({length: 24}, (_, i) => ({
      id: 'q' + (i + 1), prompt: 'Rozwiaz ' + 'x'.repeat(2500), visual: null
    }))};
    let calls = 0;
    const ai = {models: {generateContent: async query => {
      calls++;
      const part = JSON.parse(query.contents).input.publicTest;
      return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify({
        qualityPassed: true, answers: part.questions.map((q, index) => ({
          questionId: q.id, correctAnswer: '5',
          mathChecked: !(index === 0 && failedCheck === 'mathChecked'),
          visualGrounded: !(index === 0 && failedCheck === 'visualGrounded'),
          reasoning: 'Weryfikacja nie zostala ukonczona.'
        }))
      })};
    }}};
    await assert.rejects(createGeminiModelPorts({ai}).verifier.verify({
      request: request(), profile: profile(), publicTest: paper, attempt: 1
    }), /Invalid model payload/);
    assert.equal(calls, 1, 'do not pay for later batches after a contradictory pass');
  }
});

test('failed verifier batch stops before spending on later batches', async () => {
  const paper = {...publicTest(), questions: Array.from({length: 24}, (_, i) => ({
    id: 'q' + (i + 1), prompt: 'Tresc ' + 'x'.repeat(2500), visual: null
  }))};
  let calls = 0;
  const ai = {models: {generateContent: async args => {
    calls++;
    const part = JSON.parse(args.contents).input.publicTest;
    return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify({
      qualityPassed: false, answers: part.questions.map(q => ({
        questionId: q.id, correctAnswer: '0', mathChecked: false,
        visualGrounded: true, reasoning: 'Niepoprawne zadanie.'
      }))
    })};
  }}};
  const response = await createGeminiModelPorts({ai}).verifier.verify({
    request: request(), profile: profile(), publicTest: paper, attempt: 1
  });
  assert.equal(calls, 1);
  assert.equal(response.qualityPassed, false);
  assert.deepEqual(response.answers, []);
});


test('lost lease between verifier batches stops further paid model calls', async () => {
  const paper = {...publicTest(), questions: Array.from({length: 24}, (_, i) => ({
    id: 'q' + (i + 1), prompt: 'Oblicz ' + 'x'.repeat(2500), visual: null
  }))};
  let modelCalls = 0, leaseChecks = 0, leaseActive = true;
  const ai = {models: {generateContent: async args => {
    modelCalls++;
    const questions = JSON.parse(args.contents).input.publicTest.questions;
    leaseActive = false; // Renewal failed while the first model call was pending.
    return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify({
      qualityPassed: true, answers: questions.map(q => ({
        questionId: q.id, correctAnswer: '5', mathChecked: true,
        visualGrounded: true, reasoning: 'Niezaleznie rozwiazane.'
      }))
    })};
  }}};
  await assert.rejects(createGeminiModelPorts({ai}).verifier.verify({
    request: request(), profile: profile(), publicTest: paper, attempt: 1,
    leaseHealthy: async () => {leaseChecks++; return leaseActive;}
  }), error => error?.code === 'TEMPORARILY_UNAVAILABLE');
  assert.equal(modelCalls, 1);
  assert.equal(leaseChecks, 2);
});

test('failed or invalid lease probe blocks verification before any model charge', async () => {
  let modelCalls = 0;
  const ai = {models: {generateContent: async () => {modelCalls++; return {};}}};
  const verifier = createGeminiModelPorts({ai}).verifier;
  await assert.rejects(verifier.verify({
    request: request(), profile: profile(), publicTest: publicTest(), attempt: 1,
    leaseHealthy: async () => {throw Error('PRIVATE_RENEWAL_DIAGNOSTICS');}
  }), error => error?.code === 'TEMPORARILY_UNAVAILABLE' &&
    !error.message.includes('PRIVATE_RENEWAL_DIAGNOSTICS'));
  await assert.rejects(verifier.verify({
    request: request(), profile: profile(), publicTest: publicTest(), attempt: 1,
    leaseHealthy: false
  }), /Invalid model payload/);
  assert.equal(modelCalls, 0);
});

test('private field in a later verifier batch is rejected before any model call', async () => {
  const paper = {...publicTest(), questions: Array.from({length: 24}, (_, i) => ({
    id: 'q' + (i + 1), prompt: 'Tresc ' + 'x'.repeat(2500), visual: null
  }))};
  paper.questions[23].visual = {source_text: 'PRIVATE PDF'};
  let calls = 0;
  const ai = {models: {generateContent: async () => {calls++; return {};}}};
  await assert.rejects(createGeminiModelPorts({ai}).verifier.verify({
    request: request(), profile: profile(), publicTest: paper, attempt: 1
  }), /Invalid model payload/);
  assert.equal(calls, 0);
});

test('oversized verifier question or more than eight batches fail before billing', async () => {
  let calls = 0;
  const ai = {models: {generateContent: async () => {calls++; return {};}}};
  const verifier = createGeminiModelPorts({ai}).verifier;
  const huge = {...publicTest(), questions: [{
    id: 'q1', prompt: 'x'.repeat(4000), visual: {
      labels: Array(5).fill('w'.repeat(8192))
    }
  }]};
  await assert.rejects(verifier.verify({request: request(),
    profile: profile(), publicTest: huge, attempt: 1}), /Invalid model payload/);
  const many = {...publicTest(), questions: Array.from({length: 50}, (_, i) => ({
    id: 'q' + (i + 1), prompt: 'x'.repeat(4000),
    visual: {labels: ['a'.repeat(8192), 'b'.repeat(8192)]}
  }))};
  await assert.rejects(verifier.verify({request: request(),
    profile: profile(), publicTest: many, attempt: 1}), /Invalid model payload/);
  assert.equal(calls, 0);
});

test('Gemini writer rejects answer-like fields inside model-supplied graphics', async () => {
  for (const field of ['answer', 'correct_choice', 'isCorrect', 'answerValue']) {
    const h = harness([{questions: [{
      ...generated().questions[0], visual: {marks: [{[field]: '5'}]}
    }]}]);
    await assert.rejects(h.ports.writer.generate({
      request: request(), profile: profile(), blueprint: plan(), attempt: 1
    }), /Invalid model payload/);
    // The writer produced bad output; it must never be accepted for public build.
    assert.equal(h.calls.length, 1);
  }
});

test('Gemini verifier rejects visual answer hints before a paid model call', async () => {
  let calls = 0;
  const ai = {models: {generateContent: async () => {calls++; return {};}}};
  const verifier = createGeminiModelPorts({ai}).verifier;
  for (const field of ['answer', 'correctOption', 'answer_text', 'is_correct']) {
    const paper = publicTest();
    paper.questions[0].visual = {labels: [{[field]: '5'}]};
    await assert.rejects(verifier.verify({
      request: request(), profile: profile(), publicTest: paper, attempt: 1
    }), /Invalid model payload/);
  }
  assert.equal(calls, 0);
});

test('Gemini adapter and core agree on tuple signatures with literal separators', async () => {
  const distinct = {slots: [
    {skill: 'alpha|beta', mechanism: 'gamma', formatId: 'numeric', difficulty: 1},
    {skill: 'alpha', mechanism: 'beta|gamma', formatId: 'numeric', difficulty: 2}
  ]};
  const expanded = {...policy(), questionCount: 2, points: [1, 1], maxPoints: 2};
  const responses = {questions: [
    {...generated().questions[0], prompt: 'Pierwsze oryginalne zadanie.'},
    {...generated().questions[0], prompt: 'Drugie oryginalne zadanie.'}
  ]};
  const h = harness([distinct, responses]);
  const blueprint = await h.ports.planner.plan({
    request: request(), profile: profile(), policy: expanded, attempt: 1
  });
  assert.deepEqual(blueprint, distinct);
  const output = await h.ports.writer.generate({
    request: request(), profile: profile(), blueprint, attempt: 1
  });
  assert.equal(output.questions.length, 2);
  assert.equal(h.calls.length, 2, 'one paid planner and one writer call');

  const repeated = {slots: [
    {skill: 'Dodawanie', mechanism: 'Liczby', formatId: 'numeric', difficulty: 1},
    {skill: '\uff24odawanie ', mechanism: ' liczby ', formatId: 'numeric', difficulty: 2}
  ]};
  const rejectedPlan = harness([repeated]);
  await assert.rejects(rejectedPlan.ports.planner.plan({
    request: request(), profile: profile(), policy: expanded, attempt: 1
  }), /Invalid model payload/);
  assert.equal(rejectedPlan.calls.length, 1);
  const rejectedWriter = harness([]);
  await assert.rejects(rejectedWriter.ports.writer.generate({
    request: request(), profile: profile(), blueprint: repeated, attempt: 1
  }), /Invalid model payload/);
  assert.equal(rejectedWriter.calls.length, 0, 'reject duplicate before another model call');
});

test('writer rejects answer alternatives identical after Unicode normalization', async () => {
  const choiceBlueprint = {slots: [{...plan().slots[0], formatId: 'single_choice'}]};
  const choiceProfile = {...profile(), questionFormats: ['single_choice']};
  const question = {...generated().questions[0],
    options: [{id: 'A', text: '5'}, {id: 'B', text: ' ５ '}]};
  const h = harness([{questions: [question]}]);
  await assert.rejects(h.ports.writer.generate({
    request: request(), profile: choiceProfile, blueprint: choiceBlueprint, attempt: 1
  }), /Invalid model payload/);
  assert.equal(h.calls.length, 1);
});

test('writer and planner reject nonrendering controls in student-visible content', async () => {
  for (const [label, edit] of [
    ['prompt', item => {item.questions[0].prompt += String.fromCodePoint(0x202e);}],
    ['subskill', item => {item.questions[0].subskills = ['suma' + String.fromCodePoint(0x7f)];}]
  ]) {
    const bad = generated(); edit(bad);
    const h = harness([bad]);
    await assert.rejects(h.ports.writer.generate({
      request: request(), profile: profile(), blueprint: plan(), attempt: 1
    }), /Invalid model payload/, label);
    assert.equal(h.calls.length, 1, label);
  }
  const taintedSlot = plan();
  taintedSlot.slots[0].skill += String.fromCodePoint(0x202e);
  const h = harness([taintedSlot]);
  await assert.rejects(h.ports.planner.plan({
    request: request(), profile: profile(), policy: policy(), attempt: 1
  }), /Invalid model payload/);
  assert.equal(h.calls.length, 1);
});

test('verifier checks all public prompts before any paid model call', async () => {
  let modelCalls = 0;
  const ai = {models: {generateContent: async () => {modelCalls++; return {};}}};
  const verifier = createGeminiModelPorts({ai}).verifier;
  for (const mark of [0, 0x85, 0x202e, 0x2066]) {
    const paper = publicTest();
    paper.questions[0].prompt += String.fromCodePoint(mark);
    await assert.rejects(verifier.verify({
      request: request(), profile: profile(), publicTest: paper, attempt: 1
    }), /Invalid model payload/);
  }
  assert.equal(modelCalls, 0);
});

test('planner and writer reject Unicode-invisible duplicate slot labels', async () => {
  const planWithAliases = {slots: [
    {skill: 'Dodawanie', mechanism: 'Liczby', formatId: 'numeric', difficulty: 1},
    {skill: 'Doda\u200bwanie', mechanism: 'Liczby', formatId: 'numeric', difficulty: 2}
  ]};
  const expandedPolicy = {...policy(), questionCount: 2, points: [1, 1], maxPoints: 2};
  const planned = harness([planWithAliases]);
  await assert.rejects(planned.ports.planner.plan({
    request: request(), profile: profile(), policy: expandedPolicy, attempt: 1
  }), /Invalid model payload/);
  assert.equal(planned.calls.length, 1);
  const written = harness([]);
  await assert.rejects(written.ports.writer.generate({
    request: request(), profile: profile(), blueprint: planWithAliases, attempt: 1
  }), /Invalid model payload/);
  assert.equal(written.calls.length, 0, 'reject before a second paid model call');
});

test('writer refuses unresolved or ambiguous single-choice keys', async () => {
  const one = {slots:[{...plan().slots[0],formatId:'single_choice'}]};
  const supported = {...profile(), questionFormats:['single_choice']};
  const choices = [{id:'A',text:'4'}, {id:'B',text:'5'}];
  for (const invalid of ['Z','A,B']) {
    const data = generated();
    data.questions[0].options = choices;
    data.questions[0].answer.correctAnswer = invalid;
    const h = harness([data]);
    await assert.rejects(h.ports.writer.generate({
      request:request(),profile:supported,blueprint:one,attempt:1
    }), /Invalid model payload/);
    assert.equal(h.calls.length,1);
  }
  const ambiguous = generated();
  ambiguous.questions[0].options = [{id:'A',text:'4'}, {id:'B',text:'A'}];
  ambiguous.questions[0].answer.correctAnswer = 'A';
  const rejected = harness([ambiguous]);
  await assert.rejects(rejected.ports.writer.generate({
    request:request(),profile:supported,blueprint:one,attempt:1
  }), /Invalid model payload/);
  const valid = generated();
  valid.questions[0].options = choices;
  valid.questions[0].answer.correctAnswer = 'B';
  const accepted = harness([valid]);
  const result = await accepted.ports.writer.generate({
    request:request(),profile:supported,blueprint:one,attempt:1
  });
  assert.equal(result.questions[0].answer.correctAnswer,'B');
});

test('Gemini rejects visually equivalent choice and statement IDs before independent verification', async () => {
  for (const [formatId, field] of [
    ['multiple_choice', 'options'], ['true_false_statements', 'statements']
  ]) {
    for (const alias of [' a ', 'Ａ', 'A\u200b']) {
      const question = generated();
      question.questions[0][field] = [{id:'A',text:'4'}, {id:alias,text:'5'}];
      const h = harness([question]);
      await assert.rejects(h.ports.writer.generate({
        request: request(),
        profile: {...profile(), questionFormats:[formatId]},
        blueprint: {slots:[{...plan().slots[0], formatId}]},
        attempt: 1
      }), /Invalid model payload/, formatId + ' ' + alias);
      assert.equal(h.calls.length, 1, formatId);
    }
  }
});

test('Gemini writer rejects invalid multi-select and T/N keys before handing them to the core', async () => {
  const cases = [
    {format:'multiple_choice', answer:'A,Z',
      options:[{id:'A',text:'one'},{id:'B',text:'two'}], statements:[]},
    {format:'multiple_choice', answer:'A,A',
      options:[{id:'A',text:'one'},{id:'B',text:'two'}], statements:[]},
    {format:'multiple_choice', answer:'NONE',
      options:[{id:'A',text:'one'},{id:'B',text:'two'}], statements:[]},
    {format:'true_false_statements', answer:'a:T,b:N,b:N',
      options:[], statements:[{id:'a',text:'first'},{id:'b',text:'second'},{id:'c',text:'third'}]}
  ];
  for (const c of cases) {
    const blueprint = plan();
    blueprint.slots[0].formatId = c.format;
    const data = generated();
    Object.assign(data.questions[0], {options:c.options, statements:c.statements});
    data.questions[0].answer.correctAnswer = c.answer;
    const h = harness([data]);
    await assert.rejects(h.ports.writer.generate({
      request:request(), profile:{...profile(), questionFormats:[c.format], scoringModel:'kangur'},
      blueprint, attempt:1
    }), /Invalid/, c.format + ': ' + c.answer);
    assert.equal(h.calls.length, 1);
  }
});

test('Gemini keeps valid T/N and Olimpus NONE private keys', async () => {
  for (const c of [
    {format:'true_false_statements', answer:'a:T,b:N,c:T', scoringModel:'omj_test',
      options:[], statements:[{id:'a',text:'first'},{id:'b',text:'second'},{id:'c',text:'third'}]},
    {format:'multiple_choice', answer:'NONE', scoringModel:'olimpus',
      options:[{id:'A',text:'one'},{id:'B',text:'two'},{id:'C',text:'three'},{id:'D',text:'four'}],
      statements:[]}
  ]) {
    const blueprint = plan();
    blueprint.slots[0].formatId = c.format;
    const data = generated();
    Object.assign(data.questions[0], {options:c.options, statements:c.statements});
    data.questions[0].answer.correctAnswer = c.answer;
    const h = harness([data]);
    const result = await h.ports.writer.generate({
      request:request(), profile:{...profile(), questionFormats:[c.format], scoringModel:c.scoringModel},
      blueprint, attempt:1
    });
    assert.equal(result.questions[0].answer.correctAnswer, c.answer);
    assert.equal(h.calls.length, 1);
  }
});

test('Gemini writer refuses unreadable private explanations before reaching the core', async () => {
  const badAnswers = [
    answer => { answer.correctAnswer = '\u200b'; },
    answer => { answer.solution = '\u2060'; },
    answer => { answer.solution = '2 + 3 = 5\u202e'; },
    answer => { answer.rubric = '\u200b'; },
    answer => { answer.distractorReasons = {A:'\u200b'}; }
  ];
  for (const mutate of badAnswers) {
    const paper = generated();
    mutate(paper.questions[0].answer);
    const h = harness([paper]);
    await assert.rejects(h.ports.writer.generate({
      request:request(), profile:profile(), blueprint:plan(), attempt:1
    }), /Invalid model payload/);
    assert.equal(h.calls.length, 1, 'no independent paid verification');
  }
});

test('Gemini writer rejects Unicode-homoglyph answer field names nested in visual', async () => {
  for (const visual of [
    {type:'table', 'c\u03bfrrectAnswer':'B'},
    {type:'grid', cells:[{'s\u03bflution':'secret'}]}
  ]) {
    const data = generated();
    data.questions[0].visual = visual;
    const h = harness([data]);
    await assert.rejects(h.ports.writer.generate({
      request:request(), profile:profile(), blueprint:plan(), attempt:1
    }), /Invalid model payload/);
    assert.equal(h.calls.length, 1);
  }
});

test('independent Gemini verifier rejects invisible-only and bidi-controlled reasoning', async () => {
  for (const reasoning of ['\u200b', '\u2060', 'Proof\u202e', 'Proof\u0000']) {
    const result = verification();
    result.answers[0].reasoning = reasoning;
    const h = harness([result]);
    await assert.rejects(h.ports.verifier.verify({
      request: request(), profile: profile(), publicTest: publicTest(), attempt: 1
    }), /Invalid model payload/);
    assert.equal(h.calls.length, 1);
  }
});


function longWriterBlueprint(count) {
  return {slots: Array.from({length: count}, (_, i) => ({
    ...plan().slots[0], mechanism: 'mechanism_' + String(i).padStart(2, '0')
  }))};
}
function writtenBatch(blueprint) {
  return {questions: blueprint.slots.map(slot => ({
    ...generated().questions[0],
    prompt: 'Oblicz ' + slot.mechanism + '.'
  }))};
}

test('Gemini writer splits long papers into ordered, bounded, validated output batches', async () => {
  const calls = [];
  const ai = {models: {generateContent: async query => {
    calls.push(query);
    const {input} = JSON.parse(query.contents);
    return {candidates:[{finishReason:'STOP'}], text:JSON.stringify(writtenBatch(input.blueprint))};
  }}};
  let checks = 0;
  const result = await createGeminiModelPorts({ai}).writer.generate({
    request:request(), profile:profile(), blueprint:longWriterBlueprint(12),
    attempt:1, leaseHealthy:async () => {checks++; return true;}
  });
  assert.deepEqual(calls.map(call => JSON.parse(call.contents).input.blueprint.slots.length), [5,5,2]);
  assert.equal(checks, 3);
  assert.equal(result.questions.length, 12);
  assert.deepEqual(result.questions.map(q=>q.prompt),
    longWriterBlueprint(12).slots.map(slot=>'Oblicz ' + slot.mechanism + '.'));
  assert.ok(calls.every(call => call.contents.length <= 40000 &&
    !call.contents.includes('correctAnswer') && !call.contents.includes('solution')));
});

test('invalid later writer batch fails closed without returning partial questions', async () => {
  let calls = 0;
  const ai = {models: {generateContent: async query => {
    calls++;
    const {input} = JSON.parse(query.contents);
    return {candidates:[{finishReason:'STOP'}], text:JSON.stringify(
      calls === 2 ? {questions: []} : writtenBatch(input.blueprint)
    )};
  }}};
  await assert.rejects(createGeminiModelPorts({ai}).writer.generate({
    request:request(), profile:profile(), blueprint:longWriterBlueprint(12), attempt:1
  }), /Invalid model payload/);
  assert.equal(calls, 2, 'never pay for later chunks after a malformed result');
});

test('lost lease before next writer batch prevents another paid call', async () => {
  let calls = 0, probes = 0;
  const ai = {models: {generateContent: async query => {
    calls++;
    const {input} = JSON.parse(query.contents);
    return {candidates:[{finishReason:'STOP'}], text:JSON.stringify(writtenBatch(input.blueprint))};
  }}};
  await assert.rejects(createGeminiModelPorts({ai}).writer.generate({
    request:request(), profile:profile(), blueprint:longWriterBlueprint(7),
    attempt:1, leaseHealthy:async () => ++probes === 1
  }), e => e.code === 'TEMPORARILY_UNAVAILABLE');
  assert.equal(probes, 2);
  assert.equal(calls, 1);
});

test('oversized writer input is rejected before any model call even for later slots', async () => {
  let calls = 0;
  const ai = {models: {generateContent: async () => {calls++; return {};}}};
  const features = Object.fromEntries(Array.from({length: 6}, (_, i) =>
    ['feature' + i, 'x'.repeat(8100)]));
  await assert.rejects(createGeminiModelPorts({ai}).writer.generate({
    request:request(), profile:{...profile(),features},
    blueprint:longWriterBlueprint(8), attempt:1
  }), /Writer input exceeds batch budget/);
  assert.equal(calls, 0);
});

test('planner refuses plausible JSON without an explicit single STOP candidate', async () => {
  const text = JSON.stringify(plan());
  const responses = [
    {text},
    {candidates: [], text},
    {candidates: [{finishReason: 'MAX_TOKENS'}], text},
    {candidates: [{finishReason: 'SAFETY'}], text},
    {candidates: [{finishReason: 'STOP'}, {finishReason: 'STOP'}], text}
  ];
  for (const raw of responses) {
    let calls = 0;
    const ai = {models: {generateContent: async () => {calls++; return raw;}}};
    const ports = createGeminiModelPorts({ai});
    await assert.rejects(ports.planner.plan({
      request: request(), profile: profile(), policy: policy(), attempt: 1
    }), /Invalid model payload/);
    assert.equal(calls, 1);
  }
});

test('model writer rejects private metadata aliases in distractor reason keys', async () => {
  for (const key of ['__proto__', 'source-text', 'A\u200b', 'constructor']) {
    const question = generated().questions[0];
    question.answer.distractorReasons = Object.fromEntries([[key, 'Powód.']]);
    const h = harness([{questions: [question]}]);
    await assert.rejects(h.ports.writer.generate({
      request:request(), profile:profile(), blueprint:plan(), attempt:1
    }), /Invalid model payload/, key);
    assert.equal(h.calls.length, 1);
  }
});
