'use strict';
/* שרת מאובטח ל-C.I.P: המפתחות נשמרים רק ב-Secret Manager של גוגל ולא מגיעים לדפדפן.
   כל קריאה מאומתת: רק המשתמש של הבעלים (OWNER_UID) מורשה. */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

const OWNER_UID = 'yCNMVCO9LpUBhpIspd65M7vdCRd2';
const REGION = 'europe-west1';
const GEMINI_KEY = defineSecret('GEMINI_KEY');
const CLAUDE_KEY = defineSecret('CLAUDE_KEY');
const EZ_REAL_KEY = defineSecret('EZ_REAL_KEY');
const EZ_REAL_EMAIL = defineSecret('EZ_REAL_EMAIL');
const EZ_DEMO_KEY = defineSecret('EZ_DEMO_KEY');
const EZ_DEMO_EMAIL = defineSecret('EZ_DEMO_EMAIL');
const SECRETS = [GEMINI_KEY, CLAUDE_KEY, EZ_REAL_KEY, EZ_REAL_EMAIL, EZ_DEMO_KEY, EZ_DEMO_EMAIL];

function guard(req) {
  if (!req.auth || req.auth.uid !== OWNER_UID) throw new HttpsError('permission-denied', 'אין הרשאה');
}
function val(s) { try { return String(s.value() || '').trim(); } catch (e) { return ''; } }
function ok(v) { return v && v !== 'none' && v !== '-'; }

/* בדיקת חיבור: מחזיר אילו מפתחות קיימים בשרת, בלי לחשוף אותם */
exports.status = onCall({ region: REGION, secrets: SECRETS, maxInstances: 2, cors: true }, async (req) => {
  guard(req);
  return {
    ok: true,
    ai: ok(val(GEMINI_KEY)) || ok(val(CLAUDE_KEY)),
    gemini: ok(val(GEMINI_KEY)),
    claude: ok(val(CLAUDE_KEY)),
    ezReal: ok(val(EZ_REAL_KEY)) && ok(val(EZ_REAL_EMAIL)),
    ezDemo: ok(val(EZ_DEMO_KEY)) && ok(val(EZ_DEMO_EMAIL)),
  };
});

const GM = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite'];
const CLAUDE = { complex: 'claude-opus-5-5', quick: 'claude-haiku-5-5', def: 'claude-sonnet-5-5' };

/* עוזר ה-AI: שני ספקים. Gemini (חינמי) כברירת מחדל, Claude לבקשות מורכבות או כגיבוי, ולהפך אם חסר אחד מהם */
async function callClaude(key, msgs, d) {
  const model = d.model && /^claude-[a-z0-9.-]+$/.test(d.model) ? d.model : (CLAUDE[d.tier] || CLAUDE.def);
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 4096, messages: msgs }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  return { text: (j.content || []).map((c) => c.text || '').join(''), truncated: j.stop_reason === 'max_tokens' };
}
async function callGemini(key, msgs) {
  const contents = msgs.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  let last = null;
  for (let n = 0; n < GM.length; n++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + GM[n] + ':generateContent', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: 8192 } }),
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
  guard(req);
  const gk = val(GEMINI_KEY), ck = val(CLAUDE_KEY), hasG = ok(gk), hasC = ok(ck);
  if (!hasG && !hasC) throw new HttpsError('failed-precondition', 'לא הוגדר מפתח AI בשרת');
  const d = req.data || {};
  const msgs = Array.isArray(d.messages) ? d.messages.slice(-40) : [];
  if (!msgs.length || msgs.some((m) => !m || typeof m.content !== 'string' || (m.role !== 'user' && m.role !== 'assistant'))) throw new HttpsError('invalid-argument', 'קלט לא תקין');
  if (JSON.stringify(msgs).length > 400000) throw new HttpsError('invalid-argument', 'הקלט גדול מדי');
  const claudeFirst = hasC && (d.tier === 'complex' || (d.model && /^claude-/.test(d.model)) || !hasG);
  const order = claudeFirst ? ['c', 'g'] : ['g', 'c'];
  let err = null;
  for (const who of order) {
    if (who === 'c' && !hasC) continue;
    if (who === 'g' && !hasG) continue;
    try { return who === 'c' ? await callClaude(ck, msgs, d) : await callGemini(gk, msgs); } catch (e) { err = e; }
  }
  throw new HttpsError(err && err.status === 429 ? 'resource-exhausted' : 'internal', (err && err.message) || 'שגיאה');
});

/* הפקת מסמך ב-EasyCount: המפתח והאימייל מתווספים כאן בשרת */
exports.ez = onCall({ region: REGION, secrets: [EZ_REAL_KEY, EZ_REAL_EMAIL, EZ_DEMO_KEY, EZ_DEMO_EMAIL], timeoutSeconds: 60, memory: '256MiB', maxInstances: 3, cors: true }, async (req) => {
  guard(req);
  const d = req.data || {};
  const real = d.mode === 'real';
  const key = real ? val(EZ_REAL_KEY) : val(EZ_DEMO_KEY), email = real ? val(EZ_REAL_EMAIL) : val(EZ_DEMO_EMAIL);
  if (!ok(key) || !ok(email)) throw new HttpsError('failed-precondition', 'חסר מפתח או אימייל EasyCount בשרת (' + (real ? 'אמיתי' : 'בדיקה') + ')');
  const body = d.body && typeof d.body === 'object' ? Object.assign({}, d.body) : null;
  if (!body || !Array.isArray(body.item) || body.item.length > 80) throw new HttpsError('invalid-argument', 'מסמך לא תקין');
  body.api_key = key; body.developer_email = email;
  const base = real ? 'https://api.ezcount.co.il' : 'https://demo.ezcount.co.il';
  const r = await fetch(base + '/api/createDoc', { method: 'POST', headers: { 'content-type': 'application/json', 'accept': 'application/json' }, body: JSON.stringify(body) });
  const raw = await r.text();
  let j = null; try { j = JSON.parse(raw); } catch (e) { /* not json */ }
  if (!j) throw new HttpsError('internal', raw.slice(0, 200) || ('HTTP ' + r.status));
  return j;
});
