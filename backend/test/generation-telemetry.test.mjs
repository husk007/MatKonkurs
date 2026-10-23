import test from 'node:test';
import assert from 'node:assert/strict';
import { createGenerationTelemetry } from '../src/generation-telemetry.mjs';

const monitor = () => {
  const entries = [];
  return {entries, report: createGenerationTelemetry({write: entry => entries.push(entry)})};
};

test('successful generation logs only bounded aggregate dimensions', () => {
  const {entries, report} = monitor();
  report('ok', 'SECRET_SOLUTION');
  assert.deepEqual(entries, [{
    metric: 'matkonkurs_generation_requests', schemaVersion: 1,
    outcome: 'ok', reason: 'SUCCESS', count: 1
  }]);
  assert.equal(Object.isFrozen(entries[0]), true);
});

test('known failure reasons are allowlisted without IDs or prompts', () => {
  const {entries, report} = monitor();
  for (const reason of ['RATE_LIMITED', 'UNAUTHENTICATED', 'PERMISSION_DENIED',
    'TEMPORARILY_UNAVAILABLE', 'GENERATION_FAILED', 'INVALID_ARGUMENT']) {
    report('error', reason, {ownerUid: 'CHILD-SECRET', correctAnswer: '123'});
  }
  assert.deepEqual(entries.map(x => x.reason), [
    'RATE_LIMITED', 'UNAUTHENTICATED', 'PERMISSION_DENIED',
    'TEMPORARILY_UNAVAILABLE', 'GENERATION_FAILED', 'INVALID_ARGUMENT'
  ]);
  assert.equal(JSON.stringify(entries).includes('CHILD-SECRET'), false);
  assert.equal(JSON.stringify(entries).includes('correctAnswer'), false);
});

test('unexpected provider errors and arbitrary status are collapsed to INTERNAL', () => {
  const {entries, report} = monitor();
  report('error', 'PRIVATE_SERVICE_ACCOUNT_TOKEN=secret');
  report('PRIVATE_USER_ID', 'http://private.example/secret');
  report(undefined, {stack: 'PRIVATE_PATH'});
  assert.deepEqual(entries.map(x => x.reason), ['INTERNAL', 'INTERNAL', 'INTERNAL']);
  assert.deepEqual(entries.map(x => x.outcome), ['error', 'error', 'error']);
  assert.equal(JSON.stringify(entries).includes('PRIVATE_'), false);
});

test('logger failures cannot change generation result', () => {
  const report = createGenerationTelemetry({write() {
    throw new Error('sink down');
  }});
  assert.doesNotThrow(() => report('error', 'RATE_LIMITED'));
});

test('async logger rejection is consumed and does not change return type', async () => {
  const report = createGenerationTelemetry({write: async () => {
    throw Error('async sink failure with sensitive internal detail');
  }});
  assert.equal(report('error', 'RATE_LIMITED'), undefined);
  await new Promise(resolve => setImmediate(resolve));
});

test('async logger receives the same bounded immutable record', async () => {
  const entries = [];
  const report = createGenerationTelemetry({write: async entry => {
    await Promise.resolve();
    entries.push(entry);
  }});
  assert.equal(report('ok', 'PRIVATE_KEY'), undefined);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(entries, [{
    metric: 'matkonkurs_generation_requests', schemaVersion: 1,
    outcome: 'ok', reason: 'SUCCESS', count: 1
  }]);
  assert.equal(Object.isFrozen(entries[0]), true);
});

test('invalid writer fails before any handler registration', () => {
  assert.throws(() => createGenerationTelemetry({write: {}}), /Telemetry writer/);
});
