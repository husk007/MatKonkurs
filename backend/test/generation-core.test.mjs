import test from 'node:test';
import assert from 'node:assert/strict';
import { createGeneratorService } from '../src/generation-core.mjs';
import { hasValidReferenceFeatures } from '../src/reference-features.mjs';
import { assertGeneratorResponse } from '../../shared/generator-protocol.mjs';

const request = () => ({
  schemaVersion: '1.0', requestId: 'req_backend_2026_AAAAA1',
  contestId: 'kangur', editionId: '2026', grade: 3, category: 'Maluch',
  stage: null, mode: 'practice', difficulty: 'mixed',
  profileVersion: 'kangur-2026-v1', executionMode: 'online'
});
const profile = () => ({
  approved: true, profile: {
    schemaVersion: '1.0', profileVersion: 'kangur-2026-v1',
    contestId: 'kangur', editionId: '2026', grades: [3],
    category: 'Maluch', stage: null, scoringModel: 'kangur',
    questionFormats: ['numeric'], features: {
      difficultyDistribution: {easy: 1, medium: 0, hard: 0}, skills: ['arithmetic'],
      mechanisms: ['counting'], answerFormats: ['number'], visualElements: ['none']
    }
  }, policy: { title: 'Test', questionCount: 1, points: [3],
    startPoints: 0, maxPoints: 3, durationMinutes: 15, instructions: [] }
});
const planned = () => ({ slots: [
  { skill: 'arytmetyka', mechanism: 'dodawanie',
    formatId: 'numeric', difficulty: 1 }
] });
const generated = () => ({ questions: [
  { prompt: 'Oblicz 2 + 3.', options: [], statements: [], subskills: [],
    visual: null, answer: { correctAnswer: '5', solution: '2 + 3 = 5',
      rubric: null, distractorReasons: {} } }
] });
const verification = () => ({qualityPassed: true, answers: [
  {questionId: 'q1', correctAnswer: '5', mathChecked: true,
    visualGrounded: true, reasoning: 'Confirmed independently.'}
]});
function setup(changes = {}) {
  const writes = [], seen = [];
  const ports = {
    makeId: () => 'backend-test-001', clock: () => '2026-10-17T00:00:00Z',
    profiles: {resolve: async () => profile()},
    jobs: {claim: async () => ({state: 'claimed', leaseId: 'fixture-lease'}),
      // Explicit stub for the trustworthy lease port: missing isActive fails closed.
      isActive: async () => true,
      finish: async data => {writes.push(data);}},
    planner: {plan: async () => planned()},
    writer: {generate: async () => generated()},
    verifier: {verify: async data => {
      seen.push(data); return verification();
    }}
  };
  for(const [group, updates] of Object.entries(changes)) {
    if(group === 'scheduleHeartbeat' || group === 'monotonicNowMs') ports[group] = updates;
    else Object.assign(ports[group], updates);
  }
  const service = createGeneratorService(ports);
  const invoke = (r = request()) =>
    service({ownerUid: 'parent-uid', appCheckVerified: true, request: r});
  return {invoke, service, writes, seen};
}

test('approved generator fixture remains compatible with ReferenceProfile preflight', () => {
  assert.equal(hasValidReferenceFeatures(profile().profile.features), true);
});

test('success contains only a public test and stores the private key separately', async () => {
  const h = setup(), r = request(), result = await h.invoke(r);
  assert.equal(assertGeneratorResponse(r, result), result);
  assert.equal(result.status, 'ok');
  assert.equal(JSON.stringify(result).includes('correctAnswer'), false);
  assert.equal(JSON.stringify(result).includes('solution'), false);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey.answers[0].correctAnswer, '5');
  assert.equal(JSON.stringify(h.seen[0]).includes('correctAnswer'), false);
});

test('Auth, App Check and offline reject before cloud generation', async () => {
  const h = setup({jobs: {claim: async () => {
    throw Error('claim should not run');
  }}});
  const r = request();
  assert.equal((await h.service({ownerUid: '', appCheckVerified: true, request: r}))
    .error.code, 'UNAUTHENTICATED');
  assert.equal((await h.service({ownerUid: 'parent-uid', appCheckVerified: false, request: r}))
    .error.code, 'PERMISSION_DENIED');
  assert.equal((await h.invoke({...r, executionMode: 'offline'}))
    .error.code, 'OFFLINE_ONLY');
});

test('malformed approved profile/policy is rejected before any model call', async () => {
  const cases = [
    ['missing duration', x => {delete x.policy.durationMinutes;}],
    ['zero duration', x => {x.policy.durationMinutes = 0;}],
    ['duration above contract', x => {x.policy.durationMinutes = 601;}],
    ['title above contract', x => {x.policy.title = 'T'.repeat(257);}],
    ['invalid instruction', x => {x.policy.instructions = ['OK', 42];}],
    ['control character in instructions', x => {x.policy.instructions = ['\u0000private'];}],
    ['too many instructions', x => {x.policy.instructions = Array(31).fill('ok');}],
    ['points exceed maxPoints', x => {x.policy.points = [4];}],
    ['unknown question format', x => {x.profile.questionFormats = ['unknown_format'];}],
    ['duplicate question formats', x => {x.profile.questionFormats = ['numeric','numeric'];}],
    ['oversized scoring model', x => {x.profile.scoringModel = 's'.repeat(129);}],
    ['hidden scoring model suffix', x => {x.profile.scoringModel = 'kangur\u200b';}],
    ['bidirectional scoring model', x => {x.profile.scoringModel = 'kangur\u202e';}],
    ['nonstring rubric version', x => {x.policy.rubricVersion = 17;}],
    ['DEL in rubric version', x => {x.policy.rubricVersion = 'rubric-v1\u007f';}],
    ['C1 in rubric version', x => {x.policy.rubricVersion = 'rubric-v1\u0085';}],
    ['hidden rubric version suffix', x => {x.policy.rubricVersion = 'rubric-v1\u200b';}]
  ];
  for (const [name, corrupt] of cases) {
    const record = profile();
    corrupt(record);
    let lookups = 0, modelCalls = 0;
    const h = setup({
      profiles: {resolve: async () => {lookups++; return record;}},
      planner: {plan: async () => {modelCalls++; return planned();}},
      writer: {generate: async () => {modelCalls++; return generated();}},
      verifier: {verify: async () => {modelCalls++; return verification();}}
    });
    const response = await h.invoke();
    assert.equal(response.error.code, 'PROFILE_UNSUPPORTED', name);
    assert.equal(response.error.retryable, false, name);
    assert.equal(lookups, 1, name);
    assert.equal(modelCalls, 0, name);
    assert.equal(h.writes.length, 1, name);
    assert.equal(h.writes[0].privateAnswerKey, null, name);
  }
});


test('profileVersion with invisible suffix is rejected even when request matches the approved profile', async () => {
  for (const suffix of ['\u200b', '\u202e', '\u0085']) {
    const record = profile(), r = request();
    record.profile.profileVersion += suffix;
    r.profileVersion = record.profile.profileVersion;
    let modelCalls = 0;
    const h = setup({
      profiles: {resolve: async () => record},
      planner: {plan: async () => {modelCalls++; return planned();}},
      writer: {generate: async () => {modelCalls++; return generated();}},
      verifier: {verify: async () => {modelCalls++; return verification();}}
    });
    const result = await h.invoke(r);
    assert.equal(result.error.code, 'PROFILE_UNSUPPORTED');
    assert.equal(modelCalls, 0);
    assert.equal(h.writes.length, 1);
    assert.equal(h.writes[0].privateAnswerKey, null);
  }
});

