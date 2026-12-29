// סיכום התחייבויות לתשלום ב־18:00 (שעון ישראל), נשלח כהתראה לטאבלט (FCM).
// משתמש באותה הקרנה לקריאה בלבד כמו חיבור חדר ההנהלה. הבטחה לתשלום אינה נספרת כתשלום. אין סודות כאן, ולא מדפיסים שמות או סכומים ללוג.
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { localParts } from './digest.mjs';

const SEND_FROM = 18, SEND_TO = 21;
const money = n => '₪' + Math.round(n).toLocaleString('he-IL');

/* proj: תוצאת projectCommitments. מחזיר { title, body } או null אם אין מה לדווח */
export function buildCommitmentsSummary(proj) {
  const lines = [];
  if (proj.collectedToday > 0) lines.push(`נגבה היום: ${money(proj.collectedToday)}`);
  const due = proj.dueToday || [];
  if (due.length) lines.push(`מועדם היום (${due.length}): ` + due.slice(0, 5).map(d => `${d.clientName || 'חייב'} ${money(d.openBalance)}`).join(' · ') + (due.length > 5 ? ' ועוד' : ''));
  const late = (proj.alerts || []);
  if (late.length) lines.push(`באיחור (${late.length}): ` + money(late.reduce((s, a) => s + a.openBalance, 0)) + ' · ' + late.slice(0, 3).map(a => `${a.clientName || 'חייב'} ${a.daysOverdue} ימים`).join(' · ') + (late.length > 3 ? ' ועוד' : ''));
  if (proj.openBalanceTotal > 0) lines.push(`יתרה פתוחה כוללת: ${money(proj.openBalanceTotal)} · ${proj.counts.open} התחייבויות`);
  if (!lines.length) return null;
  return { title: 'סיכום גבייה', body: lines.join('\n') };
}

/* קורא חובות ולקוחות (קריאה בלבד) ובונה את הסיכום. הנתיב owners/{uid} הוא מסמך, לכן collection('owners').doc(uid) */
export async function loadSummary(db, uid, projectCommitments, now) {
  const base = db.collection('owners').doc(uid);
  const [debts, clients] = await Promise.all([
    base.collection('debts').select('name', 'clientId', 'amount', 'due', 'promiseAt', 'payments').get(),
    base.collection('clients').select('name', 'payments').get()]);
  const proj = projectCommitments(debts.docs.map(d => d.data()), clients.docs.map(d => ({ id: d.id, ...d.data() })), now);
  return buildCommitmentsSummary(proj);
}

async function main() {
  const { projectCommitments } = createRequire(import.meta.url)('../functions/boardroom-commitments.js');
  const { default: admin } = await import('firebase-admin');
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();
  const uid = process.env.OWNER_UID;
  const force = process.env.FORCE === '1';
  const { date, hour } = localParts();
  const metaRef = db.doc(`owners/${uid}/meta/commitments`);
  const meta = await metaRef.get();
  if (!force && process.env.DRY_RUN !== '1') {
    if (hour < SEND_FROM || hour >= SEND_TO) { console.log('לא בחלון השליחה, יוצא'); return; }
    if (meta.exists && meta.data().date === date) { console.log('כבר נשלח היום'); return; }
  }
  const msg = await loadSummary(db, uid, projectCommitments, new Date());
  if (process.env.DRY_RUN === '1') { console.log(msg ? 'בדיקה יבשה: יש סיכום לשליחה (' + msg.body.split('\n').length + ' שורות), לא נשלח' : 'בדיקה יבשה: אין מה לדווח'); return; }
  if (!msg) { console.log('אין מה לדווח'); await metaRef.set({ date, sent: 0 }); return; }
  const toks = await db.collection(`owners/${uid}/push`).get();
  if (toks.empty) { console.log('אין מכשירים רשומים'); return; }
  let sent = 0, dead = 0;
  for (const doc of toks.docs) {
    try {
      await admin.messaging().send({ token: doc.data().token, data: { title: msg.title, body: msg.body, tag: 'cip-commitments', url: './' }, webpush: { headers: { Urgency: 'normal', TTL: '43200' } } });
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
