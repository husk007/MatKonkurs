import test from 'node:test';
import assert from 'node:assert/strict';
import { readHistoryWithFallback } from './cloud-utils.js';

const missingIndex = Object.assign(
  new Error('The query requires an index. create_composite'),
  { code: 'failed-precondition' }
);

test('a signed-out account must not start an indexed history request', async () => {
  let calls = 0;
  await assert.rejects(readHistoryWithFallback({
    stillCurrent: () => false,
    indexed: async () => { calls++; return []; },
    page: async () => { throw Error('Fallback must not run.'); }
  }), { code: 'session/changed' });
  assert.equal(calls, 0);
});

test('an indexed response arriving after logout must not expose old history', async () => {
  let resolveQuery;
  const pendingQuery = new Promise(resolve => { resolveQuery = resolve; });
  let active = true;
  const operation = readHistoryWithFallback({
    stillCurrent: () => active,
    indexed: () => pendingQuery,
    page: async () => { throw Error('Fallback must not run.'); }
  });
  active = false;
  resolveQuery([{ attemptId: 'old-account-attempt' }]);
  await assert.rejects(operation, { code: 'session/changed' });
});

test('an index error arriving after logout must not switch history read mode', async () => {
  let rejectQuery;
  const pendingQuery = new Promise((_, reject) => { rejectQuery = reject; });
  let active = true, fallbackNotices = 0, pages = 0;
  const operation = readHistoryWithFallback({
    stillCurrent: () => active,
    indexed: () => pendingQuery,
    onFallback: () => { fallbackNotices++; },
    page: async () => { pages++; return { rows: [], hasMore: false }; }
  });
  active = false;
  rejectQuery(missingIndex);
  await assert.rejects(operation, { code: 'session/changed' });
  assert.equal(fallbackNotices, 0);
  assert.equal(pages, 0);
});

test('a session change during fallback notification prevents subsequent reads', async () => {
  let active = true, pages = 0;
  await assert.rejects(readHistoryWithFallback({
    stillCurrent: () => active,
    indexed: async () => { throw missingIndex; },
    onFallback: () => { active = false; },
    page: async () => { pages++; return { rows: [], hasMore: false }; }
  }), { code: 'session/changed' });
  assert.equal(pages, 0);
});

test('stable accounts still receive indexed or owner-only paginated history', async () => {
  const direct = [{ attemptId: 'direct' }];
  const indexed = await readHistoryWithFallback({
    indexed: async () => direct,
    page: async () => { throw Error('Unexpected pagination.'); }
  });
  assert.equal(indexed, direct);

  let notices = 0;
  const paged = await readHistoryWithFallback({
    indexed: async () => { throw missingIndex; },
    onFallback: () => { notices++; },
    page: async () => ({ rows: [{ completedAt: '2026-10-29T00:00:00Z' }], hasMore: false })
  });
  assert.equal(notices, 1);
  assert.deepEqual(paged, [{ completedAt: '2026-10-29T00:00:00Z' }]);
});
