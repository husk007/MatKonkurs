import test from 'node:test';
import assert from 'node:assert/strict';
import {printableHtml, batchPrintableHtml} from './print.js';

function session({startedAt = 1000, finishedAt = null, result = null} = {}) {
  return {
    startedAt, finishedAt, result,
    exam: {
      startPoints: 0, maxPoints: 1,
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
  return {startPoints: 0, earnedPoints: 1, totalPoints: 1, maxPoints: 1,
    percentage: 100, totalQuestions: 1,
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
    {...valid, skippedCount: 1},
    {...valid, startPoints: 1}, {...valid, earnedPoints: 0},
    {...valid, totalPoints: 0}, {...valid, percentage: 50},
    {...valid, correctCount: 0, wrongCount: 1},
    {...valid, details: [{...valid.details[0], correct: false}]},
    {...valid, details: [{...valid.details[0], skipped: true}]},
    {...valid, details: [{...valid.details[0], points: 9}]},
    {...valid, details: [{...valid.details[0], points: -1}]}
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
  for (const withSolutions of [false, true]) {
    const html = printableHtml(s, withSolutions);
    assert.doesNotMatch(html, /<img\b/i);
    assert.match(html, /Klasa &lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  }
  s.exam.questions[0].points = '</h2><script>alert(2)</script>';
  const html = printableHtml(s, false);
  assert.doesNotMatch(html, /<script\b/i);
  assert.match(html, /&lt;\/h2&gt;&lt;script&gt;alert\(2\)&lt;\/script&gt;/);
  assert.throws(() => printableHtml(s, true), /po zakończeniu testu/);
  const ordinary = printableHtml(session());
  assert.match(ordinary, /Klasa 3 \|/);
  assert.match(ordinary, /Zadanie 1 \(1 pkt\)/);
});

// A result from evaluateExam contains full accounting, including negative and
// fractional penalties. Those legitimate score models must keep working.
test('valid quarter and decisions scoring can still unlock a completed paper', () => {
  const q = session({finishedAt: 2000, result: null});
  q.exam.profile.scoring = 'quarter';
  q.exam.startPoints = 1;
  q.exam.maxPoints = 4;
  q.exam.questions[0].points = 3;
  q.result = {startPoints: 1, earnedPoints: -0.75, totalPoints: 0.25,
    maxPoints: 4, percentage: 6.25, totalQuestions: 1,
    correctCount: 0, skippedCount: 0, wrongCount: 1,
    details: [{id: 'q1', correct: false, skipped: false, points: -0.75}]};
  assert.match(printableHtml(q, true), /PRYWATNE ROZWIAZANIE/);

  const d = session({finishedAt: 2000, result: null});
  d.exam.profile.scoring = 'decisions';
  d.exam.startPoints = 4;
  d.exam.maxPoints = 8;
  d.exam.questions[0].points = 4;
  d.result = {startPoints: 4, earnedPoints: 2, totalPoints: 6,
    maxPoints: 8, percentage: 75, totalQuestions: 1,
    correctCount: 0, skippedCount: 0, wrongCount: 1,
    details: [{id: 'q1', correct: false, skipped: false, points: 2}]};
  assert.match(printableHtml(d, true), /PRYWATNE ROZWIAZANIE/);
});

test('duplicate question identifiers and corrupt exam maxPoints fail closed', () => {
  const s = session({finishedAt: 2000, result: completedResult()});
  s.exam.questions.push({...s.exam.questions[0]});
  s.exam.maxPoints = 2;
  s.result = {...s.result, maxPoints: 2, totalQuestions: 2,
    correctCount: 2, earnedPoints: 2, totalPoints: 2,
    details: [...s.result.details, {...s.result.details[0]}]};
  assert.throws(() => printableHtml(s, true), /po zakończeniu testu/);
  assert.doesNotThrow(() => printableHtml(s, false));
  s.exam.questions.pop();
  s.exam.maxPoints = 20;
  s.result.maxPoints = 20;
  assert.throws(() => printableHtml(s, true), /po zakończeniu testu/);
});

function completedDescriptiveSession() {
  const s = session({finishedAt: 2000});
  s.exam.questions[0] = {...s.exam.questions[0], type: 'open_reasoning', points: 2};
  s.exam.questions.push({
    id: 'q2', type: 'short_text', prompt: 'Ile to 2 + 3?', points: 1,
    correct: '5', explanation: 'DRUGIE PRYWATNE ROZWIAZANIE', options: [], visual: null
  });
  s.exam.maxPoints = 3;
  s.result = {startPoints: 0, earnedPoints: 1, totalPoints: 1, maxPoints: 3,
    percentage: 100 / 3, totalQuestions: 2, correctCount: 0, partialCount: 1,
    wrongCount: 1, skippedCount: 0,
    details: [
      {id: 'q1', correct: false, partial: true, skipped: false, points: 1},
      {id: 'q2', correct: false, partial: false, skipped: false, points: 0}
    ]};
  return s;
}

test('completed descriptive review with partial credit can export solutions', () => {
  const s = completedDescriptiveSession();
  const paper = printableHtml(s, false);
  assert.doesNotMatch(paper, /PRYWATNE ROZWIAZANIE/);
  assert.doesNotMatch(paper, /DRUGIE PRYWATNE ROZWIAZANIE/);
  assert.match(printableHtml(s, true), /PRYWATNE ROZWIAZANIE/);
  assert.match(printableHtml(s, true), /DRUGIE PRYWATNE ROZWIAZANIE/);
  s.finishedAt = null;
  assert.throws(() => printableHtml(s, true), /po zakończeniu testu/);
});

test('partial-credit export refuses inconsistent aggregates and forged detail flags', () => {
  const corruptions = [
    s => {delete s.result.partialCount; s.result.wrongCount = 2;},
    s => {s.result.partialCount = 0;},
    s => {s.result.partialCount = -1;},
    s => {s.result.partialCount = '1';},
    s => {delete s.result.details[0].partial;},
    s => {s.result.details[0].partial = 'true';},
    s => {s.result.details[0].correct = true;},
    s => {s.result.details[0].skipped = true;},
    s => {
      s.result.details[0].points = 0;
      s.result.earnedPoints = s.result.totalPoints = s.result.percentage = 0;
    },
    s => {
      s.result.details[0].points = 2;
      s.result.earnedPoints = s.result.totalPoints = 2;
      s.result.percentage = 200 / 3;
    }
  ];
  for (const change of corruptions) {
    const s = completedDescriptiveSession();
    change(s);
    assert.throws(() => printableHtml(s, true), /po zakończeniu testu/);
  }
});

test('completed descriptive review without partial credit remains exportable', () => {
  const s = completedDescriptiveSession();
  s.result.details = [
    {id: 'q1', correct: true, partial: false, skipped: false, points: 2},
    {id: 'q2', correct: false, partial: false, skipped: true, points: 0}
  ];
  Object.assign(s.result, {earnedPoints: 2, totalPoints: 2, percentage: 200 / 3,
    correctCount: 1, partialCount: 0, wrongCount: 0, skippedCount: 1});
  assert.match(printableHtml(s, true), /PRYWATNE ROZWIAZANIE/);
  delete s.result.partialCount;
  // Legacy deterministic results without partialCount keep the old tally.
  assert.match(printableHtml(s, true), /PRYWATNE ROZWIAZANIE/);
});

function exam(n) {
  return {
    profile: {contestId: 'alfik', grade: 3, category: 'test', stage: '1', notice: 'Trening', profileVersion: 'v1'},
    questions: [{id: `q${n}`, type: 'numeric', prompt: `Arkusz ${n}?`, points: 1,
      correct: '4', explanation: 'PRYWATNE ROZWIAZANIE', options: [], visual: null}]
  };
}

test('batchPrintableHtml renders every paper, each on its own page, without needing a completed attempt', () => {
  const html = batchPrintableHtml([exam(1), exam(2), exam(3)]);
  assert.match(html, /Arkusz 1\?/); assert.match(html, /Arkusz 2\?/); assert.match(html, /Arkusz 3\?/);
  assert.equal((html.match(/class="sheet"/g) || []).length, 3);
  assert.doesNotMatch(html, /PRYWATNE ROZWIAZANIE/);
});

test('batchPrintableHtml with solutions reveals the answer key for every paper', () => {
  const html = batchPrintableHtml([exam(1), exam(2)], true);
  assert.equal((html.match(/PRYWATNE ROZWIAZANIE/g) || []).length, 2);
});

test('batchPrintableHtml refuses an empty batch', () => {
  assert.throws(() => batchPrintableHtml([]));
});
