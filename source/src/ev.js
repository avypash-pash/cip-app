  /* ---------- יומן שטח: סיכום סוף יום, למי הגעתי ומה מצב התשלום ---------- */
  var EVST = [['paid', 'שולם', '#1f7a4a'], ['unpaid', 'לא שולם', '#a53a1e'], ['inv', 'ממתין לחשבונית', '#8a5a00'], ['quote', 'ממתין להצעה', '#1f5d8a'], ['none', 'ללא תשלום', '#5b6672']];
  var EV = { hooked: false };
  function evHour(){ try { var n = parseInt(localStorage.getItem('cip-evh'), 10); return n >= 0 && n <= 23 ? n : 20; } catch (e) { return 20; } }
  function evDoneKey(){ return 'cip-evdone-' + toDay(new Date()); }
  function evDue(){ try { return new Date().getHours() >= evHour() && !localStorage.getItem(evDoneKey()); } catch (e) { return false; } }
  function evName(st){ var x = EVST.filter(function(s){ return s[0] === st; })[0]; return x ? x[1] : ''; }
  function evCss(){
    if (document.getElementById('evCss')) return;
    var st = document.createElement('style'); st.id = 'evCss';
    st.textContent = '.evchip{border:1px solid var(--line,#c9d1d9);background:transparent;border-radius:999px;padding:6px 12px;font:inherit;font-size:.9rem;min-height:36px;color:inherit;cursor:pointer}'
      + '.evchip[aria-pressed="true"]{color:#fff;border-color:transparent}'
      + '.evrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}'
      + '#hmEV .evitem{border-top:1px solid var(--line,#d5dbe1);padding:10px 0;display:flex;flex-direction:column;gap:8px}'
      + '#hmEV .evitem:first-of-type{border-top:0}'
      + '#hmEV .evhead{display:flex;gap:10px;align-items:baseline;justify-content:space-between}'
      + '#hmEV .evhead button{background:none;border:0;font:inherit;font-weight:700;color:inherit;padding:0;text-align:start;cursor:pointer}'
      + '#hmEV .evmeta{font-size:.85rem;color:var(--muted,#667)}'
      + '#hmEV .evtag{font-size:.8rem;border-radius:999px;padding:2px 10px;color:#fff}'
      + '#hmEV .evban{display:flex;flex-direction:column;gap:10px;margin-bottom:12px}'
      + '#evAsk .evblk{border:1px solid var(--line,#d5dbe1);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;margin-top:10px}'
      + '#evAsk .evblk input{width:100%;box-sizing:border-box}'
      + '#evAsk .evpick{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0;max-height:34vh;overflow:auto;padding:2px}'
      + '#evAsk .evpick .evchip{width:100%;min-height:46px;border-radius:12px;padding:8px 12px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#evAsk .evpick .evnew{grid-column:1 / -1;font-weight:700}'
      + '#evAsk .evbtns{display:flex;gap:10px;margin-top:14px}#evAsk .evbtns .btn{flex:1}';
    document.head.append(st);
  }
  function evPaint(c, st, e){ e.setAttribute('aria-pressed', String(!!st)); }
  function evChips(cur, onPick){
    var wrap = h('div', { class: 'evrow', role: 'group' });
    var paint = function(v){ Array.prototype.forEach.call(wrap.children, function(b){ var on = b.dataset.st === v; b.setAttribute('aria-pressed', String(on)); b.style.background = on ? b.dataset.col : ''; }); };
    EVST.forEach(function(s){ var b = h('button', { class: 'evchip', type: 'button', text: s[1], 'aria-pressed': 'false', on: { click: function(){ paint(s[0]); onPick(s[0]); } } }); b.dataset.st = s[0]; b.dataset.col = s[2]; wrap.append(b); });
    paint(cur);
    return wrap;
  }
  function evVisits(){
    var out = [];
    Array.from(S.clients.values()).forEach(function(c){ (c.visits || []).forEach(function(v){ out.push({ c: c, v: v }); }); });
    return out;
  }
  /* אחרי סימון "שולם" עם סכום: מציעים לרשום תשלום בכרטיס הלקוח. לא נרשם כלום בלי אישור */
  function evPayAsk(cid, vid, next){
    next = next || function(){};
    var c = S.clients.get(cid), v = c && (c.visits || []).filter(function(x){ return x.id === vid; })[0];
    if (!v || v.st !== 'paid' || !(v.amt > 0) || v.pay) { next(); return; }
    var close = function(){ var d = document.getElementById('evPay'); if (d) d.remove(); };
    var box = h('div', { class: 'askbox invbox' });
    var dlg = h('div', { id: 'evPay', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'רישום תשלום' }, box);
    box.append(h('h3', { text: 'לרשום את התשלום?' }),
      h('p', { text: (c.name || 'לקוח') + ' שילם ' + money(v.amt) + '. לרשום אותו בכרטיס הלקוח?' }),
      h('div', { class: 'evbtns' },
        h('button', { class: 'btn primary', type: 'button', text: 'רשום תשלום', on: { click: function(){
          var c2 = S.clients.get(cid); if (!c2) { close(); next(); return; }
          save('clients', Object.assign({}, c2, {
            payments: (c2.payments || []).concat([{ id: newId(), amount: v.amt, stage: '', at: new Date().toISOString(), note: 'מיומן שטח' }]),
            visits: (c2.visits || []).map(function(x){ return x.id === vid ? Object.assign({}, x, { pay: true }) : x; }) }));
          close(); toast('התשלום נרשם'); try { incDialog(cid, v.amt, vid, next); } catch (e) { next(); } } } }),
        h('button', { class: 'btn ghost', type: 'button', text: 'לא עכשיו', on: { click: function(){ close(); next(); } } })));
    document.body.append(dlg);
  }
  function evPayQueue(list){ var n = function(){ var it = list.shift(); if (it) evPayAsk(it.cid, it.vid, n); }; n(); }
  /* מחיקת דיווח ידני של יומן הסיכום. מוחק רק את הדיווח, לא תשלום שכבר נרשם בכרטיס הלקוח */
  function evDelVisit(cid, vid){
    var c = S.clients.get(cid); if (!c) return;
    save('clients', Object.assign({}, c, { visits: (c.visits || []).filter(function(v){ return v.id !== vid; }) }));
    toast('הדיווח נמחק');
    evRender();
  }
  function evSetSt(cid, vid, st){
    var c = S.clients.get(cid); if (!c) return;
    save('clients', Object.assign({}, c, { visits: (c.visits || []).map(function(v){ return v.id === vid ? Object.assign({}, v, { st: st, upd: Date.now() }) : v; }) }));
    evRender();
    if (st === 'paid') setTimeout(function(){ evPayAsk(cid, vid); }, 150);
  }
  function evRender(){
    var panel = document.getElementById('hmEVp'), box = document.getElementById('hmEV'); if (!panel || !box) return;
    evCss();
    if (!EV.hooked) {
      EV.hooked = true;
      setInterval(function(){ try { evRender(); } catch (e) {} }, 60000);
      document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('#tab-home')) setTimeout(function(){ try { evRender(); dwRender(); } catch (e2) {} }, 60); });
    }
    try { evListRefresh(); } catch (e) {}
    var due = evDue(), home = document.getElementById('v-home');
    /* יומן השטח תמיד בראש מסך הבית, מיד מתחת לכפתור C.I.P Smart */
    if (home && panel.parentNode === home) {
      var sb = document.getElementById('hmSmart'), want = sb && sb.parentNode === home ? sb.nextElementSibling : home.firstElementChild;
      if (want !== panel) { if (sb && sb.parentNode === home) sb.after(panel); else home.insertBefore(panel, home.firstElementChild); }
    }
    var open = evVisits().filter(function(x){ return x.v.st === 'inv' || x.v.st === 'unpaid' || x.v.st === 'quote'; }).sort(function(a, b){ return b.v.at - a.v.at; });
    box.textContent = '';
    try { if (typeof fieldRender === 'function') fieldRender(box); } catch (e) { box.append(h('div', { class: 'evmeta', text: 'יומן השטח המתוזמן אינו זמין כרגע' })); }
    var ban = h('div', { class: 'evban' });
    ban.append(h('div', { class: 'evmeta', text: due ? 'הגיעה שעת הסיכום. לאן הגעת היום?' : 'ביקור שלא נרשם בשעון? הוסף אותו כאן' }),
      h('button', { class: 'btn' + (due ? ' primary' : ''), type: 'button', text: due ? 'סכם את היום' : 'הוסף ביקור ששכחתי לתעד', on: { click: evOpen } }));
    box.append(ban);
    try { if (typeof fieldBarsRefresh === 'function') fieldBarsRefresh(); } catch (e) {}
    try { var ip = incPending(); if (ip.length) box.append(h('button', { class: 'btn ghost', type: 'button', text: 'תשלומים שלא נרשמו להכנסות (' + ip.length + ')', on: { click: incPendingOpen } })); } catch (e) {}
    if (!open.length) { box.append(h('div', { class: 'evmeta', text: 'אין פריטים פתוחים' })); return; }
    var cnt = {}; open.forEach(function(x){ cnt[x.v.st] = (cnt[x.v.st] || 0) + 1; });
    box.append(h('div', { class: 'evrow', style: 'margin-bottom:6px' }, ['inv', 'unpaid', 'quote'].filter(function(k){ return cnt[k]; }).map(function(k){
      var col = EVST.filter(function(s){ return s[0] === k; })[0][2]; var t = h('span', { class: 'evtag', text: evName(k) + ' · ' + cnt[k] }); t.style.background = col; return t; })));
    box.append(h('button', { class: 'btn ghost', type: 'button', text: 'פתח רשימה (' + open.length + ')', on: { click: evListOpen } }));
  }
  /* רשימת הדיווחים הפתוחים של היומן הידני, בחלון נפרד ולא במסך הראשי */
  function evListPaint(box){
    var open = evVisits().filter(function(x){ return x.v.st === 'inv' || x.v.st === 'unpaid' || x.v.st === 'quote'; }).sort(function(a, b){ return b.v.at - a.v.at; });
    box.textContent = '';
    if (!open.length) { box.append(h('div', { class: 'evmeta', text: 'אין פריטים פתוחים' })); return; }
    open.forEach(function(x){
      var v = x.v, col = EVST.filter(function(s){ return s[0] === v.st; })[0][2];
      var tag = h('span', { class: 'evtag', text: evName(v.st) }); tag.style.background = col;
      var d = new Date(v.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
      box.append(h('div', { class: 'evitem' },
        h('div', { class: 'evhead' }, h('button', { type: 'button', text: x.c.name || 'לקוח', on: { click: function(){ var dl = document.getElementById('fdDialog'); if (dl) dl.remove(); openClient(x.c.id); } } }), tag),
        h('div', { class: 'evmeta', text: d + (v.amt ? ' · ' + money(v.amt) : '') + (v.note ? ' · ' + v.note : '') }),
        evChips(v.st, function(st){ evSetSt(x.c.id, v.id, st); }),
        confirmBtn('מחק דיווח', function(){ evDelVisit(x.c.id, v.id); }, 'ghost')));
    });
  }
  function evListOpen(){
    if (typeof fieldDialog !== 'function') return;
    var dlg = fieldDialog('דיווחים פתוחים'); if (!dlg) return;
    var box = h('div', { id: 'evListBox', class: 'fd-picker', style: 'max-height:none' });
    dlg.box.append(box); evListPaint(box);
  }
  function evListRefresh(){ var b = document.getElementById('evListBox'); if (b) evListPaint(b); }
  function evOpen(){
    if (document.getElementById('evAsk')) return;
    evCss();
    var close = function(){ var d = document.getElementById('evAsk'); if (d) d.remove(); };
    var box = h('div', { class: 'askbox invbox' });
    var dlg = h('div', { id: 'evAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'סיכום יום' }, box);
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    var sel = {}, blocks = {};
    var q = h('input', { type: 'search', placeholder: 'חפש לקוח', autocomplete: 'off', 'aria-label': 'חפש לקוח' });
    var pick = h('div', { class: 'evpick' }), chosen = h('div', {});
    var timedIds = {}; try { if (typeof fieldRecords === 'function') fieldToday(fieldRecords(), Date.now()).forEach(function(v){ timedIds[v.clientId] = 1; }); } catch (e) {}
    var all = Array.from(S.clients.values()).filter(function(c){ return !timedIds[c.id]; }).sort(function(a, b){
      var la = Math.max(a.createdAt || 0, ((a.visits || []).slice(-1)[0] || {}).at || 0), lb = Math.max(b.createdAt || 0, ((b.visits || []).slice(-1)[0] || {}).at || 0); return lb - la; });
    function toggle(c, pre){
      if (sel[c.id] && pre) return;
      if (sel[c.id]) { delete sel[c.id]; if (blocks[c.id]) { blocks[c.id].remove(); delete blocks[c.id]; } }
      else {
        pre = pre || {}; var s = sel[c.id] = { st: pre.st || '', amt: pre.amt ? String(pre.amt) : '', note: pre.note || '' };
        var amt = h('input', { type: 'number', inputmode: 'decimal', placeholder: 'סכום (לא חובה)', 'aria-label': 'סכום', value: s.amt }), note = h('input', { type: 'text', placeholder: 'הערה (לא חובה)', 'aria-label': 'הערה', value: s.note });
        amt.addEventListener('input', function(){ s.amt = amt.value; }); note.addEventListener('input', function(){ s.note = note.value; });
        s.tasks = {};
        var tk = Array.from(S.tasks.values()).filter(function(t){ return t.clientId === c.id && !t.done; }), tkBox = h('div', { class: 'evtasks' });
        if (tk.length) { tkBox.append(h('div', { class: 'evmeta', text: 'משימות פתוחות של הלקוח. סמן מה בוצע בביקור:' }));
          tk.forEach(function(t){ var cb = h('input', { type: 'checkbox', 'aria-label': 'בוצע: ' + (t.title || ''), style: 'width:auto;flex:none;margin:0' }); cb.addEventListener('change', function(){ if (cb.checked) s.tasks[t.id] = 1; else delete s.tasks[t.id]; });
            tkBox.append(h('label', { class: 'evmeta', style: 'display:flex;gap:8px;align-items:center;justify-content:flex-start' }, cb, t.title || 'משימה')); }); }
        var blk = h('div', { class: 'evblk' }, h('b', { text: c.name || 'לקוח' }), evChips(s.st, function(st){ s.st = st; }), amt, note, tkBox);
        blocks[c.id] = blk; chosen.append(blk);
      }
      paintPick(); go.disabled = !Object.keys(sel).length;
    }
    function paintPick(){
      var t = q.value.trim().toLowerCase();
      pick.textContent = '';
      all.filter(function(c){ return !t || (c.name || '').toLowerCase().indexOf(t) >= 0; }).slice(0, 40).forEach(function(c){
        var b = h('button', { class: 'evchip', type: 'button', text: c.name || 'לקוח', 'aria-pressed': String(!!sel[c.id]), on: { click: function(){ toggle(c); } } });
        if (sel[c.id]) b.style.background = '#1b3a52';
        pick.append(b);
      });
      if (!pick.children.length) pick.append(h('div', { class: 'evmeta', style: 'grid-column:1 / -1', text: 'לא נמצא לקוח' }));
      pick.prepend(h('button', { class: 'evchip evnew', type: 'button', text: '＋ לקוח חדש', on: { click: function(){ clientQuickAdd(q.value, function(c){ all.unshift(c); q.value = ''; toggle(c); }); } } }));
    }
    var go = h('button', { class: 'btn primary', type: 'button', text: 'שמור', disabled: true, on: { click: function(){
      var ids = Object.keys(sel);
      if (ids.some(function(id){ return !sel[id].st; })) { toast('בחר מצב תשלום לכל לקוח'); return; }
      var now = Date.now(), day = toDay(new Date()), payQ = [];
      ids.forEach(function(id){
        var c = S.clients.get(id); if (!c) return; var s = sel[id];
        var v = { id: newId(), day: day, at: now, st: s.st }; if (s.amt && Number(s.amt) > 0) v.amt = Number(s.amt); if (s.note.trim()) v.note = s.note.trim().slice(0, 140);
        save('clients', Object.assign({}, c, { visits: (c.visits || []).concat([v]) }));
        Object.keys(s.tasks || {}).forEach(function(tid){ var t = S.tasks.get(tid); if (t && !t.done && typeof toggleTask === 'function') toggleTask(t); });
        if (v.st === 'paid' && v.amt) payQ.push({ cid: id, vid: v.id });
      });
      try { localStorage.setItem(evDoneKey(), '1'); } catch (e) {}
      close(); toast('הסיכום נשמר'); evRender(); if (payQ.length) setTimeout(function(){ evPayQueue(payQ); }, 200);
    } } });
    q.addEventListener('input', paintPick);
    /* הכתבה: מקליטים בעברית, ה-AI מחלץ לקוח / מצב / סכום מהטקסט בלבד, ההתאמה ללקוחות מקומית, והכול ניתן לתיקון לפני שמירה */
    var SRC = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, dTxt = h('textarea', { rows: 3, placeholder: 'הכתב כאן, למשל: אצל דני כהן שולם 500, אצל לוי מחכה לחשבונית', 'aria-label': 'הכתבה', style: 'width:100%' });
    var dBtn = h('button', { class: 'btn ghost', type: 'button', text: 'הכתב' }), dRun = h('button', { class: 'btn ghost', type: 'button', text: 'מלא לפי ההכתבה' });
    function dStop(){ try { if (rec) rec.stop(); } catch (e) {} rec = null; dBtn.textContent = 'הכתב'; }
    dBtn.addEventListener('click', function(){
      if (rec) { dStop(); return; }
      if (!SRC) { toast('הדפדפן הזה לא תומך בהכתבה, אפשר להקליד'); return; }
      var base = dTxt.value ? dTxt.value.trim() + ' ' : '';
      try {
        rec = new SRC(); rec.lang = 'he-IL'; rec.interimResults = true; rec.continuous = true;
        rec.onresult = function(e){ var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' '; dTxt.value = (base + t).trim(); };
        rec.onend = function(){ rec = null; dBtn.textContent = 'הכתב'; };
        rec.onerror = function(e){ if (e && e.error === 'not-allowed') toast('אין הרשאה למיקרופון'); };
        rec.start(); dBtn.textContent = 'עצור';
      } catch (e) { rec = null; }
    });
    function nrm(x){ return String(x || '').replace(/[^\u0590-\u05FFa-zA-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }
    function findC(name){
      var n = nrm(name); if (!n) return null; var list = Array.from(S.clients.values());
      var ex = list.filter(function(c){ return nrm(c.name) === n; }); if (ex.length === 1) return ex[0];
      var pa = list.filter(function(c){ var m = nrm(c.name); return m && (m.indexOf(n) >= 0 || n.indexOf(m) >= 0); }); return pa.length === 1 ? pa[0] : null;
    }
    dRun.addEventListener('click', function(){
      dStop(); var txt = dTxt.value.trim(); if (!txt) { toast('אין טקסט להכתבה'); return; }
      if (!window.claude || !window.claude.use) { toast('העוזר לא זמין'); return; }
      dRun.disabled = true; dRun.textContent = 'מנתח...';
      var pr = 'לפניך הכתבה בעברית של מתקין מצלמות על לקוחות שביקר אצלם היום. חלץ רשימה. החזר JSON בלבד בצורה {"items":[{"name":"שם הלקוח כפי שנאמר","st":"paid|unpaid|inv|quote|none","amt":מספר או null,"note":"הערה קצרה או ריק"}]}. st: paid=שולם, unpaid=לא שולם, inv=ממתין לחשבונית, quote=ממתין להצעה, none=ללא תשלום. אל תמציא נתונים שלא נאמרו.\nההכתבה:\n' + txt.slice(0, 2000);
      window.claude.use('sample').then(function(sm){ return sm.json(pr, { modelTier: 'quick' }); }).then(function(r){
        var items = (r && r.items) || [], ok = 0, miss = 0, valid = { paid: 1, unpaid: 1, inv: 1, quote: 1, none: 1 };
        items.slice(0, 15).forEach(function(it){
          var c = findC(it && it.name); if (!c) { miss++; return; }
          var pre = { st: valid[it.st] ? it.st : '', amt: Number(it.amt) > 0 ? Number(it.amt) : '', note: String(it.note || '').slice(0, 140) };
          if (sel[c.id]) toggle(c); toggle(c, pre); ok++;
        });
        toast(ok ? ('מולאו ' + ok + ' לקוחות, בדוק ותקן' + (miss ? ' · ' + miss + ' לא זוהו' : '')) : 'לא זוהה אף לקוח, בחר ידנית');
      }).catch(function(){}).then(function(){ dRun.disabled = false; dRun.textContent = 'מלא לפי ההכתבה'; });
    });
    var dict = h('div', { class: 'evdict' }, dTxt, h('div', { class: 'evrow' }, dBtn, dRun));
    var timed = typeof fieldEveningInfo === 'function' ? fieldEveningInfo() : null;
    var dupNote = Object.keys(timedIds).length ? h('div', { class: 'evmeta', text: 'לקוחות שכבר תועדו היום בשעון הכניסה והיציאה לא מופיעים ברשימה, כדי למנוע דיווח כפול.' }) : null;
    box.append(h('h3', { text: 'ביקור ששכחתי לתעד' }), timed || '', dupNote || '', dict, q, pick, chosen,
      h('div', { class: 'evbtns' }, go, h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } })));
    document.body.append(dlg); paintPick(); setTimeout(function(){ try { q.focus(); } catch (e) {} }, 50);
  }