test('unrecognized approved policy keys cannot reach any model port', async () => {
  const cases = [
    ['private source text', 'source_text', 'PRIVATE PDF CONTENT'],
    ['secret answer key', 'privateAnswerKey', { correctAnswer: '42' }],
    ['parent identifier', 'owner_uid', 'parent-private-uid'],
    ['unreviewed extension', 'metadata', { sourceUrl: 'https://private.example/' }],
    ['unicode disguised field', 'ｓｏｕｒｃｅ＿ｔｅｘｔ', 'PRIVATE PDF CONTENT']
  ];
  for (const [label, field, value] of cases) {
    const record = profile();
    record.policy[field] = value;
    let modelCalls = 0;
    const h = setup({
      profiles: { resolve: async () => record },
      planner: { plan: async () => { modelCalls++; return planned(); } },
      writer: { generate: async () => { modelCalls++; return generated(); } },
      verifier: { verify: async () => { modelCalls++; return verification(); } }
    });
    const response = await h.invoke();
    assert.equal(response.error.code, 'PROFILE_UNSUPPORTED', label);
    assert.equal(modelCalls, 0, label);
    assert.equal(h.writes.length, 1, label);
    assert.equal(h.writes[0].privateAnswerKey, null, label);
  }
});

test('valid optional rubric version is retained in the private key', async () => {
  const h = setup({ profiles: { resolve: async () => {
    const record = profile();
    record.policy.rubricVersion = 'rubric-v1';
    return record;
  }}});
  const response = await h.invoke();
  assert.equal(response.status, 'ok');
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey.rubricVersion, 'rubric-v1');
});

test('approved abstract features cannot leak private or excessive metadata to a model port', async () => {
  const cases = [
    ['nested source text', x => {x.profile.features = {stats: {source_text: 'private PDF'}};}],
    ['unicode answer key', x => {x.profile.features = {'ｃｏｒｒｅｃｔ＿ａｎｓｗｅｒ': '42'};}],
    ['oversized value', x => {x.profile.features = {note: 'x'.repeat(8193)};}],
    ['excessive aggregate text', x => {x.profile.features = {list: Array(4).fill('x'.repeat(6000))};}],
    ['nonfinite number', x => {x.profile.features = {weight: Infinity};}],
    ['cycle', x => {x.profile.features.self = x.profile.features;}],
    ['too many nodes', x => {x.profile.features = {groups: Array.from({length: 6}, () => Array(100).fill(1))};}],
    ['excessive depth', x => {
      let nested = {};
      for (let i = 0; i < 20; i++) nested = {child: nested};
      x.profile.features = nested;
    }]
  ];
  for (const [name, corrupt] of cases) {
    const record = profile();
    corrupt(record);
    let modelCalls = 0;
    const h = setup({
      profiles: {resolve: async () => record},
      planner: {plan: async () => {modelCalls++; return planned();}},
      writer: {generate: async () => {modelCalls++; return generated();}},
      verifier: {verify: async () => {modelCalls++; return verification();}}
    });
    const response = await h.invoke();
    assert.equal(response.error.code, 'PROFILE_UNSUPPORTED', name);
    assert.equal(response.error.retryable, false, name);
    assert.equal(modelCalls, 0, name);
    assert.equal(h.writes.length, 1, name);
    assert.equal(h.writes[0].privateAnswerKey, null, name);
  }
});

test('approved reference feature shape is checked before billable AI stages', async () => {
  const cases = [
    ['unreviewed family', x => {x.profile.features.extra = {note: 'PRIVATE_CONTEXT'};}],
    ['missing required family', x => {delete x.profile.features.skills;}],
    ['invalid numeric weight', x => {x.profile.features.difficultyDistribution.easy = '1';}],
    ['missing zero-weight difficulty', x => {delete x.profile.features.difficultyDistribution.hard;}],
    ['difficulty weights do not total one', x => {x.profile.features.difficultyDistribution.medium = 0.2;}],
    ['invalid label', x => {x.profile.features.mechanisms = [42];}],
    ['unknown distribution family', x => {
      x.profile.features.featureDistributions = {
        skills: {arithmetic: 1}, mechanisms: {counting: 1},
        answerFormats: {number: 1}, visualElements: {none: 1},
        privateHint: {unknown: 0.3}
      };
    }]
  ];
  for (const [name, corrupt] of cases) {
    const record = profile();
    corrupt(record);
    let modelCalls = 0;
    const h = setup({
      profiles: {resolve: async () => record},
      planner: {plan: async () => {modelCalls++; return planned();}},
      writer: {generate: async () => {modelCalls++; return generated();}},
      verifier: {verify: async () => {modelCalls++; return verification();}}
    });
    const result = await h.invoke();
    assert.equal(result.error.code, 'PROFILE_UNSUPPORTED', name);
    assert.equal(modelCalls, 0, name);
    assert.equal(h.writes.length, 1, name);
    assert.equal(h.writes[0].privateAnswerKey, null, name);
  }
});

test('bounded nested abstract features remain supported', async () => {
  const h = setup({profiles: {resolve: async () => {
    const record = profile();
    record.profile.features = {
      difficultyDistribution: {easy: 0.5, medium: 0.5, hard: 0},
      skills: ['arithmetic'], mechanisms: ['counting'],
      answerFormats: ['number'], visualElements: ['none'],
      featureDistributions: {
        skills: {arithmetic: 1}, mechanisms: {counting: 1},
        answerFormats: {number: 1}, visualElements: {none: 1}
      }
    };
    return record;
  }}});
  const response = await h.invoke();
  assert.equal(response.status, 'ok');
  assert.equal(h.writes.length, 1);
  assert.equal(JSON.stringify(response).includes('correctAnswer'), false);
});

test('valid nullable duration and omitted instructions remain supported', async () => {
  const h = setup({profiles: {resolve: async () => {
    const record = profile();
    record.policy.durationMinutes = null;
    delete record.policy.instructions;
    return record;
  }}});
  const result = await h.invoke();
  assert.equal(result.status, 'ok');
  assert.equal(result.publicTest.durationMinutes, null);
  assert.deepEqual(result.publicTest.instructions, []);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey.answers[0].correctAnswer, '5');
});

test('blind verifier accepts equivalent structured answers but rejects real disagreement', async () => {
  const options = [{id:'A',text:'5'}, {id:'B',text:'6'},
    {id:'C',text:'7'}, {id:'D',text:'8'}];
  const statements = ['a','b','c'].map(id=>({id,text:'Teza '+id}));
  const cases = [
    ['choice ID and visible text', 'single_choice', 'kangur', 'A', '5', true],
    ['unordered multiple selections', 'multiple_choice', 'kangur', 'A,C', 'C,A', true],
    ['OMJ statement ordering', 'true_false_statements', 'omj',
      'a:T,b:N,c:T', 'c:T,a:T,b:N', true],
    ['Olimpus no selection', 'multiple_choice', 'olimpus', 'NONE', 'none', true],
    ['different selected set', 'multiple_choice', 'kangur', 'A,C', 'A,B', false],
    ['different T/N decision', 'true_false_statements', 'omj',
      'a:T,b:N,c:T', 'a:T,b:T,c:T', false]
  ];
  for (const [name, format, scoringModel, correctAnswer, independentAnswer, accepted] of cases) {
    let verifierCalls = 0;
    const h = setup({
      profiles: {resolve: async () => {
        const approved = profile();
        approved.profile.questionFormats = [format];
        approved.profile.scoringModel = scoringModel;
        return approved;
      }},
      planner: {plan: async () => ({slots: [
        {...planned().slots[0], formatId:format}
      ]})},
      writer: {generate: async () => ({questions: [
        {...generated().questions[0],
          options: format === 'true_false_statements' ? [] : options,
          statements: format === 'true_false_statements' ? statements : [],
          answer:{...generated().questions[0].answer,correctAnswer}}
      ]})},
      verifier: {verify: async () => {
        verifierCalls++;
        return {qualityPassed:true,answers:[{questionId:'q1',
          correctAnswer:independentAnswer, mathChecked:true,
          visualGrounded:true, reasoning:'Independent public-only solve'}]};
      }}
    });
    const response = await h.invoke();
    assert.equal(response.status, accepted ? 'ok' : 'error', name);
    assert.equal(h.writes.length, 1, name);
    assert.equal(h.writes[0].privateAnswerKey !== null, accepted, name);
    assert.equal(JSON.stringify(response).includes('correctAnswer'), false, name);
    assert.equal(verifierCalls, accepted ? 1 : 2, name);
  }
});

