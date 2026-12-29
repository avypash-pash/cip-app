  /* ---------- שיתוף הודעה (למשל מווטסאפ) לאפליקציה: נפתחת משימה מוכנה לאישור ---------- */
  var SHR = { key: 'cip-share-v1', tries: 0 };
  (function(){
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('share') !== '1') return;
      var cut = function(s, n){ return String(s == null ? '' : s).slice(0, n); };
      var d = { title: cut(q.get('title'), 200), text: cut(q.get('text'), 4000), url: cut(q.get('url'), 500), at: Date.now() };
      if (d.text || d.title || d.url) sessionStorage.setItem(SHR.key, JSON.stringify(d));
      history.replaceState(null, '', location.pathname + location.hash);
    } catch (e) {}
  })();
  function shareClientGuess(text){
    var t = String(text || '').toLowerCase(), digits = String(text || '').replace(/\D/g, ''), hits = [];
    Array.from(S.clients.values()).forEach(function(c){
      var nm = String(c.name || '').trim().toLowerCase(), ph = String(c.phone || '').replace(/\D/g, '');
      if ((nm.length >= 3 && t.indexOf(nm) >= 0) || (ph.length >= 9 && digits.indexOf(ph.slice(-9)) >= 0)) hits.push(c);
    });
    return hits.length === 1 ? hits[0] : null;
  }
  function shareOpen(d){
    if (typeof fieldDialog !== 'function') return false;
    var dlg = fieldDialog('הודעה שהתקבלה'); if (!dlg) return false;
    var body = [d.text, d.url].filter(Boolean).join('\n').trim() || d.title || '';
    function autoTitle(txt){ var f = (String(txt || '').split(/\r?\n/).filter(function(x){ return x.trim(); })[0] || '').replace(/\s+/g, ' ').trim().slice(0, 80); return 'קריאת שירות: ' + f; }
    var title = h('input', { type: 'text', maxlength: '120', value: autoTitle(body), 'aria-label': 'כותרת המשימה' }), titleTouched = false;
    title.addEventListener('input', function(){ titleTouched = true; });
    var note = h('textarea', { rows: '5', maxlength: '4000', 'aria-label': 'ההודעה המלאה' }); note.value = body;
    var sel = h('select', { 'aria-label': 'לקוח' }, h('option', { value: '', text: 'בחר לקוח' }));
    Array.from(S.clients.values()).sort(function(a, b){ return String(a.name || '').localeCompare(String(b.name || ''), 'he'); }).forEach(function(c){ sel.append(h('option', { value: c.id, text: c.name || 'לקוח' })); });
    sel.append(h('option', { value: '__new', text: '＋ לקוח חדש' }));
    sel.addEventListener('change', function(){ if (sel.value === '__new') { sel.value = ''; clientQuickAdd('', function(c){ sel.append(h('option', { value: c.id, text: c.name || 'לקוח' })); sel.value = c.id; sel.dispatchEvent(new Event('change', { bubbles: true })); }); } });
    var guess = shareClientGuess(body); if (guess) sel.value = guess.id;
    var due = h('select', { 'aria-label': 'מועד' }, h('option', { value: '', text: 'ללא מועד' }), h('option', { value: 'today', text: 'היום' }), h('option', { value: 'tomorrow', text: 'מחר' }));
    var msg = h('div', { class: 'fd-sub', text: d.hint || (guess ? 'זוהה לקוח לפי ההודעה. בדוק שזה נכון.' : 'בחר לקוח כדי לקשר את המשימה אליו. אפשר גם בלי.') });
    note.addEventListener('input', function(){
      if (!titleTouched) title.value = autoTitle(note.value);
      if (!sel.value) { var g = shareClientGuess(note.value); if (g) { sel.value = g.id; sel.dispatchEvent(new Event('change', { bubbles: true })); msg.textContent = 'זוהה לקוח לפי ההודעה. בדוק שזה נכון.'; } }
    });
    var save1 = fieldButton('שמור משימה', function(){
      var tt = title.value.trim(); if (!tt) { msg.textContent = 'חסרה כותרת'; return; }
      var dv = '';
      if (due.value) { var dd = new Date(); if (due.value === 'tomorrow') { dd.setDate(dd.getDate() + 1); dd.setHours(9, 0, 0, 0); } else { dd.setHours(Math.min(dd.getHours() + 1, 23), 0, 0, 0); } dv = toInput(dd); }
      save('tasks', { id: newId(), title: tt.slice(0, 120), clientId: sel.value || '', note: note.value.slice(0, 4000), repeat: '', due: dv, done: false, createdAt: Date.now() });
      toast('המשימה נשמרה'); dlg.close();
    }, 'fd-primary');
    dlg.box.append(msg, h('label', { text: 'כותרת' }), title, h('label', { text: 'לקוח' }), sel, h('label', { text: 'מועד' }), due, h('label', { text: 'ההודעה' }), note, save1);
    if (!body) setTimeout(function(){ try { note.focus(); } catch (e) {} }, 60);
    return true;
  }
  function sharePaste(){
    var done = function(t, hint){ shareOpen({ text: String(t || '').slice(0, 4000), title: '', url: '', hint: hint || '' }); };
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function(t){ done(t, t && t.trim() ? '' : 'הלוח ריק. הדבק את ההודעה בתיבה שלמטה.'); }, function(){ done('', 'אין הרשאה לקרוא את הלוח. לחץ לחיצה ארוכה בתיבת ההודעה ובחר הדבק.'); });
        return;
      }
    } catch (e) {}
    done('', 'לחץ לחיצה ארוכה בתיבת ההודעה ובחר הדבק.');
  }
  function shareTry(){
    var raw = null; try { raw = sessionStorage.getItem(SHR.key); } catch (e) {}
    if (!raw) return true;
    if (++SHR.tries > 400) { try { sessionStorage.removeItem(SHR.key); } catch (e) {} return true; }
    var lock = document.getElementById('lock'), app = document.getElementById('app');
    if ((lock && !lock.hidden) || (app && app.inert) || document.getElementById('fdDialog')) return false;
    if (!(loaded || mode === 'local')) return false;
    var d = null; try { d = JSON.parse(raw); } catch (e) {}
    try { sessionStorage.removeItem(SHR.key); } catch (e) {}
    if (d) { try { setViewNow('tasks'); } catch (e) {} shareOpen(d); }
    return true;
  }
  (function(){ var t = setInterval(function(){ try { if (shareTry()) clearInterval(t); } catch (e) { clearInterval(t); } }, 700); })();
  (function(){ var pb = document.getElementById('pasteMsg'); if (pb && !pb.dataset.on) { pb.dataset.on = '1'; pb.addEventListener('click', sharePaste); } })();
