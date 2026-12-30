/* cal.js: לוח שנה אחיד לכל שדה תאריך (date / datetime-local) */
(function(){
  var MON = null, HEB = null, WD = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  var P = function(n){ return (n < 10 ? '0' : '') + n; };
  function ymd(d){ return d.getFullYear() + '-' + P(d.getMonth() + 1) + '-' + P(d.getDate()); }
  function gem(n){ var o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל'], s = '';
    if (n === 15) s = 'טו'; else if (n === 16) s = 'טז'; else s = t[Math.floor(n / 10)] + o[n % 10];
    return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'; }
  function hebDay(d){ try { var n = parseInt(new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric' }).format(d), 10); return n ? gem(n) : ''; } catch (e) { return ''; } }
  function hebMonth(d){ try { return new Intl.DateTimeFormat('he-u-ca-hebrew', { month: 'long', year: 'numeric' }).format(d); } catch (e) { return ''; } }
  function parse(v, dt){ var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v || ''); if (!m) return null; return { y: +m[1], m: +m[2] - 1, d: +m[3], H: m[4] != null ? +m[4] : null, M: m[5] != null ? +m[5] : null }; }
  function css(){
    if (document.getElementById('calCss')) return;
    var s = document.createElement('style'); s.id = 'calCss';
    s.textContent = '.calov{position:fixed;inset:0;z-index:99995;background:rgba(5,20,40,.55);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl}' +
      '.calbox{width:100%;max-width:370px;max-height:96vh;overflow:auto;background:var(--surface,#fff);color:var(--ink,#0b2a3f);border:1px solid var(--line,#cdd7e0);border-radius:20px;padding:14px;box-shadow:0 18px 50px rgba(0,0,0,.45);font-family:inherit}' +
      '.calhd{display:flex;align-items:center;justify-content:space-between;gap:8px}.calhd button{font:inherit;font-size:1.5rem;line-height:1;width:44px;height:44px;border-radius:12px;border:1px solid var(--line,#cdd7e0);background:var(--surface-2,#f1f5f9);color:var(--ink,#0b2a3f);cursor:pointer}' +
      '.calttl{flex:1;text-align:center;font-weight:800;font-size:1.15rem;line-height:1.2}.calttl small{display:block;font-weight:400;font-size:.8rem;color:var(--muted,#5b6b78)}' +
      '.calwd,.calgr{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin-top:8px}.calwd span{text-align:center;font-size:.85rem;font-weight:700;color:var(--muted,#5b6b78);padding:3px 0}.calwd span:last-child{color:var(--rust,#a8402b)}' +
      '.calgr button{font:inherit;position:relative;height:48px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--ink,#0b2a3f);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;padding:0}' +
      '.calgr button b{font-size:1.05rem}.calgr button i{font-style:normal;font-size:.62rem;color:var(--muted,#5b6b78)}.calgr button.o{opacity:.4}.calgr button.sh b{color:var(--rust,#a8402b)}' +
      '.calgr button.t{border-color:var(--accent,var(--blue,#0b3550))}.calgr button.s{background:var(--accent,var(--blue,#0b3550));color:var(--accent-ink,#fff);border-color:transparent}.calgr button.s b,.calgr button.s i{color:var(--accent-ink,#fff)}.calgr button:disabled{opacity:.2;cursor:default}' +
      '.caltm{direction:ltr;display:flex;gap:8px;align-items:center;justify-content:center;margin-top:12px;font-weight:700}.caltm select{font:inherit;font-size:1.15rem;padding:8px 10px;border-radius:10px;border:1px solid var(--line,#cdd7e0);background:var(--surface-2,#f1f5f9);color:var(--ink,#0b2a3f)}' +
      '.calft{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}.calft button{font:inherit;font-weight:700;flex:1;min-width:70px;padding:11px 8px;border-radius:12px;border:1px solid var(--line,#cdd7e0);background:var(--surface-2,#f1f5f9);color:var(--ink,#0b2a3f);cursor:pointer}.calft .ok{background:var(--accent,var(--blue,#0b3550));color:var(--accent-ink,#fff);border-color:transparent}';
    document.head.appendChild(s);
  }
  function calOpen(inp){
    if (document.getElementById('calOv')) return;
    css();
    var dt = inp.type === 'datetime-local', cur = parse(inp.value), now = new Date();
    var sel = cur ? new Date(cur.y, cur.m, cur.d) : null;
    var view = new Date((cur ? cur.y : now.getFullYear()), (cur ? cur.m : now.getMonth()), 1);
    var H = cur && cur.H != null ? cur.H : now.getHours(), M = cur && cur.M != null ? cur.M : Math.ceil(now.getMinutes() / 5) * 5 % 60;
    var min = parse(inp.min), max = parse(inp.max), minD = min ? new Date(min.y, min.m, min.d) : null, maxD = max ? new Date(max.y, max.m, max.d) : null;
    var ov = document.createElement('div'); ov.id = 'calOv'; ov.className = 'calov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'בחירת תאריך');
    var box = document.createElement('div'); box.className = 'calbox'; ov.appendChild(box);
    var hd = document.createElement('div'); hd.className = 'calhd';
    var bP = document.createElement('button'); bP.type = 'button'; bP.textContent = '›'; bP.setAttribute('aria-label', 'חודש קודם');
    var bN = document.createElement('button'); bN.type = 'button'; bN.textContent = '‹'; bN.setAttribute('aria-label', 'חודש הבא');
    var ttl = document.createElement('div'); ttl.className = 'calttl'; hd.append(bP, ttl, bN);
    var wd = document.createElement('div'); wd.className = 'calwd'; WD.forEach(function(w){ var s = document.createElement('span'); s.textContent = w; wd.appendChild(s); });
    var gr = document.createElement('div'); gr.className = 'calgr';
    var tm = null, hs, ms;
    if (dt) {
      tm = document.createElement('div'); tm.className = 'caltm'; hs = document.createElement('select'); ms = document.createElement('select'); hs.setAttribute('aria-label', 'שעה'); ms.setAttribute('aria-label', 'דקות');
      for (var i = 0; i < 24; i++) hs.add(new Option(P(i), i));
      var mins = []; for (var j = 0; j < 60; j += 5) mins.push(j); if (mins.indexOf(M) < 0) { mins.push(M); mins.sort(function(a, b){ return a - b; }); } mins.forEach(function(v){ ms.add(new Option(P(v), v)); });
      hs.value = H; ms.value = M; var co = document.createElement('span'); co.textContent = ':'; tm.append(hs, co, ms);
    }
    var ft = document.createElement('div'); ft.className = 'calft';
    function btn(t, cls, fn){ var b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (cls) b.className = cls; b.addEventListener('click', fn); ft.appendChild(b); return b; }
    function close(){ ov.remove(); document.removeEventListener('keydown', esc, true); }
    function esc(e){ if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    function put(v){ if (inp.value !== v) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } }
    function out(d){ var v = ymd(d); if (dt) v += 'T' + P(+hs.value) + ':' + P(+ms.value); return v; }
    function draw(){
      ttl.textContent = ''; ttl.append(document.createTextNode(new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' }).format(view)));
      var sm = document.createElement('small'); sm.textContent = hebMonth(new Date(view.getFullYear(), view.getMonth(), 15)); ttl.appendChild(sm);
      gr.textContent = '';
      var first = view.getDay(), start = new Date(view.getFullYear(), view.getMonth(), 1 - first), todayS = ymd(new Date()), selS = sel ? ymd(sel) : '';
      var rows = Math.ceil((first + new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()) / 7);
      for (var k = 0; k < rows * 7; k++){
        var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k), b = document.createElement('button'); b.type = 'button';
        var cl = []; if (d.getMonth() !== view.getMonth()) cl.push('o'); if (d.getDay() === 6) cl.push('sh'); if (ymd(d) === todayS) cl.push('t'); if (ymd(d) === selS) cl.push('s'); b.className = cl.join(' ');
        var n = document.createElement('b'); n.textContent = d.getDate(); var hd2 = document.createElement('i'); hd2.textContent = hebDay(d); b.append(n, hd2);
        b.setAttribute('aria-label', new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d));
        if ((minD && d < minD) || (maxD && d > maxD)) b.disabled = true;
        (function(dd){ b.addEventListener('click', function(){ if (dt) { sel = dd; view = new Date(dd.getFullYear(), dd.getMonth(), 1); draw(); } else { put(ymd(dd)); close(); } }); })(d);
        gr.appendChild(b);
      }
    }
    bP.addEventListener('click', function(){ view = new Date(view.getFullYear(), view.getMonth() - 1, 1); draw(); });
    bN.addEventListener('click', function(){ view = new Date(view.getFullYear(), view.getMonth() + 1, 1); draw(); });
    btn('היום', '', function(){ var t = new Date(); if (dt) { sel = new Date(t.getFullYear(), t.getMonth(), t.getDate()); view = new Date(t.getFullYear(), t.getMonth(), 1); draw(); } else { put(ymd(t)); close(); } });
    if (!inp.required) btn('נקה', '', function(){ put(''); close(); });
    btn('ביטול', '', close);
    if (dt) btn('אישור', 'ok', function(){ if (!sel) sel = new Date(); put(out(sel)); close(); });
    box.append(hd, wd, gr); if (tm) box.appendChild(tm); box.appendChild(ft);
    ov.addEventListener('click', function(e){ if (e.target === ov) close(); });
    document.addEventListener('keydown', esc, true);
    document.body.appendChild(ov); draw();
  }
  function isDt(el){ return el && el.tagName === 'INPUT' && (el.type === 'date' || el.type === 'datetime-local') && !el.disabled && !el.readOnly; }
  document.addEventListener('click', function(e){ var t = e.target; if (!isDt(t)) return; e.preventDefault(); e.stopPropagation(); calOpen(t); }, true);
  document.addEventListener('keydown', function(e){ var t = e.target; if (!isDt(t) || document.getElementById('calOv')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); calOpen(t); } }, true);
  window.cipCal = calOpen;
})();
