
  /* ---------- כרטיס לקוח ישירות מהמשימה ---------- */
  function taskClientOf(t){
    return (t.clientId && S.clients.get(t.clientId)) || (t.clientName && clientNamed(t.clientName)) || (t.title && clientNamed(t.title)) || null;
  }
  function openClientFromTask(t){
    var c = taskClientOf(t); if (!c) { toast('לא נמצא לקוח למשימה הזו'); return; }
    if (t.clientId !== c.id) { try { save('tasks', Object.assign({}, t, { clientId: c.id, clientName: '' })); } catch (e) {} }
    openClient(c.id);
    var old = document.getElementById('fromTask'); if (old) old.remove();
    var host = document.getElementById('v-clients'); if (!host) return;
    var pill = h('button', { id: 'fromTask', class: 'btn sm primary', type: 'button', style: 'margin:0 0 10px;position:sticky;top:8px;z-index:20', text: '‹ חזרה למשימות', on: { click: function(){ pill.remove(); setView('tasks'); } } });
    host.prepend(pill);
  }
  document.addEventListener('click', function(e){
    var p = document.getElementById('fromTask'); if (!p || e.target === p) return;
    if (e.target.closest && e.target.closest('[data-view]')) p.remove();
  }, true);

  /* ---------- בחירת מוצר מהקטלוג בחיפוש, לכל שורה בהצעה ---------- */
  function prodPick(onPick){
    var old = document.getElementById('cbOv'); if (old) old.remove();
    var norm = function(x){ return String(x == null ? '' : x).toLowerCase().replace(/[\u0591-\u05C7"'׳״]/g, '').replace(/\s+/g, ' ').trim(); };
    var items = Array.from(S.products.values()).filter(function(p){ return p && p.name; }).sort(function(a, b){ return String(a.name).localeCompare(String(b.name), 'he'); });
    var ov = h('div', { id: 'cbOv', role: 'dialog', 'aria-label': 'בחירת מוצר' }), box = h('div', { class: 'cbBox' });
    var inp = h('input', { type: 'search', class: 'cbQ', placeholder: 'חפש מוצר בקטלוג…', autocomplete: 'off', 'aria-label': 'חיפוש מוצר' });
    var list = h('div', { class: 'cbList', role: 'listbox' });
    ov.append(box); box.append(inp, list); document.body.append(ov);
    var close = function(){ ov.remove(); };
    var render = function(){
      var q = norm(inp.value), res;
      if (!q) res = items.slice(); else {
        var a = [], b = [], c = [];
        items.forEach(function(p){ var n = norm(p.name); if (n.indexOf(q) === 0) a.push(p); else if (n.split(' ').some(function(w){ return w.indexOf(q) === 0; })) b.push(p); else if (n.indexOf(q) >= 0) c.push(p); });
        res = a.concat(b, c);
      }
      list.textContent = '';
      res.slice(0, 200).forEach(function(p){
        list.append(h('button', { type: 'button', role: 'option', class: 'cbIt', text: p.name + (Number(p.price) > 0 ? ' · ₪' + p.price : ''), on: { click: function(){ close(); onPick(p); } } }));
      });
      if (!res.length) list.append(h('div', { class: 'cbNo', text: items.length ? 'לא נמצאו מוצרים' : 'הקטלוג ריק' }));
      list.append(h('button', { type: 'button', role: 'option', class: 'cbIt', text: '＋ מוצר חדש' + (inp.value.trim() ? ': ' + inp.value.trim() : ''), on: { click: function(){ var nmv = inp.value; close(); productQuickAdd(nmv, onPick); } } }));
    };
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); var m = list.querySelector('.cbIt'); if (m) m.click(); } else if (e.key === 'Escape') { e.preventDefault(); close(); } });
    ov.addEventListener('click', function(e){ if (e.target === ov) close(); });
    render(); setTimeout(function(){ try { inp.focus(); } catch (e) {} }, 30);
  }
  function qRowPick(row){
    prodPick(function(p){
      $('.q-desc', row).value = p.name;
      if (Number(p.price) >= 0 && p.price !== '' && p.price != null) $('.q-price', row).value = p.price;
      if (p.cost) $('.q-cost', row).value = p.cost;
      $('.q-price', row).classList.remove('need'); qTotals();
      try { $('.q-qty', row).focus(); $('.q-qty', row).select(); } catch (e) {}
    });
  }
