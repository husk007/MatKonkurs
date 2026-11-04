import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareWebGeneratorRequest, acceptWebGeneratorResponse, invokeWebGenerator } from './generator-contract.ts';
import { assertGeneratorRequest, canonicalGeneratorRequest } from '../../shared/generator-protocol.mjs';

const fixture = name => JSON.parse(readFileSync(new URL('../../shared/fixtures/v1/' + name, import.meta.url), 'utf8'));
const request = () => fixture('generator-request-online.json');
const success = () => fixture('generator-response-success.json');
const exampleExam = () => ({
  mode: 'practice',
  profile: {contestId: 'kangur', editionId: '2026', grade: 3,
    category: 'Maluch', stage: null, profileVersion: 'kangur-2026-v1'},
  // These fields must never reach GeneratorRequest v1.
  studentId: 'private-student', ownerUserId: 'private-owner',
  questions: [{prompt: 'private local question', correctAnswer: 'secret'}]
});

test('WWW maps the selected contest into the shared GeneratorRequest v1', () => {
  const result = prepareWebGeneratorRequest(exampleExam(), request().requestId);
  assert.deepEqual(result, request());
  assert.equal(assertGeneratorRequest(result), result);
  assert.equal(canonicalGeneratorRequest(result), canonicalGeneratorRequest(request()));
  assert.doesNotMatch(JSON.stringify(result), /private|correctAnswer|studentId|ownerUserId|questions/);
});

test('request creation rejects invalid profiles, modes and IDs', () => {
  for (const exam of [null, {}, {mode: 'full', profile: {contestId: 'leon', grade: 3}},
    {...exampleExam(), profile: {...exampleExam().profile, grade: '3'}},
    {...exampleExam(), mode: 'bad\nmode'}]) {
    assert.throws(() => prepareWebGeneratorRequest(exam, request().requestId), TypeError);
  }
  assert.throws(() => prepareWebGeneratorRequest(exampleExam(), 'short'), TypeError);
});

test('optional unknown profile data is not copied to the wire', () => {
  const exam = exampleExam();
  exam.profile = {...exam.profile, privateAnswerKey: 'SECRET', sourcePdf: 'private.pdf'};
  const result = prepareWebGeneratorRequest(exam, request().requestId);
  assert.equal(JSON.stringify(result).includes('SECRET'), false);
  assert.equal(Object.keys(result).length, 11);
});

test('success and canonical error are validated by the shared protocol', () => {
  assert.equal(acceptWebGeneratorResponse(request(), success()).publicTest.questions.length, 2);
  assert.equal(acceptWebGeneratorResponse(request(), fixture('generator-response-error.json')).error.code, 'RATE_LIMITED');
});

test('wrong request ID, private fields and malformed success fail closed', () => {
  const scenarios = [
    x => { x.requestId = 'different_request_identifier'; },
    x => { x.publicTest.questions[0].correctAnswer = 'B'; },
    x => { x.publicTest.questions[0].visual = {nested: {rubric: 'secret'}}; },
    x => { x.publicTest.privateAnswerKey = {answers: []}; },
    x => { x.origin = 'offline'; },
    x => { x.publicTest.questions[0].points = '3'; }
  ];
  for (const corrupt of scenarios) {
    const response = success(); corrupt(response);
    assert.throws(() => acceptWebGeneratorResponse(request(), response), TypeError);
  }
});

test('future transport is opt-in and bound to current session', async () => {
  let calls = 0;
  const invoke = async r => { calls++; assert.equal(r.requestId, request().requestId); return success(); };
  const valid = await invokeWebGenerator(request(), invoke, () => true);
  assert.equal(valid.status, 'ok'); assert.equal(calls, 1);
  await assert.rejects(() => invokeWebGenerator(request(), invoke, () => false), /session changed/);
  assert.equal(calls, 1);
  let current = true;
  await assert.rejects(() => invokeWebGenerator(request(), async () => { current = false; return success(); }, () => current), /session changed/);
  const invalid = success(); invalid.publicTest.questions[0].solution = 'secret';
  await assert.rejects(() => invokeWebGenerator(request(), async () => invalid, () => true), TypeError);
});

test('future transport rejects offline and owner-injected requests', async () => {
  await assert.rejects(() => invokeWebGenerator({...request(), executionMode: 'offline'}, async () => success(), () => true), TypeError);
  await assert.rejects(() => invokeWebGenerator({...request(), ownerUserId: 'forged'}, async () => success(), () => true), TypeError);
});

test('existing AI practice stages the v1 request but does not invoke backend', () => {
  const src = readFileSync(new URL('./ai.js', import.meta.url), 'utf8');
  assert.match(src, /prepareWebGeneratorRequest\(exam, globalThis\.crypto\.randomUUID\(\)\)/);
  assert.doesNotMatch(src, /invokeWebGenerator\(|httpsCallable\(/);
});


test('explicit WP-14 difficulty is preserved in the v1 request and rejected when invalid', () => {
  const exam = exampleExam();
  assert.equal(prepareWebGeneratorRequest({...exam, difficulty: 5}, request().requestId).difficulty, 5);
  assert.equal(prepareWebGeneratorRequest({...exam, difficulty: 'mixed'}, request().requestId).difficulty, 'mixed');
  assert.throws(() => prepareWebGeneratorRequest({...exam, difficulty: 'hard'}, request().requestId), TypeError);
  assert.throws(() => prepareWebGeneratorRequest({...exam, difficulty: 0}, request().requestId), TypeError);
});
