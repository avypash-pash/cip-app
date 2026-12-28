import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWeekly } from './weekly.mjs';
const now = Date.UTC(2026, 11, 25, 10, 0), H = 36e5, D = 864e5;
test('weekly summary counts only this week, no names, hides empty lines', () => {
  const data = {
    visits: [{ startAt: now - 2 * D, endAt: now - 2 * D + 90 * 60000, st: 'unpaid', amt: 300 }, { startAt: now - 20 * D, endAt: now - 20 * D + H, st: 'paid' }],
    clients: [{ id: 'c1', name: 'סודי', visits: [{ st: 'inv', amt: 200 }] }],
    tasks: [{ id: 'a', clientId: 'c1', title: 'קריאת שירות: אין תמונה', createdAt: now - 5 * D }, { id: 'b', clientId: 'c1', title: 'תקלה: אין תמונה', createdAt: now - 3 * D }, { id: 'c', done: false, due: '2026-12-20', title: 'x' }],
    quotes: [{ status: 'sent', sentAt: now - 4 * D }, { status: 'approved', sentAt: now - 9 * D }, { status: 'sent', sentAt: now - 1 * D }],
    debts: [{ amount: 500, payments: [{ amount: 200 }] }, { amount: 100, payments: [{ amount: 100 }] }]
  };
  const m = buildWeekly(data, now);
  assert.equal(m.title, 'סיכום שבועי');
  assert.match(m.body, /ביקורים השבוע: 1 · 1:30 שעות/);
  assert.match(m.body, /ממתינים לתשלום, חשבונית או הצעה: 2/);
  assert.match(m.body, /חובות פתוחים: 1/);
  assert.match(m.body, /משימות באיחור: 1/);
  assert.match(m.body, /הצעות ללא מענה \(3 ימים ומעלה\): 1/);
  assert.match(m.body, /חשד לתקלות חוזרות: 1/);
  assert.doesNotMatch(JSON.stringify(m), /סודי/);
});
test('empty week returns null', () => { assert.equal(buildWeekly({ visits: [], clients: [], tasks: [], quotes: [], debts: [] }, now), null); });
