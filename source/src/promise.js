  /* הבטחת תשלום: לקוח אומר "אשלם ב־31/12". נשמר תאריך על החוב, נוצרת משימה עם תזכורת, וביום המועד קופצת הודעה עם כפתור וואטסאפ */
  function promiseDay(s){ return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? String(s) : ''; }
  function promiseText(d, day){
    var b = typeof biz === 'function' ? biz() : {}, left = debtLeft(d);
    return 'היי,\nרציתי לבדוק מה קורה עם התשלום. נותר ' + money(left) + (d.note ? ' עבור ' + d.note : '') + (day ? ', ואמרת שתשלם ב־' + fmtDay(day) : '') + '.\nתודה, ' + (b.name || 'C.I.P');
  }
  function promiseTaskId(d){ return 'promise-' + d.id; }
  function promiseSync(d, day){
    var tid = promiseTaskId(d), old = S.tasks.get(tid);
    if (!day) { if (old) remove('tasks', tid); return; }
    var c = d.clientId ? S.clients.get(d.clientId) : null;
    save('tasks', Object.assign({}, old || { id: tid, createdAt: Date.now() }, {
      title: 'מעקב תשלום: ' + (d.name || (c && c.name) || 'חייב') + ' · ' + money(debtLeft(d)),
      clientId: d.clientId || '', clientName: d.clientId ? '' : (d.name || ''), note: 'הבטיח לשלם ב־' + fmtDay(day), due: day + 'T09:00', repeat: '', done: false, doneAt: null, status: '' }));
  }
  function promiseDialog(d, after){
    if (document.getElementById('prAsk')) return;
    var close = function(){ var x = document.getElementById('prAsk'); if (x) x.remove(); };
    var dt = new Date(); dt.setDate(dt.getDate() + 7);
    var dayIn = h('input', { type: 'date', value: promiseDay(d.promiseAt) || toDay(dt), 'aria-label': 'תאריך שהבטיח לשלם', id: 'prDay' });
    var box = h('div', { class: 'askbox invbox', style: 'display:grid;gap:12px' });
    var dlg = h('div', { id: 'prAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'הבטחת תשלום' }, box);
    var go = h('button', { class: 'btn primary', type: 'button', text: 'שמור והזכר לי', on: { click: function(){
      var day = promiseDay(dayIn.value); if (!day) { toast('בחר תאריך'); return; }
      save('debts', Object.assign({}, d, { promiseAt: day })); promiseSync(Object.assign({}, d, { promiseAt: day }), day);
      close(); toast('נקבעה תזכורת ל־' + fmtDay(day)); if (after) after(); } } });
    box.append(h('h3', { text: 'הבטחת תשלום', style: 'margin:0' }), h('p', { style: 'margin:0', text: (d.name || 'החייב') + ' · נותר ' + money(debtLeft(d)) + '. מתי הוא אמר שישלם?' }), dayIn, go);
    if (d.promiseAt) box.append(h('button', { class: 'btn ghost', type: 'button', text: 'בטל הבטחה', on: { click: function(){ var n = Object.assign({}, d); delete n.promiseAt; save('debts', n); promiseSync(d, ''); close(); toast('ההבטחה בוטלה'); if (after) after(); } } }));
    box.append(h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } }));
    document.body.append(dlg);
  }
  /* ביום המועד: חלון קופץ אחד לכל הבטחה שהגיע זמנה ועדיין יש חוב */
  function promiseCheck(){
    if (document.getElementById('prDue') || !S.debts || document.getElementById('fdDialog') || document.getElementById('incAsk')) return;
    var today = toDay(new Date());
    S.debts.forEach(function(d){ if (d.promiseAt && debtLeft(d) <= 0) { var t = S.tasks.get(promiseTaskId(d)); if (t && !t.done) save('tasks', Object.assign({}, t, { done: true, doneAt: Date.now(), status: 'בוצע' })); } });
    var due = Array.from(S.debts.values()).filter(function(d){
      if (!d.promiseAt || debtLeft(d) <= 0 || d.promiseAt > today) return false;
      try { return localStorage.getItem('cip-promise-seen-' + d.id + '-' + d.promiseAt + '-' + today) !== '1'; } catch (e) { return true; } })[0];
    if (!due) return;
    var seen = function(){ try { localStorage.setItem('cip-promise-seen-' + due.id + '-' + due.promiseAt + '-' + today, '1'); } catch (e) {} var x = document.getElementById('prDue'); if (x) x.remove(); };
    var c = due.clientId ? S.clients.get(due.clientId) : null, ph = due.phone || (c && c.phone) || '';
    var box = h('div', { class: 'askbox invbox', style: 'display:grid;gap:12px' });
    var dlg = h('div', { id: 'prDue', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'הגיע מועד התשלום' }, box);
    box.append(h('h3', { text: 'הגיע מועד התשלום', style: 'margin:0' }),
      h('p', { style: 'margin:0', text: (due.name || 'החייב') + ' אמר שישלם ב־' + fmtDay(due.promiseAt) + '. נותר ' + money(debtLeft(due)) + '.' }),
      ph ? h('a', { class: 'btn primary', href: 'https://wa.me/' + waPhone(ph) + '?text=' + encodeURIComponent(promiseText(due, due.promiseAt)), target: '_blank', rel: 'noopener', text: 'שלח הודעה בוואטסאפ', style: 'text-align:center', on: { click: function(){ setTimeout(seen, 300); } } }) : h('div', { class: 'evmeta', text: 'אין מספר טלפון לחייב. הוסף בעריכת החוב.' }),
      h('button', { class: 'btn', type: 'button', text: 'קבע תאריך חדש', on: { click: function(){ seen(); promiseDialog(due); } } }),
      h('button', { class: 'btn', type: 'button', text: 'פתח חובות', on: { click: function(){ seen(); try { document.getElementById('tab-debts').click(); } catch (e) {} } } }),
      h('button', { class: 'btn ghost', type: 'button', text: 'אחר כך', on: { click: seen } }));
    document.body.append(dlg);
  }
  setTimeout(function(){ try { promiseCheck(); } catch (e) {} }, 9000);
  setInterval(function(){ try { promiseCheck(); } catch (e) {} }, 600000);
