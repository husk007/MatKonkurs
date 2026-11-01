import test from 'node:test';
import assert from 'node:assert/strict';
import {readBackfillEntryOptions} from './backfill-entry-options.mjs';

const options = (legacyDocuments = [], existingV2Documents = []) =>
  ({ownerUid:'parent', legacyDocuments, existingV2Documents});

const rejects = value => assert.throws(() => readBackfillEntryOptions(value),
  {name:'TypeError',message:'Invalid backfill options'});

test('plain dense export collections retain their original data rows', () => {
  const legacy = [{id:'a'}];
  const existing = [{path:'students/a/attemptsV2/a'}];
  const out = readBackfillEntryOptions(options(legacy, existing));
  assert.equal(out.legacyDocuments, legacy);
  assert.equal(out.existingV2Documents, existing);
  assert.equal(Object.getPrototypeOf(out), null);
  assert.deepEqual(readBackfillEntryOptions(options()).legacyDocuments, []);
});

test('do not evaluate accessor at a legacy source index', () => {
  const legacy = [null]; let called = 0;
  Object.defineProperty(legacy, '0', {get() { called++; throw Error('private PDF'); }});
  rejects(options(legacy));
  assert.equal(called, 0);
});

test('do not evaluate accessor at an existing v2 source index', () => {
  const existing = [null]; let called = 0;
  Object.defineProperty(existing, '0', {get() { called++; throw Error('private result'); }});
  rejects(options([], existing));
  assert.equal(called, 0);
});

test('reject sparse exports, including inherited index data', () => {
  rejects(options(new Array(1)));
  rejects(options([], new Array(2)));
  const parent = Object.create(Array.prototype);
  Object.defineProperty(parent, '0', {get() { throw Error('private'); }});
  const legacy = new Array(1);
  Object.setPrototypeOf(legacy, parent);
  rejects(options(legacy));
});

test('reject custom array props, symbols and iterator overrides', () => {
  const extra = [];
  extra.privatePayload = 'private';
  rejects(options(extra));
  const symbol = [];
  symbol[Symbol('hidden')] = true;
  rejects(options([], symbol));
  const iterator = [];
  iterator[Symbol.iterator] = function* () { yield 'foreign'; };
  rejects(options(iterator));
});

test('reject array subclasses and nonstandard prototypes', () => {
  class CustomRows extends Array {}
  rejects(options(new CustomRows()));
  const custom = [];
  Object.setPrototypeOf(custom, Object.create(Array.prototype));
  rejects(options([], custom));
});

test('cap each private export at 10000 entries before iteration', () => {
  rejects(options(Array(10001)));
  rejects(options([], Array(10001)));
});

test('object option accessors and unrelated option fields are still forbidden', () => {
  const evil = options(); let called = 0;
  Object.defineProperty(evil, 'adapter', {get(){called++;throw Error('private');}});
  rejects(evil); assert.equal(called, 0);
  rejects({...options(), unknown:true});
});
