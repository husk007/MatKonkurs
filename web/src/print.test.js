import test from 'node:test';
import assert from 'node:assert/strict';
import {printableHtml} from './print.js';

function session({startedAt = 1000, finishedAt = null, result = null} = {}) {
  return {
    startedAt, finishedAt, result,
    exam: {
      maxPoints: 1,
      profile: {contestId: 'alfik', grade: 3, category: 'test', stage: '1',
        notice: 'Trening', profileVersion: 'v1'},
      questions: [{
        id: 'q1', type: 'numeric', prompt: 'Ile to 2 + 2?', points: 1,
        correct: '4', explanation: 'PRYWATNE ROZWIAZANIE', options: [], visual: null
      }]
    }
  };
}

function completedResult() {
  return {totalPoints: 1, maxPoints: 1, totalQuestions: 1,
    correctCount: 1, skippedCount: 0, wrongCount: 0,
    details: [{id: 'q1', correct: true, skipped: false, points: 1}]};
}

test('active session can print a paper without exposing answers', () => {
  const s = session();
  const html = printableHtml(s);
  assert.match(html, /Ile to 2 \+ 2\?/);
  assert.doesNotMatch(html, /PRYWATNE ROZWIAZANIE/);
  assert.doesNotMatch(html, /Poprawna odpowiedź: 4/);
  assert.throws(() => printableHtml(s, true), /po zakończeniu testu/);
});

test('missing, malformed or inconsistent completion metadata cannot unlock solutions', () => {
  const invalid = [
    {finishedAt: undefined, result: {}},
    {finishedAt: NaN, result: {}},
    {finishedAt: '2000', result: {}},
    {finishedAt: 999, result: {}},
    {finishedAt: 2000, result: null},
    {finishedAt: 2000, result: []},
    {startedAt: NaN, finishedAt: 2000, result: {}},
    {startedAt: 0, finishedAt: 2000, result: {}}
  ];
  for (const values of invalid) {
    assert.throws(() => printableHtml(session(values), true),
      /po zakończeniu testu/, JSON.stringify(values));
  }
});

test('missing or mismatched scoring details cannot unlock solution export', () => {
  const valid = completedResult();
  const malformed = [
    {}, {totalPoints: 1}, {...valid, totalQuestions: 2},
    {...valid, maxPoints: 2}, {...valid, details: []},
    {...valid, details: [{...valid.details[0], id: 'different'}]},
    {...valid, details: [{...valid.details[0], points: NaN}]},
    {...valid, skippedCount: 1}
  ];
  for (const result of malformed) {
    const s = session({finishedAt: 2000, result});
    assert.doesNotThrow(() => printableHtml(s, false));
    assert.throws(() => printableHtml(s, true), /po zakończeniu testu/);
  }
});

test('completed session can export solutions without changing regular print', () => {
  const s = session({finishedAt: 2000, result: completedResult()});
  const withoutAnswers = printableHtml(s);
  const withAnswers = printableHtml(s, true);
  assert.doesNotMatch(withoutAnswers, /PRYWATNE ROZWIAZANIE/);
  assert.match(withAnswers, /PRYWATNE ROZWIAZANIE/);
  assert.match(withAnswers, /Poprawna odpowiedź: 4/);
});

test('print/PDF metadata cannot inject active HTML from grade or points', () => {
  const s = session({finishedAt: 2000, result: completedResult()});
  s.exam.profile.grade = '<img src=x onerror="alert(1)">';
  s.exam.questions[0].points = '</h2><script>alert(2)</script>';
  for (const withSolutions of [false, true]) {
    const html = printableHtml(s, withSolutions);
    assert.doesNotMatch(html, /<img\b|<script\b/i);
    assert.match(html, /Klasa &lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
    assert.match(html, /&lt;\/h2&gt;&lt;script&gt;alert\(2\)&lt;\/script&gt;/);
  }
  const ordinary = printableHtml(session());
  assert.match(ordinary, /Klasa 3 \|/);
  assert.match(ordinary, /Zadanie 1 \(1 pkt\)/);
});
