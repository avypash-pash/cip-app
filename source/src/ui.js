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
  (function(){ var s = document.createElement('style'); s.textContent = '.qrow .qact button:not(.qpk):not(:last-child){display:none}'; document.head.appendChild(s); })();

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

  /* ---------- בוחר עם חיפוש (לקוח / מוצר) אחיד בכל המערכת ---------- */
  (function(){
    var IDS = /^(tClient|qClient|qProd|hbCl|dbClient|pjClient|xCopySel)$/, AL = /^לקוח$|מוצר|מהקטלוג|מהצעת מחיר|ייבוא|פריטים מתוך/, FIRST = /^(ללא לקוח|לקוח חדש|אדם אחר)/, SKIP = /סטטוס|שלב|תקופה|אמצעי|סוג|חזרה|אחריות|עיגול|סינון|הודעה/;
    function norm(x){ return String(x || '').toLowerCase().replace(/[\u0591-\u05c7"'׳״.\-_,()]/g, '').replace(/\s+/g, ' ').trim(); }
    function wanted(sel){
      if (sel.multiple || sel.size > 1 || sel.hasAttribute('data-nocb')) return false;
      var al = sel.getAttribute('aria-label') || '', f = sel.options[0] ? sel.options[0].text : '';
      if (IDS.test(sel.id || '')) return true;
      if (SKIP.test(al) || /Stat|Stage|Filter/.test(sel.id || '')) return false;
      if (AL.test(al) || FIRST.test(f.trim())) return true;
      return sel.options.length > 14;
    }
    function selText(sel){ var o = sel.options[sel.selectedIndex]; return o && sel.value !== '' ? o.text : ''; }
    function ph(sel){ var o = sel.options[0]; return o && o.value === '' ? o.text : 'בחירה…'; }
    function openSheet(sel, btn){
      var old = document.getElementById('cbOv'); if (old) old.remove();
      var ov = h('div', { id: 'cbOv', role: 'dialog', 'aria-label': 'בחירה' }), box = h('div', { class: 'cbBox' });
      var inp = h('input', { type: 'search', class: 'cbQ', placeholder: 'הקלד שם לחיפוש…', autocomplete: 'off', 'aria-label': 'חיפוש' });
      var list = h('div', { class: 'cbList', role: 'listbox' });
      var back = h('button', { type: 'button', class: 'cbBack', 'aria-label': 'חזרה', text: '→ חזרה', style: 'display:block;width:100%;text-align:right;border:0;background:transparent;font:inherit;font-weight:700;padding:10px 12px;min-height:44px;color:inherit' });
      ov.append(box); box.append(back, inp, list); document.body.append(ov);
      function close(){ ov.remove(); try { btn.focus(); } catch (e) {} }
      back.addEventListener('click', close);
      function pick(v){ sel.value = v; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); sync(sel, btn); close(); }
      var opts = Array.from(sel.options).filter(function(o){ return !o.hidden; }).map(function(o){ return { v: o.value, t: o.text, n: norm(o.text), dis: o.disabled }; });
      var first = null;
      function render(){
        var q = norm(inp.value), res;
        if (!q) res = opts.slice(); else {
          var a = [], b = [], c = [];
          opts.forEach(function(o){ if (o.v === '') return; if (o.n.indexOf(q) === 0) a.push(o); else if (o.n.split(' ').some(function(w){ return w.indexOf(q) === 0; })) b.push(o); else if (o.n.indexOf(q) >= 0) c.push(o); });
          res = a.concat(b, c);
        }
        list.textContent = ''; first = null;
        var shown = res.slice(0, 200);
        shown.forEach(function(o){
          var cur = o.v === sel.value;
          var b2 = h('button', { type: 'button', role: 'option', class: 'cbIt' + (cur ? ' cur' : '') + (o.v === '' ? ' none' : ''), text: o.t, on: { click: function(){ pick(o.v); } } });
          if (o.dis) b2.disabled = true; else if (!first) first = o;
          list.append(b2);
        });
        if (!shown.length) list.append(h('div', { class: 'cbNo', text: 'לא נמצאו תוצאות' }));
        if (res.length > shown.length) list.append(h('div', { class: 'cbNo', text: 'עוד ' + (res.length - shown.length) + ' תוצאות. המשך להקליד כדי לצמצם.' }));
      }
      inp.addEventListener('input', render);
      inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); var q = norm(inp.value); var m = list.querySelector('.cbIt:not(.none):not(:disabled)'); if (q && m) m.click(); else if (!q && first) { /* בלי חיפוש: אל תבחר אוטומטית */ } } else if (e.key === 'Escape') { e.preventDefault(); close(); } });
      ov.addEventListener('click', function(e){ if (e.target === ov) close(); });
      render(); setTimeout(function(){ try { inp.focus(); } catch (e) {} }, 30);
    }
    function sync(sel, btn){
      var t = selText(sel), tx = t || ph(sel), tt = sel.getAttribute('aria-label') || '';
      if (btn.textContent !== tx) btn.textContent = tx;
      if (btn.classList.contains('empty') === !!t) btn.classList.toggle('empty', !t);
      if (btn.disabled !== !!sel.disabled) btn.disabled = !!sel.disabled;
      if (btn.title !== tt) btn.title = tt;
    }
    function wrap(sel){
      if (sel.getAttribute('data-cb')) return;
      sel.setAttribute('data-cb', '1');
      var btn = h('button', { type: 'button', class: 'cbBtn', 'aria-haspopup': 'dialog' });
      if (sel.style && sel.style.flex) btn.style.flex = sel.style.flex;
      btn.addEventListener('click', function(e){ e.preventDefault(); if (!sel.disabled) openSheet(sel, btn); });
      sel.insertAdjacentElement('afterend', btn); sync(sel, btn);
      sel.addEventListener('change', function(){ sync(sel, btn); });
      if (sel.id) { Array.prototype.forEach.call(document.querySelectorAll('label[for="' + sel.id + '"]'), function(l){ l.addEventListener('click', function(e){ e.preventDefault(); btn.click(); }); }); }
      btn._sel = sel;
    }
    function scan(){ Array.prototype.forEach.call(document.querySelectorAll('select:not([data-cb])'), function(s){ try { if (wanted(s)) wrap(s); } catch (e) {} }); }
    var pend = false;
    new MutationObserver(function(){ if (pend) return; pend = true; requestAnimationFrame(function(){ pend = false; scan(); }); }).observe(document.body, { childList: true, subtree: true });
    setInterval(function(){ Array.prototype.forEach.call(document.querySelectorAll('.cbBtn'), function(b){ if (b._sel && !b._sel.isConnected) { b.remove(); return; } if (b._sel) sync(b._sel, b); }); }, 500);
    var st = document.createElement('style');
    st.textContent = 'select[data-cb]{display:none!important}.cbBtn{display:block;width:100%;box-sizing:border-box;min-height:46px;padding:10px 14px;border:1px solid var(--line,#c4cfd9);border-radius:12px;background:#fff;color:inherit;font:inherit;text-align:start;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cbBtn.empty{color:#6b7c8c}.cbBtn:disabled{opacity:.55}.qpick .cbBtn{flex:1;min-width:0}#cbOv{position:fixed;inset:0;z-index:9500;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;padding:12px 12px 0}#cbOv .cbBox{background:#fff;color:#0f2740;width:min(560px,100%);max-height:calc(100% - 24px);display:flex;flex-direction:column;border-radius:18px;box-shadow:0 16px 40px rgba(0,0,0,.35);overflow:hidden}.cbQ{margin:12px;padding:12px 14px;font:inherit;font-size:1.05rem;border:1px solid #c4cfd9;border-radius:12px;min-height:48px}.cbList{overflow:auto;padding:0 12px 12px;display:grid;gap:6px}.cbIt{display:block;width:100%;min-height:48px;padding:10px 14px;border:1px solid #e1e8ee;border-radius:12px;background:#f6f9fb;font:inherit;text-align:start;color:inherit;cursor:pointer}.cbIt.cur{border-color:#0d3b5e;background:#e4eef6;font-weight:700}.cbIt.none{color:#6b7c8c}.cbIt:disabled{opacity:.45}.cbNo{padding:12px;color:#6b7c8c;text-align:center}';
    document.head.appendChild(st);
    scan();
  })();