test('failed independent verification never returns the answer key', async () => {
  const h = setup({verifier: {verify: async () => ({
    qualityPassed: false, answers: []
  })}});
  const result = await h.invoke();
  assert.equal(result.error.code, 'GENERATION_FAILED');
  assert.equal(h.writes[0].privateAnswerKey, null);
});

test('job conflict and completed replay do not regenerate', async () => {
  const conflict = setup({jobs: {claim: async () => ({state: 'conflict'})}});
  assert.equal((await conflict.invoke()).error.code, 'REQUEST_CONFLICT');
  const saved = await setup().invoke();
  const replay = setup({jobs: {claim: async () => ({
    state: 'done', response: saved
  })}, planner: {plan: async () => {
    throw Error('replay must not recompute');
  }}});
  assert.deepEqual(await replay.invoke(), saved);
});

test('nested sensitive fields in visual are rejected', async () => {
  const h = setup({writer: {generate: async () => {
    const d = generated();
    d.questions[0].visual = {rubric: 'not public'};
    return d;
  }}});
  assert.equal((await h.invoke()).error.code, 'GENERATION_FAILED');
  assert.equal(h.seen.length, 0);
});

test('transactional hourly quota rejection stops before model calls',async()=>{
  const h=setup({jobs:{claim:async()=>({state:'rate_limited',retryAfterSeconds:39})},
    planner:{plan:async()=>{throw Error('planner must not run');}}});
  const out=await h.invoke();
  assert.equal(out.status,'error');
  assert.equal(out.error.code,'RATE_LIMITED');
  assert.equal(out.error.retryAfterSeconds,39);
  assert.equal(h.writes.length,0);
  assert.equal(h.seen.length,0);
});

test('rate-limit retry accessors never execute or start paid generation', async () => {
  for (const kind of ['throwing', 'changing', 'invalid']) {
    let reads = 0, billableCalls = 0;
    const claim = {state: 'rate_limited'};
    Object.defineProperty(claim, 'retryAfterSeconds', {get() {
      reads++;
      if (kind === 'throwing') throw Error('PRIVATE_FIRESTORE_QUOTA_DETAIL');
      if (kind === 'changing') return reads === 1 ? 39 : 9999;
      return '39';
    }});
    const h = setup({jobs: {claim: async () => claim},
      planner: {plan: async () => {billableCalls++; throw Error('unexpected planner');}}});
    const result = await h.invoke();
    assert.equal(result.error.code, 'RATE_LIMITED', kind);
    assert.equal(result.error.retryAfterSeconds, 3600, kind);
    assert.equal(reads, 0, kind);
    assert.equal(billableCalls, 0, kind);
    assert.equal(h.writes.length, 0, kind);
    assert.equal(JSON.stringify(result).includes('PRIVATE_FIRESTORE_QUOTA_DETAIL'), false, kind);
  }
});

test('alternate writer cannot bypass bounded PublicTest visual guard', async () => {
  const h = setup({writer: {generate: async () => {
    const d = generated();
    d.questions[0].visual = {labels: [
      'a'.repeat(7000), 'b'.repeat(7000), 'c'.repeat(7000)
    ]};
    return d;
  }}});
  const result = await h.invoke();
  assert.equal(result.error.code, 'GENERATION_FAILED');
  assert.equal(h.seen.length, 0, 'independent verifier must not receive unsafe public test');
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey, null);
});

test('provider throttling never stores a terminal idempotency result', async () => {
  for (const stage of ['planner', 'writer', 'verifier']) {
    const throttle = async () => {
      const problem = new Error('PRIVATE_PROVIDER_URL');
      problem.code = 'RATE_LIMITED';
      throw problem;
    };
    const changed = {
      [stage]: {[{planner:'plan',writer:'generate',verifier:'verify'}[stage]]: throttle}
    };
    const h = setup(changed), result = await h.invoke();
    assert.equal(result.error.code, 'RATE_LIMITED');
    assert.equal(result.error.retryAfterSeconds, 90);
    assert.equal(h.writes.length, 0);
    assert.equal(JSON.stringify(result).includes('PRIVATE_PROVIDER_URL'), false);
  }
});

test('hostile model-port error metadata remains a sanitized generation response', async () => {
  const methods = {planner: 'plan', writer: 'generate', verifier: 'verify'};
  for (const stage of Object.keys(methods)) {
    for (const kind of ['throwing-getter', 'revoked-proxy']) {
      const sensitive = new Error('PRIVATE_PROVIDER_TOKEN');
      const revoked = Proxy.revocable({code: 'RATE_LIMITED'}, {});
      revoked.revoke();
      const failure = kind === 'throwing-getter'
        ? {get code() {throw sensitive;}} : revoked.proxy;
      let calls = 0;
      const h = setup({[stage]: {[methods[stage]]: async () => {calls++; throw failure;}}});
      const response = await h.invoke();
      assert.equal(response.status, 'error');
      assert.equal(response.error.code, 'GENERATION_FAILED');
      assert.equal(calls, 2, 'the existing retry budget remains bounded');
      assert.equal(h.writes.length, 1);
      assert.equal(h.writes[0].privateAnswerKey, null);
      assert.equal(JSON.stringify(response).includes('PRIVATE_PROVIDER_TOKEN'), false);
    }
  }
});

test('an expired lease can retry after provider throttling with the same request ID', async () => {
  let claims = 0, plans = 0;
  const h = setup({
    jobs: {claim: async () => {
      claims++;
      if (claims === 2) return {state: 'pending'};
      return {state: 'claimed', leaseId: claims === 1 ? 'old-lease' : 'new-lease'};
    }},
    planner: {plan: async () => {
      if (++plans === 1) {
        const error = new Error('provider 429');
        error.code = 'RATE_LIMITED';
        throw error;
      }
      return planned();
    }}
  });
  assert.equal((await h.invoke()).error.code, 'RATE_LIMITED');
  assert.equal(h.writes.length, 0);
  assert.equal((await h.invoke()).error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(h.writes.length, 0);
  const recovered = await h.invoke();
  assert.equal(recovered.status, 'ok');
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].leaseId, 'new-lease');
  assert.equal(h.writes[0].privateAnswerKey.answers[0].correctAnswer, '5');
  assert.equal(plans, 2);
});

