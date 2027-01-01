'use strict';
/* שרת מאובטח ל-C.I.P: המפתחות נשמרים רק ב-Secret Manager של גוגל ולא מגיעים לדפדפן.
   כל קריאה מאומתת: רק המשתמש של הבעלים (OWNER_UID) מורשה. */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const crypto = require('crypto');
if (!admin.apps.length) admin.initializeApp();

const OWNER_UID = 'yCNMVCO9LpUBhpIspd65M7vdCRd2';
const REGION = 'europe-west1';
const GEMINI_KEY = defineSecret('GEMINI_KEY');
const CLAUDE_KEY = defineSecret('CLAUDE_KEY');
const EZ_REAL_KEY = defineSecret('EZ_REAL_KEY');
const EZ_REAL_EMAIL = defineSecret('EZ_REAL_EMAIL');
const EZ_DEMO_KEY = defineSecret('EZ_DEMO_KEY');
const EZ_DEMO_EMAIL = defineSecret('EZ_DEMO_EMAIL');
const PORTAL_KEY = defineSecret('PORTAL_KEY');
const SECRETS = [PORTAL_KEY, GEMINI_KEY, CLAUDE_KEY, EZ_REAL_KEY, EZ_REAL_EMAIL, EZ_DEMO_KEY, EZ_DEMO_EMAIL];

/* אם לבעלים רשום אימות דו־שלבי, כל קריאה חייבת להגיע מכניסה שעברה אימות דו־שלבי. הבדיקה נשמרת בזיכרון דקה.
   אם בדיקת המצב עצמה נכשלת (תקלה זמנית), לא חוסמים כדי לא לנעול את הבעלים החוצה. איפוס האימות מהמערכת מבטל את הדרישה אוטומטית */
let mfaCache = { at: 0, need: false, known: false }, mfaHealth = 'unknown';
async function ownerNeedsMfa() {
  if (Date.now() - mfaCache.at < 60000) return mfaCache.need;
  try {
    const u = await admin.auth().getUser(OWNER_UID);
    mfaCache = { at: Date.now(), need: ((u.multiFactor && u.multiFactor.enrolledFactors) || []).length > 0, known: true };
    mfaHealth = 'ok';
  } catch (e) {
    console.error('mfa-state-check-failed'); mfaHealth = 'error';
    /* בכשל זמני משתמשים במצב האחרון שידוע בשרת הזה. רק אם לא ידוע בכלל (שרת שהרגע עלה) לא חוסמים, כדי לא לנעול את הבעלים */
    return mfaCache.known ? mfaCache.need : false;
  }
  return mfaCache.need;
}
async function guard(req) {
  if (!req.auth || req.auth.uid !== OWNER_UID) throw new HttpsError('permission-denied', 'אין הרשאה');
  if (await ownerNeedsMfa()) {
    const f = req.auth.token && req.auth.token.firebase;
    if (!f || !f.sign_in_second_factor) throw new HttpsError('permission-denied', 'נדרשת כניסה מחדש עם קוד אימות');
  }
}

/* הצפנת סיסמאות הלקוחות בפורטל לפני שמירה ב־Firestore: AES-256-GCM, המפתח ב־Secret Manager בלבד.
   ערכים ישנים שנשמרו בלי הצפנה נקראים כרגיל ויוצפנו בשמירה הבאה */
