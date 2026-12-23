  /* ---------- טיוטות הצעה מסיכום פגישה (סוכן ב-Claude כותב קובץ quote-*.json לדרייב) ---------- */
  var QD = {};
  function qdGet(){ return S.settings.get('qdrafts') || { id: 'qdrafts', items: [] }; }
  function qdPut(items){ save('settings', { id: 'qdrafts', items: items.slice(-60) }); }
  function qdParse(txt){
    var j; try { j = JSON.parse(txt); } catch (e) { return null; }
    if (!j || j.type !== 'cip-quote-draft' || Number(j.version) !== 1 || !Array.isArray(j.rows) || !j.client || !impStr(j.client.name, 80)) return null;
    var rows = j.rows.slice(0, 60).map(function(r){
      var d = impStr(r && r.desc, 160), q = Number(r && r.qty), p = r && r.price !== '' && r.price != null ? impNum(r.price) : null;
      return d ? { desc: d, qty: q > 0 && q < 100000 ? q : 1, price: p } : null;
    }).filter(Boolean);
    if (!rows.length) return null;
    return { client: { name: impStr(j.client.name, 80), phone: impStr(j.client.phone, 30), email: impStr(j.client.email, 80), address: impStr(j.client.address, 120) }, summary: impStr(j.summary, 1500), rows: rows, notes: impStr(j.notes, 600), key: impStr(j.id, 60) };
  }
  function qdIngest(txt, f){
    var d = qdParse(txt); if (!d) return false;
    var cur = qdGet(), items = (cur.items || []).slice();
    items.push({ id: newId(), file: f && f.id, at: Date.now(), client: d.client, summary: d.summary, rows: d.rows, notes: d.notes, opened: false });
    qdPut(items); return true;
  }
  function qdProduct(desc){
    var n = impNorm(desc), best = null;
    S.products.forEach(function(p){ var pn = impNorm(p.name); if (!pn) return; if (pn === n) best = best && impNorm(best.name) === n ? best : p; else if (!best && (pn.indexOf(n) >= 0 || n.indexOf(pn) >= 0) && Math.min(pn.length, n.length) >= 5) best = p; });
    return best;
  }
  function qdOpen(it){
    var c = clientNamed(it.client.name) || null;
    openQuote(c);
    if (!c) { $('#qName').value = it.client.name; $('#qPhone').value = it.client.phone || ''; $('#qEmail').value = it.client.email || ''; $('#qAddr').value = it.client.address || ''; syncSaveClient(); }
    var miss = 0;
    var rows = it.rows.map(function(r){
      var p = r.price == null ? qdProduct(r.desc) : null, price = r.price != null ? r.price : (p && Number(p.price) > 0 ? p.price : '');
      if (price === '') miss++;
      return { desc: p && r.price == null ? p.name : r.desc, qty: r.qty, price: price, cost: p && p.cost != null ? p.cost : '' };
    });
    setRows(rows);
    if (it.notes) $('#qNotes').value = it.notes;
    qTotals(); QS.dirty = true;
    var items = (qdGet().items || []).map(function(x){ return x.id === it.id ? Object.assign({}, x, { opened: true }) : x; }); qdPut(items);
    var dl = document.getElementById('qdDlg'); if (dl) dl.remove();
    toast('טיוטת הצעה נפתחה' + (miss ? ' · ' + miss + ' שורות בלי מחיר, השלם לפני הפקה' : ''));
  }
  function qdHomeTile(){
    var box = $('#hmSum'); if (!box) return;
    var old = document.getElementById('qdTile'); if (old) old.remove();
    var n = (qdGet().items || []).length; if (!n) return;
    box.append(h('div', { id: 'qdTile', class: 'sum hmtile left', role: 'button', tabindex: '0', on: { click: function(){ qdModal(); } } }, h('div', { class: 'k', text: 'טיוטות מסיכומי פגישה' }), h('div', { class: 'v', text: String(n) }), h('div', { class: 'sub', text: 'לחץ לפתיחה' })));
  }
  (function(){ var st = document.createElement('style'); st.textContent = '#qdDlg{position:fixed;inset:0;z-index:92;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px 14px 28px}#qdDlg .box{background:#fff;color:#12263f;width:min(620px,100%);border-radius:22px;padding:22px;margin-top:5vh}#qdDlg h3{margin:0 0 10px;font-size:1.3rem}#qdDlg .it{border-top:1px solid #dfe6ec;padding:14px 0}#qdDlg .it b{font-size:1.05rem}#qdDlg .sm{color:#5b6b7c;line-height:1.5;margin:4px 0 10px;white-space:pre-wrap}#qdDlg .acts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#qdDlg .acts .btn{min-height:46px;border-radius:12px;justify-content:center}#qdDlg .cl{display:grid;grid-template-columns:minmax(0,1fr);margin-top:14px}'; document.head.appendChild(st); })();
  function qdModal(){
    var old = document.getElementById('qdDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'qdDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); }, items = (qdGet().items || []).slice().reverse();
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    box.append(h('h3', { text: 'טיוטות מסיכומי פגישה' }));
    if (!items.length) box.append(h('div', { class: 'sm', text: 'אין טיוטות.' }));
    items.forEach(function(it){
      var c = clientNamed(it.client.name);
      box.append(h('div', { class: 'it' },
        h('b', { text: it.client.name }), h('span', { class: 'chip', style: 'margin-inline-start:8px', text: c ? 'לקוח קיים' : 'לקוח חדש' }), it.opened ? h('span', { class: 'chip', style: 'margin-inline-start:6px', text: 'נפתחה' }) : null,
        h('div', { class: 'sm', text: (it.summary ? it.summary + '\n' : '') + it.rows.length + ' שורות להצעה' }),
        h('div', { class: 'acts' },
          h('button', { class: 'btn primary', type: 'button', text: 'פתח הצעה', on: { click: function(){ qdOpen(it); } } }),
          c ? h('button', { class: 'btn', type: 'button', text: 'כרטיס לקוח', on: { click: function(){ close(); setView('clients'); openClient(c.id); } } }) : h('span'),
          confirmBtn('מחק טיוטה', function(){ qdPut((qdGet().items || []).filter(function(x){ return x.id !== it.id; })); qdModal(); renderHome(); }))));
    });
    box.append(h('div', { class: 'cl' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
  }
  window.qdProduct = qdProduct;
