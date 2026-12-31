  /* ---------- הנהלת חשבונות: מסמך חדש ---------- */
  var AC_TYPES = [
    { k: 'quote', t: 'הצעת מחיר', d: 'הצעה ללקוח עם PDF, וואטסאפ ודרייב', c: '#4aa3ff' },
    { k: '305', t: 'חשבונית מס', d: 'חיוב על עבודה שבוצעה', c: '#f0b429' },
    { k: '320', t: 'חשבונית מס קבלה', d: 'חיוב ותשלום יחד', c: '#3ecf8e' },
    { k: '400', t: 'קבלה', d: 'אישור על תשלום שהתקבל', c: '#b388ff' },
    { k: '330', t: 'חשבונית מס זיכוי', d: 'ביטול או הפחתה של חשבונית שהופקה', c: '#ff7a7a' }
  ];
  var AC = { mode: '', cid: '', f: { name: '', taxId: '', email: '', phone: '', address: '' }, rows: [], pct: null, pay: 1, qid: '', save: false, rec: null, shown: 12 };
  function acDocById(cid, id){ var c = cid && S.clients.get(cid); return c ? (c.docs || []).filter(function(d){ return d.id === id; })[0] : null; }
  function acToday(){ try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function acPayFields(){
    var pd = AC.pd || (AC.pd = { date: acToday(), cd: 1, ct: 'ויזה', cnp: 3 });
    var f = function(key, label, opts){ opts = opts || {}; var i = h('input', { value: pd[key] || '', type: opts.type || 'text', inputmode: opts.im || null, maxlength: opts.max || null, placeholder: opts.ph || '', class: opts.ltr === false ? '' : 'ltr', on: { input: function(){ pd[key] = i.value; } } }); return h('div', {}, h('label', { text: label }), i); };
    var sel = function(key, label, list){ var e = h('select', { on: { change: function(){ pd[key] = e.value; if (key === 'cd') acRender(); } } }, list.map(function(x){ return h('option', { value: String(x[0]), text: x[1] }); })); e.value = String(pd[key]); return h('div', {}, h('label', { text: label }), e); };
    var date = function(label){ return f('date', label, { type: 'date' }); };
    var g;
    if (AC.pay === 2) g = [f('cn', 'מספר צ׳ק', { im: 'numeric' }), f('cb', 'בנק', { ltr: false, ph: 'לאומי, הפועלים…' }), f('cbr', 'סניף', { im: 'numeric' }), f('ca', 'מספר חשבון', { im: 'numeric' }), date('תאריך פירעון')];
    else if (AC.pay === 3) g = [f('c4', '4 ספרות אחרונות של הכרטיס', { im: 'numeric', max: 4 }), sel('ct', 'סוג כרטיס', [['ויזה', 'ויזה'], ['מאסטרקארד', 'מאסטרקארד'], ['ישראכרט', 'ישראכרט'], ['אמריקן אקספרס', 'אמריקן אקספרס'], ['דיינרס', 'דיינרס'], ['אחר', 'אחר']]), sel('cd', 'סוג עסקה', [[1, 'תשלום רגיל'], [2, 'תשלומים'], [3, 'קרדיט']])].concat(Number(pd.cd) === 2 ? [f('cnp', 'מספר תשלומים', { type: 'number', im: 'numeric' })] : [], [date('תאריך חיוב')]);
    else if (AC.pay === 4) g = [f('tb', 'בנק', { ltr: false }), f('tbr', 'סניף', { im: 'numeric' }), f('ta', 'מספר חשבון', { im: 'numeric' }), date('תאריך ההעברה')];
    else g = [date('תאריך קבלת התשלום')];
    return h('div', { class: 'ac-grid' }, g);
  }
  function acFresh(mode){ AC.mode = mode; AC.cid = ''; AC.f = { name: '', taxId: '', email: '', phone: '', address: '' }; AC.rows = []; AC.pct = defVat(); AC.pay = 1; AC.pd = { date: acToday(), cd: 1, ct: 'ויזה', cnp: 3 }; AC.qid = ''; AC.save = false; AC.inv = ''; AC.amt = ''; }
  (function(){
    try { var fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700&display=swap'; document.head.appendChild(fl); } catch (e) {}
    var st = document.createElement('style');
    st.textContent = [
      '#v-quote.acHub > :not(#acct){display:none!important}',
      '#acct{display:flex;flex-direction:column;gap:14px;margin-bottom:14px}',
      '#acct .ac-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '#acct .ac-top h2{margin:0;font-size:1.35rem}',
      '.ac-env{font-size:.82rem;border-radius:999px;padding:2px 12px;border:1px solid var(--line);background:var(--surface-2);color:var(--muted)}',
      '.ac-env.real{width:12px;height:12px;padding:0;border:0;border-radius:50%;background:#1f9d55;box-shadow:0 0 0 4px rgba(31,157,85,.18)}',
      '.ac-env.off::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#aab4be;margin-inline-end:6px}',
      '.ac-types{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
      '@media(min-width:900px){.ac-types{grid-template-columns:repeat(4,minmax(0,1fr))}}',
      '.ac-type{font:inherit;color:var(--ink);text-align:start;cursor:pointer;border:1px solid var(--line);border-radius:18px;background:var(--surface-2);padding:14px 14px 14px;display:flex;flex-direction:column;gap:6px;min-height:112px;position:relative;overflow:hidden}',
      '.ac-type:before{content:"";position:absolute;inset-block-start:0;inset-inline:0;height:5px;background:var(--ac)}',
      '.ac-type b{font-size:1.12rem;margin-top:4px}',
      '.ac-type span{font-size:.86rem;color:var(--muted);line-height:1.35}',
      '.ac-sec{display:flex;flex-direction:column;gap:10px}',
      '.ac-sec h3{margin:0;font-size:1.08rem}',
      '.ac-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      '@media(max-width:560px){.ac-grid{grid-template-columns:1fr}}',
      '.ac-grid label,.ac-sec label{display:block;margin-bottom:3px;font-size:.88rem;color:var(--muted)}',
      '.ac-grid .wide{grid-column:1/-1}',
      '.ac-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      '@media(max-width:560px){.ac-tools{grid-template-columns:1fr}}',
      '.ac-rows{display:flex;flex-direction:column;gap:10px}',
      '.ac-descw{position:relative}.ac-descw input{width:100%;box-sizing:border-box}.ac-sug{position:absolute;inset:100% 0 auto 0;z-index:30;margin-top:4px;background:#fff;border:1px solid var(--line,#c4cfd9);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18);overflow:hidden}.ac-sugit{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 14px;border:0;border-bottom:1px solid var(--line,#e3e8ee);background:#fff;color:inherit;font:inherit;text-align:start;cursor:pointer}.ac-sugit:last-child{border-bottom:0}.ac-sugit:active{background:#eef4fb}',
      '.ac-row{display:flex;flex-direction:column;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px}',
      '.ac-nums{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) auto;gap:8px;align-items:end}',
      '.ac-nums label{margin:0}',
      '.ac-lt{font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap;padding-bottom:9px}',
      '.ac-empty{color:var(--muted);text-align:center;padding:14px;border:1px dashed var(--line);border-radius:14px}',
      '.ac-tot{display:flex;flex-direction:column;gap:6px;background:var(--surface-2);border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-variant-numeric:tabular-nums}',
      '.ac-tot div{display:flex;justify-content:space-between;gap:12px}',
      '.ac-tot .g{border-top:1px solid var(--line);padding-top:8px;font-size:1.2rem;font-weight:700}',
      '.ac-go{display:flex;gap:10px;flex-wrap:wrap}',
      '.ac-go .btn{flex:1 1 170px}',
      '.ac-list{display:flex;flex-direction:column;gap:8px}',
      '.ac-li{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:10px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 12px}',
      '@media(max-width:560px){.ac-li{grid-template-columns:minmax(0,1fr) auto}.ac-li .chip{grid-column:1/-1;justify-self:start}}',
      '.ac-li .nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ac-li .am{font-variant-numeric:tabular-nums;font-weight:600}',
      '.ac-chk{display:flex;gap:10px;align-items:center;cursor:pointer}.ac-chk input{width:auto}',
      '#v-quote.acFlat #acct .ac-sec,#v-quote.acFlat #quoteForm,#v-quote.acFlat .panel{border-radius:22px;padding:22px 22px 24px;gap:22px}',
      '#v-quote.acFlat #acct .ac-sec h3,#v-quote.acFlat #quoteForm h3{display:flex;align-items:center;gap:10px;font-size:1.3rem;color:var(--accent);font-weight:700;margin:0 0 4px}',
      '#v-quote.acFlat #acct .ac-sec h3:after{content:"";flex:1;height:1px;background:var(--line);opacity:.6}',
      '#v-quote.acFlat label{display:block;margin:0 0 2px;font-size:1rem;font-weight:700;color:var(--ink)}',
      '#v-quote.acFlat input:not([type=checkbox]):not([type=radio]),#v-quote.acFlat select,#v-quote.acFlat textarea{width:100%;box-sizing:border-box;min-height:50px;background:transparent;border:0;border-bottom:1.5px solid var(--line);border-radius:0;padding:10px 2px;font-size:1.08rem;box-shadow:none}',
      '#v-quote.acFlat input:focus,#v-quote.acFlat select:focus,#v-quote.acFlat textarea:focus{outline:0;border-bottom-color:var(--accent);box-shadow:0 2px 0 var(--accent)}',
      '#v-quote.acFlat .mw input{padding-inline-end:46px}',
      '#v-quote.acFlat .ac-grid{gap:22px 24px}',
      '#v-quote.acFlat .ac-tools{gap:14px}',
      '#v-quote.acFlat .ac-row{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:14px 0 16px;gap:12px}',
      '#v-quote.acFlat .ac-nums{gap:16px}',
      '#v-quote.acFlat .ac-tot{background:transparent;border:0;border-radius:0;padding:6px 0;gap:10px;font-size:1.05rem}',
      '#v-quote.acFlat .ac-tot .g{font-size:1.4rem}',
      '#v-quote.acFlat .ac-go .btn,#v-quote.acFlat .ac-tools .btn{min-height:50px;border-radius:14px;font-size:1.05rem}',
      '#v-quote.acFlat .ac-go{gap:14px}',
      '#v-quote.acFlat .ac-li{border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;padding:14px 0}',
      '#v-quote.acFlat .ac-type{border-radius:22px;padding:20px;min-height:128px}',
      '#v-quote.acFlat #qTitle{font-size:1.3rem!important;color:var(--accent);margin:0 0 18px!important}',
      '#v-quote.acFlat .qgrid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:22px 24px;margin-bottom:26px}',
      '#v-quote.acFlat .qgrid>div:has(#qName){grid-column:1/-1}',
      '#v-quote.acFlat .qhead{display:none}',
      '#v-quote.acFlat .qrow{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px;padding:6px 0 18px;margin:0 0 18px;border-bottom:1px solid var(--line)}',
      '#v-quote.acFlat .qrow .q-desc{grid-column:1/-1}',
      '#v-quote.acFlat .qact{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}',
      '#v-quote.acFlat .qact .btn,#v-quote.acFlat .qpick .btn,#v-quote.acFlat #qAdd,#v-quote.acFlat #quoteForm .row .btn{min-height:50px;border-radius:14px;width:100%;justify-content:center;font-size:1.05rem}',
      '#v-quote.acFlat .qpick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px;max-width:none;margin-bottom:18px}',
      '#v-quote.acFlat .qmeta{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 24px;margin:22px 0}',
      '#v-quote.acFlat .qmeta .full{grid-column:1/-1}',
      '#v-quote.acFlat #quoteForm .row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px;margin-top:22px}',
      '#v-quote.acFlat .qtot{gap:8px 24px;font-size:1.05rem;margin:18px 0}',
      '#v-quote input,#v-quote select,#v-quote textarea,#v-quote label,#v-quote h2,#v-quote h3,#v-quote .btn,#v-quote .ac-li,#v-quote .ac-tot,.ezx-paper,.ezx-paper *{font-family:"Heebo","Assistant","Segoe UI",Arial,sans-serif}',
      '#v-quote input.ltr,#v-quote .ltr{font-family:"Heebo","Assistant","Segoe UI",Arial,sans-serif;font-size:1.08rem;font-variant-numeric:tabular-nums}',
      '#v-quote input,#v-quote textarea,#v-quote select{font-weight:500;letter-spacing:.1px}',
      '#v-quote input::placeholder,#v-quote textarea::placeholder{font-weight:400;opacity:.6}'
    ].join('');
    document.head.append(st);
    var v = $('#v-quote'); if (v) v.insertBefore(h('section', { id: 'acct' }), v.firstChild);
  })();
  function acSet(mode, keep){
    if (mode === '' && !keep) AC.hc = '';
    if (AC.rec) { try { AC.rec.stop(); } catch (e) {} }
    if (mode === 'quote' || mode === '') AC.mode = mode; else acFresh(mode);
    acRender();
  }
  function acEnvChip(){
    var s = ezGet(), cr = s[s.mode], S0 = window.CIP_SRV && CIP_SRV.st, on = !!(S0 && (s.mode === 'real' ? S0.ezReal : S0.ezDemo)) || !!cr.key;
    if (!on) return h('span', { class: 'ac-env off', title: 'EasyCount לא מחובר', text: 'לא מחובר' });
    if (s.mode === 'real') return h('span', { class: 'ac-env real', title: 'EasyCount מחובר', 'aria-label': 'EasyCount מחובר' });
    return h('span', { class: 'ac-env', title: 'סביבת בדיקה', text: 'בדיקה' });
  }
  function acDocs(){
    var L = [];
    S.quotes.forEach(function(q){ L.push({ at: q.createdAt || 0, tp: 'quote', t: 'הצעת מחיר ' + (q.number || ''), name: q.name, total: quoteTotals(q).total, q: q }); });
    S.clients.forEach(function(c){ (c.docs || []).forEach(function(d){ L.push({ at: d.at || 0, tp: String(d.type), t: (d.typeName || 'מסמך') + (d.number ? ' ' + d.number : ''), name: c.name, total: d.total, d: d, c: c, demo: d.mode === 'demo' }); }); });
    return L.sort(function(a, b){ return b.at - a.at; });
  }
  function acRender(){
    var box = $('#acct'), v = $('#v-quote'); if (!box || !v) return;
    box.textContent = '';
    v.classList.toggle('acHub', AC.mode !== 'quote'); v.classList.add('acFlat');
    if (AC.mode === 'quote') {
      box.append(h('div', { class: 'ac-top' }, h('button', { class: 'btn sm', type: 'button', text: '→ הנהלת חשבונות', on: { click: function(){ acSet('', true); window.scrollTo(0, 0); } } })));
      return;
    }
    if (!AC.mode) { acHub(box); return; }
    acEditor(box);
  }
  function acDemoClear(){
    var n = 0; S.clients.forEach(function(c){ (c.docs || []).forEach(function(d){ if (d.mode === 'demo') n++; }); });
    if (!n) return null;
    var armed = false, b = h('button', { class: 'btn', type: 'button', text: 'מחק את כל מסמכי הניסיון (' + n + ')', on: { click: function(){
      if (!armed) { armed = true; b.textContent = 'לחץ שוב לאישור: ימחקו ' + n + ' מסמכי ניסיון מהרשימה'; setTimeout(function(){ armed = false; try { b.textContent = 'מחק את כל מסמכי הניסיון (' + n + ')'; } catch (e) {} }, 6000); return; }
      S.clients.forEach(function(c){ if ((c.docs || []).some(function(d){ return d.mode === 'demo'; })) save('clients', Object.assign({}, c, { docs: c.docs.filter(function(d){ return d.mode !== 'demo'; }) })); });
      toast('מסמכי הניסיון נמחקו'); acRender(); } } });
    return h('div', { class: 'ac-go' }, b);
  }
  function acAp(box){ box.append.apply(box, Array.prototype.slice.call(arguments, 1).filter(function(x){ return x !== null && x !== undefined && x !== false; })); }
  function acHub(box){
    var cards = h('div', { class: 'ac-types' }, AC_TYPES.map(function(x){
      return h('button', { class: 'ac-type', type: 'button', style: '--ac:' + x.c, on: { click: function(){ var hc = AC.hc && S.clients.get(AC.hc); acSet(x.k); if (x.k === 'quote') { if (hc) openQuote(hc); else setTimeout(function(){ $('#qNew').click(); }, 30); } else if (hc) { acFillClient(hc.id); acRender(); } window.scrollTo(0, 0); } } }, h('b', { text: x.t }), h('span', { text: x.d }));
    }));
    var hcl = AC.hc && S.clients.get(AC.hc), docs = acDocs(), list = h('div', { class: 'ac-list' });
    if (hcl) docs = docs.filter(function(x){ return (x.q && (x.q.clientId === hcl.id || (!x.q.clientId && x.q.name === hcl.name))) || (x.d && (hcl.docs || []).indexOf(x.d) >= 0); });
    if (!docs.length) list.append(h('div', { class: 'ac-empty', text: 'עוד לא נוצרו מסמכים.' }));
    docs.slice(0, AC.shown).forEach(function(x){
      list.append(h('div', { class: 'ac-li' },
        h('span', { class: 'chip', text: x.t + (x.demo ? ' · ניסיון' : '') }),
        x.d && x.tp === '305' ? acStatusChip(x) : null,
        h('span', { class: 'nm', text: x.name || '—' }),
        h('span', { class: 'am', text: money2(x.total) }),
        x.q ? h('button', { class: 'btn sm', type: 'button', text: 'פתח', on: { click: function(){ acSet('quote'); loadQuote(x.q); window.scrollTo(0, 0); } } })
          : (x.d && x.d.url ? h('a', { class: 'btn sm', href: x.d.url, target: '_blank', rel: 'noopener', text: 'פתח' }) : h('span', {}))));
    });
    if (docs.length > AC.shown) list.append(h('button', { class: 'btn sm ghost', type: 'button', text: 'הצג עוד', on: { click: function(){ AC.shown += 12; acRender(); } } }));
    acAp(box,
      h('div', { class: 'ac-top' }, h('h2', { text: 'הנהלת חשבונות' }), acEnvChip()),
      hcl ? h('div', { class: 'ac-chk' }, h('b', { text: 'לקוח: ' + hcl.name }), h('button', { class: 'btn sm', type: 'button', text: 'כל הלקוחות', on: { click: function(){ AC.hc = ''; acRender(); } } }), h('button', { class: 'btn sm ghost', type: 'button', text: 'חזרה לכרטיס', on: { click: function(){ setView('clients'); } } })) : null,
      h('section', { class: 'panel ac-sec' }, h('h3', { text: hcl ? 'מה להפיק ל' + hcl.name + '?' : 'מה להפיק?' }), cards),
      h('section', { class: 'panel ac-sec' }, h('h3', { text: hcl ? 'מסמכים של הלקוח' : 'מסמכים אחרונים' }), list, acDemoClear()));
  }
  function acCalc(){
    var rs = AC.rows.filter(function(r){ return (r.desc || '').trim() || r.price; }), sub = rs.reduce(function(t, r){ return t + r.qty * r.price; }, 0), pct = Number(AC.pct) || 0, vat = sub * pct / 100;
    return { rows: rs.map(function(r){ return { desc: (r.desc || '').trim(), qty: r.qty, price: r.price }; }), sub: sub, pct: pct, vat: vat, total: sub + vat };
  }
  function acTotals(){
    var el = AC.totEl; if (!el) return; var t = acCalc(); el.textContent = '';
    el.append(h('div', {}, h('span', { text: 'לפני מע״מ' }), h('b', { text: money2(t.sub) })), h('div', {}, h('span', { text: 'מע״מ ' + t.pct + '%' }), h('b', { text: money2(t.vat) })), h('div', { class: 'g' }, h('span', { text: 'סה״כ לתשלום' }), h('b', { text: money2(t.total) })));
  }
  function acParse(t){
    var qty = 1, price = 0, d = ' ' + t + ' ', m = d.match(/(\d+(?:[.,]\d+)?)\s*(?:ש"ח|שח|שקלים|שקל|₪)/);
    if (m) { price = parseFloat(m[1].replace(',', '.')); d = d.replace(m[0], ' '); }
    m = d.match(/כמות\s*(\d+)/) || d.match(/(\d+)\s*יחידות?/);
    if (m) { qty = Number(m[1]) || 1; d = d.replace(m[0], ' '); }
    d = d.replace(/(^|\s)(?:מחיר|ב)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return { desc: d || t, qty: qty, price: price };
  }
  function acMic(btn){
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('הדפדפן הזה לא תומך בהקלדה קולית'); return; }
    if (AC.rec) { try { AC.rec.stop(); } catch (e) {} return; }
    var rec = new SR(); rec.lang = 'he-IL'; rec.interimResults = false; rec.continuous = false;
    rec.onresult = function(e){
      var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      t = t.trim(); if (!t) return;
      var p = acParse(t); AC.rows.push(p); acRows(); acTotals(); toast('נוסף פריט: ' + p.desc);
    };
    rec.onend = function(){ AC.rec = null; btn.textContent = 'הקלדה קולית'; };
    rec.onerror = function(e){ AC.rec = null; btn.textContent = 'הקלדה קולית'; if (e && e.error === 'not-allowed') toast('אין הרשאה למיקרופון'); };
    AC.rec = rec; btn.textContent = 'עצור הקלטה';
    try { rec.start(); } catch (e) { AC.rec = null; btn.textContent = 'הקלדה קולית'; }
  }
  function acNorm(x){ return String(x || '').toLowerCase().replace(/[\u0591-\u05c7"'׳״.\-_,()]/g, '').replace(/\s+/g, ' ').trim(); }
  function acRows(){
    var box = AC.rowsEl; if (!box) return; box.textContent = '';
    if (!AC.rows.length) { box.append(h('div', { class: 'ac-empty', text: 'עוד אין פריטים. הוסף מהקטלוג, מהצעה, בקול או ידנית.' })); return; }
    box.append(h('div', { class: 'qhead' }, h('span', { text: 'שם המוצר / תיאור' }), h('span', { text: 'כמות' }), h('span', { text: 'מחיר ליחידה (לפני מע״מ)' }), h('span', { text: 'סה״כ' }), h('span', {})));
    AC.rows.forEach(function(r){
      var tot = h('span', { class: 'ac-lt', text: money2(r.qty * r.price) });
      var upd = function(){ r.desc = d.value; r.qty = Number(q.value) || 0; r.price = Number(pr.value) || 0; tot.textContent = money2(r.qty * r.price); acTotals(); };
      var sug = h('div', { class: 'ac-sug', role: 'listbox', hidden: true });
      var sugHide = function(){ sug.hidden = true; sug.textContent = ''; };
      var sugShow = function(){
        var qv = acNorm(d.value); sug.textContent = '';
        if (qv.length < 1) { sug.hidden = true; return; }
        var a = [], b = [], c2 = [];
        prodList().forEach(function(p){
          var n = acNorm(p.name), k = acNorm(p.sku || '');
          if (!n || n === qv) return;
          if (n.indexOf(qv) === 0 || (k && k.indexOf(qv) === 0)) a.push(p);
          else if (n.split(' ').some(function(w){ return w.indexOf(qv) === 0; })) b.push(p);
          else if (n.indexOf(qv) >= 0 || (k && k.indexOf(qv) >= 0)) c2.push(p);
        });
        var res = a.concat(b, c2).slice(0, 6);
        if (!res.length) { sug.hidden = true; return; }
        res.forEach(function(p){
          var it = h('button', { type: 'button', role: 'option', class: 'ac-sugit' }, h('span', { text: p.name }), h('b', { text: Number(p.price) > 0 ? money2(Number(p.price)) : '' }));
          it.addEventListener('pointerdown', function(e){ e.preventDefault(); });
          it.addEventListener('click', function(){
            d.value = p.name; if (!(Number(pr.value) > 0) && Number(p.price) > 0) pr.value = String(p.price);
            upd(); sugHide();
          });
          sug.append(it);
        });
        sug.hidden = false;
      };
      var d = h('input', { value: r.desc || '', placeholder: 'תיאור הפריט (התחל להקליד לחיפוש בקטלוג)', 'aria-label': 'תיאור', autocomplete: 'off', on: { input: function(){ upd(); sugShow(); }, focus: function(){ if (d.value) sugShow(); }, blur: function(){ setTimeout(sugHide, 150); } } }),
        q = h('input', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: String(r.qty), 'aria-label': 'כמות', on: { input: upd } }),
        pr = h('input', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: r.price ? String(r.price) : '', placeholder: '0', 'aria-label': 'מחיר לפני מע״מ', on: { input: upd } });
      d.classList.add('q-desc-in'); q.placeholder = 'כמות'; q.classList.add('ltr'); pr.classList.add('ltr'); pr.placeholder = 'מחיר';
      box.append(h('div', { class: 'qrow' }, h('div', { class: 'ac-descw q-desc' }, d, sug), q, pr, tot,
        h('div', { class: 'qact' },
          h('button', { class: 'btn sm ghost', type: 'button', text: 'שמור כמוצר', on: { click: function(){ var dd = d.value.trim(), pv = pr.value; if (!dd || pv === '' || Number(pv) < 0) { toast('הזן תיאור ומחיר כדי לשמור בקטלוג'); return; } addProduct(dd, pv); toast('נשמר בקטלוג'); } } }),
          h('button', { class: 'btn sm ghost', type: 'button', text: 'הסר', on: { click: function(){ AC.rows.splice(AC.rows.indexOf(r), 1); acRows(); acTotals(); } } }))));
    });
  }
  function acOpenInvs(c){
    if (!c) return [];
    var docs = c.docs || [];
    return docs.filter(function(d){ return String(d.type) === '305'; }).map(function(d){
      var paid = docs.filter(function(r){ return r.forDoc === d.id && String(r.type) !== '330'; }).reduce(function(t, r){ return t + (Number(r.total) || 0); }, 0);
      var cr = docs.filter(function(r){ return r.forDoc === d.id && String(r.type) === '330'; }).reduce(function(t, r){ return t + (Number(r.total) || 0); }, 0);
      paid += cr;
      return { d: d, paid: paid, rem: Math.max(0, Math.round(((Number(d.total) || 0) - paid) * 100) / 100) };
    }).filter(function(x){ return x.rem > 0.009; });
  }
  function acStatusChip(x){
    var o = acOpenInvs(x.c).filter(function(y){ return y.d.id === x.d.id; })[0];
    return o ? h('span', { class: 'chip today', text: 'פתוחה · נשאר ' + money2(o.rem) }) : h('span', { class: 'chip ok', text: 'שולמה' });
  }
  function acHomeInv(){
    var ul = $('#hmInv'); if (!ul) return; ul.textContent = '';
    var all = [];
    S.clients.forEach(function(c){ acOpenInvs(c).forEach(function(y){ if (y.d.mode !== 'demo') all.push({ c: c, y: y }); }); });
    var sum = all.reduce(function(t, z){ return t + z.y.rem; }, 0), hd = ul.parentNode.querySelector('h3');
    if (hd) hd.textContent = 'חשבוניות פתוחות' + (all.length ? ' · ' + all.length + ' · ' + money(sum) : '');
    if (!all.length) { ul.append(h('li', { class: 'empty', text: 'אין חשבוניות שמחכות לקבלה.' })); return; }
    all.sort(function(a, b){ return (a.y.d.at || 0) - (b.y.d.at || 0); }).slice(0, 8).forEach(function(z){
      var days = Math.floor((Date.now() - (z.y.d.at || Date.now())) / 86400000);
      ul.append(h('li', { class: 'task hmrow' }, h('div', { class: 't-title', text: z.c.name + ' · חשבונית ' + (z.y.d.number || '') + (days > 0 ? ' · לפני ' + days + ' ימים' : '') }),
        h('span', { class: 'chip today', text: money2(z.y.rem) }),
        h('button', { class: 'btn sm', type: 'button', text: 'הפק קבלה', on: { click: function(){ AC.inv = z.y.d.id; acOpenDoc('400', z.c); setTimeout(function(){ AC.inv = z.y.d.id; AC.amt = z.y.rem; acApplyRcpt(); acRender(); }, 80); } } })));
    });
  }
  function acBook(cid, type, total, num, mode, sub){
    type = Number(type);
    if (mode !== 'real') return;
    var c = S.clients.get(cid); if (!c) return; total = Number(total) || 0; if (!total) return;
    var o = Object.assign({}, c), note = null;
    if ((type === 305 || type === 320) && !(Number(o.dealTotal) > 0)) { o.dealTotal = Math.round(total * 100) / 100; o.dealVat = true; note = 'סכום העסקה בכרטיס עודכן'; }
    if (type === 330 && Number(o.dealTotal) > 0) { o.dealTotal = Math.max(0, Math.round((dealIncl(o) - total) * 100) / 100); o.dealVat = true; note = 'סכום העסקה בכרטיס הופחת בגובה הזיכוי'; }
    if (type === 320 || type === 400) { o.payments = (o.payments || []).concat([{ id: newId(), amount: total, stage: '', at: new Date().toISOString(), note: (type === 320 ? 'חשבונית מס קבלה ' : 'קבלה ') + (num || '') }]); note = (note ? note + ' והתשלום נרשם' : 'התשלום נרשם בהתחשבנות'); }
    if (note) { save('clients', o); toast(note); }
  }
  function acApplyRcpt(){
    var c = AC.cid && S.clients.get(AC.cid), x = acOpenInvs(c).filter(function(y){ return y.d.id === AC.inv; })[0];
    if (!x) return;
    var amt = Number(AC.amt) || 0, pct = Number(AC.pct) || 0;
    AC.rows = [{ desc: 'קבלה עבור חשבונית מס ' + (x.d.number || '') + (amt < x.rem - 0.009 ? ' (תשלום חלקי)' : ''), qty: 1, price: Math.round(amt / (1 + pct / 100) * 100) / 100 }];
  }
  function acFillClient(id){
    var c = S.clients.get(id); AC.cid = id || ''; AC.inv = ''; AC.amt = '';
    if (c) AC.f = { name: c.name || '', taxId: c.taxId || '', email: c.email || '', phone: c.phone || '', address: c.address || '' };
  }
  function acEditor(box){
    var ty = AC_TYPES.filter(function(x){ return x.k === AC.mode; })[0], et = EZ_TYPES.filter(function(x){ return String(x.v) === AC.mode; })[0];
    var fi = function(key, label, ltr, wide, type){
      var i = h('input', { value: AC.f[key] || '', class: ltr ? 'ltr' : '', type: type || 'text', autocomplete: 'off', on: { input: function(){ AC.f[key] = i.value; if (key === 'name') saveW.hidden = !!AC.cid || !i.value.trim(); } } });
      if (key === 'name') { var w = micWrap(i); clientSuggest(i, function(c){ acFillClient(c.id); acRender(); }, { browse: true }); return h('div', { class: wide ? 'wide' : '' }, h('label', { text: label }), w, AC.cid ? h('div', { class: 'ac-chk' }, h('span', { text: '✓ לקוח מהרשימה' }), h('button', { class: 'btn sm', type: 'button', text: 'נקה', on: { click: function(){ AC.cid = ''; AC.f = { name: '', taxId: '', email: '', phone: '', address: '' }; acRender(); } } })) : null); }
      return h('div', { class: wide ? 'wide' : '' }, h('label', { text: label }), i);
    };
    var saveC = h('input', { type: 'checkbox', checked: AC.save, on: { change: function(){ AC.save = saveC.checked; } } });
    var saveW = h('label', { class: 'ac-chk', hidden: !!AC.cid || !AC.f.name.trim() }, saveC, h('span', { text: 'שמור כלקוח חדש' }));
    var cat = Array.from(S.products.values()).sort(function(a, b){ return (a.name || '').localeCompare(b.name || '', 'he'); });
    var rcpt = null;
    if (AC.mode === '400') {
      var cc = AC.cid && S.clients.get(AC.cid), invs = acOpenInvs(cc), cur = invs.filter(function(y){ return y.d.id === AC.inv; })[0];
      var invS = h('select', { 'aria-label': 'חשבונית לסגירה', on: { change: function(){ var y = invs.filter(function(z){ return z.d.id === invS.value; })[0]; AC.inv = y ? y.d.id : ''; AC.amt = y ? y.rem : ''; if (y) acApplyRcpt(); else AC.rows = []; acRender(); } } },
        h('option', { value: '', text: (!cc ? 'ללא חשבונית: קבלה חופשית (או בחר לקוח לראות חשבוניות פתוחות)' : (invs.length ? 'ללא חשבונית: קבלה חופשית, או בחר חשבונית לסגירה…' : 'אין חשבוניות פתוחות: קבלה חופשית')) }),
        invs.map(function(y){ return h('option', { value: y.d.id, text: 'חשבונית ' + (y.d.number || '') + ' · ' + money2(y.d.total) + (y.paid ? ' · שולם ' + money2(y.paid) : '') + ' · נשאר ' + money2(y.rem) }); }));
      invS.value = AC.inv;
      rcpt = h('div', { class: 'ac-rc' }, h('label', { text: 'חשבונית לסגירה (לא חובה)' }), invS);
      if (cur) {
        var ai = h('input', { type: 'number', inputmode: 'decimal', step: '0.01', class: 'ltr', value: AC.amt, on: { input: function(){ AC.amt = ai.value; acApplyRcpt(); acRows(); acTotals(); wn.textContent = (Number(ai.value) || 0) > cur.rem + 0.009 ? 'הסכום גבוה מהיתרה הפתוחה (' + money2(cur.rem) + ')' : 'יתרה אחרי הקבלה: ' + money2(Math.max(0, cur.rem - (Number(ai.value) || 0))); } } });
        var wn = h('div', { class: 'ac-empty', text: 'יתרה אחרי הקבלה: ' + money2(Math.max(0, cur.rem - (Number(AC.amt) || 0))) });
        rcpt.append(h('label', { text: 'סכום ששולם עכשיו, כולל מע״מ (אפשר פחות מהיתרה לתשלום חלקי)' }), ai,
          h('button', { class: 'btn sm', type: 'button', text: 'סגור את כל היתרה (' + money2(cur.rem) + ')', on: { click: function(){ AC.amt = cur.rem; acApplyRcpt(); acRender(); } } }), wn);
      }
    }
    if (AC.mode === '330') {
      var c3 = AC.cid && S.clients.get(AC.cid), ds = c3 ? (c3.docs || []).filter(function(d){ return String(d.type) === '305' || String(d.type) === '320'; }) : [];
      var cS = h('select', { 'aria-label': 'חשבונית לזיכוי', on: { change: function(){
        var d = ds.filter(function(z){ return z.id === cS.value; })[0]; AC.inv = d ? d.id : '';
        if (d) { var sb = Number(d.sub) || Math.round((Number(d.total) || 0) / (1 + (Number(AC.pct) || 0) / 100) * 100) / 100; AC.rows = [{ desc: 'זיכוי עבור ' + (d.typeName || 'חשבונית') + ' ' + (d.number || ''), qty: 1, price: sb }]; }
        acRender(); } } },
        h('option', { value: '', text: c3 ? (ds.length ? 'ללא קישור לחשבונית, או בחר חשבונית לזיכוי…' : 'אין חשבוניות מס ללקוח: זיכוי חופשי') : 'ללא קישור לחשבונית (או בחר לקוח)' }),
        ds.map(function(d){ return h('option', { value: d.id, text: (d.typeName || 'חשבונית') + ' ' + (d.number || '') + ' · ' + money2(d.total) + (d.mode === 'demo' ? ' · ניסיון' : '') }); }));
      cS.value = AC.inv;
      rcpt = h('div', { class: 'ac-rc' }, h('label', { text: 'חשבונית לזיכוי (לא חובה, אפשר לשנות את הסכום לזיכוי חלקי)' }), cS);
    }
    var catS = h('select', { 'aria-label': 'מהקטלוג', on: { change: function(){ if (catS.value === '__newprod') { catS.value = ''; productQuickAdd('', function(np){ AC.rows.push({ desc: np.name, qty: 1, price: Number(np.price) || 0 }); acRows(); acTotals(); }); return; } } } },
      h('option', { value: '', text: cat.length ? 'הוסף מוצר מהקטלוג…' : 'הקטלוג ריק' }), h('option', { value: '__newprod', text: '＋ מוצר חדש' }), cat.map(function(p){ return h('option', { value: p.id, text: p.name + ' · ' + money2(p.price) }); }));
    var qs = Array.from(S.quotes.values()).filter(function(q){ return !AC.cid || q.clientId === AC.cid || (!q.clientId && q.name === AC.f.name); }).sort(function(a, b){ return (b.createdAt || 0) - (a.createdAt || 0); });
    var qsS = h('select', { 'aria-label': 'מהצעת מחיר', on: { change: function(){
      var q = S.quotes.get(qsS.value); if (!q) return;
      AC.rows = (q.rows || []).filter(function(r){ return (r.desc || '').trim(); }).map(function(r){ return { desc: r.desc, qty: Number(r.qty) || 1, price: Number(r.price) || 0 }; });
      AC.pct = q.vat != null ? q.vat : AC.pct; AC.qid = q.id;
      if (!AC.f.name.trim()) { AC.cid = q.clientId && S.clients.has(q.clientId) ? q.clientId : ''; if (AC.cid) acFillClient(AC.cid); else AC.f = { name: q.name || '', taxId: q.taxId || '', email: q.email || '', phone: q.phone || '', address: q.address || '' }; }
      acRender(); } } }, h('option', { value: '', text: qs.length ? 'לקחת פריטים מהצעת מחיר…' : 'אין הצעות' }), qs.map(function(q){ return h('option', { value: q.id, text: 'הצעה ' + q.number + ' · ' + q.name + ' · ' + money(quoteTotals(q).total) }); }));
    var mic = h('button', { class: 'btn', type: 'button', text: AC.rec ? 'עצור הקלטה' : 'הקלדה קולית', on: { click: function(){ acMic(mic); } } });
    var pct = h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: String(AC.pct), 'aria-label': 'מע״מ', on: { input: function(){ AC.pct = Number(pct.value) || 0; acTotals(); } } });
    var pay = h('select', { 'aria-label': 'אמצעי תשלום', on: { change: function(){ AC.pay = Number(pay.value); acRender(); } } }, EZ_PAY.map(function(x){ return h('option', { value: String(x.v), text: x.t }); })); pay.value = String(AC.pay);
    AC.rowsEl = h('div', { class: 'ac-rows' }); AC.totEl = h('div', { class: 'ac-tot' });
    var go = h('button', { class: 'btn primary', type: 'button', text: 'תצוגה מקדימה והפקה', on: { click: function(){
      var t = acCalc();
      if (!AC.f.name.trim()) { toast('חסר שם לקוח'); return; }
      if (!t.rows.length || !(t.sub > 0)) { toast('הוסף לפחות פריט אחד עם מחיר'); return; }
      if (et.pay) { var pe = ezPayErr(AC.pay, AC.pd); if (pe) { toast(pe); return; } }
      try { autoCatalog(t.rows.filter(function(r){ return !/^(קבלה עבור|זיכוי עבור)/.test(r.desc); }).map(function(r){ return { desc: r.desc, price: r.price }; })); } catch (e) {}
      var c = AC.cid ? S.clients.get(AC.cid) : null;
      if (!c && AC.save) { c = newClientFrom({ name: AC.f.name.trim(), phone: AC.f.phone.trim(), address: AC.f.address.trim(), email: AC.f.email.trim(), taxId: AC.f.taxId.replace(/\D/g, '') }); save('clients', c); AC.cid = c.id; toast('הלקוח נשמר ברשימת הלקוחות'); }
      ezStart(c, { name: AC.f.name.trim(), email: AC.f.email.trim(), taxId: AC.f.taxId.trim(), address: AC.f.address.trim(), phone: AC.f.phone.trim(), t: t, pd: Object.assign({}, AC.pd), parent: (AC.mode === '330' && AC.inv && acDocById(AC.cid, AC.inv)) ? acDocById(AC.cid, AC.inv).uuid : '' }, AC.qid, { type: et.v, pay: AC.pay, extra: AC.inv ? { forDoc: AC.inv } : null, onDone: function(){ acSet('', true); } });
    } } });
    acAp(box,
      h('div', { class: 'ac-top' }, h('h2', { text: ty.t + ' חדשה' }), acEnvChip(), h('button', { class: 'btn sm', type: 'button', text: '→ הנהלת חשבונות', on: { click: function(){ acSet('', true); window.scrollTo(0, 0); } } })),
      h('section', { class: 'panel ac-sec' }, h('h3', { text: 'פרטי לקוח' }), 
        h('div', { class: 'ac-grid' }, fi('name', 'לקוח: הקלד או הקלט שם, ויוצעו לקוחות מהרשימה', false, true), fi('taxId', 'מספר ת.ז. / ח.פ', true), fi('phone', 'טלפון', true), fi('email', 'אימייל', true, false, 'email'), fi('address', 'כתובת', false)), saveW),
      h('section', { class: 'panel ac-sec' }, h('h3', { text: 'פריטים' }),
        rcpt, (AC.mode === '400' && AC.inv) ? null : h('div', { class: 'qpick' }, catS, h('button', { class: 'btn', type: 'button', text: 'הוסף לשורות', on: { click: function(){ var p = S.products.get(catS.value); if (!p) { toast('בחר מוצר מהקטלוג'); return; } AC.rows.push({ desc: p.name, qty: 1, price: Number(p.price) || 0 }); acRows(); acTotals(); try { catS.value = ''; catS.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {} } } })), (AC.mode === '400' && AC.inv) ? null : h('div', { class: 'ac-tools' }, qsS), (AC.mode === '400' && AC.inv) ? null : h('div', { class: 'ac-tools' }, mic, h('button', { class: 'btn', type: 'button', text: '+ פריט ידני', on: { click: function(){ AC.rows.push({ desc: '', qty: 1, price: 0 }); acRows(); acTotals(); } } })),
        AC.rowsEl),
      h('section', { class: 'panel ac-sec' }, h('h3', { text: 'סיכום' }),
        h('div', { class: 'ac-grid' }, h('div', {}, h('label', { text: 'מע״מ %' }), pct), et.pay ? h('div', {}, h('label', { text: 'אמצעי תשלום' }), pay) : h('div', {})),
        et.pay ? h('h3', { text: 'פרטי תשלום', style: 'margin-top:8px' }) : null, et.pay ? acPayFields() : null,
        AC.totEl, h('div', { class: 'ac-go' }, go, h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: function(){ acSet('', true); } } }))));
    acRows(); acTotals();
  }
  function acOpenHub(c){
    setView('quote', false, function(){ acSet(''); AC.hc = c.id; acRender(); window.scrollTo(0, 0); });
  }
  function acOpenDoc(type, c){
    setView('quote', false, function(){ acSet(type); if (c) { acFillClient(c.id); acRender(); } window.scrollTo(0, 0); });
  }
  window.invDraft = function(cid, type, rows, pct){
    var c = S.clients.get(cid); if (!c) return;
    setView('quote', false, function(){ acSet(type); acFillClient(c.id); AC.rows = (rows || []).map(function(r){ return { desc: String(r.desc || ''), qty: Number(r.qty) || 1, price: Number(r.price) || 0 }; }); if (pct != null) AC.pct = Number(pct) || 0; acRender(); window.scrollTo(0, 0); });
  };
  acRender();