const PE = 'pe1:';
function portalKey() { const b = Buffer.from(val(PORTAL_KEY), 'base64'); return b.length === 32 ? b : null; }
function peEnc(s) {
  if (typeof s !== 'string' || !s || s.startsWith(PE)) return s;
  const k = portalKey(); if (!k) throw new HttpsError('failed-precondition', 'מפתח ההצפנה בשרת חסר. לא שומרים סיסמאות בלי הצפנה');
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const ct = Buffer.concat([c.update(s, 'utf8'), c.final()]);
  return PE + iv.toString('base64') + '.' + ct.toString('base64') + '.' + c.getAuthTag().toString('base64');
}
function peDec(s) {
  if (typeof s !== 'string' || !s.startsWith(PE)) return s;
  const k = portalKey(); if (!k) throw new HttpsError('failed-precondition', 'מפתח ההצפנה בשרת חסר');
  const p = s.slice(PE.length).split('.');
  const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(p[0], 'base64'));
  d.setAuthTag(Buffer.from(p[2], 'base64'));
  return Buffer.concat([d.update(Buffer.from(p[1], 'base64')), d.final()]).toString('utf8');
}
function peSecrets(sec, fn) {
  const out = {}; for (const k of Object.keys(sec || {})) { const v = sec[k] || {}, o = {}; if (typeof v.v === 'string') o.v = fn(v.v); if (typeof v.p === 'string') o.p = fn(v.p); out[k] = o; } return out;
}
function val(s) { try { return String(s.value() || '').trim(); } catch (e) { return ''; } }
function ok(v) { return v && v !== 'none' && v !== '-'; }

/* בדיקת חיבור: מחזיר אילו מפתחות קיימים בשרת, בלי לחשוף אותם */
exports.status = onCall({ region: REGION, secrets: SECRETS, maxInstances: 2, cors: true }, async (req) => {
  await guard(req);
  return {
    ok: true,
    ai: ok(val(GEMINI_KEY)) || ok(val(CLAUDE_KEY)),
    gemini: ok(val(GEMINI_KEY)),
    claude: ok(val(CLAUDE_KEY)),
    ezReal: ok(val(EZ_REAL_KEY)) && ok(val(EZ_REAL_EMAIL)),
    ezDemo: ok(val(EZ_DEMO_KEY)) && ok(val(EZ_DEMO_EMAIL)),
    portalKey: !!portalKey(),
    mfaGuard: mfaHealth,
  };
});

const GM = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite'];
const CLAUDE = { complex: 'claude-opus-5-5', quick: 'claude-haiku-5-5', def: 'claude-sonnet-5-5' };

