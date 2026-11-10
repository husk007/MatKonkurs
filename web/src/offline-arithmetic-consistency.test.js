import test from 'node:test';
import assert from 'node:assert/strict';
import {contests, createExam} from './questions.js';

// Audit 2026-11-10: olimpus:capacity-jars divided by the wrong variable
// ("8:4=4 l."), so the key was wrong whenever a != b. Every simple equation
// "a op b = c" written in an offline explanation must be arithmetically true.
import {contradictions} from './offline-arith-check.js';

test('every simple equation in offline explanations is arithmetically true', () => {
  const failures = new Map();
  for (const c of contests) for (const grade of c.grades) for (const stage of (c.id === 'puchacz' ? ['1', '2', '3'] : ['1']))
    for (let seed = 1; seed <= 25; seed++) {
      let exam;
      try { exam = createExam({contestId: c.id, grade, stage, mode: 'full', seed}); } catch { continue; }
      for (const q of exam.questions) {
        const bad = contradictions(q.explanation);
        if (bad.length && !failures.has(q.template)) failures.set(q.template, bad[0]);
      }
    }
  assert.deepEqual(Object.fromEntries(failures), {});
});

test('olimpus capacity-jars divides the total by the number of containers', () => {
  let seen = 0;
  for (const grade of [4, 5, 6, 7, 8]) for (let seed = 1; seed <= 60; seed++) {
    const exam = createExam({contestId: 'olimpus', grade, mode: 'full', seed});
    for (const q of exam.questions.filter(x => x.template === 'olimpus:capacity-jars')) {
      const [, total, jars] = q.prompt.match(/Mamy (\d+) litr\S* soku i (\d+) (?:pojemnik|jednakowe|jednakowych)/).map(Number);
      const [, shown] = q.explanation.match(/=(\d+) l\./).map(Number);
      assert.equal(shown, total / jars, q.prompt);
      seen++;
    }
  }
  assert.ok(seen > 0, 'template must be exercised');
  assert.equal(contradictions('8:4=4 l.').length, 1, 'the checker detects the reported defect');
});
