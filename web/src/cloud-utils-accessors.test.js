import test from 'node:test';
import assert from 'node:assert/strict';
import {isIndexError, readHistoryWithFallback, errorMessage} from './cloud-utils.js';

test('throwing provider accessors fail closed without leaking diagnostics', () => {
  const badCode = {get code() {throw Error('PRIVATE_SDK_DIAGNOSTIC');}};
  const badMessage = {code: 'failed-precondition',
    get message() {throw Error('PRIVATE_SOURCE_PATH');}};
  assert.equal(isIndexError(badCode), false);
  assert.equal(isIndexError(badMessage), false);
  assert.doesNotMatch(errorMessage(badCode), /PRIVATE_/);
  assert.match(errorMessage(badMessage), /Sam kod/);
  assert.doesNotMatch(errorMessage(badMessage), /PRIVATE_/);
});

test('known static diagnostics do not read a throwing provider message', () => {
  let reads = 0;
  const error = {code: 'permission-denied', get message() {
    reads++;
    throw Error('PRIVATE_CHILD_DATA');
  }};
  assert.match(errorMessage(error), /Firestore/);
  assert.equal(reads, 0);
});

test('malicious code objects are never converted to strings', () => {
  let conversions = 0;
  const error = {code: {toString() {
    conversions++;
    throw Error('PRIVATE_TOKEN');
  }}, message: 'PRIVATE_SOURCE'};
  assert.equal(isIndexError(error), false);
  const description = errorMessage(error);
  assert.match(description, /Operacja nie powiodła/);
  assert.doesNotMatch(description, /PRIVATE_/);
  assert.equal(conversions, 0);
});

test('revoked provider proxies produce neutral messages, not exceptions', () => {
  const {proxy, revoke} = Proxy.revocable({
    code: 'failed-precondition', message: 'requires an index'
  }, {});
  revoke();
  assert.equal(isIndexError(proxy), false);
  assert.match(errorMessage(proxy), /Operacja nie powiodła/);
});

test('volatile SDK fields are sampled only once per classification', () => {
  let codeReads = 0, messageReads = 0;
  const error = {
    get code() {codeReads++; return codeReads === 1
      ? 'firestore/failed-precondition' : 'permission-denied';},
    get message() {messageReads++; return messageReads === 1
      ? 'The query requires an index' : 'PRIVATE_DIVERGENT_MESSAGE';}
  };
  assert.match(errorMessage(error), /Indeks historii/);
  assert.equal(codeReads, 1);
  assert.equal(messageReads, 1);
});

test('index fallback never broadens a failed query on unreadable SDK metadata', async () => {
  const sdkError = {code: 'failed-precondition',
    get message() {throw Error('PRIVATE_INDEX_DETAILS');}};
  let called = false;
  await assert.rejects(readHistoryWithFallback({
    indexed: async () => {throw sdkError;},
    page: async () => {called = true; return {rows: [], hasMore: false};}
  }), error => error === sdkError);
  assert.equal(called, false);
});

test('primitive index and App Check signals still retain static guidance', () => {
  assert.equal(isIndexError({code: 'firestore/failed-precondition',
    message: 'The query requires an index'}), true);
  assert.equal(isIndexError({code: 'failed-precondition', message: 'database missing'}), false);
  assert.match(errorMessage({code: 'appCheck/fetch-status-error',
    message: 'PRIVATE_TOKEN'}), /App Check/);
  assert.match(errorMessage({message: 'attestation failed PRIVATE_TOKEN'}), /App Check/);
  assert.match(errorMessage({code: 'auth/invalid-email'}), /e-mail/);
  assert.doesNotMatch(errorMessage({code: 'appCheck/fetch-status-error',
    message: 'PRIVATE_TOKEN'}), /PRIVATE_TOKEN/);
});
