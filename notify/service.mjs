// התראה מיידית על קריאת שירות חדשה מדף הלקוח (נבדק כל כמה דקות מ־GitHub Actions).
// אין סודות בקוד. לא מדפיסים תוכן קריאות ללוג, כי הלוג של ריפו ציבורי.
async function main() {
  const { default: admin } = await import('firebase-admin');
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();
  const uid = process.env.OWNER_UID;
  const snap = await db.collection('clientReqs').where('status', '==', 'new').get();
  const fresh = snap.docs.filter(d => !d.data().notified);
  if (!fresh.length) { console.log('אין קריאות חדשות'); return; }
  const toks = await db.collection(`owners/${uid}/push`).get();
  if (toks.empty) { console.log('אין מכשירים רשומים'); return; }
  const one = fresh[0].data();
  let who = one.name || '';
  try { const pc = await db.doc(`publicClients/${one.token}`).get(); if (pc.exists && pc.data().clientName) who = pc.data().clientName; } catch (e) {}
  const title = fresh.length === 1 ? 'קריאת שירות חדשה' : `${fresh.length} קריאות שירות חדשות`;
  const body = (fresh.length === 1 ? [who, String(one.desc || '').slice(0, 90)].filter(Boolean).join(': ') : 'יש קריאות שממתינות לטיפול').slice(0, 140);
  let sent = 0;
  for (const doc of toks.docs) {
    try {
      await admin.messaging().send({ token: doc.data().token, data: { title, body, tag: 'cip-service', url: './' }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } });
      sent++;
    } catch (e) {
      const c = String(e && e.code || '');
      if (c.includes('registration-token-not-registered') || c.includes('invalid-argument') || c.includes('invalid-registration-token')) await doc.ref.delete();
      else console.log('שגיאת שליחה:', c);
    }
  }
  if (sent) for (const d of fresh) await d.ref.update({ notified: true });
  console.log(`נשלח ל־${sent} מכשירים, ${fresh.length} קריאות`);
}
main().catch(e => { console.error('נכשל:', String(e && e.message || e).slice(0, 200)); process.exit(1); });
