import test from 'node:test';
import assert from 'node:assert/strict';
import {publicVisibleTextSignature, hasDistinctPublicChoices, hasSafePublicText} from './public-visible-text-guard.mjs';
const choices = (left, right) => [{id:'A',text:left},{id:'B',text:right}];
test('math superscripts, subscripts and fractions stay distinct', () => {
  for (const [a,b] of [['x²','x2'], ['m³','m3'], ['H₂O','H2O'], ['½','1/2'], ['xⁿ','xn'], ['⁵','5']]) {
    assert.notEqual(publicVisibleTextSignature(a), publicVisibleTextSignature(b), a+' / '+b);
    assert.equal(hasDistinctPublicChoices(choices(a,b)), true);
  }
});
test('presentation aliases remain duplicates', () => {
  for (const [a,b] of [['5','５'],['x²','ｘ²'],['é','e\u0301'],['5','5\u200b'],['pięć','PIĘĆ']]) {
    assert.equal(hasDistinctPublicChoices(choices(a,b)), false, a+' / '+b);
  }
});
test('unsafe controls and spoofed IDs remain rejected', () => {
  assert.equal(hasDistinctPublicChoices([{id:'A',text:'x²'},{id:'Ａ',text:'x2'}]), false);
  assert.equal(hasDistinctPublicChoices(choices('x\u202e','x2')), false);
  assert.equal(hasSafePublicText('\u200b'), false);
  assert.equal(hasSafePublicText('Oblicz 2+3'), true);
});
