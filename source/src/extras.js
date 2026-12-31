/* תוספות ושינויים מההצעה והכנת טיוטת חשבונית. לא מפיק שום מסמך */
(function(){
  function r2(n){ return Math.round(n * 100) / 100; }
  function quoteOf(c){
    var best = null; Array.from(S.quotes.values()).forEach(function(q){ if (q.status === 'approved' && (q.clientId === c.id || (!q.clientId && q.name && q.name === c.name)) && (!best || (q.sentAt || 0) > (best.sentAt || 0))) best = q; });
    return best;
  }
  window.extrasVat = function(c){ var q = quoteOf(c); return q ? Number(q.vat) || 0 : (typeof defVat === 'function' ? Number(defVat()) || 0 : 0); };
  window.extrasAdd = function(cid, e){
    var c = S.clients.get(cid); if (!c) return false; var gross = r2(e.qty * e.price * (1 + e.vat / 100));
    save('clients', Object.assign({}, c, { extras: (c.extras || []).concat([{ id: newId(), desc: e.desc, qty: e.qty, price: e.price, vat: e.vat, at: new Date().toISOString() }]), dealTotal: r2((Number(c.dealTotal) || 0) + gross) })); return gross;
  };
  window.extrasRemove = function(cid, id){
    var c = S.clients.get(cid); if (!c) return; var x = (c.extras || []).filter(function(y){ return y.id === id; })[0]; if (!x) return;
    save('clients', Object.assign({}, c, { extras: (c.extras || []).filter(function(y){ return y.id !== id; }), dealTotal: r2((Number(c.dealTotal) || 0) - r2(x.qty * x.price * (1 + x.vat / 100))) }));
  };
  /* הכנת טיוטת חשבונית: שורות ההצעה המאושרת + התוספות, בחירה מה לכלול ופתיחת טיוטה בטופס. לא מופק דבר */
  window.invProto = function(cid){
    var c = S.clients.get(cid); if (!c) { toast('בחר לקוח'); return; }
    var d = fieldDialog('הכנת טיוטת חשבונית', true); if (!d) return; if (window.ideaCss) window.ideaCss();
    var q = quoteOf(c), pct = window.extrasVat(c), items = [];
    (q ? (q.rows || []) : []).filter(function(r){ return String(r.desc || '').trim(); }).forEach(function(r){ items.push({ desc: r.desc, qty: r.qty, price: r.price, src: 'הצעה ' + (q.number || '') }); });
    (c.extras || []).forEach(function(x){ items.push({ desc: x.desc, qty: x.qty, price: x.price, src: 'תוספת' }); });
    d.box.append(h('div', { class: 'idh', text: c.name || '' }), h('div', { class: 'fd-sub', text: q ? 'שורות ההצעה המאושרת ' + (q.number || '') + ' והתוספות שרשמת. בטל סימון של שורה שלא תיכלל בחשבונית.' : 'לא נמצאה הצעה מאושרת ללקוח. מוצגות רק התוספות.' }));
    var boxes = [], tot = h('div', { class: 'idh', role: 'status' }), paidL = h('div', { class: 'fd-sub' });
    items.forEach(function(it){
      var cb = h('input', { type: 'checkbox', 'aria-label': it.desc }); cb.checked = true; boxes.push({ cb: cb, it: it }); cb.addEventListener('change', paint);
      d.box.append(h('label', { class: 'idc', style: 'display:flex;gap:10px;align-items:flex-start' }, cb, h('span', { style: 'flex:1' }, h('b', { text: it.desc }), h('div', { class: 'fd-sub', text: it.src + ' · ' + it.qty + ' × ' + money(it.price) + ' = ' + money(r2(it.qty * it.price)) }))));
    });
    if (!items.length) d.box.append(h('div', { class: 'fd-sub', text: 'אין שורות. אפשר לרשום תוספות ב"מילוי מהיר".' }));
    var tsel = h('select', { 'aria-label': 'סוג מסמך' }, h('option', { value: '305', text: 'חשבונית מס' }), h('option', { value: '320', text: 'חשבונית מס קבלה' }));
    function paint(){
      var on = boxes.filter(function(b){ return b.cb.checked; }), sub = on.reduce(function(t, b){ return t + b.it.qty * b.it.price; }, 0), paid = (c.payments || []).reduce(function(t, x){ return t + (Number(x.amount) || 0); }, 0);
      tot.textContent = 'לפני מע"מ ' + money(r2(sub)) + ' · כולל מע"מ ' + money(r2(sub * (1 + pct / 100)));
      paidL.textContent = paid > 0 ? 'שולם עד כה ' + money(paid) + ' (לא יופחת אוטומטית מהחשבונית)' : '';
      go.disabled = !on.length;
    }
    var go = fieldButton('פתח טיוטה בטופס', function(){
      var rows = boxes.filter(function(b){ return b.cb.checked; }).map(function(b){ return b.it; }); if (!rows.length) return;
      d.close(); window.invDraft(cid, tsel.value, rows, pct); toast('נפתחה טיוטה בטופס. עדיין לא הופק דבר.');
    }, 'fd-primary');
    d.box.append(tot, paidL, h('label', { text: 'סוג מסמך' }, tsel), h('div', { class: 'fd-actions' }, go, fieldButton('סגור', d.close, 'ghost')), h('div', { class: 'idn', text: 'המערכת רק ממלאת טיוטה בטופס. ההפקה מתבצעת רק כשאתה לוחץ עליה ומאשר.' }));
    paint();
  };
})();
