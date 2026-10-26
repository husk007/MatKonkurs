import test from 'node:test';
import assert from 'node:assert/strict';
import {hasAsciiVisualKeys as valid} from '../src/visual-key-guard.mjs';

test('keeps structured diagrams with ASCII field names and Polish text values', () => {
  const graphic = {type:'table',title:'Zażółć gęślą jaźń',
    rows:[{label:'Łódź', cells:['Pół', 'Liczba 5']}, {label:'Matematyka 👍', cells:[1, 2]}]};
  const before = structuredClone(graphic);
  assert.equal(valid(graphic), true);
  assert.deepEqual(graphic, before, 'validation never rewrites student-visible content');
  assert.equal(valid({title:'Łódź', data:{'A 1': 2, '#2': 3}}), true);
  assert.equal(valid(null), true);
});

test('rejects visually spoofed private answer keys anywhere in a visual', () => {
  const keys = ['c\u03bfrrectAnswer', '\u0441orrectAnswer', 'cor\u200brectAnswer',
    's\u03bflution', 'rubr\u0456c', 't\u202eitle', 'numer\u00f3w'];
  for (const key of keys) {
    assert.equal(valid({[key]:'B'}), false, key);
    assert.equal(valid({rows:[{cells:[{[key]:'B'}]}]}), false, key);
  }
});

test('rejects unsupported values, cycles and excessive nesting without throwing', () => {
  assert.equal(valid({title:'OK', rows:[{data: undefined}]}), false);
  assert.equal(valid([]), false);
  assert.equal(valid({title:'ok', callback:()=>42}), false);
  const cyclic = {title:'Wiersz'};
  cyclic.link = cyclic;
  assert.equal(valid(cyclic), false);
  let deep = {end: 1};
  for (let i=0;i<19;i++) deep = {next:deep};
  assert.equal(valid(deep), false);
  assert.equal(valid({rows: Array.from({length:101},(_,i)=>i)}), false);
});

test('rejects canonical private-answer field aliases before the shared validator', () => {
  for (const key of ['answer', 'correct-answer', 'full_solution',
    'correctOptionId', 'scoring-rubric', 'source_pdf', 'ownerUid',
    'constructor', '__proto__']) {
    const entry = Object.fromEntries([[key, 'B']]);
    assert.equal(valid(entry), false, key);
    assert.equal(valid({rows:[{data:entry}]}), false, 'nested: ' + key);
  }
});

test('rejects nonfinite numbers and over-budget strings at the visual boundary', () => {
  for (const number of [NaN, Infinity, -Infinity]) {
    assert.equal(valid({axis:{value:number}}), false);
  }
  assert.equal(valid({label:'x'.repeat(8193)}), false);
  const excessive = Object.fromEntries(
    Array.from({length:21}, (_,index) => ['cell' + index, 'x'.repeat(1000)]));
  assert.equal(valid(excessive), false);
  assert.equal(valid({label:'x'.repeat(8192)}), true);
  assert.equal(valid({axis:{value:3.5}, title:'Zażółć gęślą jaźń'}), true);
});
