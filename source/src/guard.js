/* התראות על פעילות חריגה, היסטוריית שינויים עם שחזור, וחלונות ביקור לפורטל */
(function(){
  function okReady(){ return repo && ready.settings; }
  function nowDay(){ return toDay(new Date()); }
  /* ---------- 1. התראות חריגות ---------- */
  var GV = [], GE = [], GBAN = null;
  function lastTs(k){ try { return Number(localStorage.getItem('cip-gal-' + k)) || 0; } catch (e) { return 0; } }
  function setTs(k){ try { localStorage.setItem('cip-gal-' + k, String(Date.now())); } catch (e) {} }
  window.guardRaise = function(type, text){
    if (Date.now() - lastTs(type) < 10 * 6e4) return; setTs(type);
    try { audLog(text); } catch (e) {}
    var cur = S.settings.get('alerts'), items = (cur && Array.isArray(cur.items)) ? cur.items.slice() : [];
    items.push({ id: newId(), at: Date.now(), type: type, text: text, dev: (typeof audDev === 'function' ? audDev() : ''), ack: false });
    save('settings', { id: 'alerts', kind: 'cip-alerts-v1', items: items.slice(-40) });
    toast('התראת אבטחה: ' + text);
    setTimeout(banner, 300);
  };
  window.guardView = function(id){
    var t = Date.now(); GV = GV.filter(function(x){ return t - x.t < 5 * 6e4; }); GV.push({ id: id, t: t });
    var u = {}; GV.forEach(function(x){ u[x.id] = 1; });
    if (Object.keys(u).length >= 25) window.guardRaise('view', 'נפתחו ' + Object.keys(u).length + ' כרטיסי לקוחות ב־5 דקות');
  };
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null; if (!a) return;
    var t = Date.now(); GE = GE.filter(function(x){ return t - x < 10 * 6e4; }); GE.push(t);
    if (GE.length >= 4) window.guardRaise('export', 'בוצעו ' + GE.length + ' הורדות או ייצואים ב־10 דקות');
  }, true);
  function pending(){ var cur = S.settings.get('alerts'); return ((cur && cur.items) || []).filter(function(x){ return !x.ack && Date.now() - x.at < 48 * 36e5; }); }
  function banner(){
    var p = []; try { p = pending(); } catch (e) {}
    if (!p.length) { if (GBAN) { GBAN.remove(); GBAN = null; } return; }
    var last = p[p.length - 1], txt = 'התראת אבטחה: ' + last.text + (last.dev ? ' · ' + last.dev : '') + (p.length > 1 ? ' (ועוד ' + (p.length - 1) + ')' : '');
    if (GBAN) { GBAN.firstChild.textContent = txt; return; }
    GBAN = h('div', { id: 'guardBan', role: 'alert', style: 'position:fixed;left:8px;right:8px;top:8px;z-index:99991;background:#7f1d1d;color:#fff;border-radius:14px;padding:10px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.3)' },
      h('span', { style: 'flex:1;line-height:1.4', text: txt }),
      h('button', { type: 'button', class: 'btn sm', style: 'background:#fff;color:#7f1d1d;border:0;min-height:36px', text: 'ראיתי', on: { click: function(){
        var cur = S.settings.get('alerts'); if (cur) save('settings', Object.assign({}, cur, { items: (cur.items || []).map(function(x){ return Object.assign({}, x, { ack: true }); }) }));
        if (GBAN) { GBAN.remove(); GBAN = null; } } } }));
    document.body.appendChild(GBAN);
  }
  setInterval(function(){ if (okReady()) banner(); }, 20000);

  /* ---------- 3. היסטוריית שינויים ---------- */
  var HK = { clients: 'לקוח', tasks: 'משימה', debts: 'חוב', quotes: 'הצעה', projects: 'פרויקט', products: 'מוצר' }, HQ = [], HLAST = {};
  window.histRec = function(kind, obj, del){
    try {
      if (!HK[kind]) return; var id = del ? obj : obj.id, before = S[kind].get(id); if (!before) return;
      var b = JSON.stringify(before); if (!del && b === JSON.stringify(obj)) return; if (b.length > 40000) return;
      var key = kind + ':' + id, t = Date.now(); if (HLAST[key] && t - HLAST[key] < 60000) return; HLAST[key] = t;
      HQ.push({ k: kind, id: id, at: t, dev: (typeof audDev === 'function' ? audDev() : ''), del: !!del, n: String(before.name || before.title || before.desc || '').slice(0, 60), b: b });
    } catch (e) {}
  };
  setInterval(function(){
    if (!HQ.length || !okReady()) return;
    var id = 'hist-' + nowDay().replace(/-/g, ''), cur = S.settings.get(id), items = ((cur && cur.items) || []).concat(HQ.splice(0, HQ.length)), size = 0;
    for (var i = items.length - 1; i >= 0; i--) { size += items[i].b.length + 120; if (size > 700000) { items = items.slice(i + 1); break; } }
    save('settings', { id: id, kind: 'cip-hist-v1', items: items });
  }, 4000);
  setTimeout(function(){
    if (!okReady()) return; var lim = toDay(new Date(Date.now() - 30 * 864e5)).replace(/-/g, '');
    Array.from(S.settings.values()).forEach(function(s){ if (s.id && /^hist-\d{8}$/.test(s.id) && s.id.slice(5) < lim) remove('settings', s.id); });
  }, 20000);
  function histAll(){
    var out = []; S.settings.forEach(function(s){ if (s.id && /^hist-\d{8}$/.test(s.id)) (s.items || []).forEach(function(x){ out.push(x); }); });
    HQ.forEach(function(x){ out.push(x); }); return out.sort(function(a, b){ return b.at - a.at; });
  }
  function histOpen(){
    var d = fieldDialog('היסטוריית שינויים'); if (!d) return; idc();
    var q = h('input', { type: 'search', placeholder: 'חיפוש לפי שם', 'aria-label': 'חיפוש' }), list = h('div', {});
    function paint(){
      list.textContent = ''; var term = q.value.trim(), all = histAll().filter(function(x){ return !term || (x.n || '').indexOf(term) >= 0; }).slice(0, 60);
      if (!all.length) { list.append(h('div', { class: 'idn', text: 'עדיין אין שינויים מתועדים. מכאן והלאה כל עריכה ומחיקה תירשם כאן ל־30 יום.' })); return; }
      all.forEach(function(x){
        var cur = S[x.k].get(x.id), before = null; try { before = JSON.parse(x.b); } catch (e) {}
        var changed = []; if (before && cur && !x.del) Object.keys(before).forEach(function(k){ if (JSON.stringify(before[k]) !== JSON.stringify(cur[k])) changed.push(k); });
        var what = x.del ? 'נמחק' : (changed.length ? 'נערך (' + changed.length + ' שדות)' : 'נערך');
        list.append(h('div', { class: 'idc' }, h('span', { text: HK[x.k] + ': ' + (x.n || 'ללא שם') }),
          h('span', { class: 'chip', text: what + ' · ' + new Date(x.at).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + (x.dev ? ' · ' + x.dev : '') }),
          before ? confirmBtn('שחזר את הגרסה הקודמת', function(){ save(x.k, before); toast('הגרסה הקודמת שוחזרה'); paint(); }, 'ghost') : null));
      });
    }
    q.addEventListener('input', paint); paint();
    d.box.append(h('div', { class: 'idn', text: 'כל עריכה או מחיקה נשמרת 30 יום. "שחזר" מחזיר את הרשומה למצבה לפני השינוי.' }), q, list, h('div', { class: 'fd-actions' }, fieldButton('סגור', d.close, 'ghost')));
  }
  window.histOpen = histOpen;
  function idc(){ if (window.ideaCss) window.ideaCss(); }

  /* ---------- 4. חלונות ביקור לפורטל ---------- */
  function slots(){ var c = S.settings.get('visit-slots'); return (c && Array.isArray(c.items)) ? c.items : []; }
  function slotSave(items){ save('settings', { id: 'visit-slots', kind: 'cip-slots-v1', items: items }); try { cpSync(); } catch (e) {} }
  function slotLbl(s){ var dt = new Date(s.date + 'T12:00:00'); return 'יום ' + ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'][dt.getDay()] + ' ' + dt.getDate() + '/' + (dt.getMonth() + 1) + ' · ' + s.from + '–' + s.to; }
  window.slotLabel = slotLbl;
  window.slotsFree = function(){
    var t = toDay(new Date()); return slots().filter(function(s){ return !s.by && s.date >= t; }).sort(function(a, b){ return (a.date + a.from) < (b.date + b.from) ? -1 : 1; }).slice(0, 12).map(function(s){ return { id: s.id, l: slotLbl(s) }; });
  };
  function slotsOpen(){
    var d = fieldDialog('חלונות לביקור'); if (!d) return; idc();
    var date = h('input', { type: 'date', 'aria-label': 'תאריך', min: toDay(new Date()) }), fr = h('select', { 'aria-label': 'משעה' }), to = h('select', { 'aria-label': 'עד שעה' }), list = h('div', {});
    for (var m = 7 * 60; m <= 20 * 60; m += 30) { var tx = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); fr.append(h('option', { value: tx, text: tx })); to.append(h('option', { value: tx, text: tx })); }
    fr.value = '09:00'; to.value = '11:00';
    function paint(){
      list.textContent = ''; var t = toDay(new Date()), arr = slots().filter(function(s){ return s.date >= t; }).sort(function(a, b){ return (a.date + a.from) < (b.date + b.from) ? -1 : 1; });
      if (!arr.length) list.append(h('div', { class: 'idn', text: 'אין חלונות פתוחים. הוסף חלון, והלקוחות יראו אותו בדף האישי שלהם.' }));
      arr.forEach(function(s){
        var who = s.by ? (function(){ var r = (typeof SR !== 'undefined' && SR.list.get(s.by)); return r ? srName(r) : 'לקוח'; })() : '';
        list.append(h('div', { class: 'idc' }, h('span', { text: slotLbl(s) }), h('span', { class: 'chip', style: s.by ? 'background:#fee2e2;color:#7f1d1d' : 'background:#dcfce7;color:#14532d', text: s.by ? 'תפוס: ' + who : 'פנוי' }),
          confirmBtn('מחק חלון', function(){ slotSave(slots().filter(function(x){ return x.id !== s.id; })); paint(); }, 'ghost')));
      });
    }
    d.box.append(h('div', { class: 'idn', text: 'חלונות שתפתח מופיעים ללקוחות בדף האישי. הלקוח מבקש חלון, ואתה מאשר בקריאת השירות שלו.' }),
      h('div', { class: 'idc' }, h('div', { class: 'fd-grid' }, h('label', { text: 'תאריך' }, date), h('label', { text: 'משעה' }, fr), h('label', { text: 'עד שעה' }, to)),
        fieldButton('הוסף חלון', function(){ if (!date.value) { toast('בחר תאריך'); return; } if (fr.value >= to.value) { toast('שעת הסיום חייבת להיות אחרי ההתחלה'); return; }
          slotSave(slots().concat([{ id: newId(), date: date.value, from: fr.value, to: to.value }])); date.value = ''; paint(); toast('החלון נוסף ומופיע ללקוחות'); }, 'fd-primary')),
      list, h('div', { class: 'fd-actions' }, fieldButton('סגור', d.close, 'ghost')));
    paint();
  }
  window.slotsOpen = slotsOpen;
  /* כפתור אישור מועד בקריאת שירות של בקשת ביקור */
  window.slotApproveBtn = function(r, c, close){
    var m = /^\[קביעת ביקור\].*#(\S+)$/m.exec(String(r.desc || '')); if (!m) return null;
    return h('button', { class: 'btn primary', type: 'button', text: 'אשר מועד ופתח משימה', on: { click: function(){
      var s = slots().filter(function(x){ return x.id === m[1]; })[0];
      if (!s) { toast('החלון כבר לא קיים'); return; }
      if (s.by && s.by !== r.id) { toast('החלון כבר נתפס על ידי לקוח אחר'); return; }
      var tid = 'slot-' + r.id;
      if (!S.tasks.get(tid)) save('tasks', { id: tid, title: 'ביקור שירות', clientId: c ? c.id : '', clientName: c ? '' : srName(r), due: s.date + 'T' + s.from, repeat: '', status: '', done: false, doneAt: null, createdAt: Date.now() });
      slotSave(slots().map(function(x){ return x.id === s.id ? Object.assign({}, x, { by: r.id }) : x; }));
      srSet(r, { status: 'visit', reply: 'אישרנו ביקור ב' + slotLbl(s), replyAt: Date.now(), seenAt: r.seenAt || Date.now() });
      toast('המועד אושר, נוספה משימה והלקוח יראה את האישור'); close();
    } } });
  };
  /* ---------- בדיקת תקינות הצעת מחיר לפני הפקה ---------- */
  window.quoteCheck = function(){
    var W = [], rows = Array.from(document.querySelectorAll('#qLines .qrow')), pos = 0, neg = 0, seen = {};
    rows.forEach(function(r, i){
      var dsc = (r.querySelector('.q-desc') || {}).value || '', qt = (r.querySelector('.q-qty') || {}).value, pr = Number((r.querySelector('.q-price') || {}).value) || 0, q = Number(qt), n = 'שורה ' + (i + 1) + (dsc.trim() ? ' (' + dsc.trim().slice(0, 25) + ')' : '');
      if (!dsc.trim() && !pr) return;
      if (dsc.trim() && !pr) W.push(n + ': אין מחיר');
      if (qt === '' || !(q > 0)) W.push(n + ': כמות ריקה או אפס, תחושב כ־1');
      if (pr * (q > 0 ? q : 1) > 100000) W.push(n + ': סכום גבוה מאוד, ' + money(pr * (q > 0 ? q : 1)));
      var k = dsc.trim().toLowerCase(); if (k) { if (seen[k]) W.push(n + ': מופיעה פעמיים'); seen[k] = 1; }
      var tot = pr * (q > 0 ? q : 1); if (tot < 0) neg += -tot; else pos += tot;
    });
    if (neg > 0 && pos > 0 && neg / pos > 0.25) W.push('הנחה גדולה: ' + Math.round(neg / pos * 100) + '% מסך הפריטים');
    if (pos - neg <= 0 && rows.length) W.push('הסכום הכולל אפס או שלילי');
    var v = Number((document.getElementById('qVat') || {}).value); if (isFinite(v) && v !== 0 && v !== 17 && v !== 18) W.push('מע״מ חריג: ' + v + '%');
    return W;
  };
  window.quoteWarn = function(W, go){
    var d = fieldDialog('בדוק לפני שליחה'); if (!d) return; idc();
    d.box.append(h('div', { class: 'idn', text: 'נמצאו דברים שכדאי לבדוק בהצעה:' }));
    W.forEach(function(x){ d.box.append(h('div', { class: 'idc' }, h('span', { text: x }))); });
    d.box.append(h('div', { class: 'fd-actions' }, fieldButton('חזרה לתיקון', d.close, 'fd-primary'), fieldButton('המשך בכל זאת', function(){ d.close(); go(); }, 'ghost')));
  };
})();
