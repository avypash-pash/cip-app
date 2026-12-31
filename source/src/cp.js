  /* ---------- client portal: public link with the client's systems and invoices ---------- */
  var CP = { busy: false };
  function cpOk(){ return !!(window.FBX && FBX.pubc && FBX.user && FBX.user()); }
  function cpUrl(tok){ return location.origin + '/c.html?t=' + tok; }
  function cpTok(){ var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a).map(function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function cpStr(v){ return String(v == null ? '' : v).trim().slice(0, 200); }
  function cpRows(list){ return list.map(function(r){ return { k: r[0], v: cpStr(r[1]), s: !!r[2] }; }).filter(function(r){ return r.v; }); }
  function cpSystem(title, o){
    var rows = cpRows([['מקליט / מותג', o.recorder], ['מספר סידורי', o.serial], ['שם משתמש מערכת', o.sysUser || o.camUser], ['סיסמת מערכת', o.sysPass, 1], ['סיסמת מצלמות', o.camPass, 1],
      ['IP קבוע חיצוני', o.extIp], ['IP קבוע פנימי', o.intIp], ['פורט שרת', o.port], ['פורט דפדפן', o.webPort], ['שם משתמש אפליקציה', o.appUser], ['סיסמת אפליקציה', o.appPass, 1]]);
    (o.logins || o.camLogins || []).forEach(function(l, i){
      var det = [l.ip ? 'IP ' + l.ip : '', l.u ? 'משתמש ' + l.u : '', l.s ? 'מס׳ סידורי ' + l.s : ''].filter(Boolean).join(' · ');
      var r = { k: cpStr(l.n) || ('מצלמה ' + (i + 1)), v: cpStr(det), s: false };
      if (cpStr(l.p)) r.p = cpStr(l.p);
      if (r.v || r.p) rows.push(r);
    });
    return rows.length ? { title: title, rows: rows } : null;
  }
  function cpSnap(c){
    var secs = [], add = function(x){ if (x) secs.push(x); };
    add(cpSystem('מערכת מצלמות', c));
    (c.xsys || []).forEach(function(x){ add(cpSystem(cpStr(x.label) || 'מערכת מצלמות נוספת', x)); });
    var al = cpRows([['קוד משתמש ראשי', c.alMain, 1]]); if (al.length) secs.push({ title: 'אזעקה', rows: al });
    var ic = cpRows([['סוג האינטרקום / חברה', c.icBrand], ['משתמש', c.icUser], ['סיסמה', c.icPass, 1]]);
    (c.icPanels || []).concat(c.icScreens || []).forEach(function(d){
      var det = [d.m, d.ip ? 'IP ' + d.ip : '', d.u ? 'משתמש ' + d.u : '', d.s ? 'מס׳ סידורי ' + d.s : ''].filter(Boolean).join(' · ');
      var r = { k: cpStr(d.n) || 'מכשיר', v: cpStr(det), s: false }; if (cpStr(d.p)) r.p = cpStr(d.p); if (r.v || r.p) ic.push(r);
    });
    if (ic.length) secs.push({ title: 'אינטרקום', rows: ic });
    var rt = cpRows([['כתובת IP', c.rtIp], ['משתמש', c.rtUser], ['סיסמה', c.rtPass, 1]]); if (rt.length) secs.push({ title: 'ראוטר', rows: rt });
    var docs = (c.docs || []).filter(function(d){ return ['305', '320', '400', '330'].indexOf(String(d.type)) >= 0 && d.mode !== 'demo' && d.url && /^https:\/\//.test(d.url); })
      .sort(function(a, b){ return (b.at || 0) - (a.at || 0); })
      .map(function(d){ return { t: cpStr((d.typeName || 'מסמך') + (d.number ? ' ' + d.number : '')), date: new Date(d.at || 0).toLocaleDateString('he-IL'), total: Number(d.total) || 0, url: d.url }; });
    var b = biz();
    return { clientName: cpStr(c.name), bizName: cpStr(b.name), bizPhone: cpStr(b.phone), bizEmail: cpStr(b.email), sections: secs, docs: docs, reqs: srMirror(c), slots: (window.slotsFree ? window.slotsFree() : []), guides: (window.guidesFor ? window.guidesFor(c) : []), flow: isSvc(c.status) ? [] : flStages(c).filter(function(x){ return x.k !== 'pay' && x.k !== 'meet'; }).map(function(x){ return { t: x.t, d: !!x.d }; }) };
  }
  function cpSigOf(d){ var x = JSON.stringify(d), a = 2166136261, b = 5381; for (var i = 0; i < x.length; i++) { var ch = x.charCodeAt(i); a = Math.imul(a ^ ch, 16777619) >>> 0; b = (Math.imul(b, 33) + ch) >>> 0; } return 'h' + x.length + '.' + a.toString(36) + b.toString(36); }
  var CP_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function cpCodeGen(){ var a = new Uint8Array(8); crypto.getRandomValues(a); return Array.from(a).map(function(x){ return CP_CH.charAt(x % CP_CH.length); }).join(''); }
  function cpSrvSplit(d){
    var secrets = {}, n = 0;
    (d.sections || []).forEach(function(sc, i){ (sc.rows || []).forEach(function(r, j){
      var o = {};
      if (r.s) { o.v = r.v; r.v = ''; r.e = 1; }
      if (r.p) { o.p = r.p; r.p = ''; r.pe = 1; }
      if (o.v != null || o.p != null) { secrets[i + '_' + j] = o; n++; }
    }); });
    if (n) d.enc = { kind: 'srv' };
    return { pub: d, secrets: secrets };
  }
  function cpSigGet(){ try { return JSON.parse(localStorage.getItem('cip-cpsig') || '{}'); } catch (e) { return {}; } }
  function cpSigSet(tok, sig){ var m = cpSigGet(); m[tok] = sig; try { localStorage.setItem('cip-cpsig', JSON.stringify(m)); } catch (e) {} }
  function cpB64(u8){ var b = ''; for (var i = 0; i < u8.length; i++) b += String.fromCharCode(u8[i]); return btoa(b); }
  function cpIdOf(c){ var d = String(c.taxId || '').replace(/\D/g, ''); return d.length >= 7 && d.length <= 9 ? ('000000000' + d).slice(-9) : ''; }
  function cpPinOf(c){ return cpIdOf(c) || c.cpPin || ''; }
  function cpPinGen(){ var a = new Uint32Array(1); crypto.getRandomValues(a); return String(100000 + (a[0] % 900000)); }
  async function cpKey(pin, salt, it){ var km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']); }
  async function cpEncrypt(d, pin, kind){
    var salt = crypto.getRandomValues(new Uint8Array(16)), IT = 250000, key = await cpKey(pin, salt, IT), n = 0;
    async function enc(txt){ var iv = crypto.getRandomValues(new Uint8Array(12)); var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(txt))); return cpB64(iv) + '.' + cpB64(ct); }
    for (var i = 0; i < (d.sections || []).length; i++) { var rows = d.sections[i].rows || [];
      for (var j = 0; j < rows.length; j++) { var r = rows[j];
        if (r.s) { r.v = await enc(r.v); r.e = 1; n++; }
        if (r.p) { r.p = await enc(r.p); r.pe = 1; n++; } } }
    if (n) d.enc = { salt: cpB64(salt), it: IT, kind: kind };
    return d;
  }
  /* שדות שעדיין מוצפנים אחרי הפתיחה (למשל הוצפנו במפתח אחר). מחזיר את שמותיהם כדי שאפשר יהיה להקליד אותם מחדש */
  function cpLockedFields(o, path, out){
    out = out || [];
    if (typeof o === 'string') { if (path === 'cpCode') return out; if (typeof VCOK !== 'undefined' ? VCOK.test(o) : o.slice(0, 4) === 'vc1:') out.push(path || '?'); return out; }
    if (Array.isArray(o)) { o.forEach(function(v, i){ cpLockedFields(v, (path || '') + '[' + (i + 1) + ']', out); }); return out; }
    if (o && typeof o === 'object') Object.keys(o).forEach(function(k){ cpLockedFields(o[k], path ? path + '.' + k : k, out); });
    return out;
  }
  function cpAssertOpen(o){ var f = cpLockedFields(o, '', []); if (f.length) throw new Error('הסיסמאות נעולות או לא ניתנות לפענוח בשדות: ' + f.slice(0, 6).join(', ') + '. פתח את הסיסמאות עם הביטוי או הקלד אותן מחדש בעריכה'); }
  async function cpPush(c, force){
    var cur = S.clients.get(c.id) || c;
    cpAssertOpen(cur);
    if (cur.cpSrv || !cur.cpToken) return cpPushSrv(cur, force);
    if (!cur.cpPin) { cur = Object.assign({}, cur, { cpPin: cpPinGen() }); save('clients', cur); }
    var tok = cur.cpToken, d = cpSnap(cur), sig = cpSigOf(d);
    var pin = cpPinOf(cur), pubD = await cpEncrypt(JSON.parse(JSON.stringify(d)), pin, cpIdOf(cur) ? 'id' : 'code');
    if (!tok) { tok = cpTok(); await FBX.pubc.set(tok, Object.assign({ createdAt: Date.now(), updatedAt: Date.now() }, pubD), false); save('clients', Object.assign({}, cur, { cpToken: tok })); cpSigSet(tok, sig); return tok; }
    if (force || cpSigGet()[tok] !== sig) { await FBX.pubc.set(tok, Object.assign({ updatedAt: Date.now() }, pubD), true); cpSigSet(tok, sig); }
    var c3 = S.clients.get(c.id) || cur; if (c3.cpPinUsed !== pin) save('clients', Object.assign({}, c3, { cpPinUsed: pin }));
    return tok;
  }
  /* מצב שרת: כל התוכן האישי נשמר רק בשרת ונמסר אחרי כניסה. במסמך הציבורי נשארים רק פרטי העסק */
  function cpSigS(d){ return cpSigOf(d) + 'v2'; }
  function cpPubOnly(d){
    var pub = { enc: { kind: 'srv', full: 1 } };
    Object.keys(d).forEach(function(k){
      if (k === 'bizName' || k === 'bizPhone' || k === 'bizEmail') pub[k] = d[k];
      else if (Array.isArray(d[k])) pub[k] = [];
      else if (typeof d[k] === 'string') pub[k] = '';
      else pub[k] = null;
    });
    return pub;
  }
  async function cpPushSrv(cur, force){
    var isNew = !cur.cpToken, tok = isNew ? cpTok() : cur.cpToken, code = isNew ? cpCodeGen() : '';
    var d = cpSnap(cur), sig = cpSigS(d);
    if (!isNew && !force && cpSigGet()[tok] === sig) return tok;
    var arg = { token: tok, content: JSON.parse(JSON.stringify(d)) }; if (isNew) arg.code = code;
    await FBX.fn('portalSave', arg);
    var pub = cpPubOnly(d);
    if (isNew) {
      await FBX.pubc.set(tok, Object.assign({ createdAt: Date.now(), updatedAt: Date.now() }, pub), false);
      var c2 = S.clients.get(cur.id) || cur; save('clients', Object.assign({}, c2, { cpToken: tok, cpSrv: true, cpCode: code, cpCodeAt: Date.now() }));
    } else await FBX.pubc.set(tok, Object.assign({ updatedAt: Date.now() }, pub), true);
    cpSigSet(tok, sig); return tok;
  }
  function cpSync(){
    if (CP.busy || !cpOk()) return;
    var todo = Array.from(S.clients.values()).filter(function(c){ return c.cpToken && (c.cpSrv ? cpSigGet()[c.cpToken] !== cpSigS(cpSnap(c)) : (!c.cpPin || c.cpPinUsed !== cpPinOf(c) || cpSigGet()[c.cpToken] !== cpSigOf(cpSnap(c)))); })[0];
    if (!todo) return;
    CP.busy = true;
    cpPush(todo, true).catch(function(e){ CP.lastErr = e; }).then(function(){ CP.busy = false; });
  }
  (function(){ var st = document.createElement('style'); st.textContent = '#cpDlg{position:fixed;inset:0;z-index:95;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px 14px 28px}#cpDlg .box{background:#fff;color:#12263f;width:min(560px,100%);border-radius:22px;padding:22px;margin-top:6vh}#cpDlg h3{margin:0 0 8px;font-size:1.3rem}#cpDlg .sub{color:#5b6b7c;margin-bottom:12px;line-height:1.5}#cpDlg .warn{background:rgba(201,138,27,.14);color:#6e4700;border-radius:12px;padding:10px 12px;margin:10px 0;line-height:1.5}#cpDlg input{box-sizing:border-box;width:100%;border:0;border-bottom:1.5px solid #b9c6d2;background:transparent;padding:10px 2px;font:inherit;direction:ltr;min-height:46px}#cpDlg .acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}#cpDlg .acts .btn{min-height:50px;border-radius:14px;justify-content:center}#cpDlg .err{color:#a63d2a;margin:8px 0}'; document.head.appendChild(st); })();

  /* ---------- בדיקת הצפנה של כל קישורי הלקוחות הקיימים ---------- */
  function cpClass(d){
    if (!d) return 'missing';
    var sec = 0, plain = 0;
    (d.sections || []).forEach(function(sc){ (sc.rows || []).forEach(function(r){
      if (r.s) { sec++; if (!r.e) plain++; }
      if (r.p) { sec++; if (!r.pe) plain++; }
    }); });
    if (!sec) return 'none';
    return plain ? 'plain' : 'enc';
  }
  async function cpAudit(fix, box){
    var list = Array.from(S.clients.values()).filter(function(c){ return c.cpToken; }), res = { enc: [], plain: [], none: [], missing: [], err: [] };
    for (var i = 0; i < list.length; i++) {
      var c = list[i], d = null;
      box.textContent = 'בודק ' + (i + 1) + ' מתוך ' + list.length + '…';
      try { var sn = await FBX.pubc.get(c.cpToken); d = sn && sn.exists() ? sn.data() : null; } catch (e) { res.err.push({ c: c, m: String((e && (e.code || e.message)) || e) }); continue; }
      var k = cpClass(d);
      if (k === 'plain' && fix) {
        try { await cpPush(c, true); var sn2 = await FBX.pubc.get(c.cpToken); k = cpClass(sn2 && sn2.exists() ? sn2.data() : null); if (k === 'plain') res.err.push({ c: c, m: 'נשאר לא מוצפן אחרי הניסיון' }); }
        catch (e2) { res.err.push({ c: c, m: String((e2 && (e2.code || e2.message)) || e2) }); }
      }
      (res[k] || res.err).push(c);
    }
    return res;
  }
  function cpAuditOpen(){
    var old = document.getElementById('cpAu'); if (old) old.remove();
    var out = h('div', { class: 'sub', role: 'status', text: 'לחץ "בדוק" כדי לקרוא את מסמכי הקישור האמיתיים.' });
    var cpLeg = function(){ return Array.from(S.clients.values()).filter(function(c){ return c.cpToken && !c.cpSrv; }); };
    var mig = h('button', { class: 'btn', type: 'button', text: 'העבר קישורים ישנים לגרסה המאובטחת (' + cpLeg().length + ')' }), migSure = false;
    if (!cpLeg().length) mig.hidden = true;
    mig.addEventListener('click', async function(){
      var list = cpLeg(); if (!list.length) return;
      if (!migSure) { migSure = true; mig.textContent = 'לחץ שוב לאישור: ' + list.length + ' לקוחות יקבלו קישור וקוד חדשים'; setTimeout(function(){ migSure = false; try { mig.textContent = 'העבר קישורים ישנים לגרסה המאובטחת (' + cpLeg().length + ')'; } catch (e) {} }, 6000); return; }
      migSure = false; mig.disabled = true; var ok = 0, bad = 0;
      for (var i = 0; i < list.length; i++) { out.textContent = 'מעביר ' + (i + 1) + ' מתוך ' + list.length + '…'; try { await cpRenew(list[i]); ok++; } catch (e) { bad++; } }
      out.textContent = 'הועברו ' + ok + (bad ? ', נכשלו ' + bad : '') + '. הקישורים הישנים בוטלו. פתח כל לקוח ושלח לו את הקישור והקוד החדשים בנפרד.';
      mig.textContent = 'העבר קישורים ישנים לגרסה המאובטחת (' + cpLeg().length + ')'; mig.disabled = false; if (!cpLeg().length) mig.hidden = true;
    });
    var enc2 = h('button', { class: 'btn', type: 'button', text: 'הצפן בשרת את כל הפורטלים הקיימים' });
    enc2.addEventListener('click', async function(){
      if (!cpOk()) { out.textContent = 'צריך להיות מחובר לחשבון.'; return; }
      var list = Array.from(S.clients.values()).filter(function(c){ return c.cpToken && c.cpSrv; });
      if (!list.length) { out.textContent = 'אין קישורי לקוחות מאובטחים לעדכן.'; return; }
      enc2.disabled = true; var ok = 0, skip = [], bad = 0;
      for (var i = 0; i < list.length; i++) {
        out.textContent = 'מצפין בשרת ' + (i + 1) + ' מתוך ' + list.length + '…';
        var cur = S.clients.get(list[i].id) || list[i];
        try { cpAssertOpen(cur); } catch (e0) { skip.push(cur.name || cur.id); continue; }
        try { await cpPushSrv(cur, true); ok++; } catch (e1) { bad++; }
      }
      out.textContent = 'הוצפנו בשרת ' + ok + ' מתוך ' + list.length + (skip.length ? '. דולגו כי יש בהם סיסמאות נעולות: ' + skip.slice(0, 6).join(', ') : '') + (bad ? '. נכשלו ' + bad : '') + '. הקישורים והקודים לא השתנו.';
      enc2.disabled = false;
    });
    var go = h('button', { class: 'btn primary', type: 'button', text: 'בדוק' }), fx = h('button', { class: 'btn', type: 'button', text: 'בדוק והצפן את מה שלא מוצפן' }), cl = h('button', { class: 'btn ghost', type: 'button', text: 'סגור' });
    var dlg = h('div', { id: 'cpAu', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'בדיקת הצפנת קישורים' }, h('div', { class: 'askbox' },
      h('h3', { text: 'בדיקת הצפנת קישורי לקוחות' }), out, h('div', { class: 'invbtns' }, go, fx, mig, enc2, cl)));
    cl.addEventListener('click', function(){ dlg.remove(); });
    dlg.addEventListener('click', function(e){ if (e.target === dlg) dlg.remove(); });
    var run = async function(fix){
      if (!cpOk()) { out.textContent = 'צריך להיות מחובר לחשבון.'; return; }
      go.disabled = fx.disabled = true;
      try {
        var r = await cpAudit(fix, out);
        out.textContent = '';
        var line = function(t, bad){ out.append(h('div', { style: 'padding:3px 0' + (bad ? ';color:#b3261e;font-weight:700' : '') , text: t })); };
        line('קישורים שנבדקו: ' + (r.enc.length + r.plain.length + r.none.length + r.missing.length + r.err.length));
        line('מוצפנים (דורשים קוד): ' + r.enc.length);
        line('בלי סיסמאות בכלל (אין מה להצפין): ' + r.none.length);
        line('לא מוצפנים, עם סיסמאות גלויות: ' + r.plain.length, r.plain.length > 0);
        if (r.missing.length) line('קישור שהמסמך שלו נמחק: ' + r.missing.length);
        if (r.err.length) line('שגיאות: ' + r.err.length, true);
        r.plain.slice(0, 8).concat(r.err.map(function(x){ return x.c; }).slice(0, 8)).forEach(function(c){ line('· ' + (c.name || c.id)); });
        r.err.slice(0, 3).forEach(function(x){ line('שגיאה: ' + x.m, true); });
        if (r.plain.length && !fix) line('לחץ "בדוק והצפן" כדי להצפין אותם עכשיו.');
        if (!r.plain.length && !r.err.length) line('הכל תקין.');
      } catch (e) { out.textContent = 'הבדיקה נכשלה: ' + String((e && (e.code || e.message)) || e); }
      go.disabled = fx.disabled = false;
    };
    go.addEventListener('click', function(){ run(false); }); fx.addEventListener('click', function(){ run(true); });
    document.body.append(dlg);
  }
  (function(){ var b = document.getElementById('bCpAu'); if (b) b.addEventListener('click', cpAuditOpen); })();
  async function cpRenew(c){
    cpAssertOpen(S.clients.get(c.id) || c);
    try { audLog('חידוש קישור לקוח'); } catch (e) {}
    var tok = c.cpToken;
    /* קודם מבטלים את הגישה בשרת. אם זה נכשל, עוצרים ולא נוגעים בכלום, כדי שלא תישאר גישה ישנה פעילה */
    if (tok) { await FBX.fn('portalDelete', { token: tok }); await FBX.pubc.del(tok); }
    var c2 = S.clients.get(c.id) || c, n = Object.assign({}, c2);
    ['cpToken', 'cpSrv', 'cpCode', 'cpCodeAt', 'cpPin', 'cpPinUsed'].forEach(function(k){ delete n[k]; });
    save('clients', n);
    return cpPushSrv(n, true);
  }
  function cpOpen(c){
    if (!c) return;
    var old = document.getElementById('cpDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'cpDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    box.append(h('h3', { text: 'קישור אישי ללקוח' }), h('div', { class: 'sub', text: 'יוצר קישור…' }));
    if (!cpOk()) { box.textContent = ''; box.append(h('h3', { text: 'אין חיבור' }), h('div', { class: 'sub', text: 'צריך להיות מחובר לחשבון כדי ליצור קישור.' }), h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }))); return; }
    cpPush(c, true).then(function(tok){
      var cur = S.clients.get(c.id) || c, url = cpUrl(tok), ph = waPhone(cur.phone);
      var snap = cpSnap(cur), nsys = snap.sections.length, ndoc = snap.docs.length;
      var msg = 'שלום' + (cur.name ? ' ' + cur.name : '') + ', זה הקישור האישי שלך אצל ' + (biz().name || 'C.I.P') + ', עם פרטי המערכות והחשבוניות שלך:\n' + url;
      var inp = h('input', { type: 'text', readonly: 'readonly', value: url, 'aria-label': 'קישור' });
      box.textContent = '';
      if (cur.cpSrv) {
        var stEl = h('div', { class: 'warn', text: 'בודק מצב גישה…' }), codeBox = h('div', { style: 'font-size:1.6rem;font-weight:800;letter-spacing:.25em;direction:ltr;text-align:center;padding:6px 0', text: (cur.cpCode && cur.cpCode.slice(0, 4) !== 'vc1:') ? cur.cpCode : '' });
        var codeActs = h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'שלח קוד בוואטסאפ (בנפרד)', on: { click: function(){ if (!ph) { toast('חסר טלפון ללקוח'); return; } window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent('קוד הכניסה הראשונה לפרטי המערכות שלך: ' + cur.cpCode + '\nבכניסה הראשונה תבחר סיסמה אישית. הקוד בתוקף 7 ימים.'), '_blank', 'noopener'); } } }));
        function fdt(ms){ return new Date(ms).toLocaleDateString('he-IL') + ' ' + new Date(ms).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); }
        FBX.fn('portalInfo', { token: tok }).then(function(i){
          var t2 = '';
          if (!i || !i.exists) t2 = 'לא נמצאו נתוני גישה בשרת. צור קישור חדש.';
          else if (i.lockUntil > Date.now()) t2 = 'הקישור נעול עד ' + fdt(i.lockUntil) + ' בגלל ניסיונות שגויים.';
          else if (i.pwSet) t2 = 'הלקוח הגדיר סיסמה אישית' + (i.lastOpen ? '. כניסה אחרונה: ' + fdt(i.lastOpen) : '') + '. אם שכח, לחץ "קישור וקוד חדשים".';
          else if (i.codeActive) t2 = 'ממתין לכניסה ראשונה. הקוד בתוקף עד ' + new Date(i.codeExp).toLocaleDateString('he-IL') + '.';
          else t2 = 'תוקף הקוד הראשוני פג. לחץ "קישור וקוד חדשים".';
          stEl.textContent = t2;
          if (i && i.exists && i.pwSet) { codeBox.hidden = true; codeActs.hidden = true; }
        }, function(){ stEl.textContent = 'לא הצלחתי לבדוק את מצב הגישה (אין חיבור לשרת).'; });
        box.append(h('h3', { text: 'קישור אישי ל' + (cur.name || 'לקוח') }),
          h('div', { class: 'sub', text: 'הלקוח רואה את פרטי המערכות (' + nsys + ') והחשבוניות והקבלות (' + ndoc + '). לא מוצגים סכומי עסקה, רווח, עלויות, הערות פנימיות או קוד מתקין. הדף מתעדכן לבד כשאתה משנה את הלקוח.' }),
          h('div', { class: 'sub', text: 'הסיסמאות לא נמצאות בדף עצמו. הלקוח נכנס עם הקוד הראשוני, בוחר סיסמה אישית (8 תווים לפחות, עם אות אחת לפחות), ומשם נכנס רק איתה. אחרי 5 ניסיונות שגויים הקישור ננעל לשעה.' }),
          stEl, codeBox, codeActs, inp,
          h('div', { class: 'acts' },
            h('button', { class: 'btn primary', type: 'button', text: 'העתק קישור', on: { click: function(ev){ inp.select(); var b2 = ev.currentTarget, ok = function(){ b2.textContent = 'הועתק'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function(){ try { document.execCommand('copy'); ok(); } catch (e) {} }); else { try { document.execCommand('copy'); ok(); } catch (e) {} } } } }),
            h('button', { class: 'btn', type: 'button', text: 'שלח בוואטסאפ', on: { click: function(){ if (!ph) { toast('חסר טלפון ללקוח'); return; } window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'); } } }),
            h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }),
            confirmBtn('קישור וקוד חדשים', function(){ cpRenew(cur).then(function(){ toast('נוצרו קישור וקוד חדשים. הקישור הישן בוטל'); close(); cpOpen(S.clients.get(c.id) || c); }, function(e){ toast('הפעולה נכשלה: ' + String((e && (e.message || e.code)) || '').slice(0, 80)); }); }),
            confirmBtn('בטל את הקישור', function(){ FBX.fn('portalDelete', { token: tok }).then(function(){ return FBX.pubc.del(tok); }).then(function(){ var c2 = S.clients.get(c.id) || c, n = Object.assign({}, c2); delete n.cpToken; delete n.cpSrv; delete n.cpCode; delete n.cpCodeAt; save('clients', n); toast('הקישור בוטל'); close(); }, function(){ toast('הביטול נכשל'); }); })));
        return;
      }
      box.append(h('h3', { text: 'קישור אישי ל' + (cur.name || 'לקוח') }),
        h('div', { class: 'sub', text: 'הלקוח רואה את פרטי המערכות (' + nsys + ') והחשבוניות והקבלות (' + ndoc + '). לא מוצגים סכומי עסקה, רווח, עלויות, הערות פנימיות או קוד מתקין. הדף מתעדכן לבד כשאתה משנה את הלקוח.' }),
        h('div', { class: 'warn', text: cpIdOf(cur) ? 'סיסמאות המערכות בדף מוצפנות. הלקוח יפתח אותן בהקלדת מספר תעודת הזהות שלו (שמור בכרטיס). אין קוד לשלוח.' : 'סיסמאות המערכות בדף מוצפנות. אין מספר זהות בכרטיס הלקוח, ולכן נוצר קוד אקראי. שלח אותו בהודעה נפרדת, או הוסף ת״ז בכרטיס והקישור יתעדכן לבד.' }),
        cpIdOf(cur) ? h('span') : h('div', { style: 'font-size:1.6rem;font-weight:800;letter-spacing:.25em;direction:ltr;text-align:center;padding:6px 0', text: cur.cpPin || '' }),
        cpIdOf(cur) ? h('span') : h('div', { class: 'acts' },
          h('button', { class: 'btn', type: 'button', text: 'שלח קוד בוואטסאפ (בנפרד)', on: { click: function(){ if (!ph) { toast('חסר טלפון ללקוח'); return; } window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent('קוד הגישה לפרטי המערכות שלך: ' + cur.cpPin), '_blank', 'noopener'); } } }),
          confirmBtn('קוד חדש', function(){ var c2 = S.clients.get(c.id) || c; save('clients', Object.assign({}, c2, { cpPin: cpPinGen() })); cpPush(c2, true).then(function(){ toast('נוצר קוד חדש. הקוד הישן לא יעבוד יותר'); close(); cpOpen(c); }, function(){ toast('הפעולה נכשלה'); }); })),
        inp,
        h('div', { class: 'acts' },
          h('button', { class: 'btn primary', type: 'button', text: 'העתק קישור', on: { click: function(ev){ inp.select(); var b2 = ev.currentTarget, ok = function(){ b2.textContent = 'הועתק'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function(){ try { document.execCommand('copy'); ok(); } catch (e) {} }); else { try { document.execCommand('copy'); ok(); } catch (e) {} } } } }),
          h('button', { class: 'btn', type: 'button', text: 'שלח בוואטסאפ', on: { click: function(){ if (!ph) { toast('חסר טלפון ללקוח'); return; } window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'); } } }),
          h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }),
          confirmBtn('העבר לקישור מאובטח', function(){ cpRenew(cur).then(function(){ toast('נוצר קישור מאובטח חדש עם קוד ראשוני. הקישור הישן בוטל'); close(); cpOpen(S.clients.get(c.id) || c); }, function(e){ toast('הפעולה נכשלה: ' + String((e && (e.message || e.code)) || '').slice(0, 80)); }); }),
          confirmBtn('בטל את הקישור', function(){ FBX.pubc.del(tok).then(function(){ var c2 = S.clients.get(c.id) || c, n = Object.assign({}, c2); delete n.cpToken; save('clients', n); toast('הקישור בוטל'); close(); }, function(){ toast('הביטול נכשל'); }); })));
    }, function(e){
      box.textContent = '';
      var denied = e && (e.code === 'permission-denied' || /permission|insufficient/i.test(String(e.message || '')));
      box.append(h('h3', { text: 'לא הצלחתי ליצור קישור' }), h('div', { class: 'err', text: denied ? 'חסרה הרשאה ב־Firebase. צריך להוסיף את כלל publicClients בכללי Firestore ולהפעיל Publish.' : 'שגיאה: ' + String((e && (e.message || e.code)) || 'לא ידועה').slice(0, 140) }), h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
    });
  }
  (function(){ var b = document.getElementById('dPortal'); if (b) b.addEventListener('click', function(){ cpOpen(S.clients.get(UI.sel)); }); })();
