import test from 'node:test';
import assert from 'node:assert/strict';
import {independentAnswersAgree as agree} from '../src/answer-equivalence.mjs';

const single = {formatId:'single_choice', options:[{id:'A',text:'5'}, {id:'B',text:'6'}]};
const multi = {formatId:'multiple_choice', options:['A','B','C','D'].map(id=>({id,text:'Opcja '+id}))};
const tf = {formatId:'true_false_statements', statements:['a','b','c'].map(id=>({id,text:'Teza '+id}))};

test('independent single-choice answer may name the same option by ID or displayed text', () => {
  assert.equal(agree(single, 'A', '5', 'kangur'), true);
  assert.equal(agree(single, '5', 'a', 'kangur'), true);
  assert.equal(agree(single, 'A', '6', 'kangur'), false);
  assert.equal(agree(single, 'A', 'B', 'kangur'), false);
  assert.equal(agree({...single, options:[{id:'A',text:'B'},{id:'B',text:'6'}]}, 'A', 'B', 'kangur'), false);
  assert.equal(agree(single, 'A', '５', 'kangur'), false); // the actual client does not NFKC-normalize option text
});

test('multiple-choice selections compare as sets and preserve Olimpus NONE', () => {
  assert.equal(agree(multi, 'A,C', 'c, a', 'kangur'), true);
  assert.equal(agree(multi, 'A,C', 'A,B', 'kangur'), false);
  assert.equal(agree(multi, 'A,C', 'A,A', 'kangur'), false);
  assert.equal(agree(multi, 'A,C', 'A,Z', 'kangur'), false);
  assert.equal(agree(multi, 'A,C', 'A;C', 'kangur'), false);
  assert.equal(agree(multi, 'NONE', ' none ', 'olimpus'), true);
  assert.equal(agree(multi, 'NONE', 'NONE', 'kangur'), false);
  assert.equal(agree(multi, 'NONE', 'A', 'olimpus'), false);
});

test('OMJ true/false statements compare by statement ID rather than list position', () => {
  assert.equal(agree(tf, 'a:T,b:N,c:T', ' c:t, a:t, b:n ', 'omj'), true);
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'a:T,b:T,c:T', 'omj'), false);
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'a:T,a:T,c:T', 'omj'), false);
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'a:T,b:N', 'omj'), false);
});

test('scalar answers keep strict text comparison and reject missing responses', () => {
  const numeric = {formatId:'numeric'};
  assert.equal(agree(numeric, ' ５ ', '5', 'kangur'), false); // Android does not NFKC-normalize numeric answers
  assert.equal(agree(numeric, '2', '3', 'kangur'), false);
  assert.equal(agree(numeric, '2', null, 'kangur'), false);
  assert.equal(agree(null, '2', '2', 'kangur'), false);
});