test('slow generation renews active lease and stops heartbeat on completion',async()=>{
  let tick,resume,renewals=0,saves=0,stops=0;
  const h=setup({
    scheduleHeartbeat:(callback,interval)=>{assert.equal(interval,1000);tick=callback;return()=>{stops++;}},
    jobs:{leaseHeartbeatMs:1000,claim:async()=>({state:'claimed',leaseId:'active-lease'}),
      renew:async ctx=>{assert.equal(ctx.leaseId,'active-lease');renewals++;},
      finish:async()=>{saves++;}},
    planner:{plan:async()=>new Promise(resolve=>{resume=resolve;})}
  });
  const pending=h.invoke();
  for(let i=0;i<20&&!resume;i++)await Promise.resolve();
  assert.equal(typeof tick,'function');
  await tick();
  assert.equal(renewals,1);
  resume(planned());
  assert.equal((await pending).status,'ok');
  assert.equal(saves,1);
  assert.ok(stops>=1);
});
test('failed renewal prevents private key persistence and sanitizes failures',async()=>{
  let tick,resume,saves=0,stops=0;
  const h=setup({
    scheduleHeartbeat:callback=>{tick=callback;return()=>{stops++;}},
    jobs:{leaseHeartbeatMs:1000,claim:async()=>({state:'claimed',leaseId:'active-lease'}),
      renew:async()=>{throw Error('PRIVATE_FIRESTORE_LEASE_DETAIL');},
      finish:async()=>{saves++;}},
    planner:{plan:async()=>new Promise(resolve=>{resume=resolve;})}
  });
  const pending=h.invoke();
  for(let i=0;i<20&&!resume;i++)await Promise.resolve();
  assert.equal(typeof tick,'function');
  await tick();
  resume(planned());
  const result=await pending;
  assert.equal(result.error.code,'TEMPORARILY_UNAVAILABLE');
  assert.equal(result.error.retryAfterSeconds,15);
  assert.equal(saves,0);
  assert.equal(JSON.stringify(result).includes('PRIVATE_FIRESTORE_LEASE_DETAIL'),false);
  assert.ok(stops>=1);
});
test('transient provider failure clears heartbeat without writing terminal state',async()=>{
  let stops=0;
  const h=setup({
    scheduleHeartbeat:()=>()=>{stops++;},
    jobs:{leaseHeartbeatMs:1000,renew:async()=>{}},
    planner:{plan:async()=>{const e=Error('private');e.code='RATE_LIMITED';throw e;}}
  });
  assert.equal((await h.invoke()).error.code,'RATE_LIMITED');
  assert.equal(h.writes.length,0);
  assert.ok(stops>=1);
});

test('lost heartbeat lease stops the next billable model stage', async () => {
  for (const interrupted of ['planner', 'writer']) {
    let tick, release, writerCalls = 0, verifierCalls = 0, saves = 0;
    const h = setup({
      scheduleHeartbeat: callback => {tick = callback; return () => {};},
      jobs: {
        leaseHeartbeatMs: 1000,
        claim: async () => ({state: 'claimed', leaseId: 'lease-1'}),
        renew: async () => {throw Error('PRIVATE_LEASE_DIAGNOSTICS');},
        finish: async () => {saves++;}
      },
      planner: {plan: async () => interrupted === 'planner'
        ? new Promise(resolve => {release = () => resolve(planned());}) : planned()},
      writer: {generate: async () => {
        writerCalls++;
        return interrupted === 'writer'
          ? new Promise(resolve => {release = () => resolve(generated());}) : generated();
      }},
      verifier: {verify: async () => {verifierCalls++; return verification();}}
    });
    const running = h.invoke();
    for (let i = 0; i < 100 && !release; i++) await Promise.resolve();
    assert.equal(typeof release, 'function');
    const renewal = tick();
    release();
    await renewal;
    const result = await running;
    assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
    assert.equal(result.error.retryAfterSeconds, 15);
    assert.equal(writerCalls, interrupted === 'planner' ? 0 : 1);
    assert.equal(verifierCalls, 0);
    assert.equal(saves, 0);
    assert.equal(JSON.stringify(result).includes('PRIVATE_LEASE_DIAGNOSTICS'), false);
  }
});

test('lost lease before a new planner stage avoids additional provider costs', async () => {
  for (const interrupted of ['profile', 'verifier']) {
    let tick, release, plans = 0, writes = 0, verifications = 0, saves = 0;
    const h = setup({
      scheduleHeartbeat: callback => {tick = callback; return () => {};},
      jobs: {
        leaseHeartbeatMs: 1000,
        claim: async () => ({state: 'claimed', leaseId: 'lease-1'}),
        renew: async () => {throw Error('PRIVATE_LEASE_DIAGNOSTICS');},
        finish: async () => {saves++;}
      },
      profiles: {resolve: async () => interrupted === 'profile'
        ? new Promise(resolve => {release = () => resolve(profile());}) : profile()},
      planner: {plan: async () => {plans++; return planned();}},
      writer: {generate: async () => {writes++; return generated();}},
      verifier: {verify: async () => {
        verifications++;
        return interrupted === 'verifier' && verifications === 1
          ? new Promise(resolve => {release = () => resolve({qualityPassed: false, answers: []});})
          : verification();
      }}
    });
    const running = h.invoke();
    for (let i = 0; i < 100 && !release; i++) await Promise.resolve();
    assert.equal(typeof release, 'function');
    const renewal = tick();
    await renewal;
    release();
    const result = await running;
    assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
    assert.equal(result.error.retryAfterSeconds, 15);
    assert.equal(plans, interrupted === 'profile' ? 0 : 1);
    assert.equal(writes, interrupted === 'profile' ? 0 : 1);
    assert.equal(verifications, interrupted === 'profile' ? 0 : 1);
    assert.equal(saves, 0);
    assert.equal(JSON.stringify(result).includes('PRIVATE_LEASE_DIAGNOSTICS'), false);
  }
});



test('trusted generator passes live lease probe into multi-call verifier', async () => {
  let tick, verifierCalls = 0;
  const h = setup({
    scheduleHeartbeat: callback => {tick = callback; return () => {};},
    jobs: {
      leaseHeartbeatMs: 1000,
      claim: async () => ({state: 'claimed', leaseId: 'lease-verified'}),
      renew: async () => {throw Error('PRIVATE_LEASE_DIAGNOSTICS');}
    },
    verifier: {verify: async ({leaseHealthy}) => {
      verifierCalls++;
      assert.equal(typeof leaseHealthy, 'function');
      assert.equal(await leaseHealthy(), true);
      await tick();
      assert.equal(await leaseHealthy(), false);
      const error = new Error('Verifier lease no longer active');
      error.code = 'TEMPORARILY_UNAVAILABLE';
      throw error;
    }}
  });
  const result = await h.invoke();
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(verifierCalls, 1);
  assert.equal(h.writes.length, 0);
  assert.equal(JSON.stringify(result).includes('PRIVATE_LEASE_DIAGNOSTICS'), false);
});

