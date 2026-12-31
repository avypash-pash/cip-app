/* אישור הצעת מחיר חלקי: סימון פריטים שאושרו */
(function(){
  window.approveAsk = function(q){
    var cur = S.quotes.get(q.id) || q, rows = (cur.rows || []).filter(function(r){ return String(r.desc || '').trim(); });
    if (rows.length < 2) { approveQuote(cur); return; }
    var d = fieldDialog('אישור הצעה ' + (cur.number || '')); if (!d) { approveQuote(cur); return; } if (window.ideaCss) window.ideaCss();
    var pct = Number(cur.vat) || 0, boxes = [], tot = h('div', { class: 'idh', role: 'status' }), sub = h('div', { class: 'fd-sub' });
    d.box.append(h('div', { class: 'idh', text: cur.name || '' }), h('div', { class: 'fd-sub', text: 'הלקוח אישר הכול או רק חלק? בטל סימון של פריט שלא אושר, והוא יוסר מההצעה ומהעסקה.' }));
    rows.forEach(function(r){
      var cb = h('input', { type: 'checkbox', 'aria-label': r.desc }); cb.checked = true; boxes.push({ cb: cb, r: r });
      d.box.append(h('label', { class: 'idc', style: 'display:flex;gap:10px;align-items:flex-start' }, cb, h('span', { style: 'flex:1' }, h('b', { text: r.desc }), h('div', { class: 'fd-sub', text: r.qty + ' × ' + money(r.price) + ' = ' + money(r.qty * r.price) }))));
      cb.addEventListener('change', paint);
    });
    function paint(){
      var on = boxes.filter(function(b){ return b.cb.checked; }), s = on.reduce(function(t, b){ return t + b.r.qty * b.r.price; }, 0);
      tot.textContent = 'סה"כ לאישור: ' + money(Math.round(s * (1 + pct / 100) * 100) / 100) + (pct ? ' כולל מע"מ' : '');
      sub.textContent = on.length === boxes.length ? 'כל הפריטים מאושרים' : (boxes.length - on.length === 1 ? 'יוסר פריט אחד' : 'יוסרו ' + (boxes.length - on.length) + ' פריטים');
      ok.disabled = !on.length; ok.textContent = on.length === boxes.length ? 'אשר הכול' : 'אשר את המסומנים';
    }
    var ok = fieldButton('', function(){
      var yes = boxes.filter(function(b){ return b.cb.checked; }).map(function(b){ return b.r; }), no = boxes.filter(function(b){ return !b.cb.checked; }).map(function(b){ return b.r; });
      if (!yes.length) return;
      if (no.length) {
        var keep = (cur.rows || []).filter(function(r){ return no.indexOf(r) < 0; });
        save('quotes', Object.assign({}, cur, { rows: keep, declinedRows: (cur.declinedRows || []).concat(no.map(function(r){ return { desc: r.desc, qty: r.qty, price: r.price }; })), partialAt: Date.now() }));
      }
      d.close(); approveQuote(S.quotes.get(cur.id) || cur);
      if (no.length) toast('אושרה חלקית. ' + (no.length === 1 ? 'הוסר פריט אחד' : 'הוסרו ' + no.length + ' פריטים') + ' שלא אושרו.');
    }, 'fd-primary');
    d.box.append(tot, sub, h('div', { class: 'fd-actions' }, ok, fieldButton('ביטול', d.close, 'ghost'))); paint();
  };
})();
