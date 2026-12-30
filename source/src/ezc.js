  /* ---------- EasyCount (EZcount) API: issue documents, preview first ---------- */
  var EZK = 'cip-ez';
  function ezEmpty(){ return { mode: 'demo', proxy: '', demo: { key: '', email: '' }, real: { key: '', email: '' } }; }
  function ezGet(){
    /* מפתחות EasyCount נשמרים רק בשרת המאובטח. מהמכשיר נשמר רק מצב העבודה (בדיקה/אמיתי) */
    try { var o = JSON.parse(localStorage.getItem(EZK) || '{}'), r = ezEmpty(); r.mode = o.mode === 'real' ? 'real' : 'demo'; return r; } catch (e) { return ezEmpty(); }
  }
  function ezSet(o){ try { localStorage.setItem(EZK, JSON.stringify({ mode: o && o.mode === 'real' ? 'real' : 'demo' })); } catch (e) {} }
  (function(){ try { var z = JSON.parse(localStorage.getItem(EZK) || '{}'); if (z.key || z.email || z.proxy || z.demo || z.real) ezSet(z); } catch (e) {} })();
  /* ---------- מפתחות בשרת מאובטח (Cloud Functions + Secret Manager) ---------- */
  var SRV = window.CIP_SRV = { st: null, busy: false, at: 0 };
  SRV.check = async function(manual){
    if (SRV.busy || !window.FBX || !FBX.fn || !FBX.user || !FBX.user()) return null;
    SRV.busy = true;
    try {
      var r = await FBX.fn('status'); SRV.st = r && r.ok ? r : null; SRV.at = Date.now();
      if (SRV.st) {
        var wiped = [];
        var lk = window.CIP_AK ? CIP_AK.get() : ''; if (lk && (/^sk-/.test(lk) ? SRV.st.claude : SRV.st.gemini)) { CIP_AK.set(''); wiped.push('מפתח ה־AI'); }
        var z = ezGet(), ch = false;
        if (SRV.st.ezReal && (z.real.key || z.real.email)) { z.real = { key: '', email: '' }; ch = true; wiped.push('מפתח EasyCount האמיתי'); }
        if (SRV.st.ezDemo && (z.demo.key || z.demo.email)) { z.demo = { key: '', email: '' }; ch = true; wiped.push('מפתח EasyCount לבדיקה'); }
        if (SRV.st.ezReal && !SRV.st.ezDemo && z.mode === 'demo' && !z.demo.key) { z.mode = 'real'; ch = true; }
        if (ch) ezSet(z);
        if (wiped.length) toast('המפתחות עברו לשרת המאובטח ונמחקו מהמכשיר: ' + wiped.join(', '));
        else if (manual) toast('השרת מחובר: Gemini ' + (SRV.st.gemini ? '✓' : '✗') + ' · Claude ' + (SRV.st.claude ? '✓' : '✗') + ' · EasyCount אמיתי ' + (SRV.st.ezReal ? '✓' : '✗') + ' · בדיקה ' + (SRV.st.ezDemo ? '✓' : '✗') + ' · הצפנת פורטל ' + (SRV.st.portalKey === undefined ? '?' : (SRV.st.portalKey ? '✓' : '✗')) + ' · אימות דו־שלבי בשרת ' + (SRV.st.mfaGuard === 'error' ? '✗' : (SRV.st.mfaGuard === 'ok' ? '✓' : '?')));
      } else if (manual) toast('השרת לא ענה');
    } catch (e) {
      SRV.st = null;
      if (manual) toast('השרת עדיין לא מוגדר (' + String((e && (e.code || e.message)) || e).slice(0, 60) + ')');
    }
    SRV.busy = false; try { ezSettingsLabel(); } catch (e2) {}
    return SRV.st;
  };
  (function(){ var n = 0, iv = setInterval(function(){ n++; if (window.FBX && FBX.user && FBX.user()) { clearInterval(iv); setTimeout(function(){ SRV.check(false); }, 1500); } else if (n > 60) clearInterval(iv); }, 2000); })();
  function srvErr(e){ var c = String((e && e.code) || ''); return { api: true, message: (e && e.message) ? String(e.message).replace(/^functions\//, '') : c }; }
  var EZ_TYPES = [{ v: 305, t: 'חשבונית מס', pay: false }, { v: 320, t: 'חשבונית מס קבלה', pay: true }, { v: 400, t: 'קבלה', pay: true }, { v: 330, t: 'חשבונית מס זיכוי', pay: false }];
  var EZ_QUOTE = { v: 9999, t: 'הצעת מחיר', pay: false };
  var EZ_PAY = [{ v: 1, t: 'מזומן' }, { v: 2, t: 'המחאה' }, { v: 3, t: 'כרטיס אשראי' }, { v: 4, t: 'העברה בנקאית' }];
  var EZ_BRIDGE = "function doPost(e) {\n  var r = JSON.parse(e.postData.contents);\n  var base = r.mode === 'real' ? 'https://api.ezcount.co.il' : 'https://demo.ezcount.co.il';\n  var res = UrlFetchApp.fetch(base + '/api/createDoc', {\n    method: 'post', contentType: 'application/json',\n    payload: JSON.stringify(r.body), muteHttpExceptions: true\n  });\n  return ContentService.createTextOutput(res.getContentText())\n    .setMimeType(ContentService.MimeType.JSON);\n}\n";
  /* הורדה / שיתוף של קובץ ה-PDF שהופק. השרת מביא את הקובץ מ-EasyCount ורק מכתובות שלהם */
  async function ezPdfBlob(url){
    var r = await FBX.fn('ez', { action: 'pdf', url: url }), bin = atob(r.b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: 'application/pdf' });
  }
  function ezPdfBtn(txt, url, name, share, sm){
    var b = h('button', { class: 'btn ' + (sm ? 'sm' : (share ? 'ghost' : 'primary')), type: 'button', text: txt });
    b.addEventListener('click', async function(){
      if (b.disabled) return; b.disabled = true; var t0 = b.textContent; b.textContent = 'מכין קובץ...';
      var fn = safeName(name || 'מסמך') + '.pdf';
      try {
        var blob = await ezPdfBlob(url), file = new File([blob], fn, { type: 'application/pdf' });
        if (share && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: fn }); }
        else if (share) { toast('השיתוף לא נתמך בדפדפן הזה, השתמש ב"הורד PDF"'); }
        else { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fn; document.body.append(a); a.click(); setTimeout(function(){ a.remove(); URL.revokeObjectURL(a.href); }, 5000); toast('הקובץ ירד: ' + fn); }
      } catch (e) {
        if (!(e && e.name === 'AbortError')) { toast('ההורדה נכשלה, נפתח לצפייה'); try { window.open(url, '_blank', 'noopener'); } catch (e2) {} }
      }
      b.disabled = false; b.textContent = t0;
    });
    return b;
  }
  function ezBase(env){ return env === 'real' ? 'https://api.ezcount.co.il' : 'https://demo.ezcount.co.il'; }
  function ezDate(d){ d = d || new Date(); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function ezCss(){
    if (document.getElementById('ezxCss')) return;
    var st = document.createElement('style'); st.id = 'ezxCss';
    st.textContent = [
      '.ezx-ribbon{border-radius:12px;padding:8px 12px;font-weight:600;text-align:center;border:1px solid}',
      '.ezx-ribbon.demo{background:#eaf3ff;color:#0b3550;border-color:#9ec3ee}',
      '.ezx-ribbon.real{background:transparent;color:#1f6b3a;border-color:transparent;padding:2px 0;font-size:.88rem}',
      '.ezx-ribbon.real::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:#1f9d55;margin-inline-end:7px}',
      '.ezx-paper{background:#fff;color:#14202b;border:1px solid #cfd8e3;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:12px;box-shadow:0 2px 10px rgba(11,53,80,.1);font-size:.92rem;text-align:start}',
      '.ezx-ph{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start}',
      '.ezx-ph>div{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.ezx-pt{text-align:end}.ezx-pt b{font-size:1.15rem;color:#0b3550}',
      '.ezx-mark{display:inline-block;border:1px dashed #b45f06;color:#b45f06;border-radius:6px;padding:0 8px;font-size:.8rem;align-self:flex-end}',
      '.ezx-pc{border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:8px 0;display:flex;flex-direction:column;gap:2px}',
      '.ezx-pc small{color:#5b6b78}',
      '.ezx-paper table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}',
      '.ezx-paper th{background:#eef3f8;color:#0b3550;font-weight:600;font-size:.82rem}',
      '.ezx-paper th,.ezx-paper td{padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:start;vertical-align:top}',
      '.ezx-paper td.n,.ezx-paper th.n{text-align:end;white-space:nowrap}',
      '.ezx-tot{display:flex;flex-direction:column;gap:4px;align-self:flex-end;min-width:min(260px,100%);font-variant-numeric:tabular-nums}',
      '.ezx-tot div{display:flex;justify-content:space-between;gap:16px}',
      '.ezx-tot .g{border-top:2px solid #0b3550;padding-top:4px;font-weight:700;font-size:1.05rem;color:#0b3550}',
      '.ezx-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '@media(max-width:560px){.ezx-opts{grid-template-columns:1fr}}',
      '.ezx-opts label{display:block;margin-bottom:2px;font-size:.88rem;color:#5b6b78}',
      '.ezx-chk{display:flex;gap:10px;align-items:center;background:#f3f7fb;border:1px solid #cfd8e3;border-radius:12px;padding:10px 12px;color:#14202b;cursor:pointer}',
      '.ezx-chk input{width:auto;flex:0 0 auto}',
      '.ezx-sum{display:flex;flex-direction:column;gap:4px;background:#f3f7fb;border:1px solid #cfd8e3;border-radius:12px;padding:10px 12px;color:#14202b}',
      '.ezx-sum div{display:flex;justify-content:space-between;gap:12px}'
    ].join('');
    document.head.append(st);
  }
  function ezSettingsLabel(){ var b = document.getElementById('bEZ'); if (!b) return; var s = ezGet(); var onS = SRV.st && (s.mode === 'real' ? SRV.st.ezReal : SRV.st.ezDemo); b.textContent = onS ? 'EasyCount מחובר בשרת ✓ (' + (s.mode === 'real' ? 'אמיתי' : 'בדיקה') + ')' : (s[s.mode].key ? 'EasyCount מחובר ✓ (' + (s.mode === 'real' ? 'אמיתי' : 'בדיקה') + ')' : 'חיבור EasyCount'); }
  function ezSettings(){
    if ($('#ezSet')) return;
    ezCss();
    var s = ezGet(), close = function(){ var d = $('#ezSet'); if (d) d.remove(); };
    var mode = h('select', {}, h('option', { value: 'demo', text: 'בדיקה: מסמכי ניסיון' }), h('option', { value: 'real', text: 'אמיתי: מסמכי מס אמיתיים' }));
    mode.value = s.mode;
    var st = h('div', { class: 'ezx-sum' });
    var paint = function(){
      st.textContent = '';
      var x = SRV.st;
      if (!x) { st.append(h('div', {}, h('span', { text: 'השרת המאובטח' }), h('b', { text: 'לא ענה (לחץ "בדוק חיבור")' }))); return; }
      st.append(h('div', {}, h('span', { text: 'סביבה אמיתית' }), h('b', { text: x.ezReal ? 'מחוברת ✓' : 'חסר מפתח בשרת ✗' })), h('div', {}, h('span', { text: 'סביבת בדיקה' }), h('b', { text: x.ezDemo ? 'מחוברת ✓' : 'חסר מפתח בשרת ✗' })));
    };
    paint();
    var dlg = h('div', { id: 'ezSet', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'חיבור EasyCount' },
      h('div', { class: 'askbox invbox' },
        h('h3', { text: 'חיבור EasyCount' }),
        h('p', { text: 'מפתחות EasyCount נשמרים רק בשרת המאובטח (Secret Manager), ולא במכשיר. כאן בוחרים רק באיזו סביבה עובדים.' }),
        h('label', { text: 'סביבה פעילה' }), mode, st,
        h('div', { class: 'invbtns' },
          h('button', { class: 'btn primary', type: 'button', text: 'שמור', on: { click: function(){ ezSet({ mode: mode.value }); ezSettingsLabel(); close(); toast('הסביבה הפעילה: ' + (mode.value === 'real' ? 'אמיתי' : 'בדיקה')); } } }),
          h('button', { class: 'btn ghost', type: 'button', text: 'בדוק חיבור', on: { click: function(){ SRV.check(true).then(paint); } } }),
          h('button', { class: 'btn ghost', type: 'button', text: 'סגור', on: { click: close } }))));
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    document.body.append(dlg);
  }
  (function(){ var b = document.getElementById('bEZ'); if (b) { b.onclick = ezSettings; ezSettingsLabel(); } })();

  function ezIso(d){ var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ezDate(); }
  function ezPayObj(payV, pd, tot){
    pd = pd || {}; var o = { payment_type: payV, payment_sum: tot, date: ezIso(pd.date) };
    if (payV === 2) { o.checks_number = pd.cn || ''; o.checks_bank_name = pd.cb || ''; if (pd.cbr) o.checks_bank_branch = pd.cbr; if (pd.ca) o.checks_bank_account = pd.ca; }
    if (payV === 3) { var dl = Number(pd.cd) || 1, n = dl === 2 ? Math.max(2, Number(pd.cnp) || 2) : 1; o.cc_number = pd.c4 || ''; o.cc_type = 0; o.cc_type_name = pd.ct || 'אחר'; o.cc_deal_type = dl; o.cc_num_of_payments = n; o.cc_payment_num = 1; }
    if (payV === 4) { if (pd.tb) o.bt_bank_name = pd.tb; if (pd.tbr) o.bt_bank_branch = pd.tbr; if (pd.ta) o.bt_bank_account = pd.ta; }
    return o;
  }
  function ezPayDesc(payV, pd){
    pd = pd || {}; var d = ezIso(pd.date), x = [];
    if (payV === 2) { x.push('צ׳ק ' + (pd.cn || '')); x.push('בנק ' + (pd.cb || '')); if (pd.cbr) x.push('סניף ' + pd.cbr); if (pd.ca) x.push('חשבון ' + pd.ca); x.push('לתאריך ' + d); }
    else if (payV === 3) { x.push((pd.ct || 'אשראי') + ' ····' + (pd.c4 || '')); x.push(Number(pd.cd) === 2 ? (Math.max(2, Number(pd.cnp) || 2) + ' תשלומים') : Number(pd.cd) === 3 ? 'קרדיט' : 'תשלום רגיל'); x.push(d); }
    else if (payV === 4) { if (pd.tb) x.push('בנק ' + pd.tb); if (pd.tbr) x.push('סניף ' + pd.tbr); if (pd.ta) x.push('חשבון ' + pd.ta); x.push('בתאריך ' + d); }
    else return '';
    return ' · ' + x.join(' · ');
  }
  function ezPayErr(payV, pd){
    pd = pd || {};
    if (payV === 2) { if (!/^\d+$/.test(String(pd.cn || '').trim())) return 'חסר מספר צ׳ק (ספרות בלבד)'; if (!(pd.cb || '').trim()) return 'חסר שם הבנק של הצ׳ק'; }
    if (payV === 3) { if (!/^\d{4}$/.test(String(pd.c4 || '').trim())) return 'חסרות 4 הספרות האחרונות של האשראי'; if (Number(pd.cd) === 2 && (Number(pd.cnp) || 0) < 2) return 'בעסקת תשלומים צריך מספר תשלומים (2 ומעלה)'; }
    return '';
  }
  function ezRid(){ var a = new Uint8Array(18); crypto.getRandomValues(a); return 'r' + Array.from(a).map(function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); }
  async function ezCall(env, ty, payV, data, mail, reqId){
    var s = ezGet(), cr = s[env], onSrv = !!(SRV.st && (env === 'real' ? SRV.st.ezReal : SRV.st.ezDemo));
    if (!onSrv && (!cr.key || !cr.email)) throw { api: true, message: 'חסר מפתח EasyCount בשרת עבור הסביבה ' + (env === 'real' ? 'האמיתית' : 'הבדיקה') + '. המפתחות נשמרים רק ב־Secret Manager של השרת' };
    var t = data.t, tot = Math.round(t.total * 100) / 100;
    var body = { api_key: onSrv ? '' : cr.key, developer_email: onSrv ? '' : cr.email, type: ty.v, lang: 'he', currency: 'ILS',
      customer_name: data.name, customer_email: data.email || '', customer_crn: data.taxId || '', customer_address: data.address || '', customer_phone: data.phone || '',
      item: t.rows.map(function(r){ return { details: r.desc, amount: r.qty, price: r.price, vat_type: 'PRE' }; }),
      price_total: tot, send_email: mail && data.email && env === 'real' ? 1 : 0, comment: data.comment || '' };
    if (data.parent && ty.v === 330) body.parent = data.parent;
    if (ty.pay) body.payment = [ezPayObj(payV, data.pd, tot)];
    var j = null, raw = '', r = null;
    if (onSrv) { try { j = await FBX.fn('ez', { mode: env, body: body, reqId: reqId || '' }); } catch (e) { throw srvErr(e); } }
    else {
      r = s.proxy
        ? await fetch(s.proxy, { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ mode: env, body: body }) })
        : await fetch(ezBase(env) + '/api/createDoc', { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) });
      try { raw = await r.text(); j = JSON.parse(raw); } catch (e) {}
    }
    if (!j || !(j.success === true || j.success === 'true' || j.success === 1)) throw { api: true, message: String(j ? (j.errMsg || j.message || j.error || JSON.stringify(j)) : (raw.slice(0, 200) || ('HTTP ' + (r ? r.status : '')))) };
    return { num: j.doc_number || '', url: j.pdf_link || j.doc_url || '', total: tot, uuid: j.doc_uuid || j.uuid || '' };
  }
  function ezErr(e){
    if (e && e.api) return 'EasyCount החזירה שגיאה: ' + e.message;
    var m = String((e && e.message) || e);
    return /Failed to fetch|NetworkError|Load failed/i.test(m) ? 'הדפדפן לא הצליח להתחבר (' + m + '). בדוק אינטרנט וכתובת הגשר בהגדרות.' : 'שגיאה: ' + m;
  }

  function ezStart(c, data, quoteId, pre){
    var s = ezGet();
    var onSrvNow = !!(SRV.st && (s.mode === 'real' ? SRV.st.ezReal : SRV.st.ezDemo));
    if (!onSrvNow && (!s[s.mode].key || !s[s.mode].email)) { toast('קודם חבר את EasyCount בהגדרות'); ezSettings(); return; }
    if ($('#ezAsk')) return;
    var reqId = ezRid(); /* מזהה הפקה אחד לכל חלון אישור: לחיצה כפולה או ניסיון חוזר לא יפיקו מסמך שני */
    var t = data.t, rows = t.rows, b = biz();
    if (!rows.length || !(t.sub > 0)) { toast('אין פריטים עם מחיר'); return; }
    if (!data.name) { toast('חסר שם לקוח'); return; }
    ezCss();
    var real = s.mode === 'real', ty = (pre && pre.type === 9999 ? EZ_QUOTE : pre && EZ_TYPES.filter(function(x){ return x.v === pre.type; })[0]) || EZ_TYPES[0], payV = (pre && pre.pay) || 1, mail = !!data.email;
    var close = function(){ var d = $('#ezAsk'); if (d) d.remove(); };
    var box = h('div', { class: 'askbox invbox' });
    var put = function(){ Array.prototype.slice.call(arguments).filter(Boolean).forEach(function(x){ box.append(x); }); };
    var dlg = h('div', { id: 'ezAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'הפקת מסמך' }, box);
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    var ribbon = function(){ return h('div', { class: 'ezx-ribbon ' + (real ? 'real' : 'demo'), text: real ? 'מחובר' : 'סביבת בדיקה: מסמך ניסיון, לא נרשם כמסמך מס' }); };
    var line = function(k, v){ return h('div', {}, h('span', { text: k }), h('b', { text: v })); };

    function stepPreview(){
      box.textContent = '';
      var warn = [];
      if (!data.taxId && ty.v !== 9999) warn.push('חסר מספר ת.ז. / ח.פ של הלקוח.');
      if (t.sub > 5000 && ty.v !== 9999) warn.push('מעל 5,000 ₪ לפני מע״מ ייתכן שנדרש מספר הקצאה מרשות המסים.');
      if (Math.abs(t.pct - 18) > 0.001) warn.push('אחוז המע״מ כאן הוא ' + t.pct + '%, לא 18%. EasyCount מחשבת לפי ההגדרות שלה ועלולה להחזיר שגיאה.');
      var typS = h('select', { 'aria-label': 'סוג מסמך', on: { change: function(){ ty = EZ_TYPES.find(function(y){ return String(y.v) === typS.value; }); stepPreview(); } } }, EZ_TYPES.map(function(x){ return h('option', { value: String(x.v), text: x.t }); }));
      typS.value = String(ty.v); typS.disabled = !!pre;
      var payS = h('select', { 'aria-label': 'אמצעי תשלום', on: { change: function(){ payV = Number(payS.value); stepPreview(); } } }, EZ_PAY.map(function(x){ return h('option', { value: String(x.v), text: x.t }); }));
      payS.value = String(payV); if (pre && pre.pay) payS.disabled = true;
      var mailC = h('input', { type: 'checkbox', id: 'ezMail', on: { change: function(){ mail = mailC.checked; } } }); mailC.checked = real && mail; mailC.disabled = !real || !data.email;
      var out = h('div', { class: 'invnote', hidden: true });
      var paper = h('div', { class: 'ezx-paper' },
        h('div', { class: 'ezx-ph' },
          h('div', {}, h('b', { text: b.name }), h('span', { text: 'ע.מ / ח.פ ' + (b.taxId || '') }), h('span', { text: b.address || '' }), h('span', { text: b.phone || '' })),
          h('div', { class: 'ezx-pt' }, h('b', { text: ty.t }), h('span', { text: 'תאריך ' + ezDate() }), h('span', { class: 'ezx-mark', text: 'תצוגה מקדימה' }))),
        h('div', { class: 'ezx-pc' }, h('small', { text: 'לכבוד' }), h('b', { text: data.name }),
          data.taxId ? h('span', { text: 'ת.ז. / ח.פ ' + data.taxId }) : null, data.address ? h('span', { text: data.address }) : null,
          data.phone ? h('span', { text: data.phone }) : null, data.email ? h('span', { text: data.email }) : null),
        h('table', {},
          h('thead', {}, h('tr', {}, h('th', { text: 'תיאור' }), h('th', { class: 'n', text: 'כמות' }), h('th', { class: 'n', text: 'מחיר' }), h('th', { class: 'n', text: 'סה״כ' }))),
          h('tbody', {}, rows.map(function(r){ return h('tr', {}, h('td', { text: r.desc }), h('td', { class: 'n', text: String(r.qty) }), h('td', { class: 'n', text: money2(r.price) }), h('td', { class: 'n', text: money2(r.qty * r.price) })); }))),
        h('div', { class: 'ezx-tot' }, line('לפני מע״מ', money2(t.sub)), line('מע״מ ' + t.pct + '%', money2(t.vat)), h('div', { class: 'g' }, h('span', { text: 'סה״כ לתשלום' }), h('b', { text: money2(t.total) }))),
        ty.pay ? h('div', { text: 'אמצעי תשלום: ' + (EZ_PAY.find(function(p){ return p.v === payV; }) || {}).t + ezPayDesc(payV, data.pd) }) : null);
      var demoBtn = null;
      if (demoBtn) demoBtn.addEventListener('click', async function(){
        if (demoBtn.disabled) return;
        if (!ezGet().demo.key && !(SRV.st && SRV.st.ezDemo)) { toast('להוספת מפתח בדיקה: הגדרות ← חיבור EasyCount'); return; }
        demoBtn.disabled = true; var l0 = demoBtn.textContent; demoBtn.textContent = 'מפיק מסמך ניסיון…'; out.hidden = true;
        try {
          var r = await ezCall('demo', ty, payV, data, false);
          out.hidden = false; out.textContent = ''; out.append(h('b', { text: 'מסמך ניסיון הופק (לא אמיתי). ' }));
          if (r.url) out.append(h('a', { class: 'btn sm', href: r.url, target: '_blank', rel: 'noopener', text: 'פתח לצפייה' }));
        } catch (e) { out.hidden = false; out.textContent = ezErr(e) + ' לא הופק מסמך.'; }
        demoBtn.disabled = false; demoBtn.textContent = l0;
      });
      put(h('h3', { text: 'תצוגה מקדימה' }), ribbon(),
        pre ? null : h('div', { class: 'ezx-opts' }, h('div', {}, h('label', { text: 'סוג מסמך' }), typS), ty.pay ? h('div', {}, h('label', { text: 'אמצעי תשלום' }), payS) : h('div', {})),
        paper,
        warn.length ? h('div', { class: 'invnote', text: warn.join(' ') }) : null,
        real ? h('label', { class: 'ezx-chk' }, mailC, h('span', { text: data.email ? 'שלח את המסמך ללקוח במייל' : 'שליחה במייל (אין אימייל ללקוח)' })) : null,
        out, demoBtn,
        h('div', { class: 'invbtns' }, h('button', { class: 'btn primary', type: 'button', text: 'המשך לאישור', on: { click: stepConfirm } }), h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } })));
    }

    function stepConfirm(){
      box.textContent = '';
      var ok = h('input', { type: 'checkbox', id: 'ezOk' });
      var go = h('button', { class: 'btn ' + (real ? 'rust' : 'primary'), type: 'button', text: real ? 'הפק מסמך אמיתי' : 'הפק מסמך ניסיון', disabled: true });
      ok.addEventListener('change', function(){ go.disabled = !ok.checked; });
      var out = h('div', { class: 'invnote', hidden: true });
      var sum = h('div', { class: 'ezx-sum' }, line('סוג מסמך', ty.t), line('לקוח', data.name), line('סה״כ כולל מע״מ', money2(t.total)),
        ty.pay ? line('תשלום', (EZ_PAY.find(function(p){ return p.v === payV; }) || {}).t + ezPayDesc(payV, data.pd)) : null, line('מייל ללקוח', real && mail && data.email ? data.email : 'לא יישלח'));
      var back = h('button', { class: 'btn ghost', type: 'button', text: 'חזרה לתצוגה', on: { click: stepPreview } });
      go.addEventListener('click', async function(){
        if (go.disabled) return;
        go.disabled = true; ok.disabled = true; back.disabled = true; var lab = go.textContent; go.textContent = 'מפיק…'; out.hidden = true;
        try {
          var r = await ezCall(s.mode, ty, payV, data, mail, reqId);
          var cur = c && S.clients.get(c.id);
          if (cur) { var docs = (cur.docs || []).concat([Object.assign({ id: newId(), at: Date.now(), type: ty.v, typeName: ty.t, number: r.num, url: r.url, total: r.total, mode: s.mode, quoteId: quoteId || '', sub: t.sub, uuid: r.uuid || '' }, pre && pre.extra || {})]); save('clients', Object.assign({}, cur, { docs: docs })); } try { if (typeof acBook === 'function') acBook(cur.id, ty.v, r.total, r.num, s.mode, t.sub); } catch (eb) {}
          box.textContent = '';
          if (pre && pre.onDone) { try { pre.onDone(r); } catch (e3) {} }
          box.append(h('h3', { text: real ? 'המסמך הופק ✓' : 'מסמך ניסיון הופק ✓' }), ribbon(), h('div', { class: 'ezx-sum' }, line('סוג מסמך', ty.t), line('מספר', String(r.num || '—')), line('סה״כ', money2(r.total))));
          var nw = []; try { var have = {}; Array.from(S.products.values()).forEach(function(pp){ have[String(pp.name || '').trim().toLowerCase()] = 1; }); (t.rows || []).forEach(function(rw){ var dn = (rw.desc || '').trim(); if (dn && !have[dn.toLowerCase()] && !/^(קבלה|זיכוי) עבור/.test(dn) && nw.map(function(z){ return z.desc; }).indexOf(dn) < 0) nw.push({ desc: dn, price: rw.price }); }); } catch (e5) {}
          if (nw.length) { var sv = h('button', { class: 'btn', type: 'button', text: 'שמור במוצרים' }); sv.addEventListener('click', function(){ nw.forEach(function(z){ try { addProduct(z.desc, z.price); } catch (e6) {} }); sv.disabled = true; sv.textContent = 'נשמר בקטלוג'; toast('נשמרו ' + nw.length + ' מוצרים'); }); box.append(h('div', { class: 'invnote' }, h('div', { text: 'פריטים שלא קיימים בקטלוג: ' + nw.map(function(z){ return z.desc; }).join(', ') }), sv)); }
          var bt = h('div', { class: 'invbtns' });
          if (r.url) bt.append(ezPdfBtn('הורד PDF', r.url, ty.t + ' ' + (r.num || ''), false), ezPdfBtn('שתף ללקוח', r.url, ty.t + ' ' + (r.num || ''), true), h('a', { class: 'btn ghost', href: r.url, target: '_blank', rel: 'noopener', text: 'פתח את המסמך' }), h('button', { class: 'btn ghost', type: 'button', text: 'העתק קישור', on: { click: function(){ copy(r.url); } } }));
          bt.append(h('button', { class: 'btn ghost', type: 'button', text: 'סגור', on: { click: close } }));
          box.append(bt); toast('המסמך הופק');
        } catch (e) { go.disabled = !ok.checked; ok.disabled = false; back.disabled = false; go.textContent = lab; out.hidden = false; out.textContent = ezErr(e) + ' לא הופק מסמך.'; }
      });
      put(h('h3', { text: 'אישור הפקה' }), ribbon(), sum,
        h('label', { class: 'ezx-chk' }, ok, h('span', { text: 'בדקתי את הפרטים ואני מאשר את ההפקה' + (real ? ' (המסמך יירשם ולא ניתן למחוק אותו)' : '') })), out,
        h('div', { class: 'invbtns' }, go, back, h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } })));
    }
    document.body.append(dlg); stepPreview();
  }


  function ezQuote(q){
    var cur = S.quotes.get(q.id) || q, t = quoteTotals(cur), c = quoteClient(cur), until = '';
    if (Number(cur.days) > 0) { var u = new Date(cur.date + 'T12:00'); u.setDate(u.getDate() + Number(cur.days)); until = u.toLocaleDateString('he-IL'); }
    t = { rows: (cur.rows || []).filter(function(r){ return Number(r.price) > 0; }), sub: t.sub, vat: t.vat, pct: t.pct, total: t.total };
    var cm = ['הצעה ' + (cur.number || '')]; if (until) cm.push('תוקף עד ' + until); if (cur.notes) cm.push(cur.notes);
    ezStart(null, { name: cur.name || (c && c.name) || '', email: cur.email || (c && c.email) || '', taxId: cur.taxId || (c && c.taxId) || '', address: cur.address || (c && c.address) || '', phone: cur.phone || (c && c.phone) || '', t: t, comment: cm.join(' · ') },
      cur.id, { type: 9999, onDone: function(r){ var q2 = S.quotes.get(cur.id) || cur; save('quotes', Object.assign({}, q2, { ez: { num: r.num, url: r.url, mode: ezGet().mode, at: Date.now() } })); } });
  }

  function ezDocsList(c, ul, cq){
    var L = [];
    (c.docs || []).forEach(function(d){ L.push({ at: d.at || 0, t: (d.typeName || 'מסמך') + (d.number ? ' ' + d.number : ''), total: d.total, url: d.url, demo: d.mode === 'demo' }); });
    (cq || []).forEach(function(q){ if (q.ez) L.push({ at: q.ez.at || 0, t: 'הצעת מחיר EasyCount ' + (q.ez.num || ''), total: quoteTotals(q).total, url: q.ez.url, demo: q.ez.mode === 'demo' }); });
    if (!L.length) return;
    L.sort(function(a, b){ return b.at - a.at; });
    ul.append(h('li', { class: 'empty', style: 'font-weight:700;color:var(--ink);text-align:right;margin-top:8px', text: 'מסמכים שהופקו ב־EasyCount' }));
    L.forEach(function(x){
      ul.append(h('li', { class: 'payrow' },
        h('span', { class: 'amt', text: money(x.total) }),
        h('span', { class: 'chip', text: x.t }),
        x.demo ? h('span', { class: 'chip', text: 'בדיקה' }) : null,
        h('span', { class: 'nt', text: fmtDay(toDay(new Date(x.at))) }),
        x.url ? ezPdfBtn('הורד', x.url, x.t, false, true) : null,
        x.url ? h('button', { class: 'btn sm', type: 'button', text: 'פתח', on: { click: function(){ window.open(x.url, '_blank', 'noopener'); } } }) : null));
    });
  }