/* עוזר ה-AI: שני ספקים. Gemini (חינמי) כברירת מחדל, Claude לבקשות מורכבות או כגיבוי, ולהפך אם חסר אחד מהם */
function withImagesClaude(msgs, imgs) {
  if (!imgs.length) return msgs;
  const out = msgs.map((m) => ({ role: m.role, content: m.content })), i = out.map((m) => m.role).lastIndexOf('user');
  if (i < 0) return out;
  out[i] = { role: 'user', content: imgs.map((x) => ({ type: 'image', source: { type: 'base64', media_type: x.mime, data: x.data } })).concat([{ type: 'text', text: out[i].content }]) };
  return out;
}
async function callClaude(key, msgs, d, imgs) {
  const model = d.model && /^claude-[a-z0-9.-]+$/.test(d.model) ? d.model : (CLAUDE[d.tier] || CLAUDE.def);
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(Object.assign({ model, max_tokens: 4096, messages: withImagesClaude(msgs, imgs || []) }, d.system ? { system: d.system } : {})),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  return { text: (j.content || []).map((c) => c.text || '').join(''), truncated: j.stop_reason === 'max_tokens' };
}
async function callGemini(key, msgs, system, imgs) {
  const contents = msgs.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  if (imgs && imgs.length) { const li = contents.map((c) => c.role).lastIndexOf('user'); if (li >= 0) contents[li].parts = imgs.map((x) => ({ inlineData: { mimeType: x.mime, data: x.data } })).concat(contents[li].parts); }
  let last = null;
  for (let n = 0; n < GM.length; n++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + GM[n] + ':generateContent', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(Object.assign({ contents, generationConfig: { maxOutputTokens: 8192 } }, system ? { systemInstruction: { parts: [{ text: system }] } } : {})),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      const c = j.candidates && j.candidates[0];
      return { text: c && c.content && c.content.parts ? c.content.parts.map((x) => x.text || '').join('') : '', truncated: !!(c && c.finishReason === 'MAX_TOKENS') };
    }
    last = { status: r.status, message: (j.error && j.error.message) || ('HTTP ' + r.status) };
    if (![503, 429, 404, 500].includes(r.status) && !(r.status === 400 && !/API key/i.test(last.message))) break;
    await new Promise((s) => setTimeout(s, 1200));
  }
  const e = new Error((last && last.message) || 'שגיאה'); e.status = last && last.status; throw e;
}
exports.ai = onCall({ region: REGION, secrets: [GEMINI_KEY, CLAUDE_KEY], timeoutSeconds: 120, memory: '256MiB', maxInstances: 3, cors: true }, async (req) => {
  await guard(req);
  const gk = val(GEMINI_KEY), ck = val(CLAUDE_KEY), hasG = ok(gk), hasC = ok(ck);
  if (!hasG && !hasC) throw new HttpsError('failed-precondition', 'לא הוגדר מפתח AI בשרת');
  const d = req.data || {};
  const msgs = Array.isArray(d.messages) ? d.messages.slice(-40) : [];
  if (!msgs.length || msgs.some((m) => !m || typeof m.content !== 'string' || (m.role !== 'user' && m.role !== 'assistant'))) throw new HttpsError('invalid-argument', 'קלט לא תקין');
  if (d.system != null && (typeof d.system !== 'string' || d.system.length > 12000)) throw new HttpsError('invalid-argument', 'הנחיית מערכת לא תקינה');
  if (JSON.stringify(msgs).length > 400000) throw new HttpsError('invalid-argument', 'הקלט גדול מדי');
  /* תמונות (לקריאת כתובות IP ומדבקות): עד 4, JPEG/PNG/WebP בלבד, בגודל מוגבל. נשלחות לספק ה-AI ולא נשמרות */
  const imgs = Array.isArray(d.images) ? d.images : [];
  if (imgs.length > 4 || imgs.some((x) => !x || !['image/jpeg', 'image/png', 'image/webp'].includes(x.mime) || typeof x.data !== 'string' || x.data.length > 2500000 || !/^[A-Za-z0-9+/=]+$/.test(x.data)) || imgs.reduce((n, x) => n + x.data.length, 0) > 6000000) throw new HttpsError('invalid-argument', 'תמונה לא תקינה או גדולה מדי');
  /* Claude קודם כשיש מפתח; Gemini משמש רק כגיבוי (או אם הוא המפתח היחיד) */
  const claudeFirst = hasC;
  const order = claudeFirst ? ['c', 'g'] : ['g', 'c'];
  let err = null;
  for (const who of order) {
    if (who === 'c' && !hasC) continue;
    if (who === 'g' && !hasG) continue;
    try { return who === 'c' ? await callClaude(ck, msgs, d, imgs) : await callGemini(gk, msgs, d.system, imgs); } catch (e) { err = e; }
  }
  throw new HttpsError(err && err.status === 429 ? 'resource-exhausted' : 'internal', (err && err.message) || 'שגיאה');
});


/* מניעת הפקה כפולה: מסמך זהה (סוג, לקוח, פריטים, סכום) לא יופק פעמיים בתוך 10 דקות.
   הנעילה נרשמת לפני הפנייה ל-EasyCount, כך שגם שתי לחיצות במקביל לא ייצרו שני מסמכים. */
const LOCK_MS = 10 * 60 * 1000, PENDING_MS = 6 * 60 * 60 * 1000;
function lockId(mode, b) {
  const items = (b.item || []).map((r) => [String(r.details || ''), Number(r.amount) || 0, Number(r.price) || 0]);
  return crypto.createHash('sha256').update(JSON.stringify([mode, b.type, String(b.customer_name || ''), String(b.customer_crn || ''), Number(b.price_total) || 0, items, b.parent || ''])).digest('hex');
}
async function takeLock(id) {
  const db = admin.firestore(), ref = db.collection('ezLocks').doc(id);
  return db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    if (snap.exists) { const d = snap.data(); if (d.at && Date.now() - d.at < (d.state === 'pending' ? PENDING_MS : LOCK_MS)) return { ok: false, d }; }
    t.set(ref, { at: Date.now(), state: 'pending' });
    return { ok: true, ref };
  });
}

