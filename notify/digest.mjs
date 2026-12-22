// סיכום משימות יומי בשמונה בבוקר, נשלח כהתראה לטאבלט (FCM).
// רץ מתוך GitHub Actions. אין כאן סודות: המפתח מגיע ממשתנה סביבה.
// לא מדפיסים שמות משימות ללוג, כי הלוג של ריפו ציבורי גלוי לכולם.
import { pathToFileURL } from 'node:url';

const TZ = 'Asia/Jerusalem';
const MAX_LINES = 5;

export function localParts(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

// משימות פתוחות להיום (לפי שדה המועד), ומספר המשימות שבאיחור.
export function buildDigest(tasks, today) {
  const open = tasks.filter(t => t && !t.done && typeof t.due === 'string' && t.due.length >= 10);
  const now = open.filter(t => t.due.slice(0, 10) === today).sort((a, b) => a.due.localeCompare(b.due));
  const late = open.filter(t => t.due.slice(0, 10) < today).length;
  if (!now.length && !late) return null;
  const line = t => {
    const tm = t.due.length >= 16 ? t.due.slice(11, 16) + ' ' : '';
    const who = t.clientName ? ' · ' + t.clientName : '';
    return (tm + String(t.title || 'משימה') + who).slice(0, 90);
  };
  const lines = now.slice(0, MAX_LINES).map(line);
  if (now.length > MAX_LINES) lines.push(`ועוד ${now.length - MAX_LINES}`);
  if (late) lines.push(`באיחור: ${late}`);
  return { title: now.length ? `משימות להיום (${now.length})` : (late === 1 ? "יש משימה אחת באיחור" : `יש ${late} משימות באיחור`), body: lines.join('\n') };
}

async function main() {
  const { default: admin } = await import('firebase-admin');
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();
  const uid = process.env.OWNER_UID;
  const force = process.env.FORCE === '1';
  const { date, hour } = localParts();
  const metaRef = db.doc(`owners/${uid}/meta/digest`);
  const meta = await metaRef.get();
  if (!force) {
    if (hour < 8 || hour >= 12) { console.log('לא בחלון השעות, יוצא'); return; }
    if (meta.exists && meta.data().date === date) { console.log('כבר נשלח היום'); return; }
  }
  const tasks = (await db.collection(`owners/${uid}/tasks`).get()).docs.map(d => d.data());
  const digest = buildDigest(tasks, date);
  if (!digest) { console.log('אין משימות להיום'); await metaRef.set({ date, sent: 0 }); return; }
  const toks = await db.collection(`owners/${uid}/push`).get();
  if (toks.empty) { console.log('אין מכשירים רשומים'); return; }
  let sent = 0, dead = 0;
  for (const doc of toks.docs) {
    try {
      await admin.messaging().send({ token: doc.data().token, data: { title: digest.title, body: digest.body, tag: 'cip-daily', url: './' }, webpush: { headers: { Urgency: 'high', TTL: '43200' } } });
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
