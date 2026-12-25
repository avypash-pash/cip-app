  /* ---------- יומן שטח: סיכום סוף יום, למי הגעתי ומה מצב התשלום ---------- */
  var EVST = [['paid', 'שולם', '#1f7a4a'], ['unpaid', 'לא שולם', '#a53a1e'], ['inv', 'ממתין לחשבונית', '#8a5a00'], ['quote', 'ממתין להצעה', '#1f5d8a'], ['none', 'ללא תשלום', '#5b6672']];
  var EV = { hooked: false };
  function evHour(){ try { var n = parseInt(localStorage.getItem('cip-evh'), 10); return n >= 0 && n <= 23 ? n : 20; } catch (e) { return 20; } }
  function evDoneKey(){ return 'cip-evdone-' + toDay(new Date()); }
  function evDue(){ try { return new Date().getHours() >= evHour() && !localStorage.getItem(evDoneKey()); } catch (e) { return false; } }
  function evName(st){ var x = EVST.filter(function(s){ return s[0] === st; })[0]; return x ? x[1] : ''; }
  function evCss(){
    if (document.getElementById('evCss')) return;
    var st = document.createElement('style'); st.id = 'evCss';
    st.textContent = '.evchip{border:1px solid var(--line,#c9d1d9);background:transparent;border-radius:999px;padding:6px 12px;font:inherit;font-size:.9rem;min-height:36px;color:inherit;cursor:pointer}'
      + '.evchip[aria-pressed="true"]{color:#fff;border-color:transparent}'
      + '.evrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}'
      + '#hmEV .evitem{border-top:1px solid var(--line,#d5dbe1);padding:10px 0;display:flex;flex-direction:column;gap:8px}'
      + '#hmEV .evitem:first-of-type{border-top:0}'
      + '#hmEV .evhead{display:flex;gap:10px;align-items:baseline;justify-content:space-between}'
      + '#hmEV .evhead button{background:none;border:0;font:inherit;font-weight:700;color:inherit;padding:0;text-align:start;cursor:pointer}'
      + '#hmEV .evmeta{font-size:.85rem;color:var(--muted,#667)}'
      + '#hmEV .evtag{font-size:.8rem;border-radius:999px;padding:2px 10px;color:#fff}'
      + '#hmEV .evban{display:flex;flex-direction:column;gap:10px;margin-bottom:12px}'
      + '#evAsk .evblk{border:1px solid var(--line,#d5dbe1);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;margin-top:10px}'
      + '#evAsk .evblk input{width:100%;box-sizing:border-box}'
      + '#evAsk .evpick{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;max-height:34vh;overflow:auto}'
      + '#evAsk .evbtns{display:flex;gap:10px;margin-top:14px}#evAsk .evbtns .btn{flex:1}';
    document.head.append(st);
  }
  function evPaint(c, st, e){ e.setAttribute('aria-pressed', String(!!st)); }
  function evChips(cur, onPick){
    var wrap = h('div', { class: 'evrow', role: 'group' });
    var paint = function(v){ Array.prototype.forEach.call(wrap.children, function(b){ var on = b.dataset.st === v; b.setAttribute('aria-pressed', String(on)); b.style.background = on ? b.dataset.col : ''; }); };
    EVST.forEach(function(s){ var b = h('button', { class: 'evchip', type: 'button', text: s[1], 'aria-pressed': 'false', on: { click: function(){ paint(s[0]); onPick(s[0]); } } }); b.dataset.st = s[0]; b.dataset.col = s[2]; wrap.append(b); });
    paint(cur);
    return wrap;
  }
  function evVisits(){
    var out = [];
    Array.from(S.clients.values()).forEach(function(c){ (c.visits || []).forEach(function(v){ out.push({ c: c, v: v }); }); });
    return out;
  }
  function evSetSt(cid, vid, st){
    var c = S.clients.get(cid); if (!c) return;
    save('clients', Object.assign({}, c, { visits: (c.visits || []).map(function(v){ return v.id === vid ? Object.assign({}, v, { st: st, upd: Date.now() }) : v; }) }));
    evRender();
  }
  function evRender(){
    var panel = document.getElementById('hmEVp'), box = document.getElementById('hmEV'); if (!panel || !box) return;
    evCss();
    if (!EV.hooked) {
      EV.hooked = true;
      setInterval(function(){ try { evRender(); } catch (e) {} }, 60000);
      document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('#tab-home')) setTimeout(function(){ try { evRender(); dwRender(); } catch (e2) {} }, 60); });
    }
    var due = evDue(), home = document.getElementById('v-home');
    if (home && panel.parentNode === home) {
      if (due && home.firstElementChild !== panel) home.insertBefore(panel, home.firstElementChild);
      if (!due && home.firstElementChild === panel) { var sm = document.getElementById('hmDW'); sm = sm && sm.closest('.panel'); if (sm && sm.parentNode === home) home.insertBefore(panel, sm); }
    }
    var open = evVisits().filter(function(x){ return x.v.st === 'inv' || x.v.st === 'unpaid' || x.v.st === 'quote'; }).sort(function(a, b){ return b.v.at - a.v.at; });
    box.textContent = '';
    var ban = h('div', { class: 'evban' });
    ban.append(h('div', { class: 'evmeta', text: due ? 'הגיעה שעת הסיכום. לאן הגעת היום?' : 'לאן הגעת, ומה מצב התשלום?' }),
      h('button', { class: 'btn' + (due ? ' primary' : ''), type: 'button', text: due ? 'סכם את היום' : 'הוסף ביקור', on: { click: evOpen } }));
    box.append(ban);
    if (!open.length) { box.append(h('div', { class: 'evmeta', text: 'אין פריטים פתוחים' })); return; }
    var cnt = {}; open.forEach(function(x){ cnt[x.v.st] = (cnt[x.v.st] || 0) + 1; });
    box.append(h('div', { class: 'evrow', style: 'margin-bottom:6px' }, ['inv', 'unpaid', 'quote'].filter(function(k){ return cnt[k]; }).map(function(k){
      var col = EVST.filter(function(s){ return s[0] === k; })[0][2]; var t = h('span', { class: 'evtag', text: evName(k) + ' · ' + cnt[k] }); t.style.background = col; return t; })));
    var lim = EV.all ? open.length : 8;
    open.slice(0, lim).forEach(function(x){
      var v = x.v, col = EVST.filter(function(s){ return s[0] === v.st; })[0][2];
      var tag = h('span', { class: 'evtag', text: evName(v.st) }); tag.style.background = col;
      var d = new Date(v.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
      box.append(h('div', { class: 'evitem' },
        h('div', { class: 'evhead' }, h('button', { type: 'button', text: x.c.name || 'לקוח', on: { click: function(){ openClient(x.c.id); } } }), tag),
        h('div', { class: 'evmeta', text: d + (v.amt ? ' · ' + money(v.amt) : '') + (v.note ? ' · ' + v.note : '') }),
        evChips(v.st, function(st){ evSetSt(x.c.id, v.id, st); })));
    });
    if (open.length > lim) box.append(h('button', { class: 'btn ghost', type: 'button', text: 'עוד ' + (open.length - lim), on: { click: function(){ EV.all = true; evRender(); } } }));
  }
  function evOpen(){
    if (document.getElementById('evAsk')) return;
    evCss();
    var close = function(){ var d = document.getElementById('evAsk'); if (d) d.remove(); };
    var box = h('div', { class: 'askbox invbox' });
    var dlg = h('div', { id: 'evAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'סיכום יום' }, box);
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    var sel = {}, blocks = {};
    var q = h('input', { type: 'search', placeholder: 'חפש לקוח', autocomplete: 'off', 'aria-label': 'חפש לקוח' });
    var pick = h('div', { class: 'evpick' }), chosen = h('div', {});
    var all = Array.from(S.clients.values()).sort(function(a, b){
      var la = Math.max(a.createdAt || 0, ((a.visits || []).slice(-1)[0] || {}).at || 0), lb = Math.max(b.createdAt || 0, ((b.visits || []).slice(-1)[0] || {}).at || 0); return lb - la; });
    function toggle(c){
      if (sel[c.id]) { delete sel[c.id]; if (blocks[c.id]) { blocks[c.id].remove(); delete blocks[c.id]; } }
      else {
        var s = sel[c.id] = { st: '', amt: '', note: '' };
        var amt = h('input', { type: 'number', inputmode: 'decimal', placeholder: 'סכום (לא חובה)', 'aria-label': 'סכום' }), note = h('input', { type: 'text', placeholder: 'הערה (לא חובה)', 'aria-label': 'הערה' });
        amt.addEventListener('input', function(){ s.amt = amt.value; }); note.addEventListener('input', function(){ s.note = note.value; });
        var blk = h('div', { class: 'evblk' }, h('b', { text: c.name || 'לקוח' }), evChips('', function(st){ s.st = st; }), amt, note);
        blocks[c.id] = blk; chosen.append(blk);
      }
      paintPick(); go.disabled = !Object.keys(sel).length;
    }
    function paintPick(){
      var t = q.value.trim().toLowerCase();
      pick.textContent = '';
      all.filter(function(c){ return !t || (c.name || '').toLowerCase().indexOf(t) >= 0; }).slice(0, 40).forEach(function(c){
        var b = h('button', { class: 'evchip', type: 'button', text: c.name || 'לקוח', 'aria-pressed': String(!!sel[c.id]), on: { click: function(){ toggle(c); } } });
        if (sel[c.id]) b.style.background = '#1b3a52';
        pick.append(b);
      });
      if (!pick.children.length) pick.append(h('div', { class: 'evmeta', text: 'לא נמצא לקוח' }));
    }
    var go = h('button', { class: 'btn primary', type: 'button', text: 'שמור', disabled: true, on: { click: function(){
      var ids = Object.keys(sel);
      if (ids.some(function(id){ return !sel[id].st; })) { toast('בחר מצב תשלום לכל לקוח'); return; }
      var now = Date.now(), day = toDay(new Date());
      ids.forEach(function(id){
        var c = S.clients.get(id); if (!c) return; var s = sel[id];
        var v = { id: newId(), day: day, at: now, st: s.st }; if (s.amt && Number(s.amt) > 0) v.amt = Number(s.amt); if (s.note.trim()) v.note = s.note.trim().slice(0, 140);
        save('clients', Object.assign({}, c, { visits: (c.visits || []).concat([v]) }));
      });
      try { localStorage.setItem(evDoneKey(), '1'); } catch (e) {}
      close(); toast('הסיכום נשמר'); evRender();
    } } });
    q.addEventListener('input', paintPick);
    box.append(h('h3', { text: 'לאן הגעת?' }), q, pick, chosen,
      h('div', { class: 'evbtns' }, go, h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } })));
    document.body.append(dlg); paintPick(); setTimeout(function(){ try { q.focus(); } catch (e) {} }, 50);
  }
