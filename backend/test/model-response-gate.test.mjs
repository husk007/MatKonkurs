import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCompletedModelResponse} from '../src/model-response-gate.mjs';

const valid = {slots: [{skill: 'suma', mechanism: 'dodawanie',
  formatId: 'numeric', difficulty: 2}]};
const response = (candidates = [{finishReason: 'STOP'}], text = JSON.stringify(valid)) =>
  ({candidates, text});

const refuses = value => assert.throws(() => parseCompletedModelResponse(value),
  error => error instanceof TypeError && error.message === 'Invalid model payload');

test('exactly one STOP candidate with valid JSON object succeeds unchanged', () => {
  assert.deepEqual(parseCompletedModelResponse(response()), valid);
  assert.deepEqual(parseCompletedModelResponse(response([{finishReason: 'STOP', index: 0}])), valid);
});

test('missing candidate metadata is not evidence of a complete response', () => {
  refuses({text: JSON.stringify(valid)});
  refuses({candidates: null, text: JSON.stringify(valid)});
  refuses({candidates: [], text: JSON.stringify(valid)});
});

test('non-STOP, absent and multiple candidates reject even with valid JSON', () => {
  for (const finishReason of [undefined, null, 'MAX_TOKENS', 'SAFETY',
    'RECITATION', 'CONTINUATION', 'OTHER', 'FINISH_REASON_UNSPECIFIED']) {
    refuses(response([{finishReason}]));
  }
  refuses(response([null]));
  refuses(response([{finishReason: 'STOP'}, {finishReason: 'STOP'}]));
});

test('invalid completion is rejected before model text is accessed', () => {
  let read = 0;
  refuses({candidates: [{finishReason: 'SAFETY'}],
    get text() {read++; throw Error('PRIVATE_PROVIDER_INFO');}});
  assert.equal(read, 0);
});

test('JSON must be a bounded, readable object', () => {
  refuses({candidates: [{finishReason: 'STOP'}], text: undefined});
  for (const value of [null, '', '  ', '{', '[]', 'null', '42',
    '"string"', JSON.stringify(valid) + '\u0000', 'x'.repeat(120001)]) {
    refuses(response([{finishReason: 'STOP'}], value));
  }
  for (const root of [null, [], 'text', 42]) refuses(root);
});
