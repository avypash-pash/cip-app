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
    var d = fieldDialog('מילוי מהיר'); if (!d) return; var b = d.box, timers = [], dirty = {}, cur = cid || '';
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
      var open = openDebtOf(c.id).filter(function(x){ return x.id !== debtId; }), olds = open.reduce(function(t, x){ return t + debtLeft(x); }, 0);
      holder.append(card('תשלום וגבייה', [h('div', { class: 'fd-grid' }, h('label', { text: 'מצב' }, stS), h('label', { text: 'סכום' }, amt)), olds > 0 ? h('div', { class: 'chip', style: 'background:#fee2e2;color:#7f1d1d', text: 'חוב קודם פתוח: ' + money(olds) }) : null, h('div', { class: 'idn', text: 'רישום בלבד. לא מופק שום מסמך.' })]));
      /* פרטי מערכת */
      var cams = h('input', { type: 'number', min: '0', inputmode: 'numeric', placeholder: 'כמות מצלמות', 'aria-label': 'כמות מצלמות' }); cams.value = c.cams || '';
      var rec = h('input', { type: 'text', placeholder: 'מקליט או מותג', 'aria-label': 'מקליט או מותג', maxlength: 120 }); rec.value = c.recorder || '';
      var sn = h('textarea', { rows: 2, placeholder: 'הערות על המערכת (בלי סיסמאות, אותן שומרים בכרטיס הלקוח)', 'aria-label': 'הערות מערכת' }); sn.value = c.sysNote || '';
      function saveSys(cc){ var n = Number(cams.value) || 0; save('clients', Object.assign({}, cc, { cams: n, recorder: rec.value.trim(), sysNote: sn.value.trim(), hasCams: n > 0 ? true : cc.hasCams })); }
      [cams, rec, sn].forEach(function(e){ e.addEventListener('input', function(){ sched('sys', saveSys); }); });
      var scanB = fieldButton('צלם תווית ציוד', function(){ labelScan(cid2(), function(){ flush(); build(); }); }, 'ghost');
      holder.append(card('פרטי מערכת', [h('div', { class: 'fd-grid' }, h('label', { text: 'מצלמות' }, cams), h('label', { text: 'מקליט' }, rec)), sn, scanB]));
    }
    sel.addEventListener('change', function(){ flush(); cur = sel.value; build(); });
    build();
    b.append(h('div', { class: 'idc' }, h('div', { class: 'idh', text: 'לקוח' }), sel), st, holder, h('div', { class: 'fd-actions' }, fieldButton('סיום', function(){ d.close(); }, 'fd-primary')));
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
        var d = fieldDialog('נקרא מהתווית'); if (!d) return; var inps = {};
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
