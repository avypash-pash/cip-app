// סיכום שבועי ביום שישי (כ־13:00 בישראל), נשלח כהתראה לטאבלט (FCM).
// אין כאן סודות: המפתח מגיע ממשתנה סביבה. לא מדפיסים שמות או סכומים ללוג, כי הלוג של ריפו ציבורי.
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { localParts } from './digest.mjs';

const TZ = 'Asia/Jerusalem', DAY = 864e5, SEND_FROM = 12, SEND_TO = 16;
const dayKey = t => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(t));
const money = n => '₪' + Math.round(n).toLocaleString('he-IL');

/* תקלות חוזרות: משתמש באותו מודול קריאה בלבד של האפליקציה, לכל לקוח בנפרד. אם הוא לא זמין, מדלג */
function recurringClients(tasks) {
  try {
    const { rfCollect } = createRequire(import.meta.url)('../source/src/recurring-faults.js');
    const ids = [...new Set(tasks.filter(t => t && typeof t.clientId === 'string').map(t => t.clientId))];
    return ids.filter(id => rfCollect(tasks, id).groups.length > 0).length;
  } catch (e) { return 0; }
}

/* data: { visits, clients, tasks, quotes, debts }. now: מילישניות. מחזיר { title, body } או null אם אין מה לדווח */
export function buildWeekly(data, now = Date.now()) {
  const from = now - 7 * DAY, visits = (data.visits || []).filter(v => v && typeof v.startAt === 'number' && v.startAt >= from && v.startAt <= now);
  const closed = visits.filter(v => typeof v.endAt === 'number');
  const mins = Math.round(closed.reduce((n, v) => n + Math.max(0, v.endAt - v.startAt), 0) / 60000);
  const lines = [];
  if (visits.length) lines.push(`ביקורים השבוע: ${visits.length}` + (mins > 0 ? ` · ${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')} שעות` : ''));
  const waiting = ['unpaid', 'inv', 'quote'];
  let owed = 0, owedN = 0;
  const wv = (data.visits || []).filter(v => v && waiting.includes(v.st) && typeof v.endAt === 'number');
  wv.forEach(v => { owedN++; owed += Number(v.amt) || 0; });
  (data.clients || []).forEach(c => (c && Array.isArray(c.visits) ? c.visits : []).forEach(v => { if (v && waiting.includes(v.st)) { owedN++; owed += Number(v.amt) || 0; } }));
  if (owedN) lines.push(`ממתינים לתשלום, חשבונית או הצעה: ${owedN}` + (owed > 0 ? ` · ${money(owed)}` : ''));
  const debts = (data.debts || []).filter(d => d && Math.max(0, (Number(d.amount) || 0) - (d.payments || []).reduce((t, p) => t + (Number(p && p.amount) || 0), 0)) > 0);
  if (debts.length) lines.push(`חובות פתוחים: ${debts.length}`);
  const today = dayKey(now);
  const late = (data.tasks || []).filter(t => t && !t.done && typeof t.due === 'string' && t.due.length >= 10 && t.due.slice(0, 10) < today).length;
  if (late) lines.push(`משימות באיחור: ${late}`);
  const quiet = (data.quotes || []).filter(q => q && q.status !== 'approved' && q.status !== 'rejected' && typeof q.sentAt === 'number' && now - q.sentAt >= 3 * DAY).length;
  if (quiet) lines.push(`הצעות ללא מענה (3 ימים ומעלה): ${quiet}`);
  const rec = recurringClients(data.tasks || []);
  if (rec) lines.push(`לקוחות עם חשד לתקלות חוזרות: ${rec}`);
  if (!lines.length) return null;
  return { title: 'סיכום שבועי', body: lines.join('\n') };
}

async function main() {
  const { default: admin } = await import('firebase-admin');
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();
  const uid = process.env.OWNER_UID;
  const force = process.env.FORCE === '1';
  const { date, hour } = localParts();
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(new Date());
  const metaRef = db.doc(`owners/${uid}/meta/weekly`);
  const meta = await metaRef.get();
  if (!force) {
    if (weekday !== 'Fri' || hour < SEND_FROM || hour >= SEND_TO) { console.log('לא בחלון השליחה, יוצא'); return; }
    if (meta.exists && meta.data().date === date) { console.log('כבר נשלח היום'); return; }
  }
  const col = n => db.collection(`owners/${uid}/${n}`).get().then(s => s.docs.map(d => d.data()));
  const [settings, clients, tasks, quotes, debts] = await Promise.all(['settings', 'clients', 'tasks', 'quotes', 'debts'].map(col));
  const visits = settings.filter(x => x && x.kind === 'cip-field-visit-v1');
  const msg = buildWeekly({ visits, clients, tasks, quotes, debts });
  if (!msg) { console.log('אין מה לדווח'); await metaRef.set({ date, sent: 0 }); return; }
  const toks = await db.collection(`owners/${uid}/push`).get();
  if (toks.empty) { console.log('אין מכשירים רשומים'); return; }
  let sent = 0, dead = 0;
  for (const doc of toks.docs) {
    try {
      await admin.messaging().send({ token: doc.data().token, data: { title: msg.title, body: msg.body, tag: 'cip-weekly', url: './' }, webpush: { headers: { Urgency: 'normal', TTL: '86400' } } });
      sent++;
    } catch (e) {
      const c = String(e && e.code || '');
      if (c.includes('registration-token-not-registered') || c.includes('invalid-argument') || c.includes('invalid-registration-token')) { await doc.ref.delete(); dead++; }
      else console.log('שגיאת שליחה:', c);
    }
  }
  await metaRef.set({ date, sent });
  console.log(`נשלח ל־${sent} מכשירים, הוסרו ${dead}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error('נכשל:', String(e && e.message || e).slice(0, 200)); process.exit(1); });
