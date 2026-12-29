import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildCommitmentsSummary, loadSummary } from './commitments.mjs';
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

/* מדמה את Firestore האמיתי: collection() על נתיב של מסמך (מספר זוגי של חלקים) זורק שגיאה */
function strictDb(data) {
  const mk = path => ({
    collection(name) { const full = path ? path + '/' + name : name; if (full.split('/').length % 2 === 0) throw new Error('Value for argument "collectionPath" must point to a collection: ' + full); return col(full); },
    doc(id) { const full = path + '/' + id; if (full.split('/').length % 2 === 1) throw new Error('bad doc path'); return mk(full); } });
  const col = full => ({ doc: id => mk(full + '/' + id), select() { return this; }, get: async () => ({ docs: (data[full] || []).map((x, i) => ({ id: 'i' + i, data: () => x })) }) });
  return { collection: n => { if (n.split('/').length % 2 === 0) throw new Error('collectionPath must point to a collection: ' + n); return col(n); } };
}
test('loadSummary קורא דרך owners/{uid} בלי לשבור את נתיב Firestore', async () => {
  const db = strictDb({ 'owners/U/debts': debts, 'owners/U/clients': [{ name: 'א', payments: [] }] });
  const msg = await loadSummary(db, 'U', projectCommitments, now);
  assert.ok(msg && msg.title === 'סיכום גבייה');
});
test('הנתיב הישן owners/uid כאוסף היה נכשל', () => {
  assert.throws(() => strictDb({}).collection('owners/U'), /collection/);
});
