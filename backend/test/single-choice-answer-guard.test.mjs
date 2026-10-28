import test from 'node:test';
import assert from 'node:assert/strict';
import {independentAnswersAgree} from '../src/answer-equivalence.mjs';
import {hasUnambiguousSingleChoiceAnswer as accepts, hasValidStructuredAnswer}
  from '../src/single-choice-answer-guard.mjs';

const options = () => [{id: 'A', text: 'cztery'}, {id: 'B', text: 'pięć'}];

test('a single-choice answer matching exactly one option ID is accepted', () => {
  assert.equal(accepts('single_choice', options(), 'B'), true);
  assert.equal(accepts('single_choice', options(), ' b '), true);
});

test('a single-choice answer matching exactly one visible option text is accepted', () => {
  assert.equal(accepts('single_choice', options(), ' PIĘĆ '), true);
  assert.equal(accepts('single_choice', [{id:'A',text:'5'}, {id:'B',text:'6'}], '5'), true);
});

test('unknown IDs, multiple IDs and unrelated text are rejected', () => {
  for (const answer of ['Z', 'A,B', 'Dwa', '', '\u200b', '5\u200b', null, 1]) {
    assert.equal(accepts('single_choice', options(), answer), false, String(answer));
  }
});

test('an ID that also identifies a different option text is ambiguous', () => {
  assert.equal(accepts('single_choice', [{id:'A',text:'3'}, {id:'B',text:'A'}], 'A'), false);
  assert.equal(accepts('single_choice', [{id:'A',text:'3'}, {id:'a',text:'4'}], 'A'), false);
});

test('visually equivalent choice text cannot manufacture a second answer', () => {
  assert.equal(accepts('single_choice', [{id:'A',text:'5'}, {id:'B',text:'５'}], '5'), false);
});

test('a Unicode lookalike is not considered score-equivalent to option text', () => {
  assert.equal(accepts('single_choice', [{id:'A',text:'５'}, {id:'B',text:'6'}], '5'), false);
  assert.equal(accepts('single_choice', [{id:'A',text:'５'}, {id:'B',text:'6'}], 'A'), true);
});

test('missing and malformed choice sets fail closed', () => {
  for(const values of [null, [], [{id:'A',text:'2'}], [{id:'A',text:'1'}, {id:null,text:'2'}]]) {
    assert.equal(accepts('single_choice', values, 'A'), false);
  }
});

test('other question formats preserve the existing answer protocol', () => {
  for(const format of ['numeric', 'multiple_choice', 'true_false_statements', 'short_text', 'open_reasoning']) {
    assert.equal(accepts(format, [], 'uninterpreted answer'), true);
  }
});

test('new single-choice alternatives must be distinct under Android scalar scoring', () => {
  for (const [left, right] of [
    ['5', '5 cm'], ['5.0', '5,00'], ['5 PLN', '5 zł'],
    ['5', '5.'], ['5 minut', '5 min'], ['Kot', 'Kot.']
  ]) {
    const choices = [{id: 'A', text: left}, {id: 'B', text: right}];
    assert.equal(accepts('single_choice', choices, 'A'), false, left + ' / ' + right);
    assert.equal(accepts('single_choice', choices, 'B'), false, right + ' / ' + left);
  }
  for (const [left, right] of [
    ['5 cm', '5 m'], ['5 cm²', '5 cm³'], ['5', '6'], ['Kot', 'Pies']
  ]) {
    assert.equal(accepts('single_choice',
      [{id: 'A', text: left}, {id: 'B', text: right}], 'A'), true);
  }
});

test('new private key accepts the single visible option under Android numeric scoring', () => {
  const lengths = [{id:'A', text:'5 cm'}, {id:'B', text:'6 cm'}];
  for (const answer of ['5cm', '5,0 cm', '5 cm.']) {
    assert.equal(accepts('single_choice', lengths, answer), true, answer);
  }
  const money = [{id:'A', text:'5 zł'}, {id:'B', text:'7 zł'}];
  assert.equal(accepts('single_choice', money, '5 PLN'), true);
  const metres = [{id:'A', text:'1,50 m'}, {id:'B', text:'2 m'}];
  assert.equal(accepts('single_choice', metres, '1.5m'), true);
});

