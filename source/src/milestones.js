/* תשלום באבני דרך בהצעת מחיר: לוח תשלומים בהצעה ומשימות גבייה אוטומטיות באישור */
(function(){
  var DEF = [{ l: 'מקדמה', p: 30 }, { l: 'אחרי התקנה', p: 40 }, { l: 'בסיום ומסירה', p: 30 }], rows = [], on = false;
  function cp(x){ return { l: String(x.l || ''), p: Number(x.p) || 0 }; }
  function sum(){ return rows.reduce(function(s, r){ return s + (Number(r.p) || 0); }, 0); }
  function paint(){
    var bx = document.getElementById('qMsBox'); if (!bx) return; bx.textContent = '';
    var cb = h('input', { type: 'checkbox', id: 'qMsOn' }); cb.checked = on;
    cb.addEventListener('change', function(){ on = cb.checked; paint(); });
    cb.style.cssText = 'width:22px;height:22px;flex:0 0 auto;margin:0';
    bx.append(h('div', { style: 'display:flex;gap:10px;align-items:center;margin:6px 0' }, cb, h('label', { for: 'qMsOn', style: 'margin:0;font-weight:700', text: 'תשלום באבני דרך (מקדמה, אחרי התקנה, בסיום)' })));
    if (!on) return;
    var tot = h('div', { class: 'fd-sub', role: 'status' });
    function upd(){ var s = sum(); tot.textContent = 'סה"כ ' + s + '%' + (s === 100 ? '' : ' (יתוקן אוטומטית ל־100% בשורה האחרונה)'); tot.style.color = s === 100 ? '' : '#b45309'; }
    rows.forEach(function(r, i){
      var l = h('input', { type: 'text', maxlength: 40, placeholder: 'שם השלב', 'aria-label': 'שם השלב' }); l.value = r.l; l.addEventListener('input', function(){ r.l = l.value; });
      var p = h('input', { type: 'number', min: '1', max: '100', step: '1', inputmode: 'numeric', 'aria-label': 'אחוז', style: 'max-width:90px' }); p.value = r.p || ''; p.addEventListener('input', function(){ r.p = Number(p.value) || 0; upd(); });
      bx.append(h('div', { style: 'display:flex;gap:8px;align-items:center;margin:6px 0' }, l, p, h('span', { text: '%' }), h('button', { type: 'button', class: 'btn sm ghost', text: 'הסר', 'aria-label': 'הסר שלב', on: { click: function(){ rows.splice(i, 1); paint(); } } })));
    });
    bx.append(tot, h('button', { type: 'button', class: 'btn sm ghost', text: 'הוסף שלב', on: { click: function(){ rows.push({ l: '', p: 0 }); paint(); } } }));
    upd();
  }
  window.msLoad = function(q){ var ms = q && Array.isArray(q.ms) ? q.ms : []; on = ms.length > 0; rows = (ms.length ? ms : DEF).map(cp); paint(); };
  window.msRead = function(){
    if (!on) return [];
    var out = rows.map(cp).filter(function(r){ return r.p > 0; }).map(function(r, i){ return { l: (r.l || '').trim() || ('שלב ' + (i + 1)), p: Math.min(100, r.p) }; });
    if (!out.length) return [];
    var s = out.reduce(function(a, r){ return a + r.p; }, 0); if (s !== 100) out[out.length - 1].p = Math.max(1, out[out.length - 1].p + 100 - s);
    return out;
  };
  window.msAmounts = function(q){
    var ms = Array.isArray(q.ms) ? q.ms : [], t = Math.round(quoteTotals(q).total * 100) / 100, left = t;
    return ms.map(function(m, i){ var a = i === ms.length - 1 ? Math.round(left * 100) / 100 : Math.round(t * m.p) / 100; left -= a; return { l: m.l, p: m.p, a: a }; });
  };
  window.msNotes = function(q){
    var base = String(q.notes || ''), am = window.msAmounts(q); if (!am.length) return base;
    return (base ? base + '\n\n' : '') + 'לוח תשלומים:\n' + am.map(function(x){ return x.l + ' ' + x.p + '%: ' + money(x.a); }).join('\n');
  };
  window.msCreate = function(cur, c){
    var am = window.msAmounts(cur); if (!am.length) return 0; var n = 0;
    am.forEach(function(x, i){
      var id = 'ms-' + cur.id + '-' + i; if (S.tasks.has(id)) return;
      save('tasks', { id: id, title: 'גבייה: ' + x.l + ' ' + x.p + '% (' + money(x.a) + ') · ' + (cur.name || '') + ' · הצעה ' + (cur.number || ''), clientId: c ? c.id : '', clientName: '', due: i === 0 ? toDay(new Date()) : '', repeat: '', status: '', done: false, doneAt: null, createdAt: Date.now() }); n++;
    });
    return n;
  };
})();
