import test from 'node:test';
import assert from 'node:assert/strict';
import {hasScorerCompatiblePrivateAnswer as valid} from './private-answer-shape-guard.mjs';

const single = {formatId:'single_choice', options:[{id:'A',text:'12'},{id:'B',text:'21'}]};
const multi = {formatId:'multiple_choice', options:['A','B','C','D'].map(id=>({id,text:id}))};
const tf = {formatId:'true_false_statements', statements:['a','b','c'].map(id=>({id,text:'Teza'}))};

test('single-choice private key resolves to exactly one option by client ID or text', () => {
  for (const answer of ['B',' b ','21']) assert.equal(valid(single,answer,'kangur'),true);
  for (const answer of ['Z','22','A,B','２１']) assert.equal(valid(single,answer,'kangur'),false,answer);
  assert.equal(valid({...single, options:[{id:'A',text:'B'},{id:'B',text:'21'}]},'B','kangur'),false);
});

test('multiple-choice keys are distinct subsets and Olimpus NONE is tightly scoped', () => {
  for (const answer of ['A,C',' C, A ','D']) assert.equal(valid(multi,answer,'kangur'),true);
  for (const answer of ['A,Z','A,A','A;C','NONE','']) assert.equal(valid(multi,answer,'kangur'),false,answer);
  assert.equal(valid(multi,'NONE','olimpus'),true);
  assert.equal(valid({...multi,options:multi.options.slice(0,3)},'NONE','olimpus'),false);
});

test('OMJ truth assignments cover exactly a/b/c once', () => {
  assert.equal(valid(tf,'c:N, a:T, b:N','omj'),true);
  for (const answer of ['a:T,b:N','a:T,a:N,c:T','a:T,b:Q,c:T','a:T,b:N,d:T'])
    assert.equal(valid(tf,answer,'omj'),false,answer);
});

test('unstructured math/text keys remain text and are not falsely certified', () => {
  for (const formatId of ['numeric','short_text','open_reasoning'])
    assert.equal(valid({formatId},'1/2','omj'),true);
  assert.equal(valid({formatId:'numeric'},null,'omj'),false);
});
