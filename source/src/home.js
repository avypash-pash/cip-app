  /* מסך ראשי מפוצל: "היום" (מה שצריך בשלוף בבוקר) ו"סקירה" (סטטוסים, דוחות, שבועות קדימה). המתג זוכר את הבחירה */
  var HM = { mode: 'today', ready: false };
  function homeCss(){
    if (document.getElementById('hmModeCss')) return;
    var st = document.createElement('style'); st.id = 'hmModeCss';
    st.textContent = '#hmMode{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}#hmMode .btn{width:100%;min-height:48px;margin:0;background:#fff;color:#002e3c;border:1px solid #002e3c}#hmMode .btn[aria-pressed="true"]{background:#002e3c;color:#fff;border-color:#002e3c}'
      + '#v-home.hm-today>*:not(.hm-keep),#v-home.hm-today .homegrid>.panel:not(.hm-today){display:none!important}'
      + '#v-home.hm-review #hmSmart,#v-home.hm-review #hmEVp,#v-home.hm-review .homegrid>.hm-today{display:none!important}'
      + '#hmBringT ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}#hmBringT li{padding:10px 12px;border:1px solid #d5dde5;border-radius:12px;display:grid;gap:2px}#hmBringT .bt{font-weight:700}';
    document.head.append(st);
  }
  function homeMode(m){
    HM.mode = m === 'review' ? 'review' : 'today';
    try { localStorage.setItem('cip-home-mode', HM.mode); } catch (e) {}
    var home = document.getElementById('v-home'); if (!home) return;
    home.classList.toggle('hm-today', HM.mode === 'today'); home.classList.toggle('hm-review', HM.mode === 'review');
    var bar = document.getElementById('hmMode'); if (bar) Array.prototype.forEach.call(bar.children, function(b){ b.setAttribute('aria-pressed', String(b.dataset.m === HM.mode)); });
  }
  function homeInit(){
    var home = document.getElementById('v-home'); if (!home) return;
    homeCss();
    if (!document.getElementById('hmMode')) {
      var bar = h('div', { id: 'hmMode', class: 'hm-keep', role: 'group', 'aria-label': 'תצוגת מסך ראשי' },
        h('button', { class: 'btn', type: 'button', text: 'היום', 'data-m': 'today', on: { click: function(){ homeMode('today'); } } }),
        h('button', { class: 'btn', type: 'button', text: 'סקירה', 'data-m': 'review', on: { click: function(){ homeMode('review'); } } }));
      home.insertBefore(bar, home.firstElementChild);
      try { HM.mode = localStorage.getItem('cip-home-mode') === 'review' ? 'review' : 'today'; } catch (e) {}
    }
    ['hmSmart', 'hmEVp'].forEach(function(id){ var e = document.getElementById(id); if (e) e.classList.add('hm-keep'); });
    var g = home.querySelector('.homegrid'); if (g) g.classList.add('hm-keep');
    ['hmTasks', 'hmBringP', 'hmBringT', 'hmWk'].forEach(function(id){ var e = document.getElementById(id); if (!e) return; var p = e.classList.contains('panel') ? e : e.closest('.panel'); if (p) p.classList.add('hm-today'); });
    if (g && !document.getElementById('hmBringT')) {
      var pn = h('div', { class: 'panel hm-today', id: 'hmBringT' }, h('h3', { text: 'להביא למשימות של היום' }), h('ul', {}));
      var first = g.firstElementChild; g.insertBefore(pn, first && first.id === 'hmWk' ? first.nextElementSibling : first);
    }
    homeMode(HM.mode);
  }
  /* מה להביא: לפי השדה "להביא" במשימות פתוחות של היום ושל איחורים */
  function homeBringRender(){
    var pn = document.getElementById('hmBringT'); if (!pn) return;
    var ul = pn.querySelector('ul'), end = new Date(); end.setHours(23, 59, 59, 999);
    var rows = Array.from(S.tasks.values()).filter(function(t){ return !t.done && t.bring && t.due && new Date(t.due).getTime() <= end.getTime(); }).sort(function(a, b){ return new Date(a.due) - new Date(b.due); });
    var sig = rows.map(function(t){ return t.id + '|' + t.bring + '|' + t.title + '|' + t.due + '|' + t.clientId; }).join('~'); if (ul.dataset.sig === sig && ul.childNodes.length) return; ul.dataset.sig = sig;
    ul.textContent = '';
    if (!rows.length) { ul.append(h('li', { text: 'אין משימות להיום עם ציוד להביא.' })); return; }
    rows.forEach(function(t){
      var c = t.clientId && S.clients.get(t.clientId), tm = new Date(t.due).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
      ul.append(h('li', {}, h('span', { class: 'bt', text: t.bring }), h('span', { class: 'muted', text: (c ? c.name + ' · ' : (t.clientName ? t.clientName + ' · ' : '')) + t.title + ' · ' + tm })));
    });
  }
  setTimeout(function(){ try { homeInit(); homeBringRender(); } catch (e) {} }, 0);
  setInterval(function(){ try { homeInit(); homeBringRender(); } catch (e) {} }, 3000);
  /* הוספת לקוח חדש מכל בורר לקוחות (כניסה ללקוח, ביקור שלא תועד): שם, טלפון, כתובת, ומיד ממשיכים */
  function clientQuickAdd(name, cb){
    if (document.getElementById('qaAsk')) return;
    var close = function(){ var d = document.getElementById('qaAsk'); if (d) d.remove(); };
    var nm = h('input', { type: 'text', value: String(name || '').trim().slice(0, 80), maxlength: '80', 'aria-label': 'שם הלקוח', placeholder: 'שם הלקוח' });
    var ph = h('input', { type: 'tel', inputmode: 'tel', maxlength: '20', 'aria-label': 'טלפון', placeholder: 'טלפון (לא חובה)' });
    var ad = h('input', { type: 'text', maxlength: '120', 'aria-label': 'כתובת', placeholder: 'כתובת (לא חובה)' });
    var msg = h('div', { class: 'evmeta', role: 'status' });
    var box = h('div', { class: 'askbox invbox', style: 'display:grid;gap:12px' });
    var dlg = h('div', { id: 'qaAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'לקוח חדש' }, box);
    var go = h('button', { class: 'btn primary', type: 'button', text: 'שמור לקוח', on: { click: function(){
      var n = nm.value.trim(); if (!n) { msg.textContent = 'כתוב שם ללקוח'; return; }
      var ex = typeof clientNamed === 'function' ? clientNamed(n) : null;
      if (ex) { msg.textContent = 'כבר קיים לקוח בשם הזה. נבחר הקיים.'; close(); if (cb) cb(ex); return; }
      var c = newClientFrom({ name: n, phone: ph.value.trim(), address: ad.value.trim() });
      save('clients', c); close(); toast('הלקוח נוסף'); if (cb) cb(c); } } });
    box.append(h('h3', { text: 'לקוח חדש', style: 'margin:0' }), nm, ph, ad, msg, go, h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } }));
    document.body.append(dlg); setTimeout(function(){ try { nm.focus(); } catch (e) {} }, 50);
  }
  /* הוספת מוצר חדש מכל בורר מוצרים: שם, מחיר מכירה לפני מע״מ, עלות. נשמר בקטלוג ונבחר מיד */
  function productQuickAdd(name, cb){
    if (document.getElementById('pqAsk')) return;
    var close = function(){ var d = document.getElementById('pqAsk'); if (d) d.remove(); };
    var nm = h('input', { type: 'text', value: String(name || '').trim().slice(0, 120), maxlength: '120', 'aria-label': 'שם המוצר', placeholder: 'שם המוצר' });
    var pr = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', 'aria-label': 'מחיר מכירה לפני מע״מ', placeholder: 'מחיר מכירה לפני מע״מ' });
    var cs = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', 'aria-label': 'עלות לפני מע״מ', placeholder: 'עלות לפני מע״מ (לא חובה)' });
    var msg = h('div', { class: 'evmeta', role: 'status' });
    var box = h('div', { class: 'askbox invbox', style: 'display:grid;gap:12px' });
    var dlg = h('div', { id: 'pqAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'מוצר חדש' }, box);
    var go = h('button', { class: 'btn primary', type: 'button', text: 'שמור בקטלוג', on: { click: function(){
      var n = nm.value.trim(); if (!n) { msg.textContent = 'כתוב שם למוצר'; return; }
      var p = pr.value === '' ? 0 : Number(pr.value); if (!(p >= 0)) { msg.textContent = 'מחיר לא תקין'; return; }
      if (!addProduct(n, p, cs.value === '' ? undefined : cs.value)) { msg.textContent = 'לא ניתן לשמור'; return; }
      var np = prodList().filter(function(x){ return x.name === n; })[0];
      close(); toast('המוצר נשמר בקטלוג'); if (cb && np) cb(np); } } });
    box.append(h('h3', { text: 'מוצר חדש', style: 'margin:0' }), nm, pr, cs, msg, go, h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } }));
    document.body.append(dlg); setTimeout(function(){ try { nm.focus(); } catch (e) {} }, 50);
  }
