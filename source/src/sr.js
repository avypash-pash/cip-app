  /* ---------- service requests from the client page: red bar + task ---------- */
  var SR = { list: new Map(), started: false, loaded: false, t0: Date.now() };
  function srSeen(){ try { return JSON.parse(localStorage.getItem('cip-srseen') || '[]'); } catch (e) { return []; } }
  function srMark(id){ var a = srSeen(); if (a.indexOf(id) < 0) { a.push(id); try { localStorage.setItem('cip-srseen', JSON.stringify(a.slice(-300))); } catch (e) {} } }
  function srClient(r){ var t = r.token, f = null; S.clients.forEach(function(c){ if (!f && c.cpToken && c.cpToken === t) f = c; }); return f; }
  function srName(r){ var c = srClient(r); return c ? (c.name || 'לקוח') : (r.name || 'לקוח לא מזוהה'); }
  function srStart(){
    if (SR.started || !(window.FBX && FBX.reqs && FBX.user && FBX.user())) return;
    SR.started = true;
    FBX.reqs.onSnapshot(function(snap){
      SR.list.clear(); SR.loaded = true;
      snap.docs.forEach(function(d){ var o = d.data(); o.id = d.id; SR.list.set(d.id, o); });
      srSync();
    }, function(){ SR.started = false; });
  }
  function srOpen(){ return Array.from(SR.list.values()).filter(function(r){ return r.status === 'new'; }).sort(function(a, b){ return (a.at || 0) - (b.at || 0); }); }
  function srBeep(){ try { var A = window.AudioContext || window.webkitAudioContext, a = new A(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start(); setTimeout(function(){ o.stop(); a.close(); }, 450); } catch (e) {} }
  function stMigrate(){
    S.clients.forEach(function(c){ if (c.status === 'קריאת שרות') save('clients', Object.assign({}, c, { status: SVC_ST[0] })); });
    S.tasks.forEach(function(t){ if (t.status === 'קריאת שרות') save('tasks', Object.assign({}, t, { status: t.done ? SVC_ST[1] : SVC_ST[0] })); });
  }
  function srSync(){
    try { stMigrate(); } catch (e) {}
    try { qdMigrate(); } catch (e) {}
    srStart();
    if (!SR.loaded) return;
    var ready = S.clients.size > 0 || Date.now() - SR.t0 > 3000;
    if (ready) {
      var seen = srSeen(), fresh = 0;
      srOpen().forEach(function(r){
        if (seen.indexOf(r.id) >= 0) return;
        srMark(r.id); fresh++;
        var c = srClient(r), tid = 'sr-' + r.id;
        if (!S.tasks.has(tid)) save('tasks', { id: tid, title: 'קריאת שירות: ' + String(r.desc || '').slice(0, 90), clientId: c ? c.id : '', clientName: c ? '' : (r.name || ''), due: toDay(new Date()), repeat: '', status: SVC_ST[0], done: false, doneAt: null, createdAt: Date.now(), urgent: true });
      });
      SR.list.forEach(function(r){
        if (r.status !== 'withdrawn' || seen.indexOf('w' + r.id) >= 0) return;
        srMark('w' + r.id); var tw = S.tasks.get('sr-' + r.id); if (tw && !tw.done) save('tasks', Object.assign({}, tw, { done: true, doneAt: Date.now(), status: SVC_ST[1], title: tw.title + ' (בוטלה על ידי הלקוח)' }));
        toast('הלקוח ביטל קריאת שירות: ' + srName(r));
      });
      if (fresh) { toast('קריאת שירות חדשה מ' + srName(srOpen()[srOpen().length - 1])); try { navigator.vibrate && navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) {} srBeep(); }
    } else setTimeout(srSync, 3200);
    srBar();
    try { cpSync(); } catch (e) {}
  }
  var SRST = [['new', 'התקבלה', 'התקבלה'], ['handling', 'בטיפול', 'בטיפול'], ['visit', 'צריך להגיע ללקוח', 'נתאם איתך ביקור'], ['done', 'טופלה', 'טופלה']];
  function srLbl(st, i){ for (var k = 0; k < SRST.length; k++) if (SRST[k][0] === st) return SRST[k][i]; return st; }
  function srSet(r, o){
    var t = S.tasks.get('sr-' + r.id);
    if (o.status === 'done' && t && !t.done) save('tasks', Object.assign({}, t, { done: true, doneAt: Date.now(), status: SVC_ST[1] }));
    if (o.status && o.status !== 'done' && o.status !== 'withdrawn' && t && t.done) save('tasks', Object.assign({}, t, { done: false, doneAt: null, status: SVC_ST[0] }));
    var cur = SR.list.get(r.id); if (cur) Object.assign(cur, o);
    return FBX.reqs.update(r.id, o).then(function(){ srBar(); try { cpSync(); } catch (e) {} }, function(){ toast('העדכון נכשל'); });
  }
  function srSeenTick(){
    var app = document.getElementById('app'), r = srOpen()[0];
    if (!r || r.seenAt || !app || app.inert || document.visibilityState !== 'visible' || !document.getElementById('srBar')) { SR.vs = null; return; }
    if (SR.vs === r.id) { SR.vs = null; srSet(r, { seenAt: Date.now() }); } else SR.vs = r.id;
  }
  function srWaText(r){
    var c = srClient(r), st = srLbl(r.status, 2);
    return 'שלום' + (c ? ' ' + c.name : '') + ', עדכון לגבי הפנייה שלך: ' + st + '.' + (r.reply ? '\n' + r.reply : '') + '\n' + (biz().name || 'C.I.P');
  }
  function srModal(id){
    var r = SR.list.get(id); if (!r) return;
    var old = document.getElementById('srDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'srDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); }, c = srClient(r), pick = r.status === 'withdrawn' ? 'new' : (r.status === 'new' && !r.seenAt ? 'handling' : r.status), ph = waPhone((c && c.phone) || r.phone || '');
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    var reply = h('textarea', { rows: '4', maxlength: '400', placeholder: 'תגובה ללקוח (תופיע בדף שלו)', 'aria-label': 'תגובה ללקוח' }); reply.value = r.reply || '';
    var row = h('div', { class: 'srs' });
    var paint = function(){ row.textContent = ''; SRST.forEach(function(x){ row.append(h('button', { type: 'button', class: x[0] === pick ? 'on' : '', text: x[1], on: { click: function(){ pick = x[0]; paint(); } } })); }); };
    paint();
    box.append(h('h3', { text: 'קריאת שירות · ' + srName(r) }),
      h('div', { class: 'sub', text: fmtDay(toDay(new Date(r.at || Date.now()))) + (r.phone ? ' · ' + r.phone : '') + (r.status === 'withdrawn' ? ' · הלקוח ביטל' : '') }),
      h('div', { class: 'srq', text: r.desc || '' }),
      h('label', { text: 'שלב הטיפול' }), row,
      h('label', { text: 'תגובה' }), reply,
      h('div', { class: 'acts' },
        h('button', { class: 'btn primary', type: 'button', text: 'שמור ועדכן את הלקוח', on: { click: function(){ var o = { status: pick, reply: reply.value.trim(), seenAt: r.seenAt || Date.now() }; if (o.reply !== (r.reply || '')) o.replyAt = Date.now(); if (pick === 'done') o.doneAt = Date.now(); srSet(r, o).then(function(){ toast('עודכן, הלקוח יראה בדף שלו'); close(); srHomeRefresh(); }); } } }),
        (window.slotApproveBtn ? window.slotApproveBtn(r, c, close) : null),
        h('button', { class: 'btn', type: 'button', text: 'שלח בוואטסאפ', on: { click: function(){ if (!ph) { toast('אין טלפון'); return; } var tmp = Object.assign({}, r, { status: pick, reply: reply.value.trim() }); window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(srWaText(tmp)), '_blank', 'noopener'); } } }),
        h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }),
        confirmBtn('מחק קריאה', function(){ FBX.reqs.del(r.id).then(function(){ SR.list.delete(r.id); srBar(); try { cpSync(); } catch (e) {} close(); srHomeRefresh(); toast('הקריאה נמחקה'); }, function(){ toast('המחיקה נכשלה'); }); })));
  }
  function srListModal(){
    var old = document.getElementById('srDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'srDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    box.append(h('h3', { text: 'קריאות שירות' }));
    var all = Array.from(SR.list.values()).sort(function(a, b){ return (b.at || 0) - (a.at || 0); }).slice(0, 40);
    if (!all.length) box.append(h('div', { class: 'sub', text: 'אין קריאות.' }));
    all.forEach(function(r){
      box.append(h('div', { class: 'sri' }, h('div', {}, h('b', { text: srName(r) }), h('div', { class: 'sub', text: (r.status === 'withdrawn' ? 'בוטלה על ידי הלקוח' : srLbl(r.status, 1)) + ' · ' + fmtDay(toDay(new Date(r.at || 0))) + ' · ' + String(r.desc || '').slice(0, 60) })), h('button', { class: 'btn sm', type: 'button', text: 'פתח', on: { click: function(){ srModal(r.id); } } })));
    });
    box.append(h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
  }
  function srHomeRefresh(){ try { renderHome(); } catch (e) {} }
  function srHome(){
    var box = $('#hmSum'); if (!box) return;
    var old = document.getElementById('srTile'); if (old) old.remove();
    var n = Array.from(SR.list.values()).filter(function(r){ return r.status === 'handling' || r.status === 'visit'; }).length; if (!n) return;
    box.append(h('div', { id: 'srTile', class: 'sum hmtile left', role: 'button', tabindex: '0', on: { click: srListModal } }, h('div', { class: 'k', text: 'קריאות שירות בטיפול' }), h('div', { class: 'v', text: String(n) }), h('div', { class: 'sub', text: 'לחץ לצפייה ולתגובה' })));
  }
  function srMirror(c){
    if (!c.cpToken) return [];
    return Array.from(SR.list.values()).filter(function(r){ return r.token === c.cpToken && r.status !== 'withdrawn'; }).sort(function(a, b){ return (a.at || 0) - (b.at || 0); }).slice(-10)
      .map(function(r){ return { id: r.id, d: String(r.desc || '').slice(0, 500), at: r.at || 0, st: r.status || 'new', seen: !!r.seenAt, reply: String(r.reply || '').slice(0, 400), rat: r.replyAt || 0 }; });
  }
  function srBar(){
    var bar = document.getElementById('srBar'), list = srOpen(), app = document.getElementById('app'), locked = !app || app.inert;
    try { var nt = (list.length && !locked ? '(' + list.length + ') ' : '') + document.title.replace(/^\(\d+\)\s*/, ''); if (nt !== document.title) document.title = nt; if (navigator.setAppBadge) { list.length ? navigator.setAppBadge(list.length) : navigator.clearAppBadge(); } } catch (e) {}
    if (!list.length || locked) { if (bar) bar.remove(); return; }
    var r = list[0], c = srClient(r), ph = waPhone((c && c.phone) || r.phone || '');
    var sig = list.map(function(x){ return x.id; }).join(','); if (bar && bar.dataset.sig === sig) return;
    if (bar) bar.remove();
    bar = h('div', { id: 'srBar', role: 'alert', 'data-sig': sig },
      h('div', { class: 'srt', text: 'קריאת שירות חדשה' + (list.length > 1 ? ' · ' + list.length + ' ממתינות' : '') }),
      h('div', { class: 'srw', text: srName(r) + (r.phone ? ' · ' + r.phone : '') + ' · ' + fmtDay(toDay(new Date(r.at || Date.now()))) }),
      h('div', { class: 'srd', text: r.desc || '' }),
      h('div', { class: 'sra' },
        h('button', { type: 'button', text: 'פתח לקוח', on: { click: function(){ if (c) { setView('clients'); openClient(c.id); } else toast('הלקוח לא מזוהה, הקישור בוטל או שונה'); } } }),
        h('button', { type: 'button', text: 'וואטסאפ ללקוח', on: { click: function(){ if (!ph) { toast('אין טלפון'); return; } window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent('שלום' + (c ? ' ' + c.name : '') + ', קיבלתי את הפנייה שלך ואחזור אליך בהקדם.\n' + (biz().name || 'C.I.P')), '_blank', 'noopener'); } } }),
        h('button', { type: 'button', text: 'טיפול ותגובה', on: { click: function(){ srModal(r.id); } } })));
    alertBox().insertBefore(bar, alertBox().firstChild);
  }
  (function(){ var st = document.createElement('style'); st.textContent = '#srBar{position:relative;background:#c4261d;color:#fff;padding:max(10px,env(safe-area-inset-top,0px)) 16px 12px;box-shadow:0 6px 18px rgba(0,0,0,.45);display:grid;gap:4px;animation:srp 1.6s ease-in-out infinite}@keyframes srp{50%{background:#e23a2f}}@media(prefers-reduced-motion:reduce){#srBar{animation:none}}#srBar .srt{font-weight:800;font-size:1.1rem}#srBar .srw{opacity:.95}#srBar .srd{font-size:1rem;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}#srBar .sra{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:6px}#dSType{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 12px}#dSType button{font:inherit;font-weight:700;min-height:46px;border-radius:14px;border:1.5px solid var(--line);background:var(--surface);color:inherit;cursor:pointer}#dSType button.on{background:var(--accent,#0b3552);border-color:var(--accent,#0b3552);color:#fff}#srDlg{position:fixed;inset:0;z-index:96;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px 14px 28px}#srDlg .box{background:#fff;color:#12263f;width:min(560px,100%);border-radius:22px;padding:20px;display:grid;gap:10px}#srDlg h3{margin:0}#srDlg .sub{color:#5b6b7c;font-size:.92rem}#srDlg .srq{background:#f3f6f9;border-radius:14px;padding:12px;overflow-wrap:anywhere}#srDlg label{font-weight:700}#srDlg textarea{width:100%;font:inherit;border:1.5px solid #cfd9e2;border-radius:12px;padding:10px}#srDlg .srs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#srDlg .srs button{font:inherit;font-weight:600;min-height:46px;border-radius:12px;border:1.5px solid #0b3552;background:#fff;color:#0b3552;cursor:pointer}#srDlg .srs button.on{background:#0b3552;color:#fff}#srDlg .acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#srDlg .sri{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #e3e9ee}#srBar button{font:inherit;font-weight:700;min-height:44px;border-radius:99px;border:0;background:#fff;color:#a01810;cursor:pointer}'
    + '#dFlow{margin:0 0 18px}.flg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:8px;padding-inline-end:12px}@media(max-width:520px){.flg{grid-template-columns:repeat(2,minmax(0,1fr))}}.fln{position:relative;font:inherit;color:inherit;cursor:pointer;border:0;min-height:54px;padding:6px 24px 6px 28px;text-align:start;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:8px;align-items:center;background:var(--line);clip-path:polygon(0 50%,15px 0,100% 0,calc(100% - 15px) 50%,100% 100%,15px 100%)}.fln:not(:nth-child(3n+1)){margin-inline-start:-11px}@media(max-width:520px){.fln:not(:nth-child(3n+1)){margin-inline-start:0}.fln:not(:nth-child(2n+1)){margin-inline-start:-11px}}.fln:nth-child(3n+1){clip-path:polygon(0 50%,15px 0,100% 0,100% 100%,15px 100%)}.fln:disabled{cursor:default;opacity:1}.fln .n{grid-row:1/3;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--muted);background:var(--surface);font-weight:700;font-size:.75rem}.fln b{font-size:.88rem;line-height:1.15}.fln small{color:var(--muted);font-size:.72rem}.fln.dn{background:rgba(47,143,91,.28)}.fln.dn .n{background:var(--ok);color:#06251a;border-color:var(--ok)}.fln.cur{background:rgba(224,160,30,.38)}.fln.cur .n{background:var(--warn);color:#2b1b00;border-color:var(--warn)}.fln.now{box-shadow:inset 0 -5px 0 var(--accent,#0b3552)}.fnext{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;flex-wrap:wrap}'; document.head.appendChild(st); })();
  setInterval(function(){ try { srBar(); srSeenTick(); cpSync(); } catch (e) {} }, 4000);

  /* ---------- workflow diagram of a client job ---------- */
  function dealIncl(c){ return Number(c.dealTotal) || 0; } /* הסימון V הוא תווית בלבד: הסכום תמיד נלקח כמו שהוקלד, בלי להוסיף מע״מ */
  function paidOf(c){ return (c.payments || []).reduce(function(s, p){ return s + (Number(p.amount) || 0); }, 0); }
  function dsBal(c){
    var m = $('#dMeta'); if (!m) return;
    var old = document.getElementById('dBal'); if (old) old.remove();
    var deal = dealIncl(c), paid = paidOf(c); if (!deal) return;
    var left = Math.round((deal - paid) * 100) / 100;
    m.append(h('span', { id: 'dBal', class: 'chip' + (left > 0.5 ? ' late' : ' ok'), text: left > 0.5 ? (paid > 0 ? 'שולם ' + money(paid) + ' · נותר ' + money(left) : 'נותר לתשלום ' + money(left)) : left < -0.5 ? 'שולם יותר מהעסקה ב־' + money(-left) : 'שולם במלואו' }));
  }
  /* each status node IS the client's real status; derived nodes come from the card's data */
  function flStages(c){
    var qs = Array.from(S.quotes.values()).filter(function(q){ return q.clientId === c.id; });
    var idx = STATUSES.indexOf(c.status); if (idx < 0 && isDoneStatus(c.status) && !isSvc(c.status)) idx = 5;
    var docs = (c.docs || []).filter(function(d){ return ['305', '320'].indexOf(String(d.type)) >= 0 && d.mode !== 'demo'; });
    var gear = Array.isArray(c.gear) ? c.gear : [], gdone = gear.filter(function(g){ return g.d; }).length;
    var deal = dealIncl(c), paid = paidOf(c);
    return [
      { k: 'meet', t: 'פגישה וסקר', d: true },
      { k: 'quote', t: 'הצעת מחיר', st: STATUSES[0], d: idx >= 0 || qs.length > 0 || deal > 0 },
      { k: 'ok', t: 'אישור הלקוח', d: idx >= 1 || deal > 0 || qs.some(function(q){ return q.status === 'approved'; }) },
      { k: 'coord', t: 'תואם התקנה', st: STATUSES[1], d: idx >= 1 },
      { k: 'gear', t: 'הכנת ציוד', d: gear.length > 0 && gdone === gear.length, p: gdone > 0 },
      { k: 'lay', t: 'בוצע פריסה', st: STATUSES[2], d: idx >= 2 },
      { k: 'acc', t: 'התקנת אביזרים', st: STATUSES[3], d: idx >= 3 },
      { k: 'cfg', t: 'הגדרות', st: STATUSES[4], d: idx >= 4 },
      { k: 'fin', t: 'ההתקנה הסתיימה', st: STATUSES[5], d: idx >= 5 },
      { k: 'inv', t: 'חשבונית', d: docs.length > 0 },
      { k: 'pay', t: 'תשלום', d: deal > 0 && paid >= deal - 0.5, p: paid > 0 }
    ];
  }
  var FLACT = { ok: ['לשונית הצעות ותשלומים', '.stab[data-sub="pay"]'], gear: ['פתח רשימת ציוד', '#dGear'], inv: ['הפק חשבונית', '#dInv'], pay: ['לשונית תשלומים', '.stab[data-sub="pay"]'], hand: ['צור קישור ללקוח', '#dPortal'] };
  function flSetStatus(c, ns){ save('clients', Object.assign({}, c, { status: ns })); stToTasks(c, ns); }
  function flClick(c, s){
    if (s.st) { flSetStatus(c, c.status === s.st ? '' : s.st); return; }
    var a = FLACT[s.k]; if (a) { var b = document.querySelector(a[1]); if (b) b.click(); }
  }
  function flRender(c){
    var fe = document.getElementById('dFlow');
    if (isSvc(c.status)) { if (fe) fe.remove(); return; }
    if (!fe) { fe = h('div', { id: 'dFlow' }); var m = $('#dMeta'); if (!m) return; m.after(fe); }
    fe.textContent = '';
    var st = flStages(c), cur = -1; st.forEach(function(s, i){ if (cur < 0 && !s.d) cur = i; });
    var g = h('div', { class: 'flg', role: 'list', 'aria-label': 'תרשים שלבי עבודה' });
    st.forEach(function(s, i){
      var isNow = s.st && s.st === c.status;
      g.append(h('button', { type: 'button', role: 'listitem', class: 'fln' + (s.d ? ' dn' : i === cur ? ' cur' : '') + (isNow ? ' now' : ''), 'aria-pressed': s.st ? String(!!isNow) : null, disabled: s.k === 'meet', on: { click: function(){ flClick(c, s); } } },
        h('span', { class: 'n', text: s.d ? '✓' : '' }), h('b', { text: s.t }), h('small', { text: isNow ? 'הסטטוס הנוכחי' : s.d ? 'הושלם' : i === cur ? 'השלב הבא' : (s.p ? 'בתהליך' : 'ממתין') })));
    });
    fe.append(h('label', { text: 'תרשים שלבי העבודה · לחיצה על שלב מעדכנת את סטטוס הלקוח' }), g);
    if (cur >= 0) {
      var a = FLACT[st[cur].k], row = h('div', { class: 'fnext' }, h('span', { text: 'השלב הבא: ' + st[cur].t }));
      if (st[cur].st) row.append(h('button', { class: 'btn sm primary', type: 'button', text: 'סמן: ' + st[cur].st, on: { click: function(){ flSetStatus(c, st[cur].st); } } }));
      else if (a) row.append(h('button', { class: 'btn sm primary', type: 'button', text: a[0], on: { click: function(){ var b = document.querySelector(a[1]); if (b) b.click(); } } }));
      fe.append(row);
    } else fe.append(h('div', { class: 'fnext' }, h('span', { text: 'כל השלבים הושלמו' })));
  }
  (function(){ var e = document.getElementById('dealVat'); if (e) e.addEventListener('change', function(){ var c = S.clients.get(UI.sel); if (c && (c.dealVat !== false) !== e.checked) { save('clients', Object.assign({}, c, { dealVat: e.checked })); toast(e.checked ? 'הסכום מסומן ככולל מע״מ' : 'הסכום מסומן ללא מע״מ, מחושב בחיוב כולל מע״מ'); } }); })();

  /* ---------- debt reminders: wording follows how late it is, and the send is logged ---------- */
  function drLate(d){ if (!d.due) return 0; var t0 = new Date(); t0.setHours(0, 0, 0, 0); return Math.round((t0 - new Date(d.due + 'T00:00')) / 864e5); }
  function drText(d){
    var b = biz(), left = debtLeft(d), late = drLate(d), nm = b.name || 'C.I.P', what = d.note ? ' עבור ' + d.note : '';
    if (late > 14) return 'שלום,\nהתשלום' + what + ' על סך ' + money(left) + ' עדיין פתוח, ועבר מועדו לפני ' + late + ' ימים. אשמח שנסגור את זה השבוע. אם יש בעיה, דבר איתי ונמצא פתרון.\nתודה, ' + nm;
    if (late > 0) return 'שלום,\nתזכורת: התשלום' + what + ' על סך ' + money(left) + ' עבר את מועדו (' + fmtDay(d.due) + '). אשמח לסגור בקרוב.\nתודה, ' + nm;
    return debtText(d);
  }
  function drSend(d, ph){
    window.open('https://wa.me/' + waPhone(ph) + '?text=' + encodeURIComponent(drText(d)), '_blank', 'noopener');
    save('debts', Object.assign({}, d, { lastRemind: new Date().toISOString(), remindCount: (Number(d.remindCount) || 0) + 1 }));
  }
  function drLabel(d){ return 'תזכורת בוואטסאפ' + (d.lastRemind ? ' · נשלחה ' + fmtDay(toDay(new Date(d.lastRemind))) : ''); }
  function drHome(){
    var box = $('#hmSum'); if (!box) return;
    var old = document.getElementById('drTile'); if (old) old.remove();
    var n = Array.from(S.debts.values()).filter(function(d){ return debtLeft(d) > 0 && drLate(d) > 0 && (!d.lastRemind || Date.now() - new Date(d.lastRemind) > 7 * 864e5); }).length;
    if (!n) return;
    box.append(h('div', { id: 'drTile', class: 'sum hmtile left', role: 'button', tabindex: '0', on: { click: function(){ setView('debts'); } } }, h('div', { class: 'k', text: 'חובות לתזכורת' }), h('div', { class: 'v', text: String(n) }), h('div', { class: 'sub', text: 'באיחור, בלי תזכורת בשבוע האחרון' })));
  }

  /* ---------- daily backup to Google Drive (encrypted, keeps the last 14) ---------- */
  function bkMeta(){ return S.settings.get('bkmeta') || { id: 'bkmeta' }; }
  function bkDays(){ var m = bkMeta(); return m.at ? Math.floor((Date.now() - m.at) / 864e5) : null; }
  function bkDue(){ var m = bkMeta(); return !m.at || Date.now() - m.at >= 20 * 3600000; }
  function bkAgo(){ var m = bkMeta(); if (!m.at) return 'טרם'; var hh = Math.floor((Date.now() - m.at) / 36e5); return hh < 48 ? hh + ' שעות' : Math.floor(hh / 24) + ' ימים'; }
  async function bkRun(manual){
    if (bkRun.busy) return; bkRun.busy = true;
    try {
      if (manual) toast('מגבה לדרייב…');
      var api = window.GDRV.api, q = "name = 'CIP גיבויים' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
      var fj = await (await api('https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + encodeURIComponent(q))).json(), fid = fj.files && fj.files[0] && fj.files[0].id;
      if (!fid) fid = (await window.CIP_MCP.callTool('Google Drive', 'create_file', { title: 'CIP גיבויים', contentMimeType: 'application/vnd.google-apps.folder' })).payload.id;
      var n = new Date(), nm = 'cip-backup-' + toDay(n) + '-' + ('0' + n.getHours()).slice(-2) + ('0' + n.getMinutes()).slice(-2) + '.enc.json';
      var bkt; try { bkt = await BKX.pack(); } catch (e0) { if (e0 && e0.code === 'nopw') { if (manual) BKX.setPw(function(){ bkRun(true); }); return; } throw e0; }
      await window.CIP_MCP.callTool('Google Drive', 'create_file', { title: nm, parentId: fid, contentMimeType: 'application/json', textContent: bkt });
      var lj = await (await api('https://www.googleapis.com/drive/v3/files?fields=files(id)&orderBy=createdTime desc&pageSize=100&q=' + encodeURIComponent("'" + fid + "' in parents and trashed = false"))).json();
      var old = (lj.files || []).slice(14);
      for (var i = 0; i < old.length; i++) { try { await window.CIP_MCP.callTool('Google Drive', 'trash_file', { fileId: old[i].id }); } catch (e) {} }
      save('settings', { id: 'bkmeta', at: Date.now(), name: nm });
      toast('הגיבוי נשמר בדרייב (' + nm + ')');
    } catch (e) { if (manual) toast(e && e.code === 'gauth' ? 'צריך להתחבר ל־Google Drive' : 'הגיבוי לדרייב נכשל'); }
    finally { bkRun.busy = false; try { bkHome(); } catch (e2) {} }
  }
  function bkHome(){
    var box = $('#hmSum'); if (!box) return;
    var old = document.getElementById('bkTile'); if (old) old.remove();
    if (!bkDue()) return;
    var d = bkDays();
    box.append(h('div', { id: 'bkTile', class: 'sum hmtile left', role: 'button', tabindex: '0', on: { click: function(){ bkRun(true); } } }, h('div', { class: 'k', text: 'גיבוי יומי' }), h('div', { class: 'v', text: bkAgo() }), h('div', { class: 'sub', text: 'לא בוצע גיבוי, לחץ לגיבוי לדרייב' })));
  }
  setTimeout(function(){ try { if (S.settings.size && bkDue() && window.GDRV && window.GDRV.has()) bkRun(false); } catch (e) {} }, 6000);
