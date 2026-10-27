import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalOmjStatementAnswer as canonical} from '../src/omj-statement-answer.mjs';

const statements = ['a', 'b', 'c'].map(id => ({id, text: `Statement ${id}`}));

test('canonical OMJ answer remains stable regardless of order', () => {
  assert.equal(canonical(statements, 'a:T,b:N,c:T'), 'T,N,T');
  assert.equal(canonical(statements, 'c:t, a:t, b:n'), 'T,N,T');
});

test('Android-compatible truth aliases are accepted only when explicitly labelled', () => {
  for (const yes of ['T', 'P', '1', 'TRUE', 'TAK', 'tak']) {
    for (const no of ['N', 'F', '0', 'FALSE', 'NIE', 'nie']) {
      assert.equal(canonical(statements, `c:${yes}; a=${yes}; b:${no}`), 'T,N,T');
    }
  }
});

test('incomplete, duplicate and ambiguous statements fail closed', () => {
  for (const answer of ['a:T,b:N', 'a:T,b:N,c:?', 'a:T,a:N,c:T',
    'a:T,b:N,c:T,d:T', 'T,N,T', 'a:Tb:Nc:T', 'a:T,b:maybe,c:T',
    'a:T,,b:N,c:T', 'a:T,b:N,c:T extra', 'a:T,b:N,c:T,'.repeat(20),
    'a:T,b:N,c:T\u200b']) {
    assert.equal(canonical(statements, answer), null, answer);
  }
});

test('Android-compatible whitespace separators keep explicit OMJ truth labels', () => {
  for (const answer of ['a:T b:N c:T', 'c:TAK  a:P  b:NIE',
    'a:T b:N;c:T', 'a=T\\tb=N\\tc=T']) {
    assert.equal(canonical(statements, answer), 'T,N,T', answer);
  }
});

test('unlabelled, concatenated and extra OMJ verdicts remain invalid', () => {
  for (const answer of ['a:Tb:Nc:T', 'a:T b:N', 'a:T b:N c:T x',
    'a:T b:N c:T,', 'a:T b:N b:T', 'a:T b:N c:?',
    'a:T, ,b:N,c:T', 'a:T ; ;b:N;c:T', 'a:T b:N c:TAKx']) {
    assert.equal(canonical(statements, answer), null, answer);
  }
});

test('invalid question statement identities and payload types fail closed', () => {
  for (const ids of [['a','a','c'], ['a','b','d'], ['A','b','c']]) {
    assert.equal(canonical(ids.map(id => ({id})), 'a:T,b:N,c:T'), null);
  }
  assert.equal(canonical(null, 'a:T,b:N,c:T'), null);
  assert.equal(canonical(statements, null), null);
  assert.equal(canonical(statements, 'a:T,b:N,c:T'.repeat(20)), null);
});