/* הפקת מסמך ב-EasyCount: המפתח והאימייל מתווספים כאן בשרת */
exports.ez = onCall({ region: REGION, secrets: [EZ_REAL_KEY, EZ_REAL_EMAIL, EZ_DEMO_KEY, EZ_DEMO_EMAIL], timeoutSeconds: 60, memory: '256MiB', maxInstances: 3, cors: true }, async (req) => {
  await guard(req);
  const d = req.data || {};
  /* הורדת קובץ ה-PDF של מסמך שהופק: רק מכתובות EasyCount, ורק PDF עד 8MB */
  if (d.action === 'pdf') {
    let u; try { u = new URL(String(d.url || '')); } catch (e) { throw new HttpsError('invalid-argument', 'קישור לא תקין'); }
    const okHost = (h) => h === 'ezcount.co.il' || h.endsWith('.ezcount.co.il');
    if (u.protocol !== 'https:' || !okHost(u.hostname)) throw new HttpsError('invalid-argument', 'קישור לא מורשה');
    const pr = await fetch(u.href, { redirect: 'follow' });
    if (!pr.ok || !pr.url || !okHost(new URL(pr.url).hostname)) throw new HttpsError('unavailable', 'הקובץ לא זמין כרגע');
    const buf = Buffer.from(await pr.arrayBuffer());
    if (buf.length > 8 * 1024 * 1024 || buf.slice(0, 4).toString() !== '%PDF') throw new HttpsError('failed-precondition', 'הקובץ אינו PDF תקין');
    return { b64: buf.toString('base64'), size: buf.length };
  }
  const real = d.mode === 'real';
  const key = real ? val(EZ_REAL_KEY) : val(EZ_DEMO_KEY), email = real ? val(EZ_REAL_EMAIL) : val(EZ_DEMO_EMAIL);
  if (!ok(key) || !ok(email)) throw new HttpsError('failed-precondition', 'חסר מפתח או אימייל EasyCount בשרת (' + (real ? 'אמיתי' : 'בדיקה') + ')');
  const body = d.body && typeof d.body === 'object' ? Object.assign({}, d.body) : null;
  if (!body || !Array.isArray(body.item) || body.item.length > 80) throw new HttpsError('invalid-argument', 'מסמך לא תקין');
  body.api_key = key; body.developer_email = email;
  const base = real ? 'https://api.ezcount.co.il' : 'https://demo.ezcount.co.il';
  /* מזהה הפקה ייחודי: אישור אחד יוצר מסמך אחד בלבד, גם בלחיצה כפולה או בחיבור שנקטע */
  let rq = null;
  if (typeof d.reqId === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(d.reqId)) {
    const rref = admin.firestore().collection('ezReqs').doc(crypto.createHash('sha256').update((real ? 'r:' : 'd:') + d.reqId).digest('hex'));
    const got = await admin.firestore().runTransaction(async (t) => {
      const sn = await t.get(rref);
      if (sn.exists) return { exists: true, d: sn.data() };
      t.set(rref, { at: Date.now(), state: 'pending' });
      return { exists: false };
    });
    if (got.exists) {
      if (got.d.state === 'done' && got.d.res) return Object.assign({}, got.d.res, { replay: true });
      throw new HttpsError('already-exists', 'ההפקה הזו כבר נשלחה ל-EasyCount ולא התקבלה תשובה סופית. בדוק ב-EasyCount אם המסמך הופק לפני שתנסה שוב');
    }
    rq = rref;
  }
  const lk = await takeLock(lockId(d.mode, body));
  if (!lk.ok) {
    if (rq) { try { await rq.delete(); } catch (e) { /* ignore */ } }
    const mins = Math.max(1, Math.round((Date.now() - lk.d.at) / 60000));
    throw new HttpsError('already-exists', lk.d.state === 'done'
      ? 'מסמך זהה כבר הופק לפני ' + mins + ' דקות' + (lk.d.num ? ' (מספר ' + lk.d.num + ')' : '') + '. כדי למנוע כפילות לא הופק מסמך נוסף. אם זו הפקה מכוונת, נסה שוב בעוד כמה דקות'
      : 'הפקה זהה כבר מתבצעת כרגע או שלא התקבלה עליה תשובה. בדוק ב-EasyCount אם המסמך הופק לפני שתנסה שוב');
  }
  let r, raw;
  try {
    r = await fetch(base + '/api/createDoc', { method: 'POST', headers: { 'content-type': 'application/json', 'accept': 'application/json' }, body: JSON.stringify(body) });
    raw = await r.text();
  } catch (e) {
    /* לא ידוע אם EasyCount קיבלה את הבקשה: הנעילה נשארת כדי לא ליצור כפילות */
    throw new HttpsError('unavailable', 'לא התקבלה תשובה מ-EasyCount. בדוק ב-EasyCount אם המסמך הופק לפני שתנסה שוב');
  }
  let j = null; try { j = JSON.parse(raw); } catch (e) { /* not json */ }
  const success = j && (j.success === true || j.success === 'true' || j.success === 1);
  if (success) {
    try { await lk.ref.set({ at: Date.now(), state: 'done', num: String(j.doc_number || '') }); } catch (e) { /* הנעילה נשארת pending */ }
    if (rq) { try { await rq.set({ at: Date.now(), state: 'done', res: { success: true, doc_number: j.doc_number || '', pdf_link: j.pdf_link || '', doc_url: j.doc_url || '', doc_uuid: j.doc_uuid || j.uuid || '' } }); } catch (e) { /* נשאר pending */ } }
  } else {
    try { await lk.ref.delete(); } catch (e) { /* ignore */ }
    if (rq) { try { await rq.delete(); } catch (e) { /* ignore */ } }
  }
  if (!j) throw new HttpsError('internal', raw.slice(0, 200) || ('HTTP ' + r.status));
  return j;
});

