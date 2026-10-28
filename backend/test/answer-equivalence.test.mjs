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
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'c:TAK a:P b:NIE', 'omj'), true);
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'c:T a:T b:T', 'omj'), false);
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

test('single-choice independent verification resolves Android-equivalent scalar text', () => {
  const cm = {formatId:'single_choice', options:[{id:'A',text:'5 cm'}, {id:'B',text:'6 cm'}]};
  for (const value of ['5cm', '5,0 cm', '5 cm.']) {
    assert.equal(agree(cm, 'A', value, 'kangur'), true, `5 cm versus ${value}`);
    assert.equal(agree(cm, value, 'A', 'kangur'), true, `${value} versus 5 cm`);
  }
  assert.equal(agree(cm, 'A', '5', 'kangur'), false);
  assert.equal(agree(cm, '5', 'A', 'kangur'), false);
  const money = {formatId:'single_choice', options:[{id:'A',text:'5 zł'}, {id:'B',text:'7 zł'}]};
  assert.equal(agree(money, 'A', '5 PLN', 'kangur'), true);
  const metres = {formatId:'single_choice', options:[{id:'A',text:'1,50 m'}, {id:'B',text:'2 m'}]};
  assert.equal(agree(metres, 'A', '1.5m', 'kangur'), true);
});

test('single-choice scalar matching fails closed for ambiguous or unsafe answers', () => {
  const cm = {formatId:'single_choice', options:[{id:'A',text:'5 cm'}, {id:'B',text:'6 cm'}]};
  for (const value of ['5 m', '6cm', '５cm', '5+0cm'])
    assert.equal(agree(cm, 'A', value, 'kangur'), false, value);
  const missingUnitIsAmbiguous = {formatId:'single_choice',
    options:[{id:'A',text:'5 cm'}, {id:'B',text:'5 m'}]};
  assert.equal(agree(missingUnitIsAmbiguous, 'A', '5', 'kangur'), false);
  const legacyCollidingOptions = {formatId:'single_choice',
    options:[{id:'A',text:'5'}, {id:'B',text:'5 cm'}]};
  assert.equal(agree(legacyCollidingOptions, 'A', '5cm', 'kangur'), false);
});

test('blind verifier accepts Android-wrapped option letters without guessing', () => {
  const question = {formatId:'single_choice',
    options:[{id:'A',text:'5 cm'},{id:'B',text:'6 cm'}]};
  for (const answer of ['odp. A','Odpowiedź A','opcja A','[A]','A)']) {
    assert.equal(agree(question,'A',answer,'kangur'),true,answer);
    assert.equal(agree(question,answer,'A','kangur'),true,answer);
  }
  const conflicting = {...question,
    options:[{id:'A',text:'5 cm'},{id:'B',text:'Odp. A'}]};
  assert.equal(agree(conflicting,'A','Odp. A','kangur'),false);
  for (const answer of ['Odpowiedź: A','Odp. A,B','Ａ'])
    assert.equal(agree(question,'A',answer,'kangur'),false,answer);
});

test('blind verification never collapses mathematical superscripts or Unicode digits in text answers', () => {
  for (const formatId of ['short_text', 'open_reasoning']) {
    const question = {formatId};
    for (const [writer, verifier] of [
      ['x²', 'x2'], ['m²', 'm2'], ['5 m³', '5 m3'],
      ['５', '5'], ['Ⅳ', 'IV'], ['e\u0301', 'é']
    ]) assert.equal(agree(question, writer, verifier, 'omj'), false,
      formatId + ' / ' + writer + ' / ' + verifier);
    // Preserve harmless case/space normalization without collapsing symbols.
    assert.equal(agree(question, '  x²  ', 'X²', 'omj'), true);
    assert.equal(agree(question, ' x  + 2 ', 'X + 2', 'omj'), true);
    assert.equal(agree(question, 'Równanie', 'równanie', 'omj'), true);
  }
});

test('OMJ blind verifier accepts unambiguous Polish truth aliases but not contradictory decisions', () => {
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'c:P, a=TAK, b:NIE', 'omj_test'), true);
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'c:1; a:true; b:false', 'omj_test'), true);
  assert.equal(agree(tf, 'a:P,b:F,c:TAK', 'a:T,b:N,c:T', 'omj_test'), true);
  assert.equal(agree(tf, 'a:T,b:N,c:T', 'a:T,b:TAK,c:T', 'omj_test'), false);
  for (const invalid of ['a:T,a:N,c:T', 'a:T,b:N', 'a:T,b:N,c:T,extra',
    'a:T,b:N,c:T; a:F', 'T,N,T', 'a:T,b:N,c:UNKNOWN']) {
    assert.equal(agree(tf, 'a:T,b:N,c:T', invalid, 'omj_test'), false, invalid);
  }
});

