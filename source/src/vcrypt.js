
  /* ---------- הצפנת סיסמאות לקוחות במסד הנתונים (ביטוי סודי; AES-GCM, PBKDF2) ----------
     ההצפנה נעשית בנקודת השמירה והקריאה בלבד. בתוך האפליקציה הנתונים נשארים גלויים כרגיל.
     ערכים שלא הוצפנו עדיין נקראים כרגיל. בלי ביטוי במכשיר, הערכים המוצפנים נשארים כמו שהם ולא נמחקים. */
  var VCP = 'vc1:', VCSEC = /pass|pwd|^alMain$|^alInst$|^cpPin$|^cpCode/i, VCARR = /^(logins|camLogins|icPanels|icScreens)$/;
  var VC = { key: null, on: false, seq: 0, asked: false };
  function vcLeaves(x, parent, out){
    if (Array.isArray(x)) { x.forEach(function(v){ vcLeaves(v, parent, out); }); return out; }
    if (!x || typeof x !== 'object') return out;
    Object.keys(x).forEach(function(k){
      var v = x[k];
      if (typeof v === 'string' && v && (VCSEC.test(k) || (k === 'p' && VCARR.test(parent || '')))) out.push([x, k]);
      else vcLeaves(v, k, out);
    });
    return out;
  }
  function vcHasEnc(o){ return vcLeaves(o, '', []).some(function(l){ return l[0][l[1]].slice(0, VCP.length) === VCP; }); }
  async function vcEncStr(s){
    if (!s || s.slice(0, VCP.length) === VCP) return s;
    var iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, VC.key, new TextEncoder().encode(s));
    return VCP + bkB64(iv) + '.' + bkB64(ct);
  }
  async function vcDecStr(s){
    if (!s || s.slice(0, VCP.length) !== VCP || !VC.key) return s;
    try { var p = s.slice(VCP.length).split('.'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bkUn(p[0]) }, VC.key, bkUn(p[1]))); }
    catch (e) { return s; }
  }
  async function vcApply(obj, fn){
    var c = JSON.parse(JSON.stringify(obj)), ls = vcLeaves(c, '', []);
    await Promise.all(ls.map(function(l){ return fn(l[0][l[1]]).then(function(v){ l[0][l[1]] = v; }); }));
    return c;
  }
  /* כתיבה: מוצפן רק אם ההצפנה פעילה. בלי מפתח במכשיר לא כותבים סיסמאות גלויות */
  function vcOut(kind, obj){
    if (kind !== 'clients' || !VC.on) return Promise.resolve(obj);
    if (!VC.key) { vcAsk(); return Promise.reject(new Error('vault locked')); }
    return vcApply(obj, vcEncStr);
  }
  /* קריאה: מפענח לקוחות מוצפנים. אם אין מה לפענח, ממשיך מיד כמו קודם */
  function vcInMap(m){
    var any = false; m.forEach(function(o){ if (!any && vcHasEnc(o)) any = true; });
    if (!any || !VC.key) return null;
    var out = new Map(), ps = [];
    m.forEach(function(o, id){ ps.push(vcApply(o, vcDecStr).then(function(d){ out.set(id, d); })); });
    return Promise.all(ps).then(function(){ var r = new Map(); m.forEach(function(o, id){ r.set(id, out.get(id)); }); return r; });
  }
  function vcMeta(){ return S.settings.get('vault-meta') || null; }
  function vcNeed(m){ return !!(m && m.check && (m.on || !m.done)); }
  function vcIdb(mode, fn){ return bkIdb().then(function(db){ return new Promise(function(res, rej){ var t = db.transaction('k', mode), r = fn(t.objectStore('k')); t.oncomplete = function(){ res(r && r.result); }; t.onerror = function(){ rej(t.error); }; }); }); }
  async function vcDerive(pw, saltB64){
    var km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bkUn(saltB64), iterations: 600000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function vcCheck(key, chk){
    try { var p = chk.slice(VCP.length).split('.'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bkUn(p[0]) }, key, bkUn(p[1]))) === 'cip-vault-ok'; } catch (e) { return false; }
  }
  async function vcLoadKey(){
    var m = vcMeta(); if (!vcNeed(m)) return false;
    try { var k = await vcIdb('readonly', function(st){ return st.get('vc'); }); if (k && await vcCheck(k, m.check)) { VC.key = k; return true; } } catch (e) {}
    return false;
  }
  async function vcStoreKey(k){ try { await vcIdb('readwrite', function(st){ return st.put(k, 'vc'); }); } catch (e) {} }
  function vcSaveT(kind, o){ return Promise.race([save(kind, o), new Promise(function(r){ setTimeout(r, 12000); })]).catch(function(){}); }
  /* שמירה מחדש של כל הלקוחות במנות מקבילות, עם דיווח התקדמות. כל לקוח עובר בנפרד ולכן המצב תמיד תקין גם אם נעצר באמצע */
  async function vcResaveClients(prog){
    var arr = Array.from(S.clients.values()), i, n = arr.length;
    for (i = 0; i < n; i += 8) { await Promise.all(arr.slice(i, i + 8).map(function(c){ return vcSaveT('clients', c); })); if (prog) prog(Math.min(i + 8, n), n); }
  }
  async function vcSweep(){
    var m = vcMeta(); if (!m || m.done || !VC.key || VC.sweeping) return;
    VC.sweeping = true;
    try { await vcResaveClients(); await vcSaveT('settings', Object.assign({}, m, { done: true })); toast('הצפנת הסיסמאות הושלמה'); } catch (e) {}
    VC.sweeping = false;
  }
  function vcPhraseDlg(title, fields, okText, onOk){ return bkDlg(title, fields, okText, onOk); }
  /* הפעלה ראשונה */
  async function vcEnable(){
    var r = await vcPhraseDlg('הפעלת הצפנת סיסמאות במסד הנתונים', ['ביטוי סודי (לפחות 10 תווים)', 'הקלד שוב את הביטוי'], 'הצפן', async function(v, err){
      if (v[0].length < 10) { err.textContent = 'הביטוי צריך להיות לפחות 10 תווים'; return false; }
      if (v[0] !== v[1]) { err.textContent = 'שני הביטויים לא זהים'; return false; }
      err.textContent = 'מצפין, זה לוקח כמה שניות...';
      try {
        var salt = bkB64(crypto.getRandomValues(new Uint8Array(16))), key = await vcDerive(v[0], salt);
        VC.sweeping = true; VC.key = key; await vcStoreKey(key);
        var iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode('cip-vault-ok'));
        VC.on = true;
        var meta0 = { id: 'vault-meta', kind: 'cip-vault-v1', on: true, done: false, salt: salt, check: VCP + bkB64(iv) + '.' + bkB64(ct), at: Date.now() };
        await vcSaveT('settings', meta0);
        await vcResaveClients(function(a, b){ err.textContent = 'מצפין לקוחות ' + a + ' מתוך ' + b + '...'; });
        await vcSaveT('settings', Object.assign({}, meta0, { done: true }));
        VC.sweeping = false; return true;
      } catch (e) { VC.sweeping = false; VC.on = false; err.textContent = 'ההפעלה נכשלה, שום נתון לא הוצפן'; return false; }
    });
    if (r) try { audLog('הופעלה הצפנת סיסמאות'); } catch (e) {}
    if (r) toast('ההצפנה פעילה. רשום את הביטוי הסודי במקום בטוח');
    vcLabel();
  }
  /* כניסה במכשיר חדש / אחרי ניקוי נתוני דפדפן */
  async function vcAsk(){
    var m = vcMeta(); if (!vcNeed(m) || VC.key || VC.asked) return;
    VC.asked = true;
    var r = await vcPhraseDlg('ביטוי הצפנה לסיסמאות', ['הביטוי הסודי'], 'פתח', async function(v, err){
      try { var key = await vcDerive(v[0], m.salt); if (!(await vcCheck(key, m.check))) { err.textContent = 'ביטוי שגוי'; return false; } VC.key = key; await vcStoreKey(key); return true; }
      catch (e) { err.textContent = 'לא ניתן לבדוק במכשיר הזה'; return false; }
    });
    if (r) { var cur = vcInMap(S.clients); if (cur) cur.then(function(mm){ S.clients = mm; renderAll(); }); toast('הסיסמאות נפתחו'); }
    else VC.asked = false;
    vcLabel();
  }
  async function vcDisable(){
    var r = await vcPhraseDlg('ביטול הצפנת הסיסמאות', ['הביטוי הסודי לאישור'], 'בטל הצפנה', async function(v, err){
      var m = vcMeta(); if (!m) return true;
      var key; try { key = await vcDerive(v[0], m.salt); if (!(await vcCheck(key, m.check))) { err.textContent = 'ביטוי שגוי'; return false; } } catch (e) { err.textContent = 'נכשל'; return false; }
      err.textContent = 'מפענח ושומר...';
      var prevKey;
      try {
        VC.sweeping = true; prevKey = VC.key; VC.key = key;
        var dm = vcInMap(S.clients); if (dm) S.clients = await dm;
        VC.on = false;
        await vcSaveT('settings', Object.assign({}, m, { on: false, done: false, at: Date.now() }));
        await vcResaveClients(function(a, b){ err.textContent = 'מפענח לקוחות ' + a + ' מתוך ' + b + '...'; });
        await vcSaveT('settings', Object.assign({}, m, { on: false, done: true, at: Date.now() }));
        try { await vcIdb('readwrite', function(st){ return st.delete('vc'); }); } catch (e) {}
        VC.key = null; VC.sweeping = false; return true;
      } catch (e) { VC.sweeping = false; VC.on = true; VC.key = prevKey; err.textContent = 'הביטול נכשל'; return false; }
    });
    if (r) try { audLog('בוטלה הצפנת סיסמאות'); } catch (e) {}
    if (r) toast('ההצפנה בוטלה. הסיסמאות שמורות רגיל');
    vcLabel();
  }
  function vcLabel(){ var b = document.getElementById('bVc'); if (b) { var lab = b.querySelector('.smt'); var t = VC.on ? (VC.key ? 'הצפנת סיסמאות ✓ פעילה' : 'הצפנת סיסמאות (נעולה במכשיר)') : 'הפעלת הצפנת סיסמאות'; if (lab) lab.textContent = t; else b.textContent = t; } }
  window.VCX = { state: function(){ return { on: VC.on, key: !!VC.key }; } };
  /* מעקב: ברגע שמסמך ההצפנה מגיע מהענן, מפעילים. במכשיר בלי מפתח מבקשים ביטוי */
  setInterval(function(){
    var m = vcMeta(), on = !!(m && m.on);
    if (m) VC.on = on;
    if (vcNeed(m) && !VC.key) { if (!VC.loading) { VC.loading = true; vcLoadKey().then(function(ok){ VC.loading = false; if (ok) { var cur = vcInMap(S.clients); if (cur) cur.then(function(mm){ S.clients = mm; renderAll(); }); vcLabel(); } else vcAsk(); }); } }
    vcLabel(); vcSweep();
  }, 1500);
  (function(){ var b = document.getElementById('bVc'); if (b) b.addEventListener('click', function(){ if (VC.on) vcDisable(); else vcEnable(); }); })();
