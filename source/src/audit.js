  /* ---------- יומן אבטחה: כניסות ופעולות רגישות (200 אחרונות), נשמר בחשבון ומסונכרן בין המכשירים ---------- */
  var AUDQ = [], AUDLAST = {};
  function audDev(){
    var id = ''; try { id = localStorage.getItem('cip-dev') || ''; if (!id) { id = Math.random().toString(36).slice(2, 6); localStorage.setItem('cip-dev', id); } } catch (e) {}
    var ua = String(navigator.userAgent || ''), k = /Tablet|SM-X|SM-T|iPad/i.test(ua) ? 'טאבלט' : /Mobile|Android|iPhone/i.test(ua) ? 'טלפון' : 'מחשב';
    return k + ' ' + id;
  }
  function audLog(ev){
    var now = Date.now(); if (AUDLAST[ev] && now - AUDLAST[ev] < 60000) return; AUDLAST[ev] = now;
    AUDQ.push({ at: now, ev: ev, dev: audDev() });
  }
  setInterval(function(){
    if (!AUDQ.length || !repo || !ready.settings) return;
    var cur = S.settings.get('audit-log'), items = (cur && Array.isArray(cur.items)) ? cur.items.slice() : [];
    items = items.concat(AUDQ.splice(0, AUDQ.length)).slice(-200);
    save('settings', { id: 'audit-log', kind: 'cip-audit-v1', items: items });
  }, 2500);
  function audShow(){
    var d = fieldDialog('יומן אבטחה'); if (!d) return; var cur = S.settings.get('audit-log'), items = ((cur && cur.items) || []).concat(AUDQ).slice(-60).reverse();
    d.box.append(h('div', { class: 'muted', text: 'כניסות לאפליקציה ופעולות רגישות. 60 האחרונות. אם יש כניסה שלא את/ה, החלף סיסמת חשבון והתנתק מכל המכשירים בחשבון גוגל.' }));
    if (!items.length) d.box.append(h('div', { class: 'panel', text: 'עדיין אין רישומים.' }));
    items.forEach(function(x){ d.box.append(h('div', { class: 'panel', style: 'display:flex;justify-content:space-between;gap:8px;padding:8px 12px' }, h('span', { text: x.ev }), h('small', { class: 'muted', text: fmtDay(new Date(x.at).toISOString().slice(0, 10)) + ' ' + new Date(x.at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) + ' · ' + (x.dev || '') }))); });
    d.box.append(h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: d.close } }));
  }
  (function(){ var b = document.getElementById('bAud'); if (b) b.addEventListener('click', audShow); })();