/* ---------- פורטל לקוח: הסיסמאות נשמרות רק בשרת, והבדיקה והנעילה כאן ---------- */
const PORTAL_FAILS = 5, PORTAL_LOCK_MS = 60 * 60 * 1000, PORTAL_CODE_MS = 7 * 24 * 60 * 60 * 1000;
function portalTok(t) { if (typeof t !== 'string' || !/^[0-9a-f]{32}$/.test(t)) throw new HttpsError('invalid-argument', 'קישור לא תקין'); return t; }
function portalRef(t) { return admin.firestore().collection('portalSecrets').doc(t); }
function scryptP(pw, salt) { return new Promise((res, rej) => crypto.scrypt(pw, salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k)))); }
async function portalMakeHash(pw) { const salt = crypto.randomBytes(16); const h = await scryptP(pw, salt); return { salt: salt.toString('base64'), hash: h.toString('base64') }; }
async function portalCheck(pw, salt, hash) {
  try {
    const h = await scryptP(pw, Buffer.from(salt, 'base64')), want = Buffer.from(hash, 'base64');
    return h.length === want.length && crypto.timingSafeEqual(h, want);
  } catch (e) { return false; }
}
function portalPwOk(pw) {
  return typeof pw === 'string' && pw.length >= 8 && pw.length <= 64 && /[A-Za-z\u05d0-\u05ea]/.test(pw);
}
function portalSecretsOf(d) {
  const out = {}, s = d && d.secrets && typeof d.secrets === 'object' ? d.secrets : {};
  let n = 0;
  for (const k of Object.keys(s)) {
    if (!/^\d{1,3}_\d{1,3}$/.test(k) || ++n > 400) continue;
    const v = s[k] || {};
    const o = {};
    if (typeof v.v === 'string') o.v = v.v.slice(0, 200);
    if (typeof v.p === 'string') o.p = v.p.slice(0, 200);
    out[k] = o;
  }
  return out;
}

function portalContent(js) { try { return js ? JSON.parse(js) : null; } catch (e) { return null; } }

