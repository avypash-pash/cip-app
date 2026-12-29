  /* ---------- פס חוב פתוח: בכרטיס לקוח ובהצעת מחיר ---------- */
  function clientOwed(c, nameOnly){
    var sum = 0, n = 0, nm = nameOnly ? String(nameOnly).trim() : '';
    S.debts.forEach(function(d){
      var mine = c ? (d.clientId === c.id || (!d.clientId && c.name && String(d.name || '').trim() === String(c.name).trim())) : (nm && !d.clientId && String(d.name || '').trim() === nm);
      if (!mine) return;
      var left = debtLeft(d); if (left > 0) { sum += left; n++; }
    });
    return { sum: sum, n: n };
  }
  function debtBarMake(id, o, name){
    var bar = h('div', { id: id, class: 'debtbar', role: 'status' },
      h('span', { text: 'חייב ' + money(o.sum) + (o.n > 1 ? ' (' + o.n + ' חובות פתוחים)' : '') }),
      h('button', { type: 'button', class: 'btn sm', text: 'פתח חובות', on: { click: function(){ setView('debts', false, function(){ try { DB.q = name || ''; $('#dbQ').value = DB.q; renderDebts(); } catch (e) {} }); } } }));
    return bar;
  }
  function debtBarSync(id, host, o, name, afterFirst){
    var cur = document.getElementById(id);
    if (!host || !o || o.sum <= 0) { if (cur) cur.remove(); return; }
    var key = o.sum + '|' + o.n;
    if (cur && cur.dataset.k === key && cur.parentNode === host) return;
    if (cur) cur.remove();
    var bar = debtBarMake(id, o, name); bar.dataset.k = key; host.insertBefore(bar, afterFirst ? (host.firstChild && host.firstChild.nextSibling) : host.firstChild);
  }
  function debtBarTick(){
    try {
      if (UI.view === 'clients' && UI.sel) {
        var c = S.clients.get(UI.sel), det = document.getElementById('detail');
        debtBarSync('dbarClient', det, c ? clientOwed(c) : null, c && c.name);
      } else { var x = document.getElementById('dbarClient'); if (x) x.remove(); }
      if (UI.view === 'quote') {
        var f = document.getElementById('quoteForm'), cid = $('#qClient').value, nm = ($('#qName').value || '').trim();
        var qc = cid ? S.clients.get(cid) : (nm ? clientNamed(nm) : null);
        var o = qc ? clientOwed(qc) : (nm ? clientOwed(null, nm) : null);
        debtBarSync('dbarQuote', f, o, qc ? qc.name : nm);
      } else { var y = document.getElementById('dbarQuote'); if (y) y.remove(); }
      if (UI.view === 'quote' && typeof AC !== 'undefined' && AC.mode && AC.mode !== 'quote') {
        var ab = document.getElementById('acct'), ac = AC.cid ? S.clients.get(AC.cid) : ((AC.f && AC.f.name || '').trim() ? clientNamed(AC.f.name.trim()) : null);
        var an = ac ? ac.name : ((AC.f && AC.f.name) || '').trim();
        debtBarSync('dbarAc', ab, ac ? clientOwed(ac) : (an ? clientOwed(null, an) : null), an, true);
      } else { var z = document.getElementById('dbarAc'); if (z) z.remove(); }
    } catch (e) {}
  }
  (function(){
    var st = document.createElement('style');
    st.textContent = '.debtbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;margin:0 0 12px;border:1px solid #e3a3a3;border-radius:12px;background:#fdeeee;color:#8a1f1f;font-weight:700}.debtbar .btn{flex:none}';
    document.head.appendChild(st);
    setInterval(debtBarTick, 1000);
  })();
