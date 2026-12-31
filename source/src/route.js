/* מסלול היום: בחירת עצירות, הצעת סדר לפי עיר ורחוב, ניווט ב-Waze לעצירה הבאה. כתובות נשלחות החוצה רק בלחיצה על קישור ניווט */
(function(){
  var KEY = 'cip-route';
  function today(){ return toDay(new Date()); }
  function load(){ var c = S.settings.get(KEY); return (c && c.day === today() && Array.isArray(c.stops)) ? c : { day: today(), start: (c && c.start) || '', t0: (c && c.t0) || '08:00', stops: [] }; }
  function put(st){ save('settings', { id: KEY, kind: 'cip-route-v1', day: st.day, start: st.start || '', t0: st.t0 || '08:00', stops: st.stops }); }
  function parts(a){ a = String(a || '').trim(); var seg = a.split(/[,،]/).map(function(x){ return x.trim(); }).filter(Boolean), city = seg.length > 1 ? seg[seg.length - 1] : '', first = seg[0] || a, m = first.match(/^(.*?)(\d+)\s*\S*$/); return { city: city, street: (m ? m[1] : first).trim(), no: m ? Number(m[2]) : 0 }; }
  window.routeOrder = function(stops, start){
    var sp = parts(start), arr = stops.filter(function(s){ return !s.done; }).map(function(s){ return { s: s, p: parts(s.addr) }; }), done = stops.filter(function(s){ return s.done; });
    var cities = []; arr.forEach(function(x){ if (cities.indexOf(x.p.city) < 0) cities.push(x.p.city); });
    cities.sort(function(a, b){ return (a === sp.city ? 0 : 1) - (b === sp.city ? 0 : 1) || a.localeCompare(b, 'he'); });
    arr.sort(function(a, b){ return cities.indexOf(a.p.city) - cities.indexOf(b.p.city) || a.p.street.localeCompare(b.p.street, 'he') || a.p.no - b.p.no; });
    return done.concat(arr.map(function(x){ return x.s; }));
  };
  function mins(v){ var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
  function hm(n){ n = Math.round(n); var h2 = Math.floor(n / 60) % 24, m2 = n % 60; return (h2 < 10 ? '0' : '') + h2 + ':' + (m2 < 10 ? '0' : '') + m2; }
  window.routeTimeline = function(stops, t0){
    var t = mins(t0); if (t == null) t = 480; var out = {};
    stops.forEach(function(s){
      if (s.done) return; t += Number(s.travel) || 0; var arr = t, f = mins(s.from), to = mins(s.to), wait = 0, late = false;
      if (f != null && arr < f) { wait = f - arr; t = f; }
      if (to != null && arr > to) late = true;
      var st2 = t; t += Number(s.dur) || 0; out[s.id] = { arrive: st2, end: t, wait: wait, late: late };
    });
    out.__end = t; return out;
  };
  window.routeOrderWindows = function(stops, start){
    var base = window.routeOrder(stops, start), done = base.filter(function(s){ return s.done; }), rest = base.filter(function(s){ return !s.done; });
    var w = rest.filter(function(s){ return mins(s.from) != null || mins(s.to) != null; }).sort(function(a, b){ var x = mins(a.from) != null ? mins(a.from) : (mins(a.to) - 240), y = mins(b.from) != null ? mins(b.from) : (mins(b.to) - 240); return x - y; });
    var free = rest.filter(function(s){ return w.indexOf(s) < 0; });
    return done.concat(w, free);
  };
  function waze(a){ return 'https://waze.com/ul?q=' + encodeURIComponent(a) + '&navigate=yes'; }
  function gmaps(st, start){
    var l = st.filter(function(s){ return !s.done && s.addr; }).map(function(s){ return s.addr; }); if (!l.length) return '';
    var u = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(l[l.length - 1]);
    if (start) u += '&origin=' + encodeURIComponent(start);
    if (l.length > 1) u += '&waypoints=' + encodeURIComponent(l.slice(0, -1).join('|'));
    return u;
  }
  window.routeOpen = function(){
    var d = fieldDialog('מסלול היום'); if (!d) return; if (window.ideaCss) window.ideaCss();
    var st = load(), body = h('div'), nextBox = h('div');
    function persist(){ put(st); }
    var startIn = h('input', { type: 'text', maxlength: 200, placeholder: 'נקודת מוצא (כתובת, אופציונלי)', 'aria-label': 'נקודת מוצא' }); startIn.value = st.start || ''; startIn.addEventListener('change', function(){ st.start = startIn.value; persist(); });
    var t0In = h('input', { type: 'time', 'aria-label': 'שעת יציאה' }); t0In.value = st.t0 || '08:00'; t0In.addEventListener('change', function(){ st.t0 = t0In.value || '08:00'; persist(); paint(); });
    function has(cid, addr){ return st.stops.some(function(s){ return (cid && s.cid === cid) || (!cid && s.addr === addr); }); }
    function add(name, addr, cid){ if (!String(addr || '').trim()) { toast('חסרה כתובת'); return; } if (has(cid, addr)) { toast('כבר ברשימה'); return; } st.stops.push({ id: newId(), name: name || addr, addr: addr, cid: cid || '', done: false }); persist(); paint(); }
    function addTodayBtn(){
      return fieldButton('הוסף את לקוחות המשימות של היום', function(){
        var t = today(), n = 0, seen = {};
        Array.from(S.tasks.values()).forEach(function(k){ if (k.done || k.status === 'done' || !k.clientId || (k.due && String(k.due).slice(0, 10) > t) || seen[k.clientId]) return; seen[k.clientId] = 1; var c = S.clients.get(k.clientId); if (c && String(c.address || '').trim() && !has(c.id)) { st.stops.push({ id: newId(), name: c.name || c.address, addr: c.address, cid: c.id, done: false }); n++; } });
        persist(); paint(); toast(n ? 'נוספו ' + n + ' עצירות' : 'אין משימות להיום עם כתובת');
      }, 'ghost');
    }
    var sel = h('select', { 'aria-label': 'הוסף לקוח' }); sel.append(h('option', { value: '', text: 'הוסף לקוח…' }));
    Array.from(S.clients.values()).filter(function(c){ return String(c.address || '').trim(); }).sort(function(a, b){ return String(a.name || '').localeCompare(String(b.name || ''), 'he'); }).forEach(function(c){ sel.append(h('option', { value: c.id, text: (c.name || '') + ' · ' + c.address })); });
    sel.addEventListener('change', function(){ var c = S.clients.get(sel.value); if (c) add(c.name, c.address, c.id); sel.value = ''; });
    var fn = h('input', { type: 'text', maxlength: 80, placeholder: 'שם', 'aria-label': 'שם עצירה חופשית' }), fa = h('input', { type: 'text', maxlength: 200, placeholder: 'כתובת, עיר', 'aria-label': 'כתובת עצירה חופשית' });
    function paint(){
      body.textContent = ''; nextBox.textContent = ''; var tline = window.routeTimeline(st.stops, st.t0);
      var nx = st.stops.filter(function(s){ return !s.done; })[0];
      if (nx) {
        var a = h('a', { href: waze(nx.addr), target: '_blank', rel: 'noopener', class: 'btn fd-primary', text: 'נווט ב-Waze: ' + nx.name }); a.style.display = 'block'; a.style.textAlign = 'center';
        nextBox.append(h('div', { class: 'idh', text: 'הבא בתור' }), a);
      } else if (st.stops.length) nextBox.append(h('div', { class: 'fd-sub', text: 'כל העצירות הושלמו' }));
      st.stops.forEach(function(s, i){
        var cb = h('input', { type: 'checkbox', 'aria-label': 'הושלם' }); cb.checked = !!s.done; cb.addEventListener('change', function(){ s.done = cb.checked; persist(); paint(); });
        function mv(dx){ var j = i + dx; if (j < 0 || j >= st.stops.length) return; var t = st.stops[i]; st.stops[i] = st.stops[j]; st.stops[j] = t; persist(); paint(); }
        var link = h('a', { href: waze(s.addr), target: '_blank', rel: 'noopener', text: 'Waze' });
        function fld(key, label, type, ph){ var i = h('input', { type: type, 'aria-label': label, placeholder: ph || '' }); if (type === 'number') { i.min = '0'; i.max = '600'; i.inputMode = 'numeric'; } i.value = s[key] || ''; i.addEventListener('change', function(){ s[key] = i.value; persist(); paint(); }); return h('label', { text: label }, i); }
        var tl = tline[s.id], info = tl ? h('div', { class: 'fd-sub', style: tl.late ? 'color:#b00020;font-weight:700' : '', text: 'הגעה ' + hm(tl.arrive) + ' · סיום ' + hm(tl.end) + (tl.wait ? ' · המתנה ' + Math.round(tl.wait) + ' דק׳' : '') + (tl.late ? ' · מאחר לחלון השירות' : '') }) : null;
        body.append(h('div', { class: 'idc', style: s.done ? 'opacity:.55' : '' }, h('label', { style: 'display:flex;gap:8px;align-items:center' }, cb, h('b', { text: (i + 1) + '. ' + s.name })), h('div', { class: 'fd-sub', text: s.addr }), h('div', { class: 'fd-grid' }, fld('travel', 'נסיעה לכאן (דק׳)', 'number'), fld('dur', 'משך ביקור (דק׳)', 'number'), fld('from', 'שעות שירות מ', 'time'), fld('to', 'עד', 'time')), info, h('div', { class: 'fd-actions' }, link, fieldButton('▲', function(){ mv(-1); }, 'ghost'), fieldButton('▼', function(){ mv(1); }, 'ghost'), fieldButton('הסר', function(){ st.stops.splice(i, 1); persist(); paint(); }, 'ghost'))));
      });
      if (st.stops.length) body.append(h('div', { class: 'idh', text: 'סיום משוער של היום: ' + hm(tline.__end) }));
      var g = gmaps(st.stops, st.start);
      if (g) body.append(h('a', { href: g, target: '_blank', rel: 'noopener', class: 'btn ghost', text: 'כל המסלול במפות Google (זמני נסיעה)' }));
    }
    d.box.append(h('div', { class: 'fd-sub', text: 'בחר את העצירות של היום, בקש הצעת סדר ותקן ידנית. הכתובות יוצאות מהאפליקציה רק כשאתה לוחץ על קישור ניווט.' }), startIn, h('label', { text: 'שעת יציאה' }, t0In), addTodayBtn(), sel, h('div', { class: 'fd-grid' }, fn, fa), fieldButton('הוסף עצירה', function(){ add(fn.value.trim(), fa.value.trim(), ''); fn.value = ''; fa.value = ''; }, 'ghost'), fieldButton('סדר לפי שעות שירות', function(){ st.stops = window.routeOrderWindows(st.stops, st.start); persist(); paint(); toast('עצירות עם שעות שירות קודם, אחר כך לפי קרבה'); }, 'ghost'), fieldButton('סדר לפי קרבה (עיר ורחוב)', function(){ st.stops = window.routeOrder(st.stops, st.start); persist(); paint(); toast('הסדר עודכן. אפשר לתקן עם החצים'); }, 'fd-primary'), nextBox, body, h('div', { class: 'fd-actions' }, fieldButton('נקה את היום', function(){ st.stops = []; persist(); paint(); }, 'ghost'), fieldButton('סגור', d.close, 'ghost')));
    paint();
  };
})();