/* הבעלים: שמירת הסיסמאות של לקוח. אם נשלח code, נוצר קוד ראשוני חדש (תוקף 7 ימים) והסיסמה של הלקוח מתאפסת */
exports.portalSave = onCall({ region: REGION, secrets: [PORTAL_KEY], maxInstances: 3, cors: true }, async (req) => {
  await guard(req);
  const d = req.data || {}, tok = portalTok(d.token), secrets = portalSecretsOf(d);
  const upd = { secrets: peSecrets(secrets, peEnc), savedAt: Date.now() };
  if (d.content != null) {
    if (typeof d.content !== 'object' || Array.isArray(d.content)) throw new HttpsError('invalid-argument', 'תוכן לא תקין');
    const js = JSON.stringify(d.content);
    if (js.length > 700000) throw new HttpsError('invalid-argument', 'התוכן גדול מדי');
    upd.content = peEnc(js);
  }
  const F = admin.firestore.FieldValue;
  if (d.code != null) {
    const code = String(d.code).trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(code)) throw new HttpsError('invalid-argument', 'קוד לא תקין');
    const h = await portalMakeHash(code);
    Object.assign(upd, { codeSalt: h.salt, codeHash: h.hash, codeExp: Date.now() + PORTAL_CODE_MS, pwSalt: F.delete(), pwHash: F.delete(), fails: 0, lockUntil: 0 });
  }
  await portalRef(tok).set(upd, { merge: true });
  return { ok: true };
});

exports.portalDelete = onCall({ region: REGION, maxInstances: 2, cors: true }, async (req) => {
  await guard(req);
  await portalRef(portalTok((req.data || {}).token)).delete();
  return { ok: true };
});

/* הבעלים: מצב הגישה של הלקוח, בלי לחשוף שום סוד */
exports.portalInfo = onCall({ region: REGION, maxInstances: 2, cors: true }, async (req) => {
  await guard(req);
  const s = await portalRef(portalTok((req.data || {}).token)).get();
  if (!s.exists) return { ok: true, exists: false };
  const d = s.data();
  return { ok: true, exists: true, pwSet: !!d.pwHash, codeActive: !!d.codeHash && (d.codeExp || 0) > Date.now(), codeExp: d.codeExp || 0, lockUntil: d.lockUntil || 0, lastOpen: d.lastOpen || 0 };
});

/* בדיקה אחת מול הסיסמה או הקוד, עם ספירת ניסיונות ונעילה. הכול בתוך טרנזקציה כדי שאי אפשר לנחש במקביל */
async function portalAttempt(tok, secret, want, newPw) {
  const ref = portalRef(tok), F = admin.firestore.FieldValue;
  return admin.firestore().runTransaction(async (t) => {
    const s = await t.get(ref);
    if (!s.exists) throw new HttpsError('not-found', 'הקישור אינו פעיל. בקש מהעסק קישור חדש');
    const d = s.data(), now = Date.now();
    if ((d.lockUntil || 0) > now) throw new HttpsError('resource-exhausted', 'יותר מדי ניסיונות שגויים. נסה שוב בעוד ' + Math.max(1, Math.ceil((d.lockUntil - now) / 60000)) + ' דקות');
    const mode = d.pwHash ? 'pw' : 'code';
    if (mode === 'code') {
      if (!d.codeHash) throw new HttpsError('failed-precondition', 'הגישה אינה פעילה. בקש מהעסק קישור חדש');
      if ((d.codeExp || 0) < now) throw new HttpsError('deadline-exceeded', 'תוקף הקוד פג. בקש מהעסק קישור חדש');
    }
    if (want && want !== mode) throw new HttpsError('failed-precondition', want === 'code' ? 'כבר הוגדרה סיסמה. היכנס עם הסיסמה שלך' : 'עוד לא הוגדרה סיסמה');
    const given = mode === 'code' ? String(secret || '').trim().toUpperCase() : String(secret || '');
    const good = given.length > 0 && given.length <= 200 && await portalCheck(given, mode === 'code' ? d.codeSalt : d.pwSalt, mode === 'code' ? d.codeHash : d.pwHash);
    if (!good) {
      const f = (d.fails || 0) + 1;
      if (f >= PORTAL_FAILS) { t.update(ref, { fails: 0, lockUntil: now + PORTAL_LOCK_MS }); return { fail: 'locked' }; }
      t.update(ref, { fails: f });
      return { fail: 'wrong', left: PORTAL_FAILS - f };
    }
    const upd = { fails: 0, lockUntil: 0, lastOpen: now };
    if (newPw) {
      const h = await portalMakeHash(newPw);
      Object.assign(upd, { pwSalt: h.salt, pwHash: h.hash, codeSalt: F.delete(), codeHash: F.delete(), codeExp: F.delete(), pwSetAt: now });
    }
    t.update(ref, upd);
    return { ok: true, mode, secrets: peSecrets(d.secrets || {}, peDec), content: peDec(d.content || '') };
  });
}
function portalFail(r) {
  if (r.fail === 'locked') throw new HttpsError('resource-exhausted', 'יותר מדי ניסיונות שגויים. הקישור ננעל לשעה');
  throw new HttpsError('permission-denied', 'הקוד שגוי. נשארו ' + r.left + ' ניסיונות');
}

