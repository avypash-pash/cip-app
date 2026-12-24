
  /* ---------- גיבוי מוצפן בסיסמה (AES-GCM, PBKDF2) ---------- */
  var BKK = 'cip-bkpw';
  function bkpwGet(){ try { return localStorage.getItem(BKK) || ''; } catch (e) { return ''; } }
  function bkB64(buf){ var u = new Uint8Array(buf), o = '', i; for (i = 0; i < u.length; i += 0x8000) o += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(o); }
  function bkUn(s){ var b = atob(s), u = new Uint8Array(b.length), i; for (i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  async function bkKey(pw, salt, it){
    var km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function bkEnc(text, pw){
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 250000;
    var key = await bkKey(pw, salt, it), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(text));
    return JSON.stringify({ app: 'cip-field-board-enc', v: 1, kdf: 'PBKDF2-SHA256', it: it, salt: bkB64(salt), iv: bkB64(iv), data: bkB64(ct) });
  }
  async function bkDec(o, pw){
    try {
      var key = await bkKey(pw, bkUn(o.salt), Number(o.it) || 250000);
      var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bkUn(o.iv) }, key, bkUn(o.data));
      return new TextDecoder().decode(pt);
    } catch (e) { return null; }
  }
  /* בלי סיסמאות: לקובץ הנתונים החי שמסתנכרן לדרייב */
  function bkStrip(x, parent){
    if (Array.isArray(x)) { x.forEach(function(v){ bkStrip(v, parent); }); return x; }
    if (!x || typeof x !== 'object') return x;
    Object.keys(x).forEach(function(k){
      if (/pass|pwd|^alMain$|^alInst$|^cpPin|^cpPinUsed$|^cpCode/i.test(k) || (k === 'p' && /^(logins|camLogins|icPanels|icScreens)$/.test(parent || ''))) delete x[k];
      else bkStrip(x[k], k);
    });
    return x;
  }
  function bkDlg(title, fields, okText, onOk){
    var old = document.getElementById('bkDlg'); if (old) old.remove();
    var err = h('div', { style: 'color:#b3261e;min-height:1.2em;font-weight:700', role: 'alert' });
    var inputs = fields.map(function(f){ return h('input', { type: 'password', placeholder: f, autocomplete: 'off', style: 'width:100%;direction:ltr;text-align:center', 'aria-label': f }); });
    var ok = h('button', { class: 'btn primary', type: 'button', text: okText });
    var no = h('button', { class: 'btn ghost', type: 'button', text: 'ביטול' });
    var dlg = h('div', { id: 'bkDlg', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div', { class: 'askbox' },
      h('h3', { text: title }), h('div', { style: 'display:grid;gap:10px;margin:10px 0' }, inputs), err, h('div', { class: 'invbtns' }, ok, no)));
    var close = function(v){ dlg.remove(); if (dlg._done) dlg._done(v); };
    no.addEventListener('click', function(){ close(null); });
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(null); });
    ok.addEventListener('click', function(){ Promise.resolve(onOk(inputs.map(function(i){ return i.value; }), err)).then(function(r){ if (r !== false) close(r === undefined ? true : r); }); });
    inputs.forEach(function(i){ i.addEventListener('keydown', function(e){ if (e.key === 'Enter') ok.click(); }); });
    document.body.append(dlg); setTimeout(function(){ inputs[0].focus(); }, 50);
    return new Promise(function(res){ dlg._done = res; });
  }
  function bkSetPw(after){
    var has = !!bkpwGet();
    bkDlg(has ? 'החלפת סיסמת גיבוי' : 'הגדרת סיסמת גיבוי', ['סיסמה חדשה (לפחות 8 תווים)', 'הקלד שוב את הסיסמה'], 'שמור סיסמה', function(v, err){
      if (v[0].length < 8) { err.textContent = 'הסיסמה צריכה להיות לפחות 8 תווים'; return false; }
      if (v[0] !== v[1]) { err.textContent = 'שתי הסיסמאות לא זהות'; return false; }
      try { localStorage.setItem(BKK, v[0]); } catch (e) { err.textContent = 'לא ניתן לשמור במכשיר'; return false; }
      toast(has ? 'סיסמת הגיבוי הוחלפה. גיבויים ישנים נפתחים עם הסיסמה הישנה' : 'סיסמת הגיבוי נשמרה. מעכשיו הגיבויים מוצפנים');
    }).then(function(r){ if (r && after) after(); });
  }
  /* גיבוי מוצפן כטקסט. זורק {code:'nopw'} אם לא הוגדרה סיסמה */
  async function bkPack(){
    var pw = bkpwGet(); if (!pw) throw { code: 'nopw' };
    return bkEnc(JSON.stringify(buildBackup()), pw);
  }
  function bkLive(){ return JSON.stringify(bkStrip(JSON.parse(JSON.stringify(buildBackup()))), null, 2); }
  /* שחזור: מבקש סיסמה, מחזיר את הטקסט המפוענח או null */
  async function bkAsk(o){
    var saved = bkpwGet();
    if (saved) { var t0 = await bkDec(o, saved); if (t0) return t0; }
    return bkDlg('גיבוי מוצפן', ['סיסמת הגיבוי'], 'פתח', async function(v, err){
      var t = await bkDec(o, v[0]);
      if (!t) { err.textContent = 'סיסמה שגויה'; return false; }
      return t;
    }).then(function(r){ return typeof r === 'string' ? r : null; });
  }
  window.BKX = { has: function(){ return !!bkpwGet(); }, pack: bkPack, live: bkLive, ask: bkAsk, setPw: bkSetPw };
  (function(){ var b = document.getElementById('bBkPw'); if (b) { var lab = function(){ b.textContent = bkpwGet() ? 'סיסמת גיבוי ✓ (לחץ להחלפה)' : 'סיסמת גיבוי (הצפנה)'; }; lab(); b.addEventListener('click', function(){ bkSetPw(lab); }); } })();
