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
    return { clientName: cpStr(c.name), bizName: cpStr(b.name), bizPhone: cpStr(b.phone), bizEmail: cpStr(b.email), sections: secs, docs: docs, reqs: srMirror(c), flow: isSvc(c.status) ? [] : flStages(c).filter(function(x){ return x.k !== 'pay' && x.k !== 'meet'; }).map(function(x){ return { t: x.t, d: !!x.d }; }) };
  }
  function cpSigOf(d){ return JSON.stringify(d); }
  function cpSigGet(){ try { return JSON.parse(localStorage.getItem('cip-cpsig') || '{}'); } catch (e) { return {}; } }
  function cpSigSet(tok, sig){ var m = cpSigGet(); m[tok] = sig; try { localStorage.setItem('cip-cpsig', JSON.stringify(m)); } catch (e) {} }
  async function cpPush(c, force){
    var cur = S.clients.get(c.id) || c, tok = cur.cpToken, d = cpSnap(cur), sig = cpSigOf(d);
    if (!tok) { tok = cpTok(); await FBX.pubc.set(tok, Object.assign({ createdAt: Date.now(), updatedAt: Date.now() }, d), false); save('clients', Object.assign({}, cur, { cpToken: tok })); cpSigSet(tok, sig); return tok; }
    if (force || cpSigGet()[tok] !== sig) { await FBX.pubc.set(tok, Object.assign({ updatedAt: Date.now() }, d), true); cpSigSet(tok, sig); }
    return tok;
  }
  function cpSync(){
    if (CP.busy || !cpOk()) return;
    var todo = Array.from(S.clients.values()).filter(function(c){ return c.cpToken && cpSigGet()[c.cpToken] !== cpSigOf(cpSnap(c)); })[0];
    if (!todo) return;
    CP.busy = true;
    cpPush(todo, true).catch(function(){}).then(function(){ CP.busy = false; });
  }
  (function(){ var st = document.createElement('style'); st.textContent = '#cpDlg{position:fixed;inset:0;z-index:95;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px 14px 28px}#cpDlg .box{background:#fff;color:#12263f;width:min(560px,100%);border-radius:22px;padding:22px;margin-top:6vh}#cpDlg h3{margin:0 0 8px;font-size:1.3rem}#cpDlg .sub{color:#5b6b7c;margin-bottom:12px;line-height:1.5}#cpDlg .warn{background:rgba(201,138,27,.14);color:#6e4700;border-radius:12px;padding:10px 12px;margin:10px 0;line-height:1.5}#cpDlg input{box-sizing:border-box;width:100%;border:0;border-bottom:1.5px solid #b9c6d2;background:transparent;padding:10px 2px;font:inherit;direction:ltr;min-height:46px}#cpDlg .acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}#cpDlg .acts .btn{min-height:50px;border-radius:14px;justify-content:center}#cpDlg .err{color:#a63d2a;margin:8px 0}'; document.head.appendChild(st); })();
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
      box.append(h('h3', { text: 'קישור אישי ל' + (cur.name || 'לקוח') }),
        h('div', { class: 'sub', text: 'הלקוח רואה את פרטי המערכות (' + nsys + ') והחשבוניות והקבלות (' + ndoc + '). לא מוצגים סכומי עסקה, רווח, עלויות, הערות פנימיות או קוד מתקין. הדף מתעדכן לבד כשאתה משנה את הלקוח.' }),
        h('div', { class: 'warn', text: 'בדף יש סיסמאות. הן מוסתרות עד שהלקוח לוחץ "הצג", אבל כל מי שיש לו את הקישור רואה אותו. שלח רק ללקוח, ובטל את הקישור אם הוא התפרסם.' }),
        inp,
        h('div', { class: 'acts' },
          h('button', { class: 'btn primary', type: 'button', text: 'העתק קישור', on: { click: function(ev){ inp.select(); var b2 = ev.currentTarget, ok = function(){ b2.textContent = 'הועתק'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function(){ try { document.execCommand('copy'); ok(); } catch (e) {} }); else { try { document.execCommand('copy'); ok(); } catch (e) {} } } } }),
          h('button', { class: 'btn', type: 'button', text: 'שלח בוואטסאפ', on: { click: function(){ if (!ph) { toast('חסר טלפון ללקוח'); return; } window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'); } } }),
          h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }),
          confirmBtn('בטל את הקישור', function(){ FBX.pubc.del(tok).then(function(){ var c2 = S.clients.get(c.id) || c, n = Object.assign({}, c2); delete n.cpToken; save('clients', n); toast('הקישור בוטל'); close(); }, function(){ toast('הביטול נכשל'); }); })));
    }, function(e){
      box.textContent = '';
      var denied = e && (e.code === 'permission-denied' || /permission|insufficient/i.test(String(e.message || '')));
      box.append(h('h3', { text: 'לא הצלחתי ליצור קישור' }), h('div', { class: 'err', text: denied ? 'חסרה הרשאה ב־Firebase. צריך להוסיף את כלל publicClients בכללי Firestore ולהפעיל Publish.' : 'שגיאה: ' + String((e && (e.message || e.code)) || 'לא ידועה').slice(0, 140) }), h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
    });
  }
  (function(){ var b = document.getElementById('dPortal'); if (b) b.addEventListener('click', function(){ cpOpen(S.clients.get(UI.sel)); }); })();
