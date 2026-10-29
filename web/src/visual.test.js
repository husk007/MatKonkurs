import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeVisual, renderVisual} from './visual.js';

test('clock must not silently coerce missing or boolean time to midnight', () => {
  for (const hours of [null, undefined, false, true, '', '  ', [], {}]) {
    assert.throws(() => normalizeVisual({type:'clock', hours, minutes:30}));
  }
  for (const minutes of [null, undefined, false, '', {}, []]) {
    assert.throws(() => normalizeVisual({type:'clock', hours:10, minutes}));
  }
});

test('bar chart values and explicit scale require actual finite numbers', () => {
  for (const value of [null, false, true, '', ' ', [], {}, '0x10', Infinity, NaN]) {
    assert.throws(() => normalizeVisual({type:'bar_chart', categories:['a'], values:[value]}));
  }
  for (const yMax of [null, 0, -1, false, '', 'not-a-number', {}, Infinity]) {
    assert.throws(() => normalizeVisual({type:'bar_chart', categories:['a'], values:[2], yMax}));
  }
});

test('number line refuses invalid coordinates rather than inventing a zero', () => {
  for (const value of [null, false, '', [], {}, '0x10']) {
    assert.throws(() => normalizeVisual({type:'number_line',
      min:0, max:10, step:1, points:{A:value}}));
  }
  assert.throws(() => normalizeVisual({type:'number_line',
    min:null, max:10, step:1, points:{A:2}}));
});

test('valid numeric coordinates, numeric JSON text, and optional chart scale remain supported', () => {
  assert.deepEqual(normalizeVisual({type:'clock', hours:' 2 ', minutes:'15'}),
    {type:'clock', title:'', hours:2, minutes:15});
  const line=normalizeVisual({type:'number_line', min:'-1.5', max:'1.5',
    step:'0.5', points:{A:'+0.5'}});
  assert.equal(line.points.A, 0.5);
  assert.equal(line.step, 0.5);
  assert.equal(normalizeVisual({type:'bar_chart', categories:['a','b'],
    values:[0,2]}).yMax, 2);
  assert.equal(normalizeVisual({type:'bar_chart', categories:['a'],
    values:[2], yMax:4}).yMax, 4);
});

test('HTML rendering still escapes user-visible diagram labels', () => {
  const html=renderVisual({type:'number_line', title:'<img src=x>',
    min:0, max:10, step:1, points:{'<script>':5}});
  assert.doesNotMatch(html, /<script\b|<img\b/i);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img src=x&gt;/);
});


test('malformed optional visual structures must not silently disappear', () => {
  const malformed = [
    {type:'grid', rows:2, cols:2, filledCells:{}},
    {type:'grid', rows:2, cols:2, filledCells:null},
    {type:'number_line', min:0, max:10, step:1, points:[]},
    {type:'number_line', min:0, max:10, step:1, points:'A=2'},
    {type:'polygon', shape:'square', labels:[]},
    {type:'polygon', shape:'square', labels:'top=4'},
    {type:'cube_net', faceLabels:{}},
    {type:'cube_net', faceLabels:null}
  ];
  for (const raw of malformed) {
    assert.throws(() => normalizeVisual(raw), JSON.stringify(raw));
    assert.throws(() => renderVisual(raw), JSON.stringify(raw));
  }
  for (const raw of [false, 0, '']) {
    assert.throws(() => renderVisual(raw));
  }
});

test('omitted optional visual structures still use empty defaults', () => {
  for (const raw of [
    {type:'grid', rows:2, cols:2},
    {type:'number_line', min:0, max:10, step:1},
    {type:'polygon', shape:'square'},
    {type:'cube_net'}
  ]) {
    assert.equal(normalizeVisual(raw).type, raw.type);
    assert.match(renderVisual(raw), /question-visual/);
  }
  assert.equal(renderVisual(null), '');
  assert.equal(renderVisual(undefined), '');
});

test('model diagram labels must not silently stringify malformed scalars or drop unknown metadata', () => {
  const malformed = [
    {type:'polygon', shape:'square', labels:{right:'4'}},
    {type:'polygon', shape:'square', labels:{top:null}},
    {type:'bar_chart', categories:[null], values:[2]},
    {type:'bar_chart', categories:['  '], values:[2]},
    {type:'table', headers:[{unexpected:true}], rows:[['2']]},
    {type:'table', headers:['Liczba'], rows:[[null]]},
    {type:'cube_net', faceLabels:[false]},
    JSON.parse('{"type":"number_line","min":0,"max":10,"step":1,"points":{"__proto__":2}}'),
    {type:'matchsticks', text:{hidden:'content'}}
  ];
  for (const raw of malformed) {
    assert.throws(() => normalizeVisual(raw), JSON.stringify(raw));
    assert.throws(() => renderVisual(raw), JSON.stringify(raw));
  }
});

test('valid labeled diagrams still render, including numeric table cells and blank cube faces', () => {
  const valid = [
    {type:'polygon', shape:'square', labels:{top:'4 cm', left:'?'}},
    {type:'bar_chart', categories:['A'], values:[2]},
    {type:'table', headers:['Liczba'], rows:[[1], ['2'], ['']]},
    {type:'cube_net', faceLabels:['', 'A', '2']},
    {type:'number_line', min:0, max:10, step:1, points:{A:2}},
    {type:'matchsticks', text:'● ●'}
  ];
  for (const raw of valid) {
    assert.equal(normalizeVisual(raw).type, raw.type);
    assert.match(renderVisual(raw), /question-visual/);
  }
});
