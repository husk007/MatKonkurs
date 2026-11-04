import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isForbiddenGeneratorField} from './generator-protocol.mjs';

// WP-11: the Android parser must reject at least every private field the shared
// protocol rejects. Static check: Kotlin cannot run in the offline Node matrix.
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const kotlin = read('../app/src/main/java/com/example/data/generator/SharedGeneratorContract.kt');
const shared = read('./generator-protocol.mjs');
const listOf = (source, start, end) => {
  const from = source.indexOf(start);
  assert.ok(from >= 0, start);
  return [...source.slice(from, source.indexOf(end, from)).matchAll(/['"]([A-Za-z_]+)['"]/g)].map(m => m[1]);
};

test('Android forbidden generator fields cover the shared BAD list', () => {
  const sharedBad = listOf(shared, 'const BAD = new Set([', ']);');
  const androidBad = new Set(listOf(kotlin, 'private val forbiddenFieldSignatures = listOf(', ').map('));
  assert.ok(sharedBad.length > 30);
  for (const field of sharedBad) assert.ok(androidBad.has(field), `Android misses ${field}`);
  for (const field of androidBad) assert.ok(isForbiddenGeneratorField(field), `${field} not private in shared`);
});

test('Android client targets the online shared request shape and versioned Callable', () => {
  const from = kotlin.indexOf('fun toWire()');
  const body = kotlin.slice(from, kotlin.indexOf('\n    )', from));
  const fields = [...body.matchAll(/"([A-Za-z]+)" to /g)].map(m => m[1]);
  const fixture = JSON.parse(read('./fixtures/v1/generator-request-online.json'));
  assert.deepEqual(fields, Object.keys(fixture));
  const client = read('../app/src/main/java/com/example/data/generator/AndroidSharedGenerator.kt');
  assert.match(client, /GENERATOR_CALLABLE_NAME = "generatePublicTestV1"/);
  assert.doesNotMatch(client, /privateAnswerKeys|correctAnswer/);
});

test('Android attempt parser expects exactly the keys the WP-08 backend returns', async () => {
  const {createAttemptEvaluationService} = await import('../backend/src/attempt-evaluation.mjs');
  const src = read('../app/src/main/java/com/example/data/generator/SharedAttemptEvaluationContract.kt');
  const paper = {schemaVersion: '1.0', testId: 'test-1', contestId: 'kangur', editionId: null, grade: 3,
    category: null, stage: null, mode: 'practice', title: 'T', durationMinutes: null, scoringModel: 'kangur',
    profileVersion: 'p', generatorVersion: 'g', startPoints: 0, maxPoints: 3, generatedAt: '2026-11-04T06:00:00Z',
    instructions: [], isDemoOffline: false, questions: [{id: 'q1', number: 1, formatId: 'numeric', prompt: 'Ile?',
      options: [], statements: [], points: 3, difficulty: 1, skill: 's', subskills: [], visual: null}]};
  const key = {schemaVersion: '1.0', testId: 'test-1', profileVersion: 'p', scoringModel: 'kangur', rubricVersion: null,
    answers: [{questionId: 'q1', correctAnswer: '4', solution: '2+2.', rubric: null, distractorReasons: {}}]};
  let doc = null;
  const service = createAttemptEvaluationService({ownsStudent: async (owner, sid) => sid === 'pupil-1' && owner !== 'parent-B',now: () => 1,
    store: {async transact(_, fn) { const out = await fn(doc && structuredClone(doc)); if (out.record) doc = out.record; return out.result; }},
    loadPublicTest: async () => structuredClone(paper), loadAnswerKey: async () => structuredClone(key)});
  const who = {ownerUid: 'u', attemptId: 'a-1'};
  await service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  const saved = await service.submit({...who, responses: {q1: '4'}});
  const done = await service.finish(who);
  const kotlinSet = keys => assert.ok(src.includes(`setOf(${keys.map(k => `"${k}"`).join(', ')})`),
    `Kotlin parser lacks key set ${keys}`);
  kotlinSet(Object.keys(saved));
  kotlinSet(Object.keys(done));
  kotlinSet(Object.keys(done.solutions[0]));
  for (const field of [...Object.keys(done.result), ...Object.keys(done.result.questions[0])])
    assert.ok(src.includes(`"${field}"`), `Kotlin parser ignores result field ${field}`);
});
