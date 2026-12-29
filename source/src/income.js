  /* הכנסה מתשלום שנגבה: פרויקט + עלות מוצר + מעשר. מתעד שורת הכנסה בפרויקט, ממנה המעשר (20% מהרווח לפני מע״מ) מחושב אוטומטית. כלום לא נכתב בלי לחיצה על "שמור הכנסה" */
  var INC = { days: 45 };
  function incNum(x){ var n = Number(String(x == null ? '' : x).replace(',', '.')); return Number.isFinite(n) ? n : NaN; }
  function incRound(n){ return Math.round(n * 100) / 100; }
  function incDone(srcId){
    var found = false;
    S.projects.forEach(function(p){ (p.lines || []).forEach(function(l){ if (l && l.srcId === srcId) found = true; }); });
    return found || S.settings.has('cip-inc-skip-' + srcId);
  }
  /* תשלומים ששולמו ושנרשמו ביומן, ועדיין לא נכנסו כהכנסה לפרויקט (אחרון 45 יום) */
  function incPending(){
    var out = [], min = Date.now() - INC.days * 86400000;
    S.clients.forEach(function(c){ (c.visits || []).forEach(function(v){
      if (v && v.st === 'paid' && v.amt > 0 && (v.at || 0) >= min && !incDone(v.id)) out.push({ cid: c.id, src: v.id, amt: Number(v.amt), at: v.at || 0, note: v.note || '' });
    }); });
    try { if (typeof fieldRecords === 'function') fieldRecords().forEach(function(v){
      if (v.st === 'paid' && v.amt > 0 && v.endAt != null && v.startAt >= min && !incDone(v.id)) out.push({ cid: v.clientId, src: v.id, amt: Number(v.amt), at: v.startAt, note: v.note || '' });
    }); } catch (e) {}
    return out.filter(function(x){ return S.clients.has(x.cid); }).sort(function(a, b){ return b.at - a.at; });
  }
  function incDialog(cid, amount, srcId, after){
    after = after || function(){};
    var c = S.clients.get(cid); if (!c || !(amount > 0) || document.getElementById('incAsk')) { after(); return; }
    var vat = typeof defVat === 'function' ? defVat() : 18;
    var close = function(){ var d = document.getElementById('incAsk'); if (d) d.remove(); };
    var box = h('div', { class: 'askbox invbox' });
    var dlg = h('div', { id: 'incAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'רישום הכנסה' }, box);
    var incl = h('input', { type: 'checkbox', checked: true, id: 'incVat', style: 'width:auto;flex:none;margin:0' });
    var gross = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0.01', value: String(amount), 'aria-label': 'סכום ששולם', id: 'incAmt' });
    var projSel = h('select', { 'aria-label': 'פרויקט', id: 'incProj' });
    projSel.append(h('option', { value: 'new', text: 'פרויקט חדש' }));
    Array.from(S.projects.values()).filter(function(p){ return p.clientId === cid && p.status !== 'הסתיים'; }).forEach(function(p){ projSel.append(h('option', { value: p.id, text: p.name || 'פרויקט' })); });
    var prodSel = h('select', { 'aria-label': 'מוצר שחויב', id: 'incProd' });
    prodSel.append(h('option', { value: '-', text: 'בחר מוצר מהקטלוג (אפשר להקליד לחיפוש)' }));
    prodSel.append(h('option', { value: '__newprod', text: '＋ מוצר חדש' }));
    Array.from(S.products.values()).sort(function(a, b){ return String(a.name || '').localeCompare(String(b.name || ''), 'he'); }).forEach(function(p){ prodSel.append(h('option', { value: p.id, text: p.name || '—' })); });
    var desc = h('input', { type: 'text', placeholder: 'מה חויב (תיאור)', 'aria-label': 'תיאור', id: 'incDesc', maxlength: '120' });
    var qty = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '1', value: '1', 'aria-label': 'כמות', id: 'incQty' });
    var cost = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', placeholder: 'עלות ליחידה לפני מע״מ', 'aria-label': 'עלות ליחידה לפני מע״מ', id: 'incCost' });
    var pname = h('input', { type: 'text', placeholder: 'שם הפרויקט החדש', 'aria-label': 'שם פרויקט חדש', id: 'incPName', maxlength: '80', value: 'עבודה אצל ' + (c.name || 'לקוח') });
    var sum = h('div', { class: 'evmeta', style: 'font-weight:700' }), warn = h('div', { class: 'evmeta' });
    var go = h('button', { class: 'btn primary', type: 'button', text: 'שמור הכנסה' });
    function calc(){
      var g = incNum(gross.value), q = incNum(qty.value), k = incNum(cost.value);
      var net = g > 0 ? (incl.checked ? g / (1 + vat / 100) : g) : NaN;
      var ok = net > 0 && q > 0 && k >= 0 && String(cost.value).trim() !== '';
      var cst = ok ? q * k : 0, pr = ok ? net - cst : 0;
      sum.textContent = ok ? ('הכנסה לפני מע״מ ' + money(net) + ' · עלות ' + money(cst) + ' · רווח ' + money(pr) + ' · מעשר 20%: ' + money(Math.max(0, pr) * TITHE_RATE)) : 'הזן את עלות המוצר כדי לראות את הרווח והמעשר';
      var p = S.projects.get(projSel.value);
      warn.textContent = p && projRev(p) > 0 ? 'שים לב: לפרויקט הזה כבר רשומות הכנסות (' + money(projRev(p)) + '). אם התשלום הזה כבר כלול בהן, בחר פרויקט חדש כדי לא לספור פעמיים.' : '';
      pname.style.display = S.projects.has(projSel.value) ? 'none' : '';
      go.disabled = !ok;
    }
    prodSel.addEventListener('change', function(){
      if (prodSel.value === '__newprod') { prodSel.value = '-'; productQuickAdd(desc.value, function(np){ prodSel.append(h('option', { value: np.id, text: np.name })); prodSel.value = np.id; prodSel.dispatchEvent(new Event('change', { bubbles: true })); }); return; }
      var p = S.products.get(prodSel.value); if (!p) return;
      desc.value = p.name || ''; if (p.cost != null && p.cost !== '') cost.value = String(p.cost); calc();
    });
    [gross, qty, cost, projSel].forEach(function(e){ e.addEventListener('input', calc); e.addEventListener('change', calc); });
    incl.addEventListener('change', calc);
    go.addEventListener('click', function(){
      var g = incNum(gross.value), q = incNum(qty.value), k = incNum(cost.value);
      var net = incl.checked ? g / (1 + vat / 100) : g;
      if (!(net > 0 && q > 0 && k >= 0)) return;
      if (incDone(srcId)) { toast('ההכנסה הזו כבר נרשמה'); close(); after(); return; }
      go.disabled = true;
      var line = { id: newId(), name: desc.value.trim() || (S.products.get(prodSel.value) || {}).name || 'גבייה', qty: q, price: incRound(net / q), cost: incRound(k), srcId: srcId, src: 'payment', at: Date.now() };
      var p = S.projects.get(projSel.value), np;
      if (p) np = Object.assign({}, p, { lines: (p.lines || []).concat([line]) });
      else np = { id: newId(), name: pname.value.trim() || ('עבודה אצל ' + (c.name || 'לקוח')), clientId: cid, clientName: '', clientPhone: '', clientEmail: '', clientAddr: '', clientTax: '', status: 'פעיל', lines: [line], extra: 0, note: '', createdAt: Date.now() };
      save('projects', np);
      try { var pnm = line.name; if (pnm && pnm !== 'גבייה' && !prodList().some(function(x){ return x.name === pnm; })) addProduct(pnm, line.price, line.cost); } catch (e) {}
      close(); toast('ההכנסה נרשמה בפרויקט. מעשר 20% מהרווח: ' + money(Math.max(0, net - q * k) * TITHE_RATE)); after();
    });
    var sk = h('button', { class: 'btn ghost', type: 'button', text: 'לא לרשום כהכנסה', on: { click: function(){
      save('settings', { id: 'cip-inc-skip-' + srcId, kind: 'cip-inc-skip-v1', at: Date.now() }); close(); toast('סומן שלא נרשם כהכנסה'); after(); } } });
    var F = function(label, ctrl){ return h('div', { style: 'display:grid;gap:6px' }, h('label', { class: 'evmeta', style: 'margin:0', text: label }), ctrl); };
    var vatRow = h('label', { class: 'evmeta', style: 'display:flex;gap:10px;align-items:center;justify-content:flex-start;margin:0;min-height:46px;padding:0 14px;border:1px solid #c4cfd9;border-radius:12px' }, incl, 'הסכום כולל מע״מ (' + vat + '%)');
    sum.style.cssText = 'padding:12px 14px;border-radius:12px;background:#eef3f7;line-height:1.6;margin:0';
    box.style.cssText = 'display:grid;gap:14px';
    var btns = h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:10px' }, go, sk, h('button', { class: 'btn ghost', type: 'button', text: 'אחר כך', on: { click: function(){ close(); after(); } } }));
    go.style.gridColumn = '1 / -1';
    box.append(h('h3', { text: 'רישום הכנסה ועלות', style: 'margin:0' }),
      h('p', { style: 'margin:0', text: (c.name || 'לקוח') + ' שילם. כדי שהתשלום ייספר בפרויקטים ובמעשרות, השלם את הפרטים:' }),
      F('סכום ששולם (₪)', gross), vatRow,
      F('פרויקט', projSel), pname,
      F('המוצר שחויב', prodSel), desc,
      F('כמות', qty),
      F('כמה עלה המוצר (ליחידה, לפני מע״מ)', cost), warn, sum, btns);
    document.body.append(dlg); calc();
  }
  function incPendingOpen(){
    if (typeof fieldDialog !== 'function') return;
    var dlg = fieldDialog('תשלומים שלא נרשמו להכנסות'); if (!dlg) return;
    var list = h('div', { class: 'fd-picker', style: 'max-height:none' }); dlg.box.append(list);
    function paint(){
      list.textContent = ''; var items = incPending();
      if (!items.length) { list.append(h('div', { class: 'evmeta', text: 'הכול רשום' })); return; }
      items.forEach(function(x){
        var c = S.clients.get(x.cid), d = new Date(x.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
        list.append(h('button', { class: 'btn', type: 'button', text: (c && c.name || 'לקוח') + ' · ' + d + ' · ' + money(x.amt), on: { click: function(){
          var dl = document.getElementById('fdDialog'); if (dl) dl.remove();
          incDialog(x.cid, x.amt, x.src, function(){ if (incPending().length) incPendingOpen(); });
        } } }));
      });
    }
    paint();
  }