test('blind verifier does not confuse a percent answer with the same unitless number', () => {
  const percent = {formatId:'single_choice',
    options:[{id:'A',text:'5%'},{id:'B',text:'6%'}]};
  assert.equal(agree(percent, 'A', '5', 'kangur'), false);
  assert.equal(agree(percent, '5', 'A', 'kangur'), false);
  assert.equal(agree(percent, 'A', '5 %', 'kangur'), true);
  assert.equal(agree(percent, 'A', 'A', 'kangur'), true);
  assert.equal(agree({formatId:'numeric'}, '5%', '5', 'kangur'), false);
  assert.equal(agree({formatId:'numeric'}, '5%', '5%', 'kangur'), false);
  assert.equal(agree({formatId:'numeric'}, '5', '5.0', 'kangur'), true);
});

test('independent verifier refuses missing or unsupported question formats', () => {
  for (const formatId of [undefined, null, '', 'essay', 'single-choice', '__proto__']) {
    assert.equal(agree({formatId}, 'x²', 'x²', 'kangur'), false,
      `unsupported format: ${String(formatId)}`);
  }
  assert.equal(agree({}, '5', '5', 'kangur'), false);
  // Known prose formats retain their established case/whitespace tolerance.
  assert.equal(agree({formatId: 'short_text'}, '  x²  ', 'X²', 'kangur'), true);
  assert.equal(agree({formatId: 'open_reasoning'}, 'A + B', 'a + b', 'omj'), true);
});

test('blind numeric verifier rejects identical nonnumeric words', () => {
  const numeric = {formatId:'numeric'};
  for(const [writer,verifier] of [['owoc','OWOC'],['prawda','prawda'],['brak','Brak']])
    assert.equal(agree(numeric,writer,verifier,'kangur'),false);
  for(const [writer,verifier] of [['5','5.0'],['1/2','1/2'],['π','π']])
    assert.equal(agree(numeric,writer,verifier,'kangur'),true);
});

test('blind numeric verifier refuses identical prose with embedded digits', () => {
  const numeric = {formatId:'numeric'};
  for (const [writer, verifier] of [
    ['owoc5','OWOC5'], ['wynik to 2','WYNIK TO 2'], ['abc=5','ABC=5']
  ]) assert.equal(agree(numeric, writer, verifier, 'kangur'), false, writer);
  for (const [writer, verifier] of [['x=5','X=5'], ['5 cm','5cm']])
    assert.equal(agree(numeric, writer, verifier, 'kangur'), true, writer);
});

test('blind numeric verifier rejects unbalanced coordinate and expression syntax', () => {
  const numeric = {formatId: 'numeric'};
  for (const value of ['(2,3', '[1,2', '(2,3]', '5)', '5+(3]', 'x=(5']) {
    assert.equal(agree(numeric, value, value, 'kangur'), false, value);
  }
  for (const value of ['(2,3)', '[1,2]', '5+(3)', 'x=5']) {
    assert.equal(agree(numeric, value, value, 'kangur'), true, value);
  }
});

test('blind numeric verifier refuses unfinished trailing operators', () => {
  const question = {formatId: 'numeric'};
  for (const answer of ['5+', '5/', '5^', 'x=5=', '(2,3)+', '8\u00f7'])
    assert.equal(agree(question, answer, answer, 'kangur'), false, answer);
  for (const answer of ['5+3', '5/2', 'x=5'])
    assert.equal(agree(question, answer, answer, 'kangur'), true, answer);
});

test('blind numeric verifier refuses invalid interior operators and prose operands', () => {
  const question = {formatId: 'numeric'};
  for (const answer of ['5*/2', '5 + * 2', '5//2', '5==2', '5+owoc', 'x=5+odpowiedź']) {
    assert.equal(agree(question, answer, answer, 'kangur'), false, answer);
  }
  for (const answer of ['5+-2', '5/-2', '5+π', '5+x', '2+sin(1)', '5 cm']) {
    assert.equal(agree(question, answer, answer, 'kangur'), true, answer);
  }
});

test('blind numeric verifier keeps simple radical and symbolic answers', () => {
  const question = {formatId: 'numeric'};
  for (const value of ['\u221a(2)', '\u221a(\u03c0)', '\u221a\u03c0', 'x=\u03c0', '\u03c0+e', 'x=\u221a(2)'])
    assert.equal(agree(question, value, value, 'kangur'), true, value);
  for (const value of ['\u221a(owoc)', '\u221a(2)tekst', '\u03c0+owoc', '\u03c0//e'])
    assert.equal(agree(question, value, value, 'kangur'), false, value);
});

test('blind numeric verification rejects hidden Unicode and control marks', () => {
  const question = {formatId: 'numeric'};
  for (const value of ['5\u200b', 'x=5\u2060', '5\ufe0f', '5\u200dcm',
    '5\u202e+2', '5\u0000cm', '1\u2066+2\u2069', '5\u00adcm']) {
    assert.equal(agree(question, value, value, 'kangur'), false, JSON.stringify(value));
  }
  assert.equal(agree(question, '5\ncm', '5\ncm', 'kangur'), true);
});