test('alternate writer cannot persist oversized private key or call verifier', async () => {
  let writerCalls = 0, verifierCalls = 0;
  const h = setup({
    writer: {generate: async () => {
      writerCalls++;
      const paper = generated();
      paper.questions[0].answer.solution = 'x'.repeat(8193);
      return paper;
    }},
    verifier: {verify: async () => {verifierCalls++; return verification();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'GENERATION_FAILED');
  assert.equal(writerCalls, 2);
  assert.equal(verifierCalls, 0);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey, null);
});

test('oversized public paper from a writer fails before paid independent verification', async () => {
  const count = 50;
  const record = profile();
  record.policy.questionCount = count;
  record.policy.points = Array(count).fill(3);
  record.policy.maxPoints = count * 3;
  let writers = 0, verifiers = 0;
  const h = setup({
    profiles: {resolve: async () => record},
    planner: {plan: async () => ({slots: Array.from({length: count}, (_, i) => ({
      skill: 'geometry', mechanism: 'unique-' + i, formatId: 'numeric', difficulty: 1
    }))})},
    writer: {generate: async () => {
      writers++;
      return {questions: Array.from({length: count}, (_, i) => ({
        ...generated().questions[0], prompt: 'P'.repeat(4000) + i,
        visual: {labels: ['a'.repeat(7000), 'b'.repeat(7000), 'c'.repeat(5000)]}
      }))};
    }},
    verifier: {verify: async () => {verifiers++; return verification();}}
  });
  const result = await h.invoke();
  assert.equal(result.error.code, 'GENERATION_FAILED');
  assert.equal(writers, 2);
  assert.equal(verifiers, 0);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey, null);
});


test('untrusted or invalid blueprints never reach the billable writer', async () => {
  const invalid = [
    ['extra root metadata', value => {value.sourceUrl = 'private-source';}],
    ['extra slot metadata', value => {value.slots[0].source_text = 'PRIVATE_PDF_CONTENT';}],
    ['extra owner metadata', value => {value.slots[0].owner_uid = 'PRIVATE_UID';}],
    ['invalid difficulty', value => {value.slots[0].difficulty = 7;}],
    ['unsupported format', value => {value.slots[0].formatId = 'single_choice';}],
    ['empty mechanism', value => {value.slots[0].mechanism = '  ';}],
    ['oversized skill', value => {value.slots[0].skill = 'x'.repeat(129);}],
    ['embedded control', value => {value.slots[0].skill = 'a' + String.fromCharCode(0) + 'b';}],
    ['incorrect slot count', value => {value.slots = [];}]
  ];
  for (const [label, mutate] of invalid) {
    const malformed = planned();
    mutate(malformed);
    let plannerCalls = 0, writerCalls = 0, verifierCalls = 0;
    const h = setup({
      planner: {plan: async () => {plannerCalls++; return malformed;}},
      writer: {generate: async () => {writerCalls++; return generated();}},
      verifier: {verify: async () => {verifierCalls++; return verification();}}
    });
    const output = await h.invoke();
    assert.equal(output.error?.code, 'GENERATION_FAILED', label);
    assert.equal(plannerCalls, 2, label);
    assert.equal(writerCalls, 0, label);
    assert.equal(verifierCalls, 0, label);
    assert.equal(h.writes.length, 1, label);
    assert.equal(h.writes[0].privateAnswerKey, null, label);
  }
});

test('canonical duplicate blueprint mechanisms are rejected before writer', async () => {
  const record = profile();
  record.policy.questionCount = 2;
  record.policy.points = [3, 3];
  record.policy.maxPoints = 6;
  let writerCalls = 0;
  const h = setup({
    profiles: {resolve: async () => record},
    planner: {plan: async () => ({slots: [
      {skill:'Dodawanie', mechanism:'Liczby', formatId:'numeric', difficulty:1},
      {skill:'Ｄｏｄａｗａｎｉｅ', mechanism:' liczby ', formatId:'numeric', difficulty:2}
    ]})},
    writer: {generate: async () => {writerCalls++; return generated();}}
  });
  assert.equal((await h.invoke()).error.code, 'GENERATION_FAILED');
  assert.equal(writerCalls, 0);
  assert.equal(h.writes.length, 1);
});


test('distinct blueprint slots with literal separators are not mistaken for duplicates', async () => {
  // These different tuples previously shared one joined signature:
  // alpha|beta|gamma|numeric.
  const record = profile();
  record.policy.questionCount = 2;
  record.policy.points = [3, 3];
  record.policy.maxPoints = 6;
  let plannerCalls = 0, writerCalls = 0;
  const h = setup({
    profiles: {resolve: async () => record},
    planner: {plan: async () => {
      plannerCalls++;
      return {slots: [
        {skill: 'alpha|beta', mechanism: 'gamma', formatId: 'numeric', difficulty: 1},
        {skill: 'alpha', mechanism: 'beta|gamma', formatId: 'numeric', difficulty: 2}
      ]};
    }},
    writer: {generate: async () => {
      writerCalls++;
      return {questions: [
        {...generated().questions[0], prompt: 'Oblicz 2 + 3.'},
        {...generated().questions[0], prompt: 'Oblicz 4 + 1.'}
      ]};
    }},
    verifier: {verify: async () => ({
      qualityPassed: true,
      answers: ['q1', 'q2'].map(questionId => ({
        questionId, correctAnswer: '5', mathChecked: true, visualGrounded: true,
        reasoning: 'Obliczenie niezalezne od klucza.'
      }))
    })}
  });
  const response = await h.invoke();
  assert.equal(response.status, 'ok');
  assert.equal(response.publicTest.questions.length, 2);
  assert.equal(plannerCalls, 1);
  assert.equal(writerCalls, 1);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey.answers.length, 2);
  assert.equal(JSON.stringify(response).includes('correctAnswer'), false);
});

