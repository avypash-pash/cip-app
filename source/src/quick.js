/* מילוי מהיר ללקוח: ארבעה כרטיסי מילוי, שמירה אוטומטית אחרי רגע בלי הקלדה, ועדכון מיידי בכרטיס הלקוח */
(function(){
  function day(){ return toDay(new Date()); }
  function now(){ return new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
  function upWork(c, id, text){
    var w = (c.work || []).filter(function(x){ return x.id !== id; });
    if (text) w.push({ id: id, at: new Date().toISOString(), text: text });
    return Object.assign({}, c, { work: w });
  }
  function openDebtOf(cid){
    return Array.from(S.debts.values()).filter(function(d){ return d.clientId === cid && debtLeft(d) > 0; });
  }
  function quickFill(cid){
    var d = fieldDialog('מילוי מהיר', true); if (!d) return; var b = d.box, timers = [], dirty = {}, cur = cid || '';
    if (window.ideaCss) window.ideaCss();
    var st = h('div', { class: 'idn', role: 'status', text: 'מה שמקלידים נשמר לבד.' });
    var sel = h('select', { 'aria-label': 'לקוח' }); sel.append(h('option', { value: '', text: 'בחר לקוח' }));
    Array.from(S.clients.values()).sort(function(x, y){ return (x.name || '').localeCompare(y.name || '', 'he'); }).forEach(function(c){ sel.append(h('option', { value: c.id, text: c.name || 'ללא שם' })); });
    sel.value = cur;
    var holder = h('div', {});
    function client(){ return S.clients.get(cur); }
    function cid2(){ return cur; }
    function saved(){ st.textContent = 'נשמר ✓ ' + now(); }
    function sched(k, fn){ dirty[k] = fn; clearTimeout(timers[k]); st.textContent = 'שומר…'; timers[k] = setTimeout(function(){ run(k); }, 1300); }
    function run(k){ var fn = dirty[k]; if (!fn) return; delete dirty[k]; clearTimeout(timers[k]); var c = client(); if (!c) return; try { fn(c); saved(); } catch (e) { st.textContent = 'השמירה נכשלה: ' + e.message; } }
    function flush(){ Object.keys(dirty).forEach(run); }
    var oc = d.close; d.close = function(){ flush(); oc(); };
    function card(title, kids){ return h('div', { class: 'idc' }, h('div', { class: 'idh', text: title }), kids); }
    function build(){
      holder.textContent = ''; var c = client(); if (!c) { holder.append(h('div', { class: 'idn', text: 'בחר לקוח כדי למלא.' })); return; }
      var dd = day();
      /* דוח ביקור */
      var rep = (c.work || []).filter(function(x){ return x.id === 'qf-rep-' + dd; })[0];
      var note = h('textarea', { rows: 4, placeholder: 'מה נמצא, מה בוצע, מה נדרש להמשך', 'aria-label': 'דוח ביקור' }); note.value = rep ? rep.text : '';
      var mic = fieldButton('הכתב', function(){}, 'ghost'), msg = h('div', { class: 'idn', role: 'status' });
      fieldSpeech(note, mic, msg, d, function(){ sched('rep', saveRep); });
      function saveRep(cc){ save('clients', upWork(cc, 'qf-rep-' + dd, note.value.trim())); }
      note.addEventListener('input', function(){ sched('rep', saveRep); });
      var sortB = window.ideaSortBtn ? window.ideaSortBtn(note, msg) : null;
      if (sortB) sortB.addEventListener('click', function(){ setTimeout(function(){ sched('rep', saveRep); }, 4000); });
      holder.append(card('דוח ביקור', [h('div', { class: 'fd-row' }, mic, sortB), note, msg]));
      /* ציוד וחלקים */
      var pr = (c.work || []).filter(function(x){ return x.id === 'qf-parts-' + dd; })[0];
      var parts = h('textarea', { rows: 3, placeholder: 'מה הותקן או הוחלף, כל פריט בשורה', 'aria-label': 'ציוד וחלקים' }); parts.value = pr ? pr.text.replace(/^ציוד וחלקים:\n?/, '') : '';
      function saveParts(cc){ var t = parts.value.trim(); save('clients', upWork(cc, 'qf-parts-' + dd, t ? 'ציוד וחלקים:\n' + t : '')); }
      parts.addEventListener('input', function(){ sched('parts', saveParts); });
      var chips = h('div', { class: 'fd-row', style: 'flex-wrap:wrap;gap:6px' });
      Array.from(S.products.values()).sort(function(x, y){ return (x.name || '').localeCompare(y.name || '', 'he'); }).slice(0, 12).forEach(function(p){
        chips.append(h('button', { type: 'button', class: 'btn sm ghost', text: p.name, on: { click: function(){ parts.value = (parts.value.trim() ? parts.value.trim() + '\n' : '') + p.name; sched('parts', saveParts); } } }));
      });
      holder.append(card('ציוד וחלקים', [parts, chips]));
      /* תשלום וגבייה */
      var payId = 'qf-pay-' + dd, debtId = 'qfd-' + c.id + '-' + dd, pay0 = (c.payments || []).filter(function(x){ return x.id === payId; })[0], debt0 = S.debts.get(debtId);
      var stS = h('select', { 'aria-label': 'מצב תשלום' }, h('option', { value: '', text: 'ללא' }), h('option', { value: 'paid', text: 'שולם' }), h('option', { value: 'debt', text: 'נשאר חוב' }));
      var amt = h('input', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: 'סכום בש״ח', 'aria-label': 'סכום' });
      if (pay0) { stS.value = 'paid'; amt.value = pay0.amount; } else if (debt0 && Number(debt0.amount) > 0) { stS.value = 'debt'; amt.value = debt0.amount; }
      function savePay(cc){
        var a = Number(amt.value) || 0, v = stS.value, pays = (cc.payments || []).filter(function(x){ return x.id !== payId; });
        if (v === 'paid' && a > 0) pays.push({ id: payId, amount: a, stage: '', at: new Date().toISOString(), note: 'מילוי מהיר' });
        save('clients', Object.assign({}, cc, { payments: pays }));
        var ex = S.debts.get(debtId);
        if (v === 'debt' && a > 0) save('debts', Object.assign({ id: debtId, name: cc.name, phone: cc.phone || '', clientId: cc.id, due: '', note: 'מילוי מהיר', payments: [], createdAt: Date.now() }, ex || {}, { amount: a }));
        else if (ex) save('debts', Object.assign({}, ex, { amount: 0 }));
      }
      stS.addEventListener('change', function(){ sched('pay', savePay); }); amt.addEventListener('input', function(){ sched('pay', savePay); });
      /* רישום מקדמה או תשלום חלקי: אחוז מסכום העסקה או סכום ישיר */
      (function(){
        var base = h('input', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: 'סכום העסקה', 'aria-label': 'סכום העסקה' }); base.value = c.dealTotal != null && c.dealTotal !== '' ? c.dealTotal : '';
        var stg = h('select', { 'aria-label': 'שלב' }); ['מקדמה', 'אחרי התקנה', 'בסיום', 'אחר'].forEach(function(x){ stg.append(h('option', { value: x, text: x })); });
        var pct = h('input', { type: 'number', min: '0', max: '100', step: 'any', inputmode: 'decimal', placeholder: 'אחוז', 'aria-label': 'אחוז מהעסקה' });
        var am = h('input', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: 'סכום שנגבה', 'aria-label': 'סכום שנגבה' });
        var nt = h('input', { type: 'text', maxlength: 100, placeholder: 'הערה (לא חובה)', 'aria-label': 'הערה' }), list = h('div'), sum = h('div', { class: 'fd-sub', role: 'status' });
        pct.addEventListener('input', function(){ var b = Number(base.value) || 0, p = Number(pct.value) || 0; if (b > 0 && p > 0) am.value = Math.round(b * p) / 100; });
        base.addEventListener('input', function(){ pct.dispatchEvent(new Event('input')); });
        am.addEventListener('input', function(){ var b = Number(base.value) || 0, a = Number(am.value) || 0; pct.value = b > 0 && a > 0 ? Math.round(a / b * 1000) / 10 : ''; });
        function paintList(){
          var cc = S.clients.get(cid2()) || c, pays = (cc.payments || []).slice().sort(function(x, y){ return String(y.at).localeCompare(String(x.at)); }), paid = pays.reduce(function(t, x){ return t + (Number(x.amount) || 0); }, 0), dt = Number(cc.dealTotal) || 0;
          list.textContent = '';
          pays.slice(0, 6).forEach(function(x){ list.append(h('div', { class: 'fd-sub', style: 'display:flex;gap:8px;align-items:center;justify-content:space-between' }, h('span', { text: new Date(x.at).toLocaleDateString('he-IL') + ' · ' + (x.stage || 'תשלום') + ' · ' + money(x.amount) + (x.note ? ' · ' + x.note : '') }), confirmBtn('בטל', function(){ var c2 = S.clients.get(cid2()) || cc; save('clients', Object.assign({}, c2, { payments: (c2.payments || []).filter(function(y){ return y.id !== x.id; }) })); paintList(); }, 'ghost'))); });
          sum.textContent = pays.length ? 'שולם עד כה ' + money(paid) + (dt > 0 ? ' · נשאר ' + money(Math.max(0, dt - paid)) + ' מתוך ' + money(dt) : '') : 'עדיין לא נרשמו תשלומים.';
        }
        var addB = fieldButton('רשום תשלום', function(){
          var a = Number(am.value) || 0; if (a <= 0) { toast('הקלד אחוז וסכום עסקה, או סכום שנגבה'); return; }
          flush(); var cc = S.clients.get(cid2()) || c, b = Number(base.value) || 0, p = Number(pct.value) || 0, note = nt.value.trim() || (p > 0 && b > 0 ? p + '% מתוך ' + money(b) : '');
          var upd = { payments: (cc.payments || []).concat([{ id: newId(), amount: a, stage: stg.value, at: new Date().toISOString(), note: note }]) };
          if ((cc.dealTotal == null || cc.dealTotal === '' || Number(cc.dealTotal) === 0) && b > 0) upd.dealTotal = b;
          save('clients', Object.assign({}, cc, upd));
          Array.from(S.tasks.values()).forEach(function(t){ if (!t.done && String(t.id).indexOf('ms-') === 0 && t.clientId === cc.id && String(t.title).indexOf('גבייה: ' + stg.value) === 0) save('tasks', Object.assign({}, t, { done: true, doneAt: Date.now() })); });
          toast('נרשם תשלום ' + money(a)); am.value = ''; pct.value = ''; nt.value = ''; paintList();
        }, 'fd-primary');
        holder.append(card('רישום מקדמה או תשלום חלקי', [h('div', { class: 'fd-grid' }, h('label', { text: 'שלב' }, stg), h('label', { text: 'סכום העסקה' }, base)), h('div', { class: 'fd-grid' }, h('label', { text: 'אחוז' }, pct), h('label', { text: 'סכום שנגבה' }, am)), nt, addB, sum, list, h('div', { class: 'idn', text: 'רישום בלבד. לא מופק שום מסמך. תשלום שנרשם סוגר משימת גבייה מתאימה.' })]));
        paintList();
      })();
      /* תוספות ושינויים מההצעה */
      (function(){
        var ds = h('input', { type: 'text', maxlength: 100, placeholder: 'מה נוסף או שונה (מינוס = הורדה או זיכוי)', 'aria-label': 'תיאור התוספת' });
        var qt = h('input', { type: 'number', step: 'any', inputmode: 'decimal', placeholder: 'כמות', 'aria-label': 'כמות' }); qt.value = '1';
        var pr = h('input', { type: 'number', step: 'any', inputmode: 'decimal', placeholder: 'מחיר ליחידה לפני מע״מ', 'aria-label': 'מחיר ליחידה' });
        var list = h('div'), sum = h('div', { class: 'fd-sub', role: 'status' });
        function paintX(){
          var cc = S.clients.get(cid2()) || c, ex = cc.extras || [], t = ex.reduce(function(a, x){ return a + x.qty * x.price * (1 + x.vat / 100); }, 0);
          list.textContent = '';
          ex.forEach(function(x){ list.append(h('div', { class: 'fd-sub', style: 'display:flex;gap:8px;align-items:center;justify-content:space-between' }, h('span', { text: new Date(x.at).toLocaleDateString('he-IL') + ' · ' + x.desc + ' · ' + x.qty + ' × ' + money(x.price) }), confirmBtn('הסר', function(){ window.extrasRemove(cid2(), x.id); paintX(); }, 'ghost'))); });
          sum.textContent = ex.length ? 'סה"כ תוספות ' + money(Math.round(t * 100) / 100) + ' כולל מע"מ. סכום העסקה בכרטיס: ' + money(Number(cc.dealTotal) || 0) : 'עדיין לא נרשמו תוספות.';
        }
        var addB = fieldButton('הוסף תוספת', function(){
          var q2 = Number(qt.value), p2 = Number(pr.value), t2 = ds.value.trim(); if (!t2 || !q2 || !p2) { toast('כתוב תיאור, כמות ומחיר'); return; }
          flush(); var cc = S.clients.get(cid2()) || c; var g = window.extrasAdd(cid2(), { desc: t2, qty: q2, price: p2, vat: window.extrasVat(cc) });
          toast('נוספה תוספת ' + money(g) + ' כולל מע"מ לעסקה'); ds.value = ''; pr.value = ''; qt.value = '1'; paintX();
        }, 'fd-primary');
        holder.append(card('תוספות ושינויים מההצעה', [ds, h('div', { class: 'fd-grid' }, h('label', { text: 'כמות' }, qt), h('label', { text: 'מחיר' }, pr)), addB, sum, list, fieldButton('הכנת טיוטת חשבונית', function(){ flush(); window.invProto(cid2()); }, 'ghost'), h('div', { class: 'idn', text: 'התוספת נכנסת לסכום העסקה ולרווחיות. לא מופק שום מסמך.' })]));
        paintX();
      })();
      var open = openDebtOf(c.id).filter(function(x){ return x.id !== debtId; }), olds = open.reduce(function(t, x){ return t + debtLeft(x); }, 0);
      holder.append(card('תשלום וגבייה', [h('div', { class: 'fd-grid' }, h('label', { text: 'מצב' }, stS), h('label', { text: 'סכום' }, amt)), olds > 0 ? h('div', { class: 'chip', style: 'background:#fee2e2;color:#7f1d1d', text: 'חוב קודם פתוח: ' + money(olds) }) : null, h('div', { class: 'idn', text: 'רישום בלבד. לא מופק שום מסמך.' })]));
      /* פרטי מערכת */
      var cams = h('input', { type: 'number', min: '0', inputmode: 'numeric', placeholder: 'כמות מצלמות', 'aria-label': 'כמות מצלמות' }); cams.value = c.cams || '';
      var rec = h('input', { type: 'text', placeholder: 'מקליט או מותג', 'aria-label': 'מקליט או מותג', maxlength: 120 }); rec.value = c.recorder || '';
      var br = h('select', { 'aria-label': 'מותג המערכת' }); [['', 'לא נבחר'], ['hikvision', 'Hikvision'], ['provision', 'Provision'], ['pima', 'פימה (Pima)'], ['visonic', 'ויזוניק (Visonic)']].forEach(function(o){ br.append(h('option', { value: o[0], text: o[1] })); }); br.value = c.brand || '';
      var sn = h('textarea', { rows: 2, placeholder: 'הערות על המערכת (בלי סיסמאות, אותן שומרים בכרטיס הלקוח)', 'aria-label': 'הערות מערכת' }); sn.value = c.sysNote || '';
      function saveSys(cc){ var n = Number(cams.value) || 0; save('clients', Object.assign({}, cc, { cams: n, recorder: rec.value.trim(), brand: br.value, sysNote: sn.value.trim(), hasCams: n > 0 ? true : cc.hasCams })); }
      [cams, rec, sn].forEach(function(e){ e.addEventListener('input', function(){ sched('sys', saveSys); }); }); br.addEventListener('change', function(){ sched('sys', saveSys); });
      var scanB = fieldButton('צלם תווית ציוד', function(){ labelScan(cid2(), function(){ flush(); build(); }); }, 'ghost');
      holder.append(card('פרטי מערכת', [h('div', { class: 'fd-grid' }, h('label', { text: 'מצלמות' }, cams), h('label', { text: 'מקליט' }, rec)), h('label', { text: 'מותג המערכת (קובע אילו מדריכים הלקוח יראה בפורטל)' }, br), sn, scanB, fieldButton('מפת רשת וכתובות IP', function(){ flush(); window.netMap(cid2()); }, 'ghost'), fieldButton('בדיקות קבלה קודמות', function(){ window.handoverHist(cid2()); }, 'ghost')]));
    }
    sel.addEventListener('change', function(){ flush(); cur = sel.value; build(); });
    build();
    b.append(h('div', { class: 'idc' }, h('div', { class: 'idh', text: 'לקוח' }), sel, fieldButton('תדריך AI לפני ביקור', function(){ if (!sel.value) { toast('בחר לקוח'); return; } visitBrief(sel.value); }, 'ghost')), st, holder, h('div', { class: 'fd-actions' }, fieldButton('סיום', function(){ d.close(); }, 'fd-primary')));
    window.addEventListener('pagehide', flush);
  }
  var LBL = 'בתמונה תווית של ציוד אבטחה: מצלמה, מקליט NVR או DVR, או מרכזיית אזעקה. החזר JSON בלבד בצורה {"type":"סוג הציוד","model":"יצרן ודגם","serial":"מספר סידורי","mac":"כתובת MAC"}. אל תנחש: ערך לא קריא השאר ריק. התעלם מסיסמאות וקודים.';
  function labelScan(cid, done){
    if (typeof irPick !== 'function' || typeof irAsk !== 'function') { toast('זיהוי מתמונה לא זמין כרגע'); return; }
    irPick(function(file){
      toast('קורא את התווית…');
      irAsk(LBL, file).then(function(r){
        r = r || {}; var v = { type: String(r.type || '').slice(0, 40), model: String(r.model || '').slice(0, 60), serial: String(r.serial || '').slice(0, 40), mac: String(r.mac || '').toUpperCase().replace(/[^0-9A-F:\-]/g, '').slice(0, 17) };
        if (!v.model && !v.serial && !v.mac) { toast('לא נמצאה תווית קריאה בתמונה'); return; }
        var d = fieldDialog('נקרא מהתווית', true); if (!d) return; var inps = {};
        function line(lab, k, ltr){ var i = h('input', { type: 'text', value: v[k], dir: ltr ? 'ltr' : 'rtl', 'aria-label': lab, placeholder: lab }); i.addEventListener('input', function(){ v[k] = i.value; }); inps[k] = i; return h('label', { text: lab }, i); }
        d.box.append(h('div', { class: 'idn', text: 'בדוק ותקן. ההוספה נשמרת בכרטיס הלקוח.' }), line('סוג ציוד', 'type'), line('יצרן ודגם', 'model', true), line('מספר סידורי', 'serial', true), line('כתובת MAC', 'mac', true),
          h('div', { class: 'fd-actions' }, fieldButton('הוסף לכרטיס', function(){
            var c = S.clients.get(cid); if (!c) return; var parts = [v.model.trim(), v.serial.trim() && 'S/N ' + v.serial.trim(), v.mac.trim() && 'MAC ' + v.mac.trim()].filter(Boolean).join(' · ');
            var line1 = (v.type.trim() || 'ציוד') + ': ' + parts, isRec = /מקליט|NVR|DVR/i.test(v.type + ' ' + v.model), upd = { sysNote: ((c.sysNote || '') + (c.sysNote ? '\n' : '') + line1).slice(0, 2000) };
            if (isRec && !c.recorder && v.model.trim()) upd.recorder = v.model.trim(); if (isRec && !c.serial && v.serial.trim()) upd.serial = v.serial.trim();
            save('clients', Object.assign({}, c, upd)); d.close(); toast('נוסף לכרטיס הלקוח'); if (done) done();
          }, 'fd-primary'), fieldButton('ביטול', d.close, 'ghost')));
      }, function(){ toast('הקריאה מהתמונה נכשלה'); });
    });
  }
  /* תדריך AI לפני ביקור: מרכז היסטוריה, תקלות פתוחות, הערות וחובות לטקסט קצר */
  function briefData(c){
    var day = toDay(new Date()), tasks = Array.from(S.tasks.values()).filter(function(t){ return t.clientId === c.id; }).sort(function(a, b){ return (b.due || '') < (a.due || '') ? -1 : 1; });
    var open = tasks.filter(function(t){ return !t.done; }).slice(0, 8).map(function(t){ return { מה: String(t.title || '').slice(0, 120), מועד: t.due ? String(t.due).slice(0, 16) : 'ללא', סטטוס: t.status || '' }; });
    var done = tasks.filter(function(t){ return t.done; }).slice(0, 5).map(function(t){ return { מה: String(t.title || '').slice(0, 120), הושלם: t.doneAt ? toDay(new Date(t.doneAt)) : '' }; });
    var work = (c.work || []).slice().sort(function(a, b){ return (b.at || '') < (a.at || '') ? -1 : 1; }).slice(0, 6).map(function(w){ return { תאריך: String(w.at || '').slice(0, 10), טקסט: String(w.text || '').slice(0, 400) }; });
    var debts = openDebtOf(c.id).map(function(d){ return { נשאר: debtLeft(d), מועד: d.due || '', הערה: String(d.note || '').slice(0, 80) }; });
    var reqs = []; try { if (typeof SR !== 'undefined' && c.cpToken) SR.list.forEach(function(r){ if (r.token === c.cpToken && r.status !== 'withdrawn' && r.status !== 'done') reqs.push({ בקשה: String(r.desc || '').slice(0, 200), סטטוס: r.status || '' }); }); } catch (e) {}
    var pays = (c.payments || []).slice(-3).map(function(p){ return { סכום: Number(p.amount) || 0, תאריך: String(p.at || '').slice(0, 10) }; });
    return { היום: day, לקוח: c.name || '', כתובת: c.address || '', מערכת: { מצלמות: c.cams || '', מקליט: c.recorder || '', הערות: String(c.sysNote || '').slice(0, 600) }, משימות_פתוחות: open, משימות_אחרונות_שהושלמו: done, הערות_ביקורים_קודמים: work, קריאות_שירות_פתוחות: reqs, חובות_פתוחים: debts, תשלומים_אחרונים: pays };
  }
  function visitBrief(cid){
    var c = S.clients.get(cid); if (!c) { toast('בחר לקוח'); return; }
    var d = fieldDialog('תדריך לפני ביקור', true); if (!d) return; if (window.ideaCss) window.ideaCss();
    var out = h('pre', { class: 'idpre', text: 'מכין תדריך…' }), data = briefData(c);
    d.box.append(h('div', { class: 'idh', text: c.name || '' }), out, h('div', { class: 'fd-actions' }, fieldButton('העתק', function(){ try { navigator.clipboard.writeText(out.textContent); toast('הועתק'); } catch (e) {} }, 'ghost'), fieldButton('סגור', d.close, 'fd-primary')));
    var pr = 'אתה עוזר לטכנאי אבטחה ואינסטלציה חלשה. הנה נתוני לקוח בפורמט JSON. כתוב תדריך קצר בעברית לפני ביקור, עד 8 שורות קצרות, בלי כותרות ארוכות, בסדר הזה: מצב כללי, תקלות או בקשות פתוחות, מה כדאי לבדוק, ציוד שכדאי לקחת, חוב פתוח אם יש, הערות חשובות מביקורים קודמים. השתמש רק במה שכתוב בנתונים. אם אין מידע על נושא, דלג עליו. אל תמציא. הנתונים: ' + JSON.stringify(data);
    window.claude.use('sample').then(function(sm){ return sm(pr, { modelTier: 'default', cache: false }); }).then(function(r){
      var t = String((r && r.text) || '').trim(); out.textContent = t || 'לא התקבל תדריך.';
    }, function(){ out.textContent = 'התדריך האוטומטי לא זמין כרגע.\n\nמה שכן יש בנתונים:\n' + (data.משימות_פתוחות.map(function(x){ return '• ' + x.מה; }).join('\n') || 'אין משימות פתוחות') + (data.חובות_פתוחים.length ? '\nחוב פתוח: ' + money(data.חובות_פתוחים.reduce(function(t, x){ return t + x.נשאר; }, 0)) : ''); });
  }
  window.visitBrief = visitBrief;
  window.quickFill = quickFill;
  /* חלון קופץ כשפותחים הצעה ללקוח עם חוב */
  window.ideaDebtAsk = function(cid){
    var c = S.clients.get(cid); if (!c || document.getElementById('qfDebt')) return;
    var ds = openDebtOf(cid); if (!ds.length) return;
    var sum = ds.reduce(function(t, x){ return t + debtLeft(x); }, 0), due = ds.map(function(x){ return x.due; }).filter(Boolean).sort()[0];
    var d = fieldDialog('שים לב: ללקוח יש חוב פתוח'); if (!d) return; d.box.id = 'qfDebt';
    d.box.append(h('div', { class: 'idh', text: c.name }), h('div', { class: 'idc' }, h('span', { text: 'חוב פתוח: ' + money(sum) }), due ? h('span', { class: 'chip', text: 'מועד הוותיק ביותר: ' + fmtDay(due) }) : null),
      h('div', { class: 'fd-actions' }, fieldButton('המשך להצעה', function(){ d.close(); }, 'fd-primary'), fieldButton('פתח גבייה', function(){ d.close(); setView('debts', false, function(){ DB.q = c.name || ''; var q = $('#dbQ'); if (q) q.value = DB.q; renderDebts(); window.scrollTo(0, 0); }); }, 'ghost')));
  };
  document.addEventListener('change', function(e){ var t = e.target; if (t && t.id === 'qClient' && t.value) window.ideaDebtAsk(t.value); }, true);
})();
