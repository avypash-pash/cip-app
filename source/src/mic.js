  /* ---------- מיקרופון בשדות חיפוש ולקוח + הצעות לקוחות תוך כדי כתיבה או הקלטה ---------- */
  var MIC = { cur: null, rec: null };
  (function(){
    var st = document.createElement('style');
    st.textContent = [
      '.mw{position:relative;display:block;min-width:0}',
      '.mw>input{padding-inline-end:48px}',
      '.mw .mic{position:absolute;inset-inline-end:6px;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);display:grid;place-items:center;padding:0;cursor:pointer;line-height:0}',
      '.mw .mic svg{width:18px;height:18px}',
      '.mw .mic.on{background:#c0392b;border-color:#c0392b;color:#fff;animation:micp 1s infinite}',
      '@keyframes micp{50%{box-shadow:0 0 0 6px rgba(192,57,43,.35)}}',
      '.mw .ta{position:absolute;inset-inline:0;top:calc(100% + 4px);z-index:70;background:#fff;color:#14202b;border:1px solid #cfd8e3;border-radius:12px;box-shadow:0 10px 28px rgba(11,53,80,.28);overflow:hidden}',
      '.mw .ta button{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:start;background:#fff;border:0;border-radius:0;border-bottom:1px solid #eef2f6;padding:11px 14px;color:#14202b;font:inherit;cursor:pointer}',
      '.mw .ta button:last-child{border-bottom:0}',
      '.mw .ta button small{color:#5b6b78;direction:ltr}',
      '.mw .ta .tah{padding:6px 14px;font-size:.78rem;color:#5b6b78;background:#f3f7fb}'
    ].join('');
    document.head.append(st);
  })();
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  function micStop(){ if (MIC.rec) { try { MIC.rec.stop(); } catch (e) {} } }
  function micStart(input, btn){
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('הדפדפן הזה לא תומך בהקלדה קולית'); return; }
    if (MIC.cur === btn) { micStop(); return; }
    micStop();
    var rec = new SR(); rec.lang = 'he-IL'; rec.interimResults = true; rec.continuous = false;
    rec.onresult = function(e){
      var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
      t = t.trim().replace(/[.,!?]+$/, '');
      input.value = t; input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    var done = function(){ if (MIC.cur === btn) { MIC.cur = null; MIC.rec = null; } btn.classList.remove('on'); btn.setAttribute('aria-label', 'הקלטה'); };
    rec.onend = done;
    rec.onerror = function(e){ done(); if (e && e.error === 'not-allowed') toast('אין הרשאה למיקרופון'); };
    MIC.cur = btn; MIC.rec = rec; btn.classList.add('on'); btn.setAttribute('aria-label', 'עצור הקלטה');
    try { rec.start(); } catch (e) { done(); }
  }
  function micWrap(input){
    var w = h('span', { class: 'mw' }), btn = h('button', { class: 'mic', type: 'button', 'aria-label': 'הקלטה', title: 'הקלטה' });
    btn.innerHTML = MIC_SVG;
    btn.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); micStart(input, btn); });
    var par = input.parentNode;
    if (par) {
      try { if (getComputedStyle(par).display.indexOf('flex') >= 0) w.style.flex = '1 1 auto'; } catch (e) {}
      par.insertBefore(w, input);
    }
    w.append(input, btn);
    return w;
  }
  function micNorm(s){ return String(s || '').toLowerCase().replace(/[\u0591-\u05C7]/g, '').replace(/[^\u0590-\u05FFa-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function micLev(a, b){
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function clientMatches(q){
    q = micNorm(q); if (q.length < 2) return [];
    var toks = q.split(' '), digits = q.replace(/\D/g, ''), res = [];
    S.clients.forEach(function(c){
      var n = micNorm(c.name), ph = String(c.phone || '').replace(/\D/g, ''), sc = 0;
      if (!n) return;
      if (n.indexOf(q) >= 0) sc = 3;
      else if (toks.every(function(t){ return n.indexOf(t) >= 0; })) sc = 2.5;
      else if (digits.length >= 3 && ph.indexOf(digits) >= 0) sc = 2;
      else {
        var words = n.split(' '), best = 99;
        toks.forEach(function(t){ if (t.length >= 3) words.forEach(function(w){ best = Math.min(best, micLev(t, w.slice(0, t.length))); }); });
        if (best <= 1) sc = 1;
      }
      if (sc) res.push({ sc: sc, c: c });
    });
    res.sort(function(a, b){ return b.sc - a.sc || (a.c.name || '').localeCompare(b.c.name || '', 'he'); });
    return res.slice(0, 5).map(function(x){ return x.c; });
  }
  /* הצעות לקוחות מתחת לשדה: בוחרים אחת, או ממשיכים להקליד ומתעלמים */
  function clientSuggest(input, pick, opts){
    var box = null;
    var close = function(){ if (box) { box.remove(); box = null; } };
    var show = function(){
      close();
      var list = input.value.trim() ? clientMatches(input.value) : (opts && opts.browse ? Array.from(S.clients.values()).sort(function(x, y){ return (x.name || '').localeCompare(y.name || '', 'he'); }).slice(0, 8) : []);
      var ex = opts && opts.extra && input.value.trim() ? opts.extra(input.value.trim()) : null;
      if (!list.length && !ex) return;
      var w = input.parentNode; if (!w || !w.classList || !w.classList.contains('mw')) return;
      box = h('div', { class: 'ta', role: 'listbox' }, h('div', { class: 'tah', text: 'לקוחות במערכת, בחר או המשך להקליד' }),
        list.map(function(c){ return h('button', { type: 'button', role: 'option', on: { mousedown: function(e){ e.preventDefault(); }, click: function(){ close(); micStop(); pick(c); } } }, h('span', { text: c.name }), h('small', { text: c.phone || '' })); }),
        ex ? h('button', { type: 'button', role: 'option', on: { mousedown: function(e){ e.preventDefault(); }, click: function(){ close(); micStop(); ex.fn(); } } }, h('span', { text: ex.label })) : null);
      w.append(box);
    };
    input.addEventListener('input', show);
    if (opts && opts.browse) input.addEventListener('focus', show);
    input.addEventListener('blur', function(){ setTimeout(function(){ if (!MIC.cur) close(); }, 180); });
    input.addEventListener('keydown', function(e){ if (e.key === 'Escape') close(); });
  }
  function clientCombo(sel, newFill){
    if (!sel || sel.dataset.cc || !sel.parentNode) return; sel.dataset.cc = '1';
    var hasNew = !!Array.prototype.filter.call(sel.options, function(o){ return o.value === '__new'; }).length || sel.id === 'tClient' || sel.id === 'hbCl' || sel.id === 'pjClient';
    var d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    var inp = h('input', { type: 'text', autocomplete: 'off', placeholder: 'הקלד או הקלט שם לקוח…', 'aria-label': 'לקוח' });
    sel.parentNode.insertBefore(inp, sel); sel.style.display = 'none';
    var sync = function(){ var v = d.get.call(sel), o = sel.options[sel.selectedIndex]; if (v && v !== '__new' && o) inp.value = o.text; else if (!v) inp.value = ''; };
    Object.defineProperty(sel, 'value', { get: function(){ return d.get.call(sel); }, set: function(v){ d.set.call(sel, v); sync(); }, configurable: true });
    var put = function(v){ d.set.call(sel, v); sel.dispatchEvent(new Event('change', { bubbles: true })); };
    micWrap(inp);
    clientSuggest(inp, function(c){ put(c.id); inp.value = c.name; }, { browse: true, extra: hasNew ? function(q){ return { label: '＋ לקוח חדש: ' + q, fn: function(){ if (newFill) newFill(q); put('__new'); } }; } : null });
    inp.addEventListener('input', function(){
      var cur = d.get.call(sel);
      if (!inp.value.trim()) { if (cur) put(''); return; }
      var c = cur && S.clients.get(cur); if (c && (c.name || '').trim() !== inp.value.trim()) put('');
    });
    sync();
  }
  (function(){
    [['#tClient', function(q){ var n = $('#tCName'); if (n) n.value = q; }], ['#dbClient'], ['#pjClient', function(q){ var n = $('#pjNewName'); if (n) n.value = q; }], ['#hbCl', function(q){ var n = $('#hbNew'); if (n) { n.hidden = false; n.value = q; } }], ['#xCopySel']].forEach(function(x){ try { clientCombo($(x[0]), x[1]); } catch (e) {} });
  })();
  (function(){
    ['#gSearch', '#q', '#dbQ', '#plQ'].forEach(function(sel){ var el = $(sel); if (el && !(el.parentNode && el.parentNode.classList && el.parentNode.classList.contains('mw'))) micWrap(el); });
    var qn = $('#qName');
    if (qn && !(qn.parentNode && qn.parentNode.classList && qn.parentNode.classList.contains('mw'))) {
      micWrap(qn);
      clientSuggest(qn, function(c){ var sel = $('#qClient'); sel.value = c.id; sel.dispatchEvent(new Event('change')); }, { browse: true });
      var qsel = $('#qClient'); if (qsel && qsel.parentNode) qsel.parentNode.style.display = 'none';
      qn.addEventListener('input', function(){ var cl = S.clients.get(qsel.value); if (cl && (cl.name || '').trim() !== qn.value.trim()) qsel.value = ''; });
      var ql = document.querySelector('label[for=qName]'); if (ql) ql.textContent = 'לקוח: הקלד או הקלט שם, ויוצעו לקוחות מהרשימה';
    }
  })();