test('missing authoritative Firestore lease probe never starts a paid model stage', async () => {
  let planners = 0, writers = 0, verifiers = 0;
  const h = setup({
    jobs: {
      claim: async () => ({state: 'claimed', leaseId: 'lease-with-no-probe'}),
      isActive: undefined,
      finish: async () => {throw Error('PRIVATE_MUST_NOT_SAVE');}
    },
    planner: {plan: async () => {planners++; return planned();}},
    writer: {generate: async () => {writers++; return generated();}},
    verifier: {verify: async () => {verifiers++; return verification();}}
  });
  const response = await h.invoke();
  assert.equal(response.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.deepEqual([planners, writers, verifiers], [0, 0, 0]);
  assert.equal(h.writes.length, 0, 'leave claimed work recoverable');
  assert.equal(JSON.stringify(response).includes('PRIVATE_MUST_NOT_SAVE'), false);
});

test('Firestore lease probe rejects expired claim before any paid model call', async () => {
  let probes = 0, planners = 0, writers = 0, verifiers = 0;
  const h = setup({
    jobs: {
      claim: async () => ({state: 'claimed', leaseId: 'expired-lease'}),
      isActive: async ({leaseId}) => {assert.equal(leaseId, 'expired-lease');probes++;return false;},
      finish: async () => {throw Error('MUST_NOT_SAVE');}
    },
    planner: {plan: async () => {planners++;return planned();}},
    writer: {generate: async () => {writers++;return generated();}},
    verifier: {verify: async () => {verifiers++;return verification();}}
  });
  const output = await h.invoke();
  assert.equal(output.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(probes, 1);
  assert.deepEqual([planners, writers, verifiers], [0, 0, 0]);
  assert.equal(h.writes.length, 0);
});

test('stolen lease after planning prevents next paid model without heartbeat tick', async () => {
  let probes = 0, planners = 0, writers = 0, verifiers = 0;
  const h = setup({
    jobs: {
      claim: async () => ({state: 'claimed', leaseId: 'reclaimed-lease'}),
      isActive: async () => ++probes === 1,
      finish: async () => {throw Error('MUST_NOT_SAVE');}
    },
    planner: {plan: async () => {planners++;return planned();}},
    writer: {generate: async () => {writers++;return generated();}},
    verifier: {verify: async () => {verifiers++;return verification();}}
  });
  const output = await h.invoke();
  assert.equal(output.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(probes, 2);
  assert.deepEqual([planners, writers, verifiers], [1, 0, 0]);
  assert.equal(h.writes.length, 0);
});

test('lease probe read failure is sanitized and does not start another model', async () => {
  let probes = 0, planners = 0, writers = 0;
  const h = setup({
    jobs: {
      claim: async () => ({state: 'claimed', leaseId: 'uncertain-lease'}),
      isActive: async () => {
        if (++probes === 2) throw Error('PRIVATE_FIRESTORE_PATH_AND_TOKEN');
        return true;
      },
      finish: async () => {throw Error('MUST_NOT_SAVE');}
    },
    planner: {plan: async () => {planners++;return planned();}},
    writer: {generate: async () => {writers++;return generated();}}
  });
  const output = await h.invoke();
  assert.equal(output.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(probes, 2);
  assert.deepEqual([planners, writers], [1, 0]);
  assert.equal(JSON.stringify(output).includes('PRIVATE_FIRESTORE_PATH_AND_TOKEN'), false);
  assert.equal(h.writes.length, 0);
});


test('approved scoring totals must be consistent before any paid model stage', async () => {
  const corruptions = [
    ['inflated maximum', x => {x.policy.maxPoints = 10;}],
    ['understated maximum', x => {x.policy.startPoints = 1; x.policy.maxPoints = 3;}],
    ['all-zero paper', x => {x.policy.points = [0]; x.policy.maxPoints = 0;}],
    ['unbounded scores', x => {x.policy.points = [1_000_001]; x.policy.maxPoints = 1_000_001;}]
  ];
  for (const [name, corrupt] of corruptions) {
    const candidate = profile();
    corrupt(candidate);
    let modelCalls = 0;
    const h = setup({
      profiles: {resolve: async () => candidate},
      planner: {plan: async () => {modelCalls++; return planned();}},
      writer: {generate: async () => {modelCalls++; return generated();}},
      verifier: {verify: async () => {modelCalls++; return verification();}}
    });
    const response = await h.invoke();
    assert.equal(response.error.code, 'PROFILE_UNSUPPORTED', name);
    assert.equal(modelCalls, 0, name);
    assert.equal(h.writes.length, 1, name);
    assert.equal(h.writes[0].privateAnswerKey, null, name);
  }
});

test('fractional starting and question points keep a valid maximum', async () => {
  const candidate = profile();
  candidate.policy.startPoints = 0.1;
  candidate.policy.points = [0.2];
  candidate.policy.maxPoints = 0.3;
  const h = setup({profiles: {resolve: async () => candidate}});
  const response = await h.invoke();
  assert.equal(response.status, 'ok');
  assert.equal(response.publicTest.startPoints, 0.1);
  assert.equal(response.publicTest.maxPoints, 0.3);
  assert.equal(response.publicTest.questions[0].points, 0.2);
  assert.equal(h.writes.length, 1);
});

test('alternate writer cannot publish duplicate visible answer choices', async () => {
  const approved = profile();
  approved.profile.questionFormats = ['single_choice'];
  const choicePlan = {slots: [{...planned().slots[0], formatId: 'single_choice'}]};
  const ambiguous = generated();
  ambiguous.questions[0].options = [{id: 'A', text: '5'}, {id: 'B', text: ' ５ '}];
  let verifierCalls = 0;
  const h = setup({
    profiles: {resolve: async () => approved},
    planner: {plan: async () => choicePlan},
    writer: {generate: async () => structuredClone(ambiguous)},
    verifier: {verify: async () => {verifierCalls++; return verification();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'GENERATION_FAILED');
  assert.equal(verifierCalls, 0, 'no paid verifier for an ambiguous paper');
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey, null);

  const distinct = generated();
  distinct.questions[0].options = [{id: 'A', text: '5'}, {id: 'B', text: '6'}];
  const valid = setup({
    profiles: {resolve: async () => approved},
    planner: {plan: async () => choicePlan},
    writer: {generate: async () => structuredClone(distinct)}
  });
  const ok = await valid.invoke();
  assert.equal(ok.status, 'ok');
  assert.equal(valid.writes.length, 1);
});

test('approved student-visible title and instructions reject spoofed controls before billing', async () => {
  for (const [label, update] of [
    ['title', value => {value.policy.title = 'Test' + String.fromCodePoint(0x202e);}],
    ['instruction', value => {value.policy.instructions = ['Oblicz' + String.fromCodePoint(0x7f) + ' sumę'];}]
  ]) {
    const record = profile(); update(record);
    let modelCalls = 0;
    const h = setup({
      profiles: {resolve: async () => record},
      planner: {plan: async () => {modelCalls++; return planned();}},
      writer: {generate: async () => {modelCalls++; return generated();}},
      verifier: {verify: async () => {modelCalls++; return verification();}}
    });
    const response = await h.invoke();
    assert.equal(response.error?.code, 'PROFILE_UNSUPPORTED', label);
    assert.equal(modelCalls, 0, label);
    assert.equal(h.writes.length, 1);
    assert.equal(h.writes[0].privateAnswerKey, null);
  }
});

test('alternate writer cannot publish bidirectional prompts or control-marked subskills', async () => {
  for (const [label, mutate] of [
    ['prompt bidi override', question => {question.prompt = 'Oblicz 2 + 3 ' + String.fromCodePoint(0x202e);}],
    ['subskill control', question => {question.subskills = ['suma' + String.fromCodePoint(0x85)];}]
  ]) {
    const candidate = generated(); mutate(candidate.questions[0]);
    let verifiers = 0;
    const h = setup({
      writer: {generate: async () => structuredClone(candidate)},
      verifier: {verify: async () => {verifiers++; return verification();}}
    });
    const response = await h.invoke();
    assert.equal(response.error?.code, 'GENERATION_FAILED', label);
    assert.equal(verifiers, 0, label);
    assert.equal(h.writes[0].privateAnswerKey, null, label);
  }
});

test('two visually identical prompts cannot reach independent paid verification', async () => {
  const record = profile();
  record.policy.questionCount = 2;
  record.policy.points = [3, 3];
  record.policy.maxPoints = 6;
  let verificationCalls = 0;
  const h = setup({
    profiles: {resolve: async () => record},
    planner: {plan: async () => ({slots: [
      {skill: 'Dodawanie', mechanism: 'Liczby', formatId: 'numeric', difficulty: 1},
      {skill: 'Odejmowanie', mechanism: 'Liczby', formatId: 'numeric', difficulty: 2}
    ]})},
    writer: {generate: async () => ({questions: [
      {...generated().questions[0], prompt: 'Oblicz 2 + 3.'},
      {...generated().questions[0], prompt: 'Oblicz 2 +\u200b 3.'}
    ]})},
    verifier: {verify: async () => { verificationCalls++; throw Error('must not verify aliases'); }}
  });
  const result = await h.invoke();
  assert.equal(result.error.code, 'GENERATION_FAILED');
  assert.equal(verificationCalls, 0, 'no paid verifier call on duplicated student-visible text');
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey, null);
});

test('trusted core rejects single-choice key absent from public options before verifier', async () => {
  const approved = profile();
  approved.profile.questionFormats = ['single_choice'];
  const blueprint = planned();
  blueprint.slots[0].formatId = 'single_choice';
  const wrong = generated();
  wrong.questions[0].options = [{id:'A',text:'4'}, {id:'B',text:'5'}];
  wrong.questions[0].answer.correctAnswer = 'Z';
  let paidVerifications = 0;
  const h = setup({
    profiles: {resolve: async () => approved},
    planner: {plan: async () => blueprint},
    writer: {generate: async () => wrong},
    verifier: {verify: async () => {paidVerifications++; return verification();}}
  });
  const response = await h.invoke();
  assert.equal(response.error.code, 'GENERATION_FAILED');
  assert.equal(paidVerifications, 0);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey, null);
});

test('trusted core rejects duplicate normalized option and statement IDs before paid verifier', async () => {
  for (const [formatId, field] of [
    ['multiple_choice','options'], ['true_false_statements','statements']
  ]) {
    const approved = profile();
    approved.profile.questionFormats = [formatId];
    const blueprint = planned();
    blueprint.slots[0].formatId = formatId;
    const invalid = generated();
    invalid.questions[0][field] = [{id:'A',text:'4'}, {id:' a ',text:'5'}];
    let paidVerifications = 0;
    const h = setup({
      profiles: {resolve: async () => approved},
      planner: {plan: async () => blueprint},
      writer: {generate: async () => structuredClone(invalid)},
      verifier: {verify: async () => {paidVerifications++; return verification();}}
    });
    const response = await h.invoke();
    assert.equal(response.error.code, 'GENERATION_FAILED', formatId);
    assert.equal(paidVerifications, 0, formatId);
    assert.equal(h.writes.length, 1, formatId);
    assert.equal(h.writes[0].privateAnswerKey, null, formatId);
  }
});

test('core prevents incoherent multi-select and T/N private keys before paid verification', async () => {
  const cases = [
    {format: 'multiple_choice', answer: 'A,Z',
      options: [{id:'A',text:'one'}, {id:'B',text:'two'}, {id:'C',text:'three'}],
      statements: []},
    {format: 'multiple_choice', answer: 'A,A',
      options: [{id:'A',text:'one'}, {id:'B',text:'two'}], statements: []},
    {format: 'multiple_choice', answer: 'NONE',
      options: [{id:'A',text:'one'}, {id:'B',text:'two'}], statements: []},
    {format: 'true_false_statements', answer: 'a:T,b:N,b:T',
      options: [], statements: [{id:'a',text:'First'}, {id:'b',text:'Second'}, {id:'c',text:'Third'}]}
  ];
  for (const c of cases) {
    const approved = profile();
    approved.profile.questionFormats = [c.format];
    const blueprint = planned();
    blueprint.slots[0].formatId = c.format;
    const data = generated();
    Object.assign(data.questions[0], {options:c.options, statements:c.statements});
    data.questions[0].answer.correctAnswer = c.answer;
    let verifyCalls = 0;
    const h = setup({
      profiles: {resolve: async () => approved},
      planner: {plan: async () => blueprint},
      writer: {generate: async () => data},
      verifier: {verify: async () => {verifyCalls++; return verification();}}
    });
    const result = await h.invoke();
    assert.equal(result.error.code, 'GENERATION_FAILED', c.format + ': ' + c.answer);
    assert.equal(verifyCalls, 0, c.format + ': ' + c.answer);
    assert.equal(h.writes[0].privateAnswerKey, null);
  }
});

test('core retains valid multi-select and T/N public/private separation', async () => {
  const cases = [
    {format: 'multiple_choice', answer: 'A,C',
      options: [{id:'A',text:'one'}, {id:'B',text:'two'}, {id:'C',text:'three'}],
      statements: []},
    {format: 'true_false_statements', answer: 'a:T,b:N,c:T',
      options: [], statements: [{id:'a',text:'First'}, {id:'b',text:'Second'}, {id:'c',text:'Third'}]}
  ];
  for (const c of cases) {
    const approved = profile();
    approved.profile.questionFormats = [c.format];
    const blueprint = planned();
    blueprint.slots[0].formatId = c.format;
    const data = generated();
    Object.assign(data.questions[0], {options:c.options, statements:c.statements});
    data.questions[0].answer.correctAnswer = c.answer;
    const verified = verification();
    verified.answers[0].correctAnswer = c.answer;
    const h = setup({
      profiles: {resolve: async () => approved},
      planner: {plan: async () => blueprint},
      writer: {generate: async () => data},
      verifier: {verify: async () => verified}
    });
    const result = await h.invoke();
    assert.equal(result.status, 'ok', c.format);
    assert.equal(JSON.stringify(result).includes('correctAnswer'), false, c.format);
    assert.equal(h.writes[0].privateAnswerKey.answers[0].correctAnswer, c.answer);
  }
});

test('trusted core never verifies or persists unreadable post-test explanations', async () => {
  const badAnswers = [
    answer => { answer.correctAnswer = '\u200b'; },
    answer => { answer.solution = '\u2060'; },
    answer => { answer.solution = 'Wynik to 5.\u202e'; },
    answer => { answer.rubric = '\u200b'; },
    answer => { answer.distractorReasons = {A:'\u200b'}; }
  ];
  for (const mutate of badAnswers) {
    const paper = generated();
    mutate(paper.questions[0].answer);
    let verificationCalls = 0;
    const h = setup({
      writer: {generate: async () => structuredClone(paper)},
      verifier: {verify: async () => {verificationCalls++; return verification();}}
    });
    const result = await h.invoke();
    assert.equal(result.status, 'error');
    assert.equal(result.error.code, 'GENERATION_FAILED');
    assert.equal(verificationCalls, 0);
    assert.equal(h.writes.length, 1);
    assert.equal(h.writes[0].privateAnswerKey, null);
  }
});

test('trusted core rejects deceptive visual keys before independent verification', async () => {
  const data = generated();
  data.questions[0].visual = {type:'table', rows:[{'c\u03bfrrectAnswer':'5'}]};
  let verifierCalls = 0;
  const h = setup({
    writer: {generate: async () => structuredClone(data)},
    verifier: {verify: async () => {verifierCalls++; return verification();}}
  });
  const res = await h.invoke();
  assert.equal(res.status, 'error');
  assert.equal(res.error.code, 'GENERATION_FAILED');
  assert.equal(verifierCalls, 0);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].privateAnswerKey, null);
});

test('trusted core rejects empty-rendering or bidi-controlled blind verifier reasoning', async () => {
  for (const reasoning of ['\u200b', '\u2060', 'Proof\u202e', 'Proof\u0000']) {
    let verifierCalls = 0;
    const h = setup({verifier: {verify: async () => {
      verifierCalls++;
      const result = verification();
      result.answers[0].reasoning = reasoning;
      return result;
    }}});
    const result = await h.invoke();
    assert.equal(result.status, 'error');
    assert.equal(result.error.code, 'GENERATION_FAILED');
    assert.equal(verifierCalls, 2, 'both attempts must reject this reasoning');
    assert.equal(h.writes.length, 1);
    assert.equal(h.writes[0].privateAnswerKey, null);
  }
});


test('trusted generator forwards authoritative lease probe into writer batch execution', async () => {
  let writerProbeChecks = 0;
  const h = setup({
    jobs: {isActive: async () => true},
    writer: {generate: async ({leaseHealthy}) => {
      assert.equal(typeof leaseHealthy, 'function');
      assert.equal(await leaseHealthy(), true);
      writerProbeChecks++;
      return generated();
    }}
  });
  const response = await h.invoke();
  assert.equal(response.status, 'ok');
  assert.equal(writerProbeChecks, 1);
  assert.equal(h.writes.length, 1);
});


test('generation work budget stops a late writer before another paid model call', async () => {
  let elapsed = 0, writerCalls = 0;
  const h = setup({
    monotonicNowMs: () => elapsed,
    planner: {plan: async () => {
      elapsed = 100_000;
      return planned();
    }},
    writer: {generate: async () => {writerCalls++; return generated();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(writerCalls, 0);
  assert.equal(h.writes.length, 0, 'transient job must remain reclaimable');
});

test('generation work budget blocks verification after an overlong writer', async () => {
  let elapsed = 0, verifierCalls = 0;
  const h = setup({
    monotonicNowMs: () => elapsed,
    writer: {generate: async () => {
      elapsed = 100_001;
      return generated();
    }},
    verifier: {verify: async () => {verifierCalls++; return verification();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(verifierCalls, 0);
  assert.equal(h.writes.length, 0);
});

test('time budget is rechecked after an asynchronous Firestore lease probe', async () => {
  let elapsed = 0, plannerCalls = 0;
  const h = setup({
    monotonicNowMs: () => elapsed,
    jobs: {isActive: async () => {
      elapsed = 100_000;
      return true;
    }},
    planner: {plan: async () => {plannerCalls++; return planned();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(plannerCalls, 0);
  assert.equal(h.writes.length, 0);
});

test('generation budget counts a slow Firestore claim before the first planner call', async () => {
  let elapsed = 0, plannerCalls = 0;
  const h = setup({
    monotonicNowMs: () => elapsed,
    jobs: {claim: async () => {
      elapsed = 100_000;
      return {state: 'claimed', leaseId: 'slow-claim'};
    }},
    planner: {plan: async () => {plannerCalls++; return planned();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(plannerCalls, 0, 'never bill Gemini after a slow claim');
  assert.equal(h.writes.length, 0, 'keep the claimed job recoverable');
});

test('generation budget includes a near-deadline claim and slow profile lookup', async () => {
  let elapsed = 0, plannerCalls = 0;
  const h = setup({
    monotonicNowMs: () => elapsed,
    jobs: {claim: async () => {
      elapsed = 99_500;
      return {state: 'claimed', leaseId: 'late-claim'};
    }},
    profiles: {resolve: async () => {
      elapsed = 100_000;
      return profile();
    }},
    planner: {plan: async () => {plannerCalls++; return planned();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(plannerCalls, 0);
  assert.equal(h.writes.length, 0);
});

test('approved scoringModel rejects DEL and C1 controls before paid AI', async () => {
  for (const cp of [0x7f, 0x85, 0x9f]) {
    const record = profile();
    record.profile.scoringModel = 'kangur' + String.fromCharCode(cp);
    let modelCalls = 0;
    const h = setup({
      profiles: {resolve: async () => record},
      planner: {plan: async () => {modelCalls++; return planned();}}
    });
    const result = await h.invoke();
    assert.equal(result.status, 'error');
    assert.equal(result.error.code, 'PROFILE_UNSUPPORTED');
    assert.equal(modelCalls, 0);
    assert.equal(h.writes.length, 1);
    assert.equal(h.writes[0].privateAnswerKey, null);
  }
});


test('claim without a bounded lease token cannot look up profiles or invoke paid models', async () => {
  const invalid = [undefined, null, '', ' ', 42, {}, 'bad token', 'bad\n',
    'lease\u200b', 'x'.repeat(129)];
  for (const leaseId of invalid) {
    let lookups = 0, probes = 0, modelCalls = 0, saves = 0;
    const h = setup({
      jobs: {
        claim: async () => ({state: 'claimed', leaseId}),
        isActive: async () => {probes++; return true;},
        finish: async () => {saves++;}
      },
      profiles: {resolve: async () => {lookups++; return profile();}},
      planner: {plan: async () => {modelCalls++; return planned();}},
      writer: {generate: async () => {modelCalls++; return generated();}},
      verifier: {verify: async () => {modelCalls++; return verification();}}
    });
    const result = await h.invoke();
    assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE', String(leaseId));
    assert.equal(lookups, 0, 'no profile lookup on malformed lease');
    assert.equal(probes, 0, 'no lease probe without token');
    assert.equal(modelCalls, 0, 'no billable model calls');
    assert.equal(saves, 0, 'no Firestore writes or private keys');
  }
  const hostileClaim = {state: 'claimed'};
  Object.defineProperty(hostileClaim, 'leaseId', {get() {throw Error('PRIVATE_TOKEN');}});
  const h = setup({
    jobs: {claim: async () => hostileClaim},
    profiles: {resolve: async () => {throw Error('PRIVATE_PROFILE');}},
    planner: {plan: async () => {throw Error('PRIVATE_PLANNER');}}
  });
  const result = await h.invoke();
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(JSON.stringify(result).includes('PRIVATE_'), false);
  assert.equal(h.writes.length, 0);
});

test('claim lease accessor cannot authorize paid generation', async () => {
  const claimed = {state: 'claimed'};
  let reads = 0, probes = 0, lookups = 0, modelCalls = 0, saves = 0;
  Object.defineProperty(claimed, 'leaseId', {get() {
    reads++;
    return reads === 1 ? 'stable-lease-123' : 'different-lease';
  }});
  const h = setup({
    jobs: {claim: async () => claimed,
      isActive: async () => {probes++; return true;},
      finish: async () => {saves++;}},
    profiles: {resolve: async () => {lookups++; return profile();}},
    planner: {plan: async () => {modelCalls++; return planned();}}
  });
  const response = await h.invoke();
  assert.equal(response.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(reads, 0, 'claim getter must never execute');
  assert.equal(probes, 0);
  assert.equal(lookups, 0);
  assert.equal(modelCalls, 0);
  assert.equal(saves, 0);
  assert.equal(JSON.stringify(response).includes('stable-lease-123'), false);
});


test('claim state accessor cannot authorize any paid model stage', async () => {
  let reads = 0, plannerCalls = 0, lookups = 0;
  const unstable = {leaseId: 'stable-lease-id'};
  Object.defineProperty(unstable, 'state', {get() {
    reads++;
    return reads === 1 ? 'claimed' : 'conflict';
  }});
  const h = setup({
    jobs: {claim: async () => unstable},
    profiles: {resolve: async () => {lookups++; return profile();}},
    planner: {plan: async () => {plannerCalls++; return planned();}}
  });
  const result = await h.invoke();
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(reads, 0);
  assert.equal(lookups, 0);
  assert.equal(plannerCalls, 0);
  assert.equal(h.writes.length, 0);
});

test('unknown state cannot turn into a claimed paid job after several getter reads', async () => {
  let reads = 0, lookups = 0, modelCalls = 0;
  const unstable = {leaseId: 'stable-lease-id'};
  Object.defineProperty(unstable, 'state', {get() {
    return ++reads === 5 ? 'claimed' : 'unknown';
  }});
  const h = setup({
    jobs: {claim: async () => unstable},
    profiles: {resolve: async () => {lookups++; return profile();}},
    planner: {plan: async () => {modelCalls++; return planned();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(reads, 0);
  assert.equal(lookups, 0);
  assert.equal(modelCalls, 0);
  assert.equal(h.writes.length, 0);
});

test('throwing claim state getter is a sanitized error, not an exception', async () => {
  const broken = {leaseId: 'stable-lease-id'};
  Object.defineProperty(broken, 'state', {get() {throw Error('PRIVATE_FIRESTORE_DETAILS');}});
  let lookups = 0, modelCalls = 0;
  const h = setup({
    jobs: {claim: async () => broken},
    profiles: {resolve: async () => {lookups++; return profile();}},
    planner: {plan: async () => {modelCalls++; return planned();}}
  });
  const result = await h.invoke();
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(JSON.stringify(result).includes('PRIVATE_'), false);
  assert.equal(lookups, 0);
  assert.equal(modelCalls, 0);
  assert.equal(h.writes.length, 0);
});


test('inherited lease token cannot authorize paid generation even with faulty isActive', async () => {
  const claimed = Object.create({leaseId: 'prototype-lease'});
  claimed.state = 'claimed';
  let profiles = 0, probes = 0, modelCalls = 0, finishes = 0;
  const h = setup({
    jobs: {
      claim: async () => claimed,
      isActive: async () => {probes++; return true;},
      finish: async () => {finishes++;}
    },
    profiles: {resolve: async () => {profiles++; return profile();}},
    planner: {plan: async () => {modelCalls++; return planned();}},
    writer: {generate: async () => {modelCalls++; return generated();}},
    verifier: {verify: async () => {modelCalls++; return verification();}}
  });
  const result = await h.invoke();
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(profiles, 0);
  assert.equal(probes, 0);
  assert.equal(modelCalls, 0);
  assert.equal(finishes, 0);
  assert.equal(h.writes.length, 0);
});
