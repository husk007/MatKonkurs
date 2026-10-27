import test from 'node:test';
import assert from 'node:assert/strict';
import {hasDistinctChoiceIds, hasDistinctChoiceTexts, hasSafeStudentVisibleText, studentVisibleTextSignature} from '../src/visible-choice-guard.mjs';

const option = (id, text) => ({id, text});

test('different answer options and empty non-choice lists remain valid', () => {
  assert.equal(hasDistinctChoiceTexts([]), true);
  assert.equal(hasDistinctChoiceTexts([option('A', '5'), option('B', '6')]), true);
});

test('distinct option IDs cannot disguise identical text', () => {
  assert.equal(hasDistinctChoiceTexts([option('A', '5'), option('B', '5')]), false);
});

test('Unicode compatibility, case and whitespace aliases are the same choice', () => {
  const aliases = [' ５ ', '  5  ', '5\u00a0', '\uff15'];
  for (const alias of aliases) {
    assert.equal(hasDistinctChoiceTexts([option('A', '5'), option('B', alias)]), false, alias);
  }
  assert.equal(hasDistinctChoiceTexts([option('A', 'A B'), option('B', ' a\t  b ')]), false);
});

test('identical true-false statements are also rejected', () => {
  assert.equal(hasDistinctChoiceTexts([option('S1', '2+2=4'), option('S2', '2+2=4')]), false);
});

test('malformed lists fail closed without throwing', () => {
  for (const candidate of [null, {}, [null], [{text: 5}], [{text: ''}], [{text: '   '}]]) {
    assert.equal(hasDistinctChoiceTexts(candidate), false);
  }
});

test('invisible Unicode controls cannot make identical answer text distinct', () => {
  const hidden = ['\u200b', '\u200d', '\u2060', '\u00ad', '\u202e', '\u034f', '\ufe0f'];
  for (const mark of hidden) {
    assert.equal(hasDistinctChoiceTexts([
      option('A', '5'), option('B', `5${mark}`)
    ]), false, `hidden mark U+${mark.codePointAt(0).toString(16)}`);
  }
});

test('choices consisting entirely of invisible marks or whitespace are invalid', () => {
  for (const value of ['\u200b', '\u200d', '\u034f\u2060', '  \u200b  ']) {
    assert.equal(hasDistinctChoiceTexts([option('A', value), option('B', '6')]), false);
  }
});

test('meaningfully different Polish, non-Latin and emoji choices remain distinct', () => {
  assert.equal(hasDistinctChoiceTexts([
    option('A', 'pięć'), option('B', 'sześć'), option('C', '五')
  ]), true);
  assert.equal(hasDistinctChoiceTexts([option('A', '👩‍🏫'), option('B', '👨‍🏫')]), true);
});


test('unrendered controls and bidi overrides cannot hide in otherwise distinct choices', () => {
  const controls = [
    '\u0000', '\u0007', '\u001f', '\u007f', '\u0085', '\u009f',
    '\u061c', '\u200e', '\u200f', '\u202e', '\u2066', '\u2069'
  ];
  for (const control of controls) {
    assert.equal(hasDistinctChoiceTexts([
      option('A', `5${control}`), option('B', '6')
    ]), false, `control U+${control.codePointAt(0).toString(16)}`);
    assert.equal(hasDistinctChoiceTexts([
      option('A', control), option('B', '6')
    ]), false, `isolated control U+${control.codePointAt(0).toString(16)}`);
  }
});

test('legitimate formatting and emoji sequences remain usable', () => {
  assert.equal(hasDistinctChoiceTexts([
    option('A', 'first\nsecond'), option('B', 'first\tthird')
  ]), true);
  assert.equal(hasDistinctChoiceTexts([
    option('A', '👩‍🏫'), option('B', '👨‍🏫')
  ]), true);
  assert.equal(hasDistinctChoiceTexts([
    option('A', 'pięć'), option('B', 'sześć')
  ]), true);
});