test('private key scalar equivalence cannot select a wrong or ambiguous option', () => {
  const lengths = [{id:'A', text:'5 cm'}, {id:'B', text:'6 cm'}];
  for (const answer of ['5 m', '５cm', '5+0cm', '7cm', 'A,B']) {
    assert.equal(accepts('single_choice', lengths, answer), false, answer);
  }
  // Explicit units differ, but a unitless key would identify both options.
  const missingUnitAmbiguous = [{id:'A', text:'5 cm'}, {id:'B', text:'5 m'}];
  assert.equal(accepts('single_choice', missingUnitAmbiguous, '5'), false);
  // Prior persisted paper is invalid for new generation: alternatives collide.
  const collidingChoices = [{id:'A', text:'5'}, {id:'B', text:'5 cm'}];
  assert.equal(accepts('single_choice', collidingChoices, '5cm'), false);
});


test('writer key and blind verifier resolve the same scalar single-choice option', () => {
  const choices = [{id:'A', text:'5 cm'}, {id:'B', text:'6 cm'}];
  const question = {formatId:'single_choice', options:choices};
  for (const answer of ['5cm', '5,0 cm', '5 cm.']) {
    assert.equal(accepts('single_choice', choices, answer), true, answer);
    assert.equal(independentAnswersAgree(question, answer, 'A', 'kangur'), true, answer);
  }
  for (const answer of ['5 m', '５cm', '5+0cm']) {
    assert.equal(accepts('single_choice', choices, answer), false, answer);
    assert.equal(independentAnswersAgree(question, answer, 'A', 'kangur'), false, answer);
  }
});

test('writer accepts Android option-letter wrappers but rejects ambiguous text', () => {
  const choices = [{id:'A',text:'5 cm'},{id:'B',text:'6 cm'}];
  for (const answer of ['odp. A','Odpowiedź A','opcja A','[A]','A)'])
    assert.equal(accepts('single_choice',choices,answer),true,answer);
  assert.equal(accepts('single_choice',
    [{id:'A',text:'5 cm'},{id:'B',text:'Odp. A'}],'Odp. A'),false);
  assert.equal(accepts('single_choice',choices,'Odpowiedź: A'),false);
});

test('new numeric keys reject a trailing factorial-like bang before generation', () => {
  for (const answer of ['5!', ' 5 ! ', '5,0!', '5cm!', '5 zł!']) {
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), false, answer);
  }
  for (const answer of ['5', '5.', '120', '5 cm']) {
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), true, answer);
  }
});

test('new single-choice paper never publishes a factorial-ambiguous scalar', () => {
  const clean = [{id: 'A', text: '5'}, {id: 'B', text: '6'}];
  for (const answer of ['5!', ' 5 ! ', '5cm!']) {
    assert.equal(accepts('single_choice', clean, answer), false, answer);
    assert.equal(independentAnswersAgree(
      {formatId: 'single_choice', options: clean}, 'A', answer, 'kangur'
    ), false, answer);
  }
  for (const bang of ['5!', '5 cm!', '5% !']) {
    const options = [{id: 'A', text: bang}, {id: 'B', text: '6'}];
    assert.equal(accepts('single_choice', options, 'A'), false, bang);
    assert.equal(independentAnswersAgree(
      {formatId: 'single_choice', options}, 'A', 'A', 'kangur'
    ), false, bang);
  }
  assert.equal(accepts('single_choice', clean, 'A'), true);
});

test('new percent keys are safe against legacy unitless scalar equivalence', () => {
  const options = [{id:'A',text:'5%'},{id:'B',text:'6%'}];
  const question = {formatId:'single_choice',options};
  assert.equal(accepts('single_choice',options,'A'),true);
  assert.equal(accepts('single_choice',options,'5 %'),true);
  assert.equal(accepts('single_choice',options,'5'),false);
  assert.equal(independentAnswersAgree(question,'A','5','kangur'),false);
  assert.equal(independentAnswersAgree(question,'A','5 %','kangur'),true);
  assert.equal(hasValidStructuredAnswer('numeric',[],[],'5%','kangur'),false);
  assert.equal(hasValidStructuredAnswer('numeric',[],[],'5 %','kangur'),false);
  assert.equal(hasValidStructuredAnswer('numeric',[],[],'5','kangur'),true);
  // Even though 5 and 5% are mathematically distinct, legacy client scoring
  // would mark either option correct: never publish both choices in one paper.
  assert.equal(accepts('single_choice',
    [{id:'A',text:'5'},{id:'B',text:'5%'}],'A'),false);
});

