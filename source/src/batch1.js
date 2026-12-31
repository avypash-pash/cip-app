/* חילוץ משימות משיחה, מפת רשת, היסטוריית בדיקות קבלה */
(function(){
  function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function parseJson(t){ t = String(t || ''); var a = t.indexOf('['), b = t.lastIndexOf(']'); if (a < 0 || b < a) return null; try { var r = JSON.parse(t.slice(a, b + 1)); return Array.isArray(r) ? r : null; } catch (e) { return null; } }
  function clientSelect(cid){
    var sel = h('select', { 'aria-label': 'לקוח' }, h('option', { value: '', text: 'ללא לקוח מסוים' }));
    Array.from(S.clients.values()).sort(function(a, b){ return String(a.name || '').localeCompare(String(b.name || ''), 'he'); }).forEach(function(c){ sel.append(h('option', { value: c.id, text: c.name || c.id })); });
    if (cid) sel.value = cid; return sel;
  }

  /* ---------- 1. חילוץ משימות והתחייבויות משיחת וואטסאפ ---------- */
  window.waExtract = function(cid){
    var d = fieldDialog('חילוץ משימות משיחה'); if (!d) return; if (window.ideaCss) window.ideaCss();
    var sel = clientSelect(cid), ta = h('textarea', { rows: 7, maxlength: 12000, placeholder: 'הדבק כאן את השיחה מוואטסאפ', 'aria-label': 'השיחה' }), out = h('div'), st = h('div', { class: 'fd-sub', role: 'status' });
    var go = fieldButton('חלץ משימות והבטחות', function(){
      var txt = ta.value.trim(); if (txt.length < 15) { toast('הדבק שיחה'); return; }
      st.textContent = 'קורא את השיחה…'; out.textContent = ''; go.disabled = true;
      var pr = 'אתה עוזר לטכנאי אבטחה שעובד לבד. להלן שיחת וואטסאפ בינו לבין לקוח. התאריך היום: ' + today() + '. חלץ ממנה רק מה שבאמת נאמר, בלי להמציא: (1) משימות שהטכנאי צריך לבצע, (2) הבטחות או מועדים שהטכנאי נתן, (3) דברים שהלקוח התחייב לשלוח או לעשות. החזר JSON בלבד, מערך של אובייקטים עם השדות: kind (task או promise או client), title (עד 70 תווים, בעברית, בלשון פעולה), due (תאריך בפורמט YYYY-MM-DD רק אם נאמר מועד מפורש או יחסי כמו מחר או יום שלישי, אחרת מחרוזת ריקה). אל תכלול סיסמאות או קודים. אם אין כלום, החזר []. השיחה:\n' + txt.slice(0, 12000);
      window.claude.use('sample').then(function(sm){ return sm(pr, { modelTier: 'default', cache: false }); }).then(function(r){
        go.disabled = false; var arr = parseJson(r && r.text);
        if (!arr) { st.textContent = 'לא הצלחתי לקרוא את התשובה. נסה שוב או קצר את השיחה.'; return; }
        if (!arr.length) { st.textContent = 'לא נמצאו משימות או הבטחות בשיחה.'; return; }
        st.textContent = 'סמן מה ליצור, אפשר לתקן טקסט ותאריך. מה שלא סימנת לא יישמר.';
        var rows = arr.slice(0, 20).map(function(it){
          var kind = it.kind === 'client' ? 'client' : it.kind === 'promise' ? 'promise' : 'task';
          var cb = h('input', { type: 'checkbox', 'aria-label': 'ליצור' }); cb.checked = true;
          var ti = h('input', { type: 'text', maxlength: 120, 'aria-label': 'כותרת' }); ti.value = String(it.title || '').slice(0, 120);
          var di = h('input', { type: 'date', 'aria-label': 'מועד' }); if (/^\d{4}-\d{2}-\d{2}$/.test(String(it.due || ''))) di.value = it.due;
          var lbl = kind === 'client' ? 'הלקוח התחייב' : kind === 'promise' ? 'הבטחתי' : 'משימה';
          out.append(h('div', { class: 'idc' }, h('label', { style: 'display:flex;gap:8px;align-items:center' }, cb, h('span', { class: 'chip', text: lbl })), ti, di));
          return { cb: cb, ti: ti, di: di, kind: kind };
        });
        out.append(fieldButton('צור את המסומנים', function(){
          var c = sel.value ? S.clients.get(sel.value) : null, n = 0;
          rows.forEach(function(r){
            var t = r.ti.value.trim(); if (!r.cb.checked || !t) return;
            if (r.kind === 'client') t = 'ממתין ללקוח: ' + t; else if (r.kind === 'promise') t = 'הבטחה: ' + t;
            save('tasks', { id: newId(), title: t, clientId: c ? c.id : '', clientName: '', due: r.di.value || '', repeat: '', status: '', done: false, doneAt: null, createdAt: Date.now() }); n++;
          });
          toast(n ? 'נוצרו ' + n + ' משימות' : 'לא נבחר דבר'); if (n) d.close();
        }, 'fd-primary'));
      }, function(){ go.disabled = false; st.textContent = 'החילוץ האוטומטי לא זמין כרגע.'; });
    }, 'fd-primary');
    d.box.append(h('div', { class: 'idc' }, h('div', { class: 'idh', text: 'לקוח' }), sel), ta, go, st, out, h('div', { class: 'fd-sub', text: 'השיחה נשלחת ל-AI רק לצורך החילוץ ואינה נשמרת באפליקציה. אל תדביק סיסמאות.' }), h('div', { class: 'fd-actions' }, fieldButton('סגור', d.close, 'ghost')));
  };

  /* ---------- 3. מפת רשת ובדיקת התנגשות כתובות ---------- */
  var IPRE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  function ipOk(v){ var m = IPRE.exec(String(v || '').trim()); return !!m && m.slice(1).every(function(x){ return Number(x) <= 255; }); }
  window.netDupes = function(list){ var seen = {}, dup = {}; (list || []).forEach(function(r){ var ip = String(r.ip || '').trim(); if (!ip) return; if (seen[ip]) dup[ip] = true; seen[ip] = true; }); return dup; };
  window.netNextFree = function(list){ var base = null; (list || []).some(function(r){ if (ipOk(r.ip)) { base = r.ip.split('.').slice(0, 3).join('.'); return true; } return false; }); if (!base) return ''; var used = {}; list.forEach(function(r){ used[String(r.ip || '').trim()] = 1; }); for (var i = 2; i < 255; i++) { if (!used[base + '.' + i]) return base + '.' + i; } return ''; };
  window.netMap = function(cid){
    var c0 = S.clients.get(cid); if (!c0) { toast('בחר לקוח'); return; }
    var d = fieldDialog('מפת רשת', true); if (!d) return; if (window.ideaCss) window.ideaCss();
    var list = (c0.net || []).map(function(x){ return Object.assign({}, x); }), body = h('div'), warn = h('div', { class: 'chip', style: 'background:#fee2e2;color:#7f1d1d', hidden: true, role: 'alert' }), hint = h('div', { class: 'fd-sub' }), tmr = null;
    function persist(){ var cc = S.clients.get(cid) || c0; save('clients', Object.assign({}, cc, { net: list })); }
    function sched(){ clearTimeout(tmr); tmr = setTimeout(persist, 900); }
    function check(){
      var dup = window.netDupes(list), keys = Object.keys(dup);
      warn.hidden = !keys.length; warn.textContent = keys.length ? 'כתובת כפולה: ' + keys.join(', ') + '. שני התקנים עם אותה כתובת יגרמו לניתוקים.' : '';
      Array.from(body.querySelectorAll('.nrow')).forEach(function(el, i){ var ip = String(list[i].ip || '').trim(), bad = (ip && dup[ip]) || (ip && !ipOk(ip)); el.style.outline = bad ? '2px solid #dc2626' : ''; });
      var nf = window.netNextFree(list); hint.textContent = nf ? 'כתובת פנויה הבאה באותה רשת: ' + nf : 'כתובות IP יופיעו בעמודת הכתובת. אין לרשום כאן סיסמאות.';
    }
    function mk(label, key, r, ph, ltr){ var i = h('input', { type: 'text', maxlength: 60, placeholder: ph, 'aria-label': label }); if (ltr) i.setAttribute('dir', 'ltr'); i.value = r[key] || ''; i.addEventListener('input', function(){ r[key] = i.value; check(); sched(); }); return i; }
    function render(){
      body.textContent = '';
      list.forEach(function(r, idx){
        body.append(h('div', { class: 'idc nrow' }, h('div', { class: 'fd-grid' }, h('label', { text: 'התקן' }, mk('התקן', 'name', r, 'מצלמה 1, מקליט, אינטרקום')), h('label', { text: 'כתובת IP' }, mk('כתובת IP', 'ip', r, '192.168.1.64', true))), h('div', { class: 'fd-grid' }, h('label', { text: 'פורט' }, mk('פורט', 'port', r, '80, 8000', true)), h('label', { text: 'VLAN' }, mk('VLAN', 'vlan', r, 'אם יש', true))), mk('הערה', 'note', r, 'הערה (למשל: מתג בארון, PoE פורט 3)'), confirmBtn('הסר', function(){ list.splice(idx, 1); persist(); render(); }, 'ghost')));
      });
      if (!list.length) body.append(h('div', { class: 'fd-sub', text: 'עדיין לא נרשמו התקנים ברשת של הלקוח.' }));
      check();
    }
    d.box.append(h('div', { class: 'idh', text: c0.name || '' }), warn, hint, body, h('div', { class: 'fd-actions' }, fieldButton('הוסף התקן', function(){ list.push({ id: newId(), name: '', ip: window.netNextFree(list), port: '', vlan: '', note: '' }); render(); sched(); }, 'fd-primary'), fieldButton('סיום', function(){ clearTimeout(tmr); persist(); d.close(); }, 'ghost')));
    render();
  };

  /* ---------- 5. היסטוריית בדיקות קבלה ---------- */
  window.handoverHist = function(cid){
    var c = S.clients.get(cid); if (!c) { toast('בחר לקוח'); return; }
    var d = fieldDialog('בדיקות קבלה קודמות', true); if (!d) return; if (window.ideaCss) window.ideaCss();
    var hs = (c.handovers || []).slice().reverse();
    d.box.append(h('div', { class: 'idh', text: c.name || '' }));
    if (!hs.length) d.box.append(h('div', { class: 'fd-sub', text: 'עדיין לא נשמרו בדיקות קבלה. הן נשמרות כשסוגרים ביקור ומסמנים את הרשימה.' }));
    hs.forEach(function(x){
      var ok = !(x.missing && x.missing.length);
      d.box.append(h('div', { class: 'idc' }, h('div', { class: 'idh', text: new Date(x.at).toLocaleString('he-IL') + ' · ' + (ok ? 'הכול נבדק' : 'חסרו ' + x.missing.length) }), h('div', { class: 'fd-sub', text: 'נבדקו ' + (x.done || []).length + ' מתוך ' + ((x.done || []).length + (x.missing || []).length) }), ok ? null : h('div', { class: 'idn', text: 'לא נבדק: ' + x.missing.join('; ') })));
    });
    d.box.append(h('div', { class: 'fd-actions' }, fieldButton('סגור', d.close, 'fd-primary')));
  };
})();