test('generated prompt, title and instructions reject deceptive control characters', () => {
  const controls = ['\u0000', '\u0008', '\u001f', '\u007f', '\u0085', '\u009f',
    '\u061c', '\u200e', '\u200f', '\u202e', '\u2066', '\u2069'];
  for (const mark of controls) {
    assert.equal(hasSafeStudentVisibleText(`Oblicz 2${mark} + 3.`), false);
  }
  for (const invalid of [null, undefined, {}, '', '   ']) {
    assert.equal(hasSafeStudentVisibleText(invalid), false);
  }
});

test('generated multiline instructions, Polish text and emoji remain valid', () => {
  for (const valid of ['Dodaj 2 + 3.', 'Rozwiązanie:\n2 + 3 = 5',
    'Wybierz\todpowiedź', '👩‍🏫 uczący się', 'Liczby 五 i sześć']) {
    assert.equal(hasSafeStudentVisibleText(valid), true);
  }
});

test('new prompts and titles made of default-ignorable marks fail before model calls', () => {
  for (const invisible of ['\u200b', '\u2060', '\u00ad', '\u034f\u200b', '  \u200b  ', '\u200d']) {
    assert.equal(hasSafeStudentVisibleText(invisible), false,
      `invisible U+${invisible.codePointAt(0).toString(16)}`);
  }
  for (const valid of ['Zadanie nr 1', '👩‍🏫', '2 + 3 = ?', '\u200bOblicz sumę']) {
    assert.equal(hasSafeStudentVisibleText(valid), true);
  }
});

test('generated prompt signatures ignore invisible aliases without changing display text', () => {
  const original = 'Oblicz 2 + 3.';
  const aliased = 'Oblicz 2 +\u200b 3.';
  assert.notEqual(original, aliased, 'published prompt remains unchanged');
  assert.equal(studentVisibleTextSignature(aliased), studentVisibleTextSignature(original));
  assert.equal(hasSafeStudentVisibleText(aliased), true);
  assert.notEqual(studentVisibleTextSignature('Oblicz 2 - 3.'), studentVisibleTextSignature(original));
});

test('option and statement IDs reject canonical duplicates independently of visible text', () => {
  for (const alias of ['a', ' a ', 'Ａ', 'A\u200b']) {
    const values = [{id: 'A', text: '4'}, {id: alias, text: '5'}];
    assert.equal(hasDistinctChoiceTexts(values), true, alias);
    assert.equal(hasDistinctChoiceIds(values), false, alias);
  }
  for (const invalid of [null, {}, [null], [{}], [{id: ''}],
    [{id: ' '}, {id: 'B'}], [{id: 'A'}, {id: 'B\n'}]]) {
    assert.equal(hasDistinctChoiceIds(invalid), false);
  }
  assert.equal(hasDistinctChoiceIds([]), true);
  assert.equal(hasDistinctChoiceIds([{id: 'A'}, {id: 'B'}]), true);
  assert.equal(hasDistinctChoiceIds([{id: 'Ｓ1'}, {id: 'Ｓ2'}]), true);
});


test('math superscripts, subscripts and fractions are not visually duplicate expressions', () => {
  for (const [left, right] of [
    ['x²', 'x2'], ['m³', 'm3'], ['H₂O', 'H2O'], ['½', '1/2'],
    ['xⁿ', 'xn'], ['⁵', '5']
  ]) {
    assert.notEqual(studentVisibleTextSignature(left), studentVisibleTextSignature(right));
    assert.equal(hasDistinctChoiceTexts([option('A', left), option('B', right)]), true,
      `${left} must remain distinct from ${right}`);
  }
});

test('math notation keeps width, canonical Unicode and invisible-duplicate guards', () => {
  for (const [left, right] of [
    ['5', '５'], ['a', 'Ａ'], ['x²', 'ｘ²'], ['é', 'e\u0301'],
    ['5', '5\u200b'], ['pięć', 'PIĘĆ']
  ]) {
    assert.equal(hasDistinctChoiceTexts([option('A', left), option('B', right)]), false,
      `${left} must collide with ${right}`);
  }
  assert.equal(hasSafeStudentVisibleText('x²'), true);
  assert.equal(hasDistinctChoiceIds([option('A', 'x²'), option('Ａ', 'x2')]), false,
    'answer IDs remain under the stricter NFKC rule');
});
