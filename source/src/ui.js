  /* ---------- אחידות ועיצוב: סימטריה, טפסים, אייקונים ---------- */
  (function(){
    var st = document.createElement('style');
    st.textContent = [
      '#hmSum{grid-template-columns:repeat(3,minmax(0,1fr))!important}',
      '@media (max-width:640px){#hmSum{grid-template-columns:repeat(2,minmax(0,1fr))!important}#hmSum>:last-child:nth-child(odd){grid-column:1/-1}}',
      '@media (min-width:641px){#hmSum>:last-child:nth-child(3n+1){grid-column:1/-1}#hmSum>:last-child:nth-child(3n+2){grid-column:span 2}}',
      '@media (max-width:900px){ul.list>li:last-child:nth-child(odd),#debtList>:last-child:nth-child(odd),#clientList>:last-child:nth-child(odd),#pjList>:last-child:nth-child(odd){grid-column:1/-1}.homegrid ul.list>li:last-child:nth-child(odd){grid-column:auto}}',
      '.task .acts{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%}',
      '.task .acts .btn{width:100%;justify-content:center;min-height:42px}',
      '.task .acts .btn:last-child:nth-child(odd){grid-column:1/-1}',
      ':is(#v-debts,#v-projects,#v-tithe,#newTaskBox) .panel>h3,:is(#v-debts,#v-projects,#v-tithe) h3{font-size:1.2rem;color:var(--accent)}',
      ':is(#v-debts,#v-projects,#v-tithe,#newTaskBox) label{font-weight:700;color:var(--ink);font-size:.98rem}',
      ':is(#v-debts,#v-projects,#v-tithe,#newTaskBox) :is(input:not([type=checkbox]):not([type=radio]),select,textarea){background:transparent!important;border:0!important;border-bottom:1.5px solid var(--line)!important;border-radius:0!important;box-shadow:none!important;min-height:50px}',
      ':is(#v-debts,#v-projects,#v-tithe,#newTaskBox) :is(input,select,textarea):focus{outline:0;border-bottom-color:var(--accent)!important;box-shadow:0 2px 0 var(--accent)!important}',
      ':is(#v-debts,#v-projects,#v-tithe,#newTaskBox) .mw input{padding-inline-end:46px}',
      ':is(#v-debts,#v-projects,#v-tithe) .panel .row>.btn,:is(#v-debts,#v-projects,#v-tithe) .panel .row>.btn.primary{width:100%;min-height:50px;border-radius:14px;justify-content:center;font-size:1.05rem}',
      '#v-debts #debtList .prow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}'
    ].join('');
    document.head.appendChild(st);
  })();
  /* --- תגי סטטוס אחידים (רעיון 2) --- */
  (function(){
    var st = document.createElement('style');
    st.textContent = [
      '.chip[data-tone],.tag[data-tone]{border:0!important;border-radius:999px!important;padding:3px 11px!important;font-weight:600;font-size:.82rem}',
      '[data-tone=ok]{background:rgba(46,139,87,.14)!important;color:#1d6a40!important}',
      '[data-tone=warn]{background:rgba(201,138,27,.16)!important;color:#8a5a00!important}',
      '[data-tone=bad]{background:rgba(166,61,42,.13)!important;color:#a63d2a!important}',
      '[data-tone=info]{background:rgba(43,108,176,.13)!important;color:#1f5c99!important}',
      '[data-tone=mute]{background:rgba(91,107,124,.13)!important;color:#4a5a6b!important}',
      '@media (prefers-color-scheme:dark){[data-tone=ok]{color:#7fd6a4!important}[data-tone=warn]{color:#f0c36a!important}[data-tone=bad]{color:#ff9b88!important}[data-tone=info]{color:#8fc1f3!important}[data-tone=mute]{color:#b7c3d0!important}}'
    ].join('');
    document.head.appendChild(st);
  })();
  function uiTone(root){
    (root || document).querySelectorAll('.chip,.tag').forEach(function(e){
      if (e.dataset.tone) return;
      var t = (e.textContent || '').trim(), tone = '';
      if (/^(שולמה|שולם|אושרה|אישר|בוצע|הושלמ|שולם במלואו)/.test(t)) tone = 'ok';
      else if (/(באיחור|נדחתה|דחה:|פג תוקף|לא שולם)/.test(t)) tone = 'bad';
      else if (/(פתוחה|ממתינ|נשלחה|היום|בעבודה|נשאר|קישור לאישור|צפה בהצעה|בדרך)/.test(t)) tone = 'warn';
      else if (/(תואם|חדש|הצעה)/.test(t)) tone = 'info';
      else if (/(לפני|מחר|\d{1,2}[.\/]\d{1,2})/.test(t)) tone = 'mute';
      if (tone) e.dataset.tone = tone;
    });
  }
  (function(){
    var tm = null, run = function(){ tm = null; try { uiTone(document); } catch (e) {} };
    new MutationObserver(function(){ if (!tm) tm = setTimeout(run, 120); }).observe(document.body, { childList: true, subtree: true });
    setTimeout(run, 600);
  })();
  /* --- גרף קטן בקוביות (רעיון 6) --- */
  function uiSpark(vals, labels, fmt){
    var W = 120, Ht = 34, n = vals.length, bw = 14, gap = (W - n * bw) / (n - 1 || 1);
    var mx = Math.max.apply(null, vals.map(function(v){ return Math.abs(v); }).concat([1])), hasNeg = vals.some(function(v){ return v < 0; });
    var base = hasNeg ? Ht / 2 : Ht - 2, scale = (hasNeg ? Ht / 2 - 2 : Ht - 6) / mx;
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Ht); svg.setAttribute('width', '100%'); svg.setAttribute('height', String(Ht)); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'מגמה ל־' + n + ' חודשים');
    svg.style.cssText = 'display:block;margin-top:8px;max-width:160px;direction:ltr';
    var ln = document.createElementNS(ns, 'line'); ln.setAttribute('x1', 0); ln.setAttribute('x2', W); ln.setAttribute('y1', base); ln.setAttribute('y2', base); ln.setAttribute('stroke', 'currentColor'); ln.setAttribute('stroke-opacity', '.18'); svg.appendChild(ln);
    vals.forEach(function(v, i){
      var hh = Math.max(Math.abs(v) * scale, v ? 2 : 0), x = i * (bw + gap), y = v >= 0 ? base - hh : base;
      var r = document.createElementNS(ns, 'rect'); r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', bw); r.setAttribute('height', hh); r.setAttribute('rx', 3);
      r.setAttribute('fill', v < 0 ? '#a63d2a' : '#0b3552'); r.setAttribute('fill-opacity', i === n - 1 ? '1' : '.28');
      var ti = document.createElementNS(ns, 'title'); ti.textContent = labels[i] + ': ' + (fmt ? fmt(v) : v); r.appendChild(ti); svg.appendChild(r);
    });
    return svg;
  }
  function uiMonths(n){ var out = [], d = new Date(); for (var i = n - 1; i >= 0; i--) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push({ ym: toDay(x).slice(0, 7), label: x.toLocaleDateString('he-IL', { month: 'short' }) }); } return out; }
  function uiSparks(){
    var ms = uiMonths(6), tiles = document.querySelectorAll('#hmMonthS .sum'); if (tiles.length < 2) return;
    var projs = Array.from(S.projects.values());
    var rev = ms.map(function(m){ return projs.filter(function(p){ return p.createdAt && toDay(new Date(p.createdAt)).slice(0, 7) === m.ym; }).reduce(function(t, p){ return t + projRev(p); }, 0); });
    var prof = ms.map(function(m, i){ return projs.filter(function(p){ return p.createdAt && toDay(new Date(p.createdAt)).slice(0, 7) === m.ym; }).reduce(function(t, p){ return t + projProfit(p); }, 0) - wkCostMonth(m.ym); });
    var lb = ms.map(function(m){ return m.label; });
    [[tiles[0], rev], [tiles[1], prof]].forEach(function(x){ var o = x[0].querySelector('svg'); if (o) o.remove(); x[0].append(uiSpark(x[1], lb, function(v){ return money(v); })); });
    var wt = document.getElementById('wkTile');
    if (wt) { var o2 = wt.querySelector('svg'); if (o2) o2.remove(); wt.append(uiSpark(ms.map(function(m){ return wkCostMonth(m.ym); }), lb, function(v){ return money(v); })); }
  }
  /* --- מסך ראשי לפי שעה (רעיון 7) --- */
  function uiHome(){
    var hm = $('#v-home'); if (!hm) return;
    var hr = new Date().getHours(), b = hr < 12 ? 'morning' : hr < 17 ? 'noon' : 'evening', today = toDay(new Date());
    var openToday = Array.from(S.tasks.values()).filter(function(t){ return !t.done && typeof t.due === 'string' && t.due.slice(0, 10) === today; }).length;
    var inShift = 0; S.workers.forEach(function(w){ if (wkOpenShift(w.id)) inShift++; });
    var got = 0; S.clients.forEach(function(c){ (c.payments || []).forEach(function(p){ if (toDay(new Date(p.at || 0)) === today) got += Number(p.amount) || 0; }); });
    var owe = ''; var tl = document.querySelectorAll('#hmSum .sum'); tl.forEach(function(t){ var k = t.querySelector('.k'); if (k && k.textContent.indexOf('כסף שחייבים') >= 0) owe = (t.querySelector('.v') || {}).textContent || ''; });
    var wcToday = 0; S.shifts.forEach(function(s){ if (s.date === today) wcToday += wkPay(s); });
    var greet, line;
    if (b === 'morning') { greet = 'בוקר טוב'; line = (openToday ? openToday + ' משימות להיום' : 'אין משימות מתוזמנות להיום') + (S.workers.size ? ' · ' + inShift + ' עובדים במשמרת' : ''); }
    else if (b === 'noon') { greet = 'צהריים טובים'; line = (owe ? 'כסף שחייבים לך: ' + owe : 'אין חובות פתוחים') + ' · ' + openToday + ' משימות פתוחות להיום'; }
    else { greet = 'ערב טוב'; line = 'סיכום יום: נגבה ' + money(got) + (S.workers.size ? ' · עלות עובדים ' + money(Math.round(wcToday * 100) / 100) : '') + ' · נשארו ' + openToday + ' משימות'; }
    var g = document.getElementById('hmGreet');
    if (!g) { g = h('div', { id: 'hmGreet', style: 'padding:2px 4px 12px' }); var sm = $('#hmSum'); if (sm) sm.before(g); else hm.prepend(g); }
    g.textContent = ''; g.append(h('div', { style: 'font-size:1.5rem;font-weight:700;color:var(--accent)', text: greet }), h('div', { style: 'color:var(--muted,#5b6b7c);margin-top:2px', text: line }));
    var order = { morning: ['hmWk', 'היום שלי', 'מה להביא איתי', 'חובות שעבר מועדם', 'הצעות שממתינות לתשובה', 'חשבוניות פתוחות', 'מי חייב לי', 'דוח חודשי', 'לקוחות לפי סטטוס'],
      noon: ['חשבוניות פתוחות', 'מי חייב לי', 'חובות שעבר מועדם', 'הצעות שממתינות לתשובה', 'hmWk', 'היום שלי', 'מה להביא איתי', 'דוח חודשי', 'לקוחות לפי סטטוס'],
      evening: ['hmWk', 'דוח חודשי', 'חשבוניות פתוחות', 'מי חייב לי', 'היום שלי', 'חובות שעבר מועדם', 'הצעות שממתינות לתשובה', 'מה להביא איתי', 'לקוחות לפי סטטוס'] }[b];
    var gr = hm.querySelector('.homegrid'); if (!gr) return; gr.style.gridAutoFlow = 'dense';
    Array.from(gr.children).forEach(function(p){ var h3 = p.querySelector('h3'), key = p.id === 'hmWk' ? 'hmWk' : (h3 ? h3.textContent.trim() : ''), ix = order.indexOf(key); p.style.order = String(ix < 0 ? 50 : ix); });
  }
  /* --- מוצר חדש בהצעה נכנס לקטלוג אוטומטית --- */
  function qpAuto(e){
    var t = e.target; if (!t || !t.closest) return;
    var row = t.closest('.qrow'); if (!row) return;
    var nm = ($('.q-desc', row).value || '').trim(), pv = $('.q-price', row).value, cv = $('.q-cost', row).value;
    if (!nm || nm === 'פריט' || pv === '' || !(Number(pv) >= 0)) return;
    var ex = prodList().filter(function(x){ return x.name === nm; })[0];
    if (!ex) { if (addProduct(nm, pv, cv !== '' && Number(cv) > 0 ? cv : undefined)) toast('נוסף לקטלוג: ' + nm); }
    else if (cv !== '' && Number(cv) > 0 && Number(ex.cost) !== Number(cv)) addProduct(nm, ex.price, cv);
  }
  var qlEl = document.getElementById('qLines');
  if (qlEl) qlEl.addEventListener('change', function(e){ setTimeout(function(){ qpAuto(e); }, 0); });
  (function(){ var s = document.createElement('style'); s.textContent = '.qrow .qact button:first-child:not(:last-child){display:none}'; document.head.appendChild(s); })();

  /* ---------- החלקה ימינה/שמאלה בין הלשוניות הראשיות ---------- */
  (function(){
    var ORDER = ['home', 'tasks', 'clients', 'quote', 'projects'], t0 = null;
    function blocked(el){
      for (var e = el; e && e !== document.body; e = e.parentElement) {
        var tg = e.tagName;
        if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || tg === 'CANVAS' || tg === 'TABLE') return true;
        if (e.id === 'sheetOv' || e.id === 'srDlg' || e.id === 'qdDlg' || e.getAttribute && (e.getAttribute('role') === 'dialog' || e.hasAttribute('data-noswipe'))) return true;
        if (e.scrollWidth > e.clientWidth + 8) { var ox = getComputedStyle(e).overflowX; if (ox === 'auto' || ox === 'scroll') return true; }
      }
      return false;
    }
    document.addEventListener('touchstart', function(ev){
      if (ev.touches.length !== 1 || document.querySelector('#sheetOv,#srDlg,#qdDlg,.ezx-ov,dialog[open]') || blocked(ev.target)) { t0 = null; return; }
      var t = ev.touches[0]; t0 = { x: t.clientX, y: t.clientY, at: Date.now() };
    }, { passive: true });
    document.addEventListener('touchend', function(ev){
      if (!t0) return; var t = ev.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y, dt = Date.now() - t0.at; t0 = null;
      if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2 || dt > 800) return;
      var i = ORDER.indexOf(UI.view); if (i < 0) return;
      var ni = dx > 0 ? i + 1 : i - 1; if (ni < 0 || ni >= ORDER.length) return;
      setView(ORDER[ni], false, function(){ window.scrollTo(0, 0); });
    }, { passive: true });
    window.cipSwipe = function(dx){ var i = ORDER.indexOf(UI.view); var ni = dx > 0 ? i + 1 : i - 1; if (i >= 0 && ni >= 0 && ni < ORDER.length) setView(ORDER[ni], false, function(){ window.scrollTo(0, 0); }); };
  })();