test('new single-choice generation requires dimensional unit presence', () => {
  const options = [{id:'A',text:'5 cm'}, {id:'B',text:'6 cm'}];
  const question = {formatId:'single_choice', options};
  assert.equal(accepts('single_choice',options,'5'),false);
  assert.equal(independentAnswersAgree(question,'A','5','kangur'),false);
  assert.equal(independentAnswersAgree(question,'5','A','kangur'),false);
  assert.equal(accepts('single_choice',options,'5cm'),true);
  assert.equal(independentAnswersAgree(question,'A','5cm','kangur'),true);
  const money = [{id:'A',text:'5 zł'}, {id:'B',text:'7 zł'}];
  assert.equal(accepts('single_choice',money,'5 PLN'),true);
  assert.equal(accepts('single_choice',money,'5'),false);
});

test('numeric writer cannot publish a word-only key', () => {
  for (const answer of ['owoc','prawda','brak','x'])
    assert.equal(hasValidStructuredAnswer('numeric',[],[],answer,'kangur'),false,answer);
  for (const answer of ['5','1/2','(2,3)','5 cm','π'])
    assert.equal(hasValidStructuredAnswer('numeric',[],[],answer,'kangur'),true,answer);
});

test('numeric writer refuses prose before an otherwise numeric-looking value', () => {
  for (const answer of ['owoc5', 'wynik to 2', 'abc=5', 'brak 1'])
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), false, answer);
  for (const answer of ['5 jabłek', 'x=5', 'π/2', '√2'])
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), true, answer);
});

test('new numeric writer rejects incomplete bracketed answers', () => {
  for (const value of ['(2,3', '[1,2', '(2,3]', '5)', 'x=(5']) {
    assert.equal(hasValidStructuredAnswer('numeric', [], [], value, 'kangur'), false, value);
  }
  for (const value of ['(2,3)', '[1,2]', '5+(3)', 'x=5']) {
    assert.equal(hasValidStructuredAnswer('numeric', [], [], value, 'kangur'), true, value);
  }
});

test('new numeric private keys reject unfinished arithmetic', () => {
  for (const answer of ['5+', '5/', '2^', 'x=5=', '(2,3)+', '6\u00d7'])
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), false, answer);
  for (const answer of ['5+3', '3:1', 'x=5'])
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), true, answer);
});

test('new numeric writer rejects malformed interior operators and prose operands', () => {
  for (const answer of ['5*/2', '5 + * 2', '5//2', '5==2', '5+owoc', 'x=5+odpowiedź']) {
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), false, answer);
  }
  for (const answer of ['5+-2', '5/-2', '5+π', '5+x', '2+sin(1)', '5 cm']) {
    assert.equal(hasValidStructuredAnswer('numeric', [], [], answer, 'kangur'), true, answer);
  }
});

test('new numeric writer keeps bounded radicals and mathematical constants', () => {
  for (const value of ['\u221a(2)', '\u221a(\u03c0)', '\u221a\u03c0', 'x=\u03c0', '\u03c0+e', 'x=\u221a(2)'])
    assert.equal(hasValidStructuredAnswer('numeric', [], [], value, 'kangur'), true, value);
  for (const value of ['\u221a(owoc)', '\u221a(2)tekst', '\u03c0+owoc', '\u03c0//e'])
    assert.equal(hasValidStructuredAnswer('numeric', [], [], value, 'kangur'), false, value);
});

test('new numeric writer cannot publish hidden-mark answer keys', () => {
  for (const value of ['5\u200b', 'x=5\u2060', '5\ufe0f', '5\u200dcm',
    '5\u202e+2', '5\u0000cm', '1\u2066+2\u2069', '5\u00adcm']) {
    assert.equal(hasValidStructuredAnswer('numeric', [], [], value, 'kangur'),
      false, JSON.stringify(value));
  }
  assert.equal(hasValidStructuredAnswer('numeric', [], [], '5\ncm', 'kangur'), true);
});
