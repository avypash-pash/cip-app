  /* ---------- טיוטות הצעה מסיכום פגישה (סוכן ב-Claude כותב קובץ quote-*.json לדרייב) ---------- */
  var QD = {};
  /* every draft is its own settings doc "qd-<file id>", so nothing can overwrite another; state: new / opened / done */
  function qdItems(){
    var out = [];
    S.settings.forEach(function(v, k){ if (String(k).indexOf('qd-') === 0 && v && v.client) out.push(v); });
    return out.sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
  }
  function qdPend(){ return qdItems().filter(function(x){ return x.state !== 'done'; }); }
  function qdSave(it, o){ save('settings', Object.assign({}, it, o || {})); }
  function qdMigrate(){
    var leg = S.settings.get('qdrafts'); if (!leg || !(leg.items || []).length) return;
    (leg.items || []).forEach(function(x){ var id = 'qd-' + (x.file || x.id); if (!S.settings.has(id)) save('settings', { id: id, file: x.file || '', at: x.at || Date.now(), client: x.client, summary: x.summary || '', rows: x.rows || [], notes: x.notes || '', state: x.opened ? 'opened' : 'new' }); });
    save('settings', { id: 'qdrafts', items: [] });
  }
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
    var id = 'qd-' + ((f && f.id) || newId());
    if (S.settings.has(id)) return 'dup';
    save('settings', { id: id, file: (f && f.id) || '', at: Date.now(), client: d.client, summary: d.summary, rows: d.rows, notes: d.notes, state: 'new' });
    try { qdClient(d.client); } catch (e) {}
    return true;
  }
  /* הלקוח של הטיוטה: נמצא לפי שם (גם בכתיב מעט שונה), ואם אין, נוסף לרשימת הלקוחות */
  function qdClient(cl){
    var nm = String(cl && cl.name || '').trim(); if (!nm) return null;
    var c = clientNamed(nm), nn = impNorm(nm);
    if (!c && nn) S.clients.forEach(function(x){ if (!c && impNorm(x.name) === nn) c = x; });
    if (c) return c;
    c = newClientFrom({ name: nm, phone: cl.phone, email: cl.email, address: cl.address });
    save('clients', c);
    return c;
  }
  function qdProduct(desc){
    var n = impNorm(desc), best = null;
    S.products.forEach(function(p){ var pn = impNorm(p.name); if (!pn) return; if (pn === n) best = best && impNorm(best.name) === n ? best : p; else if (!best && (pn.indexOf(n) >= 0 || n.indexOf(pn) >= 0) && Math.min(pn.length, n.length) >= 5) best = p; });
    return best;
  }
  window.QDX = { ingest: function(t, f){ return qdIngest(t, f); } };
  function qdOpen(it){
    var c = null; try { c = qdClient(it.client); } catch (e) {}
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
    qTotals(); QS.dirty = true; QS.draftId = it.id;
    if (it.state !== 'done') qdSave(it, { state: 'opened' });
    var dl = document.getElementById('qdDlg'); if (dl) dl.remove();
    qdBar();
    toast('טיוטת הצעה נפתחה' + (miss ? ' · ' + miss + ' שורות בלי מחיר, השלם לפני הפקה' : ''));
  }
  function qdDone(){ var id = QS && QS.draftId; if (!id) return; var it = S.settings.get(id); if (it && it.state !== 'done') qdSave(it, { state: 'done', doneAt: Date.now() }); QS.draftId = null; qdBar(); }
  function qdHomeTile(){
    var box = $('#hmSum'); if (!box) return;
    var old = document.getElementById('qdTile'); if (old) old.remove();
    var n = qdPend().length; if (!n) return;
    box.append(h('div', { id: 'qdTile', class: 'sum hmtile left', role: 'button', tabindex: '0', on: { click: function(){ qdModal(); } } }, h('div', { class: 'k', text: 'טיוטות הצעה ממתינות' }), h('div', { class: 'v', text: String(n) }), h('div', { class: 'sub', text: 'עד שתטפל בהן' })));
  }
  function alertBox(){
    var b = document.getElementById('cipAlerts');
    if (!b) { b = h('div', { id: 'cipAlerts' }); document.body.insertBefore(b, document.body.firstChild); }
    return b;
  }
  function qdBar(){
    var bar = document.getElementById('qdBar'), list = qdPend(), app = document.getElementById('app'), locked = !app || app.inert;
    if (!list.length || locked) { if (bar) bar.remove(); return; }
    var it = list[0], sig = list.map(function(x){ return x.id + x.state; }).join(',');
    if (bar && bar.dataset.sig === sig) return;
    if (bar) bar.remove();
    bar = h('div', { id: 'qdBar', role: 'status', 'data-sig': sig },
      h('div', { class: 'qt', text: 'טיוטת הצעת מחיר ממתינה לטיפול' + (list.length > 1 ? ' · ' + list.length + ' טיוטות' : '') }),
      h('div', { class: 'qw', text: it.client.name + ' · ' + it.rows.length + ' שורות' + (it.state === 'opened' ? ' · נפתחה ולא הופקה' : '') }),
      h('div', { class: 'qa' },
        h('button', { type: 'button', text: 'פתח הצעה', on: { click: function(){ qdOpen(it); } } }),
        h('button', { type: 'button', text: 'כל הטיוטות', on: { click: function(){ qdModal(); } } }),
        h('button', { type: 'button', text: 'טופלה', on: { click: function(){ qdSave(it, { state: 'done', doneAt: Date.now() }); toast('הטיוטה סומנה כטופלה'); qdBar(); renderHome(); } } })));
    alertBox().append(bar);
  }
  setInterval(function(){ try { qdBar(); } catch (e) {} }, 4000);
  (function(){ var st = document.createElement('style'); st.textContent = '#cipAlerts{position:sticky;top:0;z-index:70}#qdBar{background:#c9731c;color:#fff;padding:10px 16px 12px;display:grid;gap:4px;box-shadow:0 6px 18px rgba(0,0,0,.35)}#qdBar .qt{font-weight:800;font-size:1.05rem}#qdBar .qa{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:6px}#qdBar button{font:inherit;font-weight:700;min-height:44px;border-radius:99px;border:0;background:#fff;color:#7a3f06;cursor:pointer}#qdDlg{position:fixed;inset:0;z-index:92;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px 14px 28px}#qdDlg .box{background:#fff;color:#12263f;width:min(620px,100%);border-radius:22px;padding:22px;margin-top:5vh}#qdDlg h3{margin:0 0 10px;font-size:1.3rem}#qdDlg .it{border-top:1px solid #dfe6ec;padding:14px 0}#qdDlg .it b{font-size:1.05rem}#qdDlg .sm{color:#5b6b7c;line-height:1.5;margin:4px 0 10px;white-space:pre-wrap}#qdDlg .acts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#qdDlg .acts .btn{min-height:46px;border-radius:12px;justify-content:center}#qdDlg .cl{display:grid;grid-template-columns:minmax(0,1fr);margin-top:14px}'; document.head.appendChild(st); })();
  function qdModal(){
    var old = document.getElementById('qdDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'qdDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); }, items = qdPend().reverse();
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    box.append(h('h3', { text: 'טיוטות מסיכומי פגישה' }));
    if (!items.length) box.append(h('div', { class: 'sm', text: 'אין טיוטות שממתינות לטיפול.' }));
    items.forEach(function(it){
      var c = clientNamed(it.client.name);
      box.append(h('div', { class: 'it' },
        h('b', { text: it.client.name }), h('span', { class: 'chip', style: 'margin-inline-start:8px', text: c ? 'לקוח קיים' : 'לקוח חדש' }), h('span', { class: 'chip' + (it.state === 'opened' ? '' : ' late'), style: 'margin-inline-start:6px', text: it.state === 'opened' ? 'נפתחה, לא הופקה' : 'חדשה' }),
        h('div', { class: 'sm', text: (it.summary ? it.summary + '\n' : '') + it.rows.length + ' שורות להצעה' }),
        h('div', { class: 'acts' },
          h('button', { class: 'btn primary', type: 'button', text: 'פתח הצעה', on: { click: function(){ qdOpen(it); } } }),
          c ? h('button', { class: 'btn', type: 'button', text: 'כרטיס לקוח', on: { click: function(){ close(); setView('clients'); openClient(c.id); } } }) : h('span'),
          h('button', { class: 'btn', type: 'button', text: 'טופלה', on: { click: function(){ qdSave(it, { state: 'done', doneAt: Date.now() }); qdModal(); qdBar(); renderHome(); } } }),
          confirmBtn('מחק טיוטה', function(){ qdSave(it, { state: 'done', doneAt: Date.now(), client: it.client }); qdModal(); qdBar(); renderHome(); }))));
    });
    box.append(h('div', { class: 'cl' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
  }
  window.qdProduct = qdProduct;
