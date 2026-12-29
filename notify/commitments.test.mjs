import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildCommitmentsSummary } from './commitments.mjs';
const { projectCommitments } = createRequire(import.meta.url)('../functions/boardroom-commitments.js');
const now = new Date('2026-12-30T16:30:00Z');
const debts = [
  { name: 'א', clientId: 'c1', amount: 450, payments: [{ amount: 450, at: '2026-12-30T09:00:00Z' }] },
  { name: 'ב', clientId: 'c2', amount: 500, promiseAt: '2026-12-30' },
  { name: 'ג', clientId: 'c3', amount: 200, promiseAt: '2026-12-25' }];
test('summary includes collected today, due today, late and open balance', () => {
  const m = buildCommitmentsSummary(projectCommitments(debts, [], now));
  assert.equal(m.title, 'סיכום גבייה');
  assert.match(m.body, /נגבה היום/); assert.match(m.body, /מועדם היום \(1\)/); assert.match(m.body, /באיחור \(1\)/); assert.match(m.body, /יתרה פתוחה/);
});
test('a promise is never shown as collected', () => {
  const m = buildCommitmentsSummary(projectCommitments([{ name: 'ד', clientId: 'c4', amount: 300, promiseAt: '2026-12-30' }], [], now));
  assert.ok(!/נגבה היום/.test(m.body));
});
test('nothing to report returns null', () => {
  assert.equal(buildCommitmentsSummary(projectCommitments([], [], now)), null);
});
