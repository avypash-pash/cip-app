  /* ---------- תמונות לפני / אחרי בכרטיס לקוח ---------- */
  var PH = { kind: 'cip-photo-v1' };
  function phList(cid){ return Array.from(S.settings.values()).filter(function(v){ return v && v.kind === PH.kind && v.clientId === cid && typeof v.data === 'string'; }).sort(function(a, b){ return (b.at || 0) - (a.at || 0); }); }
  function phShrink(file, cb){
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function(){
      var m = 1000, w = img.naturalWidth, hh = img.naturalHeight, k = Math.min(1, m / Math.max(w, hh));
      var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(hh * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      var q = 0.65, d = cv.toDataURL('image/jpeg', q); while (d.length > 260000 && q > 0.3) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
      cb(d.length <= 400000 ? d : null);
    };
    img.onerror = function(){ URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }
  function phAdd(cid, tag){
    var inp = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    inp.addEventListener('change', function(){
      var f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      phShrink(f, function(d){
        if (!d) { toast('לא הצלחתי לעבד את התמונה'); return; }
        save('settings', { id: 'ph-' + newId(), kind: PH.kind, clientId: cid, tag: tag, at: Date.now(), data: d });
        toast('התמונה נשמרה בכרטיס הלקוח'); phSync();
      });
    });
    document.body.append(inp); inp.click();
  }
  function phView(v){
    var dlg = fieldDialog('תמונה'); if (!dlg) return; var box = dlg.box;
    box.append(h('h3', { text: (v.tag === 'after' ? 'אחרי' : 'לפני') + ' · ' + fmtDay(new Date(v.at))}),
      h('img', { src: v.data, alt: 'תמונה', style: 'max-width:100%;max-height:60vh;display:block;margin:0 auto;border-radius:10px' }),
      h('div', { class: 'row', style: 'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px' },
        h('button', { type: 'button', class: 'btn', text: 'מחק תמונה', on: { click: function(){ if (!window.__phSure) { window.__phSure = 1; this.textContent = 'לחץ שוב למחיקה'; var s = this; setTimeout(function(){ window.__phSure = 0; try { s.textContent = 'מחק תמונה'; } catch (e) {} }, 3000); return; } window.__phSure = 0; remove('settings', v.id); dlg.close(); phSync(); } } }),
        h('button', { type: 'button', class: 'btn primary', text: 'סגור', on: { click: function(){ dlg.close(); } } })));
  }
  function phCard(c){
    var card = h('div', { id: 'phCard', class: 'panel' }), list = phList(c.id);
    card.dataset.k = list.map(function(v){ return v.id; }).join('|') + '#' + c.id;
    card.append(h('h3', { text: 'תמונות לפני / אחרי' + (list.length ? ' (' + list.length + ')' : '') }),
      h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px' },
        h('button', { type: 'button', class: 'btn', text: '＋ תמונת לפני', on: { click: function(){ phAdd(c.id, 'before'); } } }),
        h('button', { type: 'button', class: 'btn', text: '＋ תמונת אחרי', on: { click: function(){ phAdd(c.id, 'after'); } } })));
    if (list.length) {
      var g = h('div', { style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px' });
      list.slice(0, 12).forEach(function(v){
        g.append(h('button', { type: 'button', class: 'phTh', 'aria-label': (v.tag === 'after' ? 'אחרי' : 'לפני') + ' ' + fmtDay(new Date(v.at)), style: 'position:relative;padding:0;border:1px solid var(--line,#c4cfd9);border-radius:10px;overflow:hidden;aspect-ratio:1;background:#eef2f6', on: { click: function(){ phView(v); } } },
          h('img', { src: v.data, alt: '', style: 'width:100%;height:100%;object-fit:cover;display:block' }),
          h('span', { text: v.tag === 'after' ? 'אחרי' : 'לפני', style: 'position:absolute;inset:auto 0 0 0;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:2px 0;text-align:center' })));
      });
      card.append(g);
      if (list.length > 12) card.append(h('div', { class: 'evmeta', text: 'מוצגות 12 האחרונות מתוך ' + list.length }));
    }
    return card;
  }
  function phSync(){
    try {
      var det = document.getElementById('detail'), cur = document.getElementById('phCard');
      if (!(UI.view === 'clients' && UI.sel && det)) { if (cur) cur.remove(); return; }
      var c = S.clients.get(UI.sel); if (!c) { if (cur) cur.remove(); return; }
      var k = phList(c.id).map(function(v){ return v.id; }).join('|') + '#' + c.id;
      if (cur && cur.dataset.k === k && cur.parentNode === det) return;
      if (cur) cur.remove();
      det.append(phCard(c));
    } catch (e) {}
  }
  /* ---------- תזכורת מעשרות בסוף החודש ---------- */
  function titheBar(){
    try {
      var home = document.getElementById('v-home'), cur = document.getElementById('thBar');
      var now = new Date(), last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      var key = 'cip-tithe-bar-' + now.getFullYear() + '-' + (now.getMonth() + 1), hid = false;
      try { hid = !!localStorage.getItem(key); } catch (e) {}
      var left = typeof titheLeft === 'function' ? titheLeft() : 0;
      var show = home && UI.view === 'home' && now.getDate() >= last - 2 && left > 0.5 && !hid;
      if (!show) { if (cur) cur.remove(); return; }
      var t = money(left);
      if (cur && cur.dataset.k === t) return; if (cur) cur.remove();
      var bar = h('div', { id: 'thBar', class: 'debtbar', role: 'status', style: 'background:#eef6ee;border-color:#9bc79b;color:#1f5a1f' },
        h('span', { text: 'סוף החודש: מעשרות שנצבר ועדיין לא נתת ' + t }),
        h('span', { style: 'display:flex;gap:8px' },
          h('button', { type: 'button', class: 'btn sm', text: 'פתח', on: { click: function(){ setView('tithe'); } } }),
          h('button', { type: 'button', class: 'btn sm ghost', text: 'הסתר', on: { click: function(){ try { localStorage.setItem(key, '1'); } catch (e) {} bar.remove(); } } })));
      bar.dataset.k = t; home.insertBefore(bar, home.firstChild);
    } catch (e) {}
  }
  setInterval(function(){ phSync(); titheBar(); }, 1000);
