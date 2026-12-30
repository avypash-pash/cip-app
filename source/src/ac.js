/* הצעת לקוחות קיימים תוך כדי הקלדת שם, בכל שדה שם לקוח או חייב */
(function(){
  var IDS = { qName: 'q', dbName: 'db', tCName: 't', pjNewName: 'p' };
  function norm(x){ return String(x || '').toLowerCase().replace(/[\u0591-\u05c7"'׳״.\-_,()]/g, '').replace(/\s+/g, ' ').trim(); }
  var box = null, cur = null;
  function hide(){ if (box) { box.remove(); box = null; } cur = null; }
  function fire(el){ el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
  function choose(inp, c){
    var kind = IDS[inp.id]; inp.value = c.name || ''; fire(inp);
    if (kind === 'q') { var s = document.getElementById('qClient'); if (s) { s.value = c.id; fire(s); } }
    if (kind === 'db') { var d = document.getElementById('dbClient'); if (d) { d.value = c.id; fire(d); } var p = document.getElementById('dbPhone'); if (p && !p.value && c.phone) { p.value = c.phone; fire(p); } }
    hide(); try { inp.focus(); } catch (e) {}
  }
  function show(inp){
    var q = norm(inp.value); if (q.length < 1) { hide(); return; }
    var a = [], b = [];
    S.clients.forEach(function(c){ var n = norm(c.name); if (!n) return; if (n.indexOf(q) === 0 || n.split(' ').some(function(w){ return w.indexOf(q) === 0; })) a.push(c); else if (n.indexOf(q) >= 0) b.push(c); });
    var res = a.concat(b).slice(0, 6);
    if (!res.length || (res.length === 1 && norm(res[0].name) === q)) { hide(); return; }
    if (!box) { box = h('div', { id: 'acBox', role: 'listbox', style: 'position:fixed;z-index:99995;background:#fff;color:#0b2a3f;border:1px solid #c4cfd9;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);overflow:hidden' }); document.body.appendChild(box); }
    cur = inp; var r = inp.getBoundingClientRect(); box.style.left = r.left + 'px'; box.style.width = r.width + 'px'; box.style.top = (r.bottom + 4) + 'px';
    box.textContent = '';
    res.forEach(function(c){
      var it = h('button', { type: 'button', role: 'option', style: 'display:block;width:100%;text-align:right;border:0;border-bottom:1px solid #e5ebf0;background:#fff;color:inherit;font:inherit;padding:12px 14px;min-height:44px' }, h('b', { text: c.name || '' }), c.phone ? h('small', { style: 'margin-inline-start:8px;color:#5b6b78', text: c.phone }) : null);
      it.addEventListener('mousedown', function(e){ e.preventDefault(); }); it.addEventListener('click', function(){ choose(inp, c); });
      box.append(it);
    });
  }
  document.addEventListener('input', function(e){ var t = e.target; if (t && t.id && IDS[t.id]) show(t); }, true);
  document.addEventListener('focusout', function(e){ if (e.target === cur) setTimeout(hide, 150); }, true);
  window.addEventListener('scroll', hide, true);
})();
