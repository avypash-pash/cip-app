// תזכורת סוף יום (20:00 בישראל): "לאן הגעת היום?". נשלחת פעם אחת ביום, כהתראה לטאבלט (FCM).
// אין כאן סודות: המפתח מגיע ממשתנה סביבה. לא מדפיסים תוכן ללוג.
import { localParts } from './digest.mjs';

const SEND_HOUR = 20;

async function main() {
  const { default: admin } = await import('firebase-admin');
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();
  const uid = process.env.OWNER_UID;
  const force = process.env.FORCE === '1';
  const { date, hour } = localParts();
  const metaRef = db.doc(`owners/${uid}/meta/evening`);
  const meta = await metaRef.get();
  if (!force) {
    if (hour !== SEND_HOUR) { console.log('לא בשעה הנכונה, יוצא'); return; }
    if (meta.exists && meta.data().date === date) { console.log('כבר נשלח היום'); return; }
  }
  const toks = await db.collection(`owners/${uid}/push`).get();
  if (toks.empty) { console.log('אין מכשירים רשומים'); return; }
  let sent = 0, dead = 0;
  for (const doc of toks.docs) {
    try {
      await admin.messaging().send({ token: doc.data().token, data: { title: 'סיכום יום', body: 'לאן הגעת היום, ומה מצב התשלום?', tag: 'cip-evening', url: './' }, webpush: { headers: { Urgency: 'high', TTL: '14400' } } });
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

main().catch(e => { console.error('נכשל:', String(e && e.message || e).slice(0, 200)); process.exit(1); });
