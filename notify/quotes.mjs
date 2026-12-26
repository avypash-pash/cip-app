// התראה מיידית כשלקוח אישר, דחה או צפה בהצעת מחיר (נבדק כל כמה דקות מ־GitHub Actions).
// אין סודות בקוד. לא מדפיסים שמות או תוכן ללוג, כי הלוג של ריפו ציבורי.
async function main() {
  const { default: admin } = await import('firebase-admin');
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();
  const uid = process.env.OWNER_UID;
  const metaRef = db.doc(`owners/${uid}/meta/quoteAlerts`);
  const metaSnap = await metaRef.get();
  const first = !metaSnap.exists;
  const seen = (metaSnap.exists && metaSnap.data().seen) || {};
  const snap = await db.collection('publicQuotes').where('owner', '==', uid).get();
  const rank = { v: 1, a: 2, d: 2 };
  const fresh = [];
  for (const d of snap.docs) {
    const q = d.data();
    const st = q.status === 'approved' ? 'a' : q.status === 'declined' ? 'd' : (q.viewedAt ? 'v' : '');
    if (!st) continue;
    const prev = seen[d.id];
    if (prev && rank[prev] >= rank[st]) continue;
    fresh.push({ token: d.id, st, name: String(q.clientName || '').slice(0, 60) });
  }
  if (first) {
    for (const f of fresh) seen[f.token] = f.st;
    await metaRef.set({ seen });
    console.log('בסיס ראשוני נרשם, בלי התראות');
    return;
  }
  if (!fresh.length) { console.log('אין שינויים בהצעות'); return; }
  const toks = await db.collection(`owners/${uid}/push`).get();
  if (toks.empty) { console.log('אין מכשירים רשומים'); return; }
  const text = { a: 'הלקוח אישר הצעה', d: 'הלקוח דחה הצעה', v: 'הלקוח צפה בהצעה' };
  const important = fresh.filter(f => f.st !== 'v');
  const list = fresh.length > 4 ? [{ st: important.length ? important[0].st : 'v', name: '', many: fresh.length }] : fresh;
  let sent = 0;
  for (const f of list) {
    const title = f.many ? `${f.many} עדכונים בהצעות` : text[f.st];
    const body = f.many ? 'יש הצעות שאושרו, נדחו או נצפו' : (f.name || 'הצעת מחיר');
    for (const doc of toks.docs) {
      try {
        await admin.messaging().send({ token: doc.data().token, data: { title, body, tag: 'cip-quote-' + (f.token || 'x'), url: './' }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } });
        sent++;
      } catch (e) {
        const c = String(e && e.code || '');
        if (c.includes('registration-token-not-registered') || c.includes('invalid-argument') || c.includes('invalid-registration-token')) await doc.ref.delete();
        else console.log('שגיאת שליחה:', c);
      }
    }
  }
  if (sent) { for (const f of fresh) seen[f.token] = f.st; await metaRef.set({ seen }); }
  console.log(`נשלח ${sent}, ${fresh.length} עדכונים`);
}
main().catch(e => { console.error('נכשל:', String(e && e.message || e).slice(0, 200)); process.exit(1); });