/* הלקוח: כניסה. עם קוד ראשוני מקבלים needPw, עם סיסמה מקבלים את הסיסמאות */
exports.portalOpen = onCall({ region: REGION, secrets: [PORTAL_KEY], maxInstances: 5, cors: true }, async (req) => {
  const d = req.data || {}, tok = portalTok(d.token);
  const r = await portalAttempt(tok, d.secret, null, null);
  if (!r.ok) portalFail(r);
  return r.mode === 'code' ? { ok: true, needPw: true } : { ok: true, secrets: r.secrets, content: portalContent(r.content) };
});

/* הלקוח: הגדרת סיסמה אישית בכניסה הראשונה, עם הקוד הראשוני */
exports.portalSetPw = onCall({ region: REGION, secrets: [PORTAL_KEY], maxInstances: 5, cors: true }, async (req) => {
  const d = req.data || {}, tok = portalTok(d.token);
  if (!portalPwOk(d.pw)) throw new HttpsError('invalid-argument', 'הסיסמה צריכה להיות באורך 8 תווים לפחות ולכלול לפחות אות אחת');
  if (String(d.pw).trim().toUpperCase() === String(d.secret || '').trim().toUpperCase()) throw new HttpsError('invalid-argument', 'בחר סיסמה שונה מהקוד שקיבלת');
  const r = await portalAttempt(tok, d.secret, 'code', String(d.pw));
  if (!r.ok) portalFail(r);
  return { ok: true, secrets: r.secrets, content: portalContent(r.content) };
});


// Standalone private boardroom reader; no change to existing exports.
exports.boardRead = require('./boardroom-read').registerBoardRead({ admin, owner: OWNER_UID, region: REGION, claudeSecret: CLAUDE_KEY, model: CLAUDE.quick });


// Sales recordings: isolated callable, same owner authentication; fail closed if MFA status is unknown.
exports.salesTranscribe = require('./sales-transcribe').registerSalesTranscribe({
  onCall,HttpsError,region:REGION,secret:GEMINI_KEY,key:()=>val(GEMINI_KEY),enabled:()=>process.env.CIP_SALES_AUDIO_ENABLED==='true',
  guard:async req=>{await guard(req);if(mfaHealth!=='ok')throw new HttpsError('unavailable','לא ניתן לאמת את מצב האבטחה. נסה שוב מאוחר יותר.');}
});

// Sales-specific text route: re-filter even edited/manual text before provider contact.
exports.salesAnalyze = require('./sales-transcribe').registerSalesAnalyze({
  onCall,HttpsError,region:REGION,secrets:[GEMINI_KEY,CLAUDE_KEY],
  guard:async req=>{await guard(req);if(mfaHealth!=='ok')throw new HttpsError('unavailable','לא ניתן לאמת את מצב האבטחה. נסה שוב מאוחר יותר.');},
  analyze:async (messages,system)=>{
    const ck=val(CLAUDE_KEY),gk=val(GEMINI_KEY);
    let err;
    if(ok(ck)){try{return await callClaude(ck,messages,{system},[]);}catch(e){err=e;}}
    if(ok(gk)){try{return await callGemini(gk,messages,system,[]);}catch(e){err=e;}}
    throw err||new Error('AI unavailable');
  }
});
