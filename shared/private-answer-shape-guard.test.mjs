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

test('single-choice accepts Android-scorer decimal and unit aliases in the shared key gate', () => {
  const numericOptions = [{id:'A', text:'5cm'}, {id:'B',text:'6 cm'}];
  for (const answer of ['5 cm', '5,0cm', '05.000 cm'])
    assert.equal(valid({formatId:'single_choice',options:numericOptions},answer,'kangur'),true,answer);
  const moneyOptions = [{id:'A',text:'5 zł'}, {id:'B',text:'6 zł'}];
  assert.equal(valid({formatId:'single_choice',options:moneyOptions},'5 PLN','kangur'),true);
});

test('single-choice refuses scorer-equivalent distractors and ambiguous unitless keys', () => {
  const options = [{id:'A',text:'5cm'}, {id:'B',text:'5m'}];
  assert.equal(valid({formatId:'single_choice',options},'5','kangur'),false);
  assert.equal(valid({formatId:'single_choice',options},'A','kangur'),true);
  for(const duplicate of [['5cm','5 cm'],['5','5.0'],['5 zł','5 PLN']]) {
    const options2 = duplicate.map((text,i)=>({id:i?'B':'A',text}));
    assert.equal(valid({formatId:'single_choice',options:options2},'A','kangur'),false,duplicate.join('/'));
  }
  assert.equal(valid({formatId:'single_choice',options:[{id:'A',text:'5cm'}, {id:'B',text:'6cm'}]},'５ cm','kangur'),false);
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

test('Android-wrapped option letters resolve only a single displayed choice', () => {
  const choices = {formatId:'single_choice',options:[{id:'A',text:'5 cm'},{id:'B',text:'6 cm'}]};
  for (const answer of ['odp. A', 'Odpowiedź A', 'opcja a', '[A]', 'A)'])
    assert.equal(valid(choices,answer,'kangur'),true,answer);
  assert.equal(valid({...choices,options:[{id:'A',text:'5 cm'},{id:'B',text:'Odp. A'}]},
    'Odp. A','kangur'),false);
  for (const invalid of ['Odpowiedź: A','Odp. A,B','Ａ','A\u200b'])
    assert.equal(valid(choices,invalid,'kangur'),false,invalid);
});
