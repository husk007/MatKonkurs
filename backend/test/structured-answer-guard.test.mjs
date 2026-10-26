import test from 'node:test';
import assert from 'node:assert/strict';
import {hasValidStructuredAnswer as accepts} from '../src/single-choice-answer-guard.mjs';

const options = () => ['A','B','C','D'].map(id => ({id, text:'Odpowiedź ' + id}));
const statements = () => ['a','b','c'].map(id => ({id, text:'Stwierdzenie ' + id}));

test('multiple choice keys reference actual ASCII options exactly once', () => {
  for (const value of ['A', 'A,C', ' a, c ', 'D,C,A'])
    assert.equal(accepts('multiple_choice', options(), [], value, 'standard'), true, value);
  for (const value of ['Z', 'A,Z', 'A,A', 'A;C', 'ABC', '', ' A,,B',
    'A\u200b,C', 'Ａ,B', 'NONE', 123])
    assert.equal(accepts('multiple_choice', options(), [], value, 'standard'), false, String(value));
  assert.equal(accepts('multiple_choice', [{id:'A'}, {id:'Ａ'}], [], 'A', 'standard'), false);
  assert.equal(accepts('multiple_choice', [{id:'A'}, {id:'a'}], [], 'A', 'standard'), false);
  assert.equal(accepts('multiple_choice', [{id:'1'}, {id:'2'}], [], '1', 'standard'), false);
  assert.equal(accepts('multiple_choice', [{id:'A'}, {id:'F'}], [], 'A', 'standard'), false);
  assert.equal(accepts('multiple_choice', options(), [], 'F', 'standard'), false);
  assert.equal(accepts('multiple_choice', [...options(), {id:'E',text:'Odpowiedź E'}], [], 'E', 'standard'), true);
});

test('NONE remains exclusive to the four-option Olimpus scoring policy', () => {
  assert.equal(accepts('multiple_choice', options(), [], 'NONE', 'olimpus'), true);
  assert.equal(accepts('multiple_choice', options(), [], ' none ', 'olimpus'), true);
  assert.equal(accepts('multiple_choice', options().slice(0,3), [], 'NONE', 'olimpus'), false);
  assert.equal(accepts('multiple_choice', [{id:'A'}, {id:'B'}, {id:'C'}, {id:'E'}], [], 'NONE', 'olimpus'), false);
  assert.equal(accepts('multiple_choice', options(), [], 'NONE', 'kangur'), false);
  assert.equal(accepts('multiple_choice', options(), [], 'NONE,A', 'olimpus'), false);
});

test('true-false keys label exactly three statements once each', () => {
  for (const value of ['a:T,b:N,c:T', 'c:n, a:t, b:n', 'a:T, b:N, c:T'])
    assert.equal(accepts('true_false_statements', [], statements(), value), true, value);
  for (const value of ['a:T,b:N', 'a:T,b:N,c:T,d:N', 'a:T,b:N,b:T',
    'a:T,b:X,c:T', 'a:T,b:N,c:', 'T,N,T', 'a:T;b:N;c:T',
    'a:T,b:N,d:T', 'a:T,b:N,c:T\u200b', '', null])
    assert.equal(accepts('true_false_statements', [], statements(), value), false, String(value));
  assert.equal(accepts('true_false_statements', [], [{id:'a'}, {id:'b'}, {id:'d'}], 'a:T,b:N,d:T'), false);
  assert.equal(accepts('true_false_statements', [], [...statements(), {id:'d'}], 'a:T,b:N,c:T,d:N'), false);
});

test('single choice retains existing text/ID behaviour; scalar formats unaffected', () => {
  assert.equal(accepts('single_choice', options(), [], 'A'), true);
  assert.equal(accepts('single_choice', options(), [], 'Odpowiedź B'), true);
  assert.equal(accepts('single_choice', options(), [], 'Z'), false);
  assert.equal(accepts('numeric', [], [], '3,14'), true);
  assert.equal(accepts('open_reasoning', [], [], 'wyjaśnienie'), true);
});

test('numeric scorer collisions affect single-choice only, not ID-scored multi-select', () => {
  const choices = [{id: 'A', text: '5'}, {id: 'B', text: '5 cm'}];
  assert.equal(accepts('single_choice', choices, [], 'A', 'kangur'), false);
  assert.equal(accepts('multiple_choice', choices, [], 'A', 'kangur'), true);
});
