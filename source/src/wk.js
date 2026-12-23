  /* ---------- עובדים: כניסה/יציאה, תעריף שעתי, חישוב תשלום ---------- */
  var WK = { edit: null, wedit: null, res: null };
  (function(){
    var st = document.createElement('style');
    st.textContent = [
      '#v-wk{font-family:"Heebo","Assistant","Segoe UI",Arial,sans-serif}',
      '#v-wk .wkp{background:var(--surface,#fff);border:1px solid var(--line,#d9e2ea);border-radius:16px;padding:16px 18px;margin-bottom:14px}',
      '#v-wk h3{margin:0 0 12px;font-size:1.15rem}',
      '#v-wk .wkc{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;padding:16px 0;border-bottom:1px solid var(--line,#e3e9ee)}',
      '#v-wk .wkc:last-child{border-bottom:0}',
      '#v-wk .wkn{font-weight:700;font-size:1.05rem;min-width:0;overflow-wrap:anywhere}',
      '#v-wk .wkm{color:var(--muted,#5b6b7c);font-size:.88rem}',
      '#v-wk .wkc .btn.in,#v-wk .wkc .btn.out{min-height:56px;font-size:1.15rem;border-radius:14px;justify-content:center;font-size:1.05rem;width:100%}',
      '#v-wk .wkc .btn.in{background:#2e8b57;color:#fff;border-color:#2e8b57}',
      '#v-wk .wkc .btn.out{background:#c0392b;color:#fff;border-color:#c0392b}',
      '#v-wk .wkg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px}',
      '#v-wk .wkg label{display:block;font-weight:700;font-size:.9rem;margin-bottom:2px}',
      '#v-wk .wkg input,#v-wk .wkg select{box-sizing:border-box;width:100%;min-height:46px;border:0;border-bottom:1.5px solid #b9c6d2;border-radius:0;background:transparent;padding:8px 2px;font:inherit;color:inherit}',
      '#v-wk input.ltr{direction:ltr;text-align:right}',
      '#v-wk .wkb{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}',
      '#v-wk .wkb .btn{min-height:48px;border-radius:14px;justify-content:center}',
      '#v-wk .wkr{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line,#e3e9ee)}',
      '#v-wk .wkr:last-child{border-bottom:0}',
      '#v-wk .wkt{font-weight:700;font-size:1.1rem;padding-top:12px;display:flex;justify-content:space-between}',
      '#v-wk .wks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:14px}',
      '#v-wk .wkw{color:#a63d2a;margin:8px 0}',
      '#v-wk .sbtn{min-height:40px;border-radius:12px;padding:0 14px}'
    ].join('');
    document.head.appendChild(st);
  })();
  (function(){ var st = document.createElement('style'); st.textContent = [
    '.wkdlg{position:fixed;inset:0;z-index:90;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(16px,env(safe-area-inset-top,0px)) 14px 24px}',
    '.wkdlg .box{background:#fff;color:#12263f;width:min(620px,100%);border-radius:22px;padding:22px;margin-top:5vh;font-family:"Heebo","Assistant","Segoe UI",Arial,sans-serif}',
    '.wkdlg h3{margin:0 0 8px;font-size:1.3rem}.wkdlg label{display:block;font-weight:700;margin:12px 0 2px}',
    '.wkdlg input,.wkdlg select,.wkdlg textarea{box-sizing:border-box;width:100%;border:0;border-bottom:1.5px solid #b9c6d2;border-radius:0;background:transparent;padding:10px 2px;font:inherit;color:#12263f;min-height:46px}',
    '.wkdlg textarea{border:1.5px solid #dfe6ec;border-radius:12px;padding:10px;line-height:1.5;resize:none}.wkdlg .ltr{direction:ltr;text-align:right}',
    '.wkdlg .wkb{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}.wkdlg .wkb .btn{min-height:50px;border-radius:14px;justify-content:center}',
    '.wkdlg .wkg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px}'].join(''); document.head.appendChild(st); })();
  function wkPad(n){ return (n < 10 ? '0' : '') + n; }
  function wkNow(){ var d = new Date(); return wkPad(d.getHours()) + ':' + wkPad(d.getMinutes()); }
  function wkMin(s){ var m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function wkMins(s){
    var a = wkMin(s.in); if (a == null) return 0;
    if (s.out) { var b = wkMin(s.out); if (b == null) return 0; var d = b - a; return d < 0 ? d + 1440 : d; }
    var st = new Date(s.date + 'T' + wkPad(Math.floor(a / 60)) + ':' + wkPad(a % 60) + ':00').getTime();
    return isFinite(st) ? Math.max(0, Math.round((Date.now() - st) / 60000)) : 0;
  }
  function wkRate(s){ var w = S.workers.get(s.wid); var r = s.rate != null && s.rate !== '' ? Number(s.rate) : (w ? Number(w.rate) : 0); return r || 0; }
  function wkPay(s){ if (s.fixed != null && s.fixed !== '' && s.out) return Math.round(Number(s.fixed) * 100) / 100; return Math.round(wkMins(s) / 60 * wkRate(s) * 100) / 100; }
  function wkRng(s){ return '\u2066' + s.in + ' – ' + (s.out || 'עכשיו') + '\u2069'; }
  function wkHM(m){ return Math.floor(m / 60) + ':' + wkPad(m % 60); }
  function wkName(id){ var w = S.workers.get(id); return w ? w.name : 'עובד שנמחק'; }
  function wkAdjIn(wid, from, to){ var t = 0; S.workers.forEach(function(w){ if (wid && w.id !== wid) return; (w.adj || []).forEach(function(a){ var d = a.date || ''; if ((!from || d >= from) && (!to || d <= to)) t += Number(a.amount) || 0; }); }); return Math.round(t * 100) / 100; }
  function wkCostMonth(ym){
    var t = 0; S.shifts.forEach(function(s){ if ((s.date || '').slice(0, 7) === ym) t += wkPay(s); });
    return Math.round((t + wkAdjIn('', ym + '-01', ym + '-31')) * 100) / 100;
  }
  function wkOpenShift(wid){ var r = null; S.shifts.forEach(function(s){ if (s.wid === wid && !s.out) r = s; }); return r; }
  function wkToggle(w){
    var cur = wkOpenShift(w.id), t = wkNow();
    if (cur) { save('shifts', Object.assign({}, cur, { out: t, paid: toDay(new Date()) })); toast(w.name + ' יצא ב־' + t + ' · סומן כשולם'); }
    else { save('shifts', { id: newId(), wid: w.id, date: toDay(new Date()), in: t, out: '', rate: w.rate, createdAt: Date.now() }); toast(w.name + ' נכנס ב־' + t); }
  }
  function wkHome(){
    var box = $('#hmWk'); if (!box) return;
    var ws = Array.from(S.workers.values()).sort(function(a, b){ return (a.name || '').localeCompare(b.name || '', 'he'); });
    box.hidden = !ws.length; if (!ws.length) return;
    var today = toDay(new Date()), tp = 0, inN = 0;
    S.shifts.forEach(function(s){ if (s.date === today) tp += wkPay(s); });
    ws.forEach(function(w){ if (wkOpenShift(w.id)) inN++; });
    box.textContent = '';
    box.append(h('div', { style: 'display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:10px' },
      h('h3', { style: 'margin:0', text: 'עובדים · כניסה ויציאה' }),
      h('span', { class: 'wkm', text: inN + ' במשמרת · עלות היום ' + money2(Math.round(tp * 100) / 100) })));
    var g = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px' });
    ws.forEach(function(w){
      var op = wkOpenShift(w.id), mins = 0;
      S.shifts.forEach(function(s){ if (s.wid === w.id && s.date === today) mins += wkMins(s); });
      g.append(h('div', { style: 'border:1.5px solid ' + (op ? '#2e8b57' : 'var(--line,#d9e2ea)') + ';border-radius:16px;padding:12px 14px;display:grid;gap:8px;background:' + (op ? 'rgba(46,139,87,.08)' : 'transparent') },
        h('div', { style: 'display:flex;align-items:center;gap:8px;min-width:0' },
          h('span', { style: 'flex:none;width:10px;height:10px;border-radius:50%;background:' + (op ? '#2e8b57' : '#b9c6d2') }),
          h('b', { style: 'overflow-wrap:anywhere', text: w.name })),
        h('div', { class: 'wkm', text: op ? 'במשמרת מ־\u2066' + op.in + '\u2069 · ' + wkHM(wkMins(op)) : (mins ? 'היום ' + wkHM(mins) + ' שעות' : 'לא במשמרת') }),
        h('button', { class: 'btn', type: 'button', style: 'min-height:52px;border-radius:14px;justify-content:center;font-size:1.1rem;color:#fff;border-color:transparent;background:' + (op ? '#c0392b' : '#2e8b57'), text: op ? 'יציאה' : 'כניסה', on: { click: function(){ wkToggle(w); } } })));
    });
    box.append(g, h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn sm ghost', type: 'button', text: 'שעות, תעריפים וסוף יום', on: { click: function(){ setView('wk'); } } })));
  }
  function wkInit(){
    var v = $('#v-wk'); if (!v || v.dataset.init) return; v.dataset.init = '1';
    var inp = function(id, type, extra){ return h('input', Object.assign({ id: id, type: type }, extra || {})); };
    v.append(
      h('div', { class: 'wks', id: 'wkTiles' }),
      h('div', { class: 'wkp' }, h('h3', { id: 'wkWH', text: 'עובד חדש' }),
        h('div', { class: 'wkg' },
          h('div', {}, h('label', { text: 'שם העובד', for: 'wkWN' }), inp('wkWN', 'text')),
          h('div', {}, h('label', { text: 'תעריף שעתי (₪)', for: 'wkWR' }), inp('wkWR', 'number', { class: 'ltr', inputmode: 'decimal', step: 'any', min: '0' })),
          h('div', { style: 'grid-column:1/-1' }, h('label', { text: 'טלפון לשליחת סיכום שעות (לא חובה)', for: 'wkWP' }), inp('wkWP', 'tel', { class: 'ltr', inputmode: 'tel', placeholder: '050-0000000' }))),
        h('div', { class: 'wkb' }, h('button', { class: 'btn primary', id: 'wkWSave', type: 'button', text: 'שמור עובד' }), h('button', { class: 'btn', id: 'wkWCancel', type: 'button', text: 'נקה' }))),
      h('div', { class: 'wkp' }, h('h3', { text: 'כרטיסי עובדים · כניסה ויציאה' }), h('div', { id: 'wkCards' })),
      h('div', { class: 'wkp' }, h('h3', { text: 'סוף יום · כמה לשלם' }),
        h('div', { class: 'wkg' }, h('div', {}, h('label', { text: 'תאריך', for: 'wkDate' }), inp('wkDate', 'date')), h('div', { style: 'display:flex;align-items:end' }, h('button', { class: 'btn primary', id: 'wkCalc', type: 'button', style: 'width:100%;min-height:48px;border-radius:14px;justify-content:center', text: 'חשב מה לשלם' }))),
        h('div', { id: 'wkRes' })),
      h('div', { class: 'wkp' }, h('h3', { id: 'wkSH', text: 'הוספת משמרת ידנית' }),
        h('div', { class: 'wkg' },
          h('div', {}, h('label', { text: 'עובד', for: 'wkSW' }), h('select', { id: 'wkSW' })),
          h('div', {}, h('label', { text: 'תאריך', for: 'wkSD' }), inp('wkSD', 'date')),
          h('div', {}, h('label', { text: 'כניסה', for: 'wkSI' }), inp('wkSI', 'time', { class: 'ltr' })),
          h('div', {}, h('label', { text: 'יציאה', for: 'wkSO' }), inp('wkSO', 'time', { class: 'ltr' })),
          h('div', { style: 'grid-column:1/-1' }, h('label', { text: 'תעריף שעתי למשמרת (ריק = תעריף העובד)', for: 'wkSR' }), inp('wkSR', 'number', { class: 'ltr', inputmode: 'decimal', step: 'any', min: '0' }))),
        h('div', { class: 'wkb' }, h('button', { class: 'btn primary', id: 'wkSSave', type: 'button', text: 'שמור משמרת' }), h('button', { class: 'btn', id: 'wkSCancel', type: 'button', text: 'נקה' }))),
      h('div', { class: 'wkp' }, h('h3', { text: 'משמרות החודש' }), h('div', { id: 'wkList' })));
    $('#wkDate').value = toDay(new Date()); $('#wkSD').value = toDay(new Date());
    $('#wkCalc').addEventListener('click', function(){ WK.res = $('#wkDate').value || toDay(new Date()); wkRenderRes(); });
    $('#wkDate').addEventListener('change', function(){ if (WK.res) { WK.res = $('#wkDate').value; wkRenderRes(); } });
    $('#wkWCancel').addEventListener('click', wkWReset);
    $('#wkSCancel').addEventListener('click', wkSReset);
    $('#wkWSave').addEventListener('click', function(){
      var nm = $('#wkWN').value.trim(), rt = Number($('#wkWR').value);
      if (!nm) { toast('חסר שם עובד'); return; }
      if (!(rt >= 0) || $('#wkWR').value === '') { toast('חסר תעריף שעתי'); return; }
      var old = WK.wedit ? S.workers.get(WK.wedit) : null;
      save('workers', Object.assign({}, old || { id: newId(), createdAt: Date.now() }, { name: nm, rate: rt, phone: ($('#wkWP').value || '').trim() }));
      toast(old ? 'העובד עודכן' : 'העובד נוסף'); wkWReset();
    });
    $('#wkSSave').addEventListener('click', function(){
      var wid = $('#wkSW').value, d = $('#wkSD').value, i = $('#wkSI').value, o = $('#wkSO').value, r = $('#wkSR').value;
      if (!wid || !S.workers.has(wid)) { toast('בחר עובד'); return; }
      if (!d || wkMin(i) == null) { toast('חסר תאריך או שעת כניסה'); return; }
      if (o && wkMin(o) == null) { toast('שעת יציאה לא תקינה'); return; }
      var old = WK.edit ? S.shifts.get(WK.edit) : null;
      var rate = r === '' ? S.workers.get(wid).rate : Number(r);
      save('shifts', Object.assign({}, old || { id: newId(), createdAt: Date.now() }, { wid: wid, date: d, in: i, out: o || '', rate: rate }));
      toast(old ? 'המשמרת עודכנה' : 'המשמרת נוספה'); wkSReset();
    });
    setInterval(function(){ if (!v.hidden) { try { wkRender(); } catch (e) {} } else { try { wkHome(); } catch (e) {} } }, 30000);
  }
  function wkWReset(){ WK.wedit = null; $('#wkWN').value = ''; $('#wkWR').value = ''; $('#wkWP').value = ''; $('#wkWH').textContent = 'עובד חדש'; }
  function wkSReset(){ WK.edit = null; $('#wkSI').value = ''; $('#wkSO').value = ''; $('#wkSR').value = ''; $('#wkSD').value = toDay(new Date()); $('#wkSH').textContent = 'הוספת משמרת ידנית'; }
  function wkRenderRes(){
    var box = $('#wkRes'); if (!box) return; box.textContent = '';
    if (!WK.res) return;
    var d = WK.res, list = Array.from(S.shifts.values()).filter(function(s){ return s.date === d; });
    if (!list.length) { box.append(h('div', { class: 'wkm', style: 'padding:12px 0', text: 'אין משמרות בתאריך ' + fmtDay(d) + '.' })); return; }
    var by = {}; list.forEach(function(s){ (by[s.wid] = by[s.wid] || []).push(s); });
    var total = 0, opens = [];
    Object.keys(by).forEach(function(wid){
      var rows = by[wid].sort(function(a, b){ return (a.in || '').localeCompare(b.in || ''); }), mins = 0, pay = 0, unpaid = [];
      rows.forEach(function(s){ mins += wkMins(s); pay += wkPay(s); if (!s.out) opens.push(wkName(wid)); if (!s.paid) unpaid.push(s); });
      pay = Math.round(pay * 100) / 100; total += pay;
      var due = Math.round(unpaid.reduce(function(t, s){ return t + wkPay(s); }, 0) * 100) / 100;
      box.append(h('div', { class: 'wkr' },
        h('div', {}, h('div', { class: 'wkn', text: wkName(wid) }), h('div', { class: 'wkm', text: rows.map(wkRng).join(' · ') + ' · ' + wkHM(mins) + ' שעות · ' + money2(wkRate(rows[0])) + ' לשעה' })),
        h('b', { text: money2(pay) }),
        h('span', { style: 'display:flex;gap:6px' }, h('button', { class: 'btn sbtn', type: 'button', text: 'סיכום', on: { click: function(){ wkSumOpen(wid, { kind: 'day', a: d }); } } }), due > 0 ? h('button', { class: 'btn sbtn', type: 'button', text: 'שולם', on: { click: function(){ unpaid.forEach(function(s){ if (s.out) save('shifts', Object.assign({}, s, { paid: toDay(new Date()) })); }); toast('סומן כשולם'); } } }) : h('span', { class: 'wkm', text: 'שולם' }))));
    });
    if (opens.length) box.append(h('div', { class: 'wkw', text: 'עדיין במשמרת: ' + opens.join(', ') + '. הסכום מחושב עד עכשיו, לחץ "יציאה" לסגירה.' }));
    box.append(h('div', { class: 'wkt' }, h('span', { text: 'סה״כ לתשלום' }), h('span', { text: money2(total) })));
  }
  function wkRender(){
    var v = $('#v-wk'); if (!v) return; wkInit();
    var ws = Array.from(S.workers.values()).sort(function(a, b){ return (a.name || '').localeCompare(b.name || '', 'he'); });
    var ym = toDay(new Date()).slice(0, 7), unpaid = 0;
    S.shifts.forEach(function(s){ if (!s.paid) unpaid += wkPay(s); });
    var tl = $('#wkTiles'); tl.textContent = '';
    tl.append(h('div', { class: 'sum' }, h('div', { class: 'k', text: 'עלות עובדים החודש' }), h('div', { class: 'v', text: money2(wkCostMonth(ym)) })),
      h('div', { class: 'sum left' }, h('div', { class: 'k', text: 'עוד לא שולם' }), h('div', { class: 'v', text: money2(unpaid) })));
    var cards = $('#wkCards');
    var ae = document.activeElement, typing = !!(ae && ae.tagName === 'INPUT' && cards.contains(ae));
    if (!typing) {
      cards.textContent = '';
      if (!ws.length) cards.append(h('div', { class: 'wkm', text: 'עוד אין עובדים. הוסף עובד חדש למעלה.' }));
      var today = toDay(new Date());
      ws.forEach(function(w){
        var op = wkOpenShift(w.id), due = 0; S.shifts.forEach(function(s){ if (s.wid === w.id && !s.paid) due += wkPay(s); });
        var td = Array.from(S.shifts.values()).filter(function(s){ return s.wid === w.id && s.date === today; }).sort(function(a, b){ return (a.in || '').localeCompare(b.in || ''); });
        var tm = td.reduce(function(t, s){ return t + wkMins(s); }, 0), tp = Math.round(td.reduce(function(t, s){ return t + wkPay(s); }, 0) * 100) / 100;
        var nmI = h('input', { type: 'text', value: w.name, 'aria-label': 'שם העובד' }), rtI = h('input', { type: 'number', class: 'ltr', inputmode: 'decimal', step: 'any', min: '0', value: String(w.rate), 'aria-label': 'תעריף שעתי' });
        var phI = h('input', { type: 'tel', class: 'ltr', inputmode: 'tel', value: w.phone || '', placeholder: '050-0000000', 'aria-label': 'טלפון העובד' });
        var upd = function(){
          var n = nmI.value.trim(), r = Number(rtI.value);
          if (!n || rtI.value === '' || !(r >= 0)) { toast('שם או תעריף לא תקינים'); return; }
          if (n !== w.name || r !== Number(w.rate) || phI.value.trim() !== (w.phone || '')) { save('workers', Object.assign({}, S.workers.get(w.id) || w, { name: n, rate: r, phone: phI.value.trim() })); toast('נשמר'); }
        };
        phI.addEventListener('change', upd); nmI.addEventListener('change', upd); rtI.addEventListener('change', upd);
        cards.append(h('div', { class: 'wkc' },
          h('div', { class: 'wkg' }, h('div', {}, h('label', { text: 'שם העובד' }), nmI), h('div', {}, h('label', { text: 'תעריף שעתי שסוכם (₪)' }), rtI), h('div', { style: 'grid-column:1/-1' }, h('label', { text: 'טלפון (לשליחת סיכום שעות)' }), phI)),
          h('button', { class: 'btn ' + (op ? 'out' : 'in'), type: 'button', text: op ? 'יציאה' : 'כניסה', on: { click: function(){ wkToggle(w); } } }),
          h('div', { class: 'wkm' }, td.length ? 'היום: ' + td.map(wkRng).join(' · ') + ' · סה״כ ' + wkHM(tm) + ' שעות · ' + money2(tp) : 'היום עוד לא נרשמו שעות'),
          h('div', { class: 'wkm' }, (op ? 'במשמרת מ־\u2066' + op.in + '\u2069 · ' : '') + (due > 0 ? 'לא שולם סה״כ ' + money2(due) : 'הכל שולם') + (wkAdjIn(w.id) ? ' · התאמות ' + (wkAdjIn(w.id) > 0 ? '+' : '−') + money2(Math.abs(wkAdjIn(w.id))) : '')),
          h('div', { class: 'wkb', style: 'margin-top:0' }, h('button', { class: 'btn', type: 'button', text: 'שלח סיכום שעות', on: { click: function(){ wkSumOpen(w.id); } } }), h('button', { class: 'btn', type: 'button', text: 'עדכון סכום', on: { click: function(){ wkAdjOpen(w.id); } } }), h('span', { style: 'grid-column:1/-1;display:grid' }, confirmBtn('מחק עובד', function(){ remove('workers', w.id); })))));
      });
    }
    var sel = $('#wkSW'), cv = sel.value; sel.textContent = '';
    ws.forEach(function(w){ sel.append(h('option', { value: w.id, text: w.name })); });
    if (cv && S.workers.has(cv)) sel.value = cv;
    var list = $('#wkList'); list.textContent = '';
    var ms = Array.from(S.shifts.values()).filter(function(s){ return (s.date || '').slice(0, 7) === ym; }).sort(function(a, b){ return ((b.date || '') + (b.in || '')).localeCompare((a.date || '') + (a.in || '')); });
    if (!ms.length) list.append(h('div', { class: 'wkm', text: 'אין משמרות החודש.' }));
    ms.forEach(function(s){
      list.append(h('div', { class: 'wkr' },
        h('div', {}, h('div', { class: 'wkn', text: wkName(s.wid) + ' · ' + fmtDay(s.date) }), h('div', { class: 'wkm', text: wkRng(s) + ' · ' + wkHM(wkMins(s)) + ' שעות · ' + money2(wkRate(s)) + ' לשעה' + (s.paid ? ' · שולם' : '') })),
        (function(){
          var fx = s.fixed != null && s.fixed !== '' && s.out, inp = h('input', { type: 'number', class: 'ltr', inputmode: 'decimal', step: 'any', min: '0', value: String(wkPay(s)), 'aria-label': 'סך הכל ליום (לעריכה)', style: 'width:92px;min-height:40px;text-align:center;font-weight:700;' + (fx ? 'border-color:#c9731c' : '') });
          if (!s.out) { inp.disabled = true; }
          function commit(){
            var cur = S.shifts.get(s.id) || s, v = inp.value.trim(); if (v === '' ) { inp.value = String(wkPay(cur)); return; }
            var n = Number(v); if (!isFinite(n) || n < 0) { toast('סכום לא תקין'); inp.value = String(wkPay(cur)); return; }
            if (Math.abs(n - wkPay(cur)) < 0.005) return;
            var calc = Math.round(wkMins(cur) / 60 * wkRate(cur) * 100) / 100;
            var ns = Object.assign({}, cur, { fixed: n }); if (Math.abs(n - calc) < 0.005) delete ns.fixed;
            save('shifts', ns); toast('הסכום עודכן ל־' + money2(n));
          }
          inp.addEventListener('change', commit);
          inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
          return inp;
        })(),
        h('span', { style: 'display:flex;gap:6px' },
          h('button', { class: 'btn sbtn', type: 'button', text: 'עריכה', on: { click: function(){ WK.edit = s.id; $('#wkSW').value = s.wid; $('#wkSD').value = s.date; $('#wkSI').value = s.in; $('#wkSO').value = s.out || ''; $('#wkSR').value = s.rate == null ? '' : s.rate; $('#wkSH').textContent = 'עריכת משמרת'; $('#wkSH').scrollIntoView({ block: 'center' }); } } }),
          confirmBtn('מחק', function(){ remove('shifts', s.id); })),
        h('div', { style: 'grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px' },
          h('button', { class: 'btn sbtn', type: 'button', text: s.paid ? 'שולם ✓ (לחץ לביטול)' : 'סמן כשולם', on: { click: function(){ var cur = S.shifts.get(s.id) || s, ns = Object.assign({}, cur); if (cur.paid) delete ns.paid; else ns.paid = toDay(new Date()); save('shifts', ns); } } }),
          s.fixed != null && s.fixed !== '' ? h('button', { class: 'btn sbtn', type: 'button', text: 'חזרה לחישוב לפי שעות', on: { click: function(){ var cur = S.shifts.get(s.id) || s, ns = Object.assign({}, cur); delete ns.fixed; save('shifts', ns); } } }) : h('span')))); 
    });
    wkRenderRes();
  }
  function wkHomeTile(){
    var box = $('#hmSum'); if (!box) return;
    var old = document.getElementById('wkTile'); if (old) old.remove();
    if (!S.workers.size && !S.shifts.size) return;
    var ym = toDay(new Date()).slice(0, 7), inN = 0;
    S.workers.forEach(function(w){ if (wkOpenShift(w.id)) inN++; });
    box.append(h('div', { id: 'wkTile', class: 'sum hmtile', role: 'button', tabindex: '0', on: { click: function(){ setView('wk'); } } },
      h('div', { class: 'k', text: 'עלות עובדים החודש' }), h('div', { class: 'v', text: money(wkCostMonth(ym)) }), h('div', { class: 'hmsub', text: inN + ' במשמרת עכשיו' })));
  }

  function wkPeriod(kind, a, b){
    var t = toDay(new Date()), d = new Date(), ym = t.slice(0, 7), r;
    if (kind === 'day') r = { from: a, to: a, label: fmtDay(a) };
    else if (kind === 'week') { var s0 = new Date(d); s0.setDate(d.getDate() - d.getDay()); r = { from: toDay(s0), to: t, label: 'מתחילת השבוע' }; }
    else if (kind === 'prev') { var p = new Date(d.getFullYear(), d.getMonth() - 1, 1), pe = new Date(d.getFullYear(), d.getMonth(), 0); r = { from: toDay(p), to: toDay(pe), label: p.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }) }; }
    else if (kind === 'range') r = { from: a || t, to: b || a || t, label: fmtDay(a || t) + ' עד ' + fmtDay(b || a || t) };
    else if (kind === 'today') r = { from: t, to: t, label: 'היום' };
    else r = { from: ym + '-01', to: t, label: 'החודש' };
    return r;
  }
  function wkSumText(wid, per){
    var w = S.workers.get(wid); if (!w) return '';
    var list = Array.from(S.shifts.values()).filter(function(s){ return s.wid === wid && s.date >= per.from && s.date <= per.to; }).sort(function(a, b){ return ((a.date || '') + (a.in || '')).localeCompare((b.date || '') + (b.in || '')); });
    var done = list.filter(function(s){ return s.out; }), open = list.length - done.length;
    if (!done.length) return 'שלום ' + w.name + ', אין משמרות שנסגרו ל' + per.label + '.';
    var mins = 0, pay = 0, paid = 0, rates = {};
    var lines = done.map(function(s){ var m = wkMins(s), p = wkPay(s); mins += m; pay += p; if (s.paid) paid += p; rates[wkRate(s)] = 1; var dd = s.date.slice(8, 10) + '.' + s.date.slice(5, 7); return dd + '  ' + wkRng(s) + '  (' + wkHM(m) + ')'; });
    pay = Math.round(pay * 100) / 100; paid = Math.round(paid * 100) / 100;
    var rk = Object.keys(rates), out = ['שלום ' + w.name + ', סיכום השעות שלך (' + per.label + '):', ''].concat(lines, ['', 'סה״כ שעות: ' + wkHM(mins)]);
    if (rk.length === 1) out.push('תעריף: ' + money2(Number(rk[0])) + ' לשעה');
    out.push('לתשלום: ' + money2(pay));
    var adj = wkAdjIn(wid, per.from, per.to);
    if (adj) out.push('התאמת סכום (עיגול): ' + (adj > 0 ? '+' : '−') + money2(Math.abs(adj)));
    if (paid > 0) { var pd2 = Math.round((paid + adj) * 100) / 100; out.push('כבר שולם: ' + money2(pd2) + ' · יתרה: ' + money2(Math.round((pay + adj - pd2) * 100) / 100)); }
    if (open) out.push('(משמרת פתוחה אחת לא נכללת)');
    return out.join('\n');
  }

  function wkAdjOpen(wid){
    var w = S.workers.get(wid); if (!w) return;
    var old = document.getElementById('wkAdjDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'wkAdjDlg', class: 'wkdlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    var unpaid = Array.from(S.shifts.values()).filter(function(s){ return s.wid === wid && s.out && !s.paid; });
    var due = Math.round(unpaid.reduce(function(t, s){ return t + wkPay(s); }, 0) * 100) / 100;
    var amt = h('input', { type: 'number', class: 'ltr', inputmode: 'decimal', step: 'any', min: '0', value: String(due), 'aria-label': 'סכום ששולם בפועל' });
    var note = h('input', { type: 'text', placeholder: 'הערה (לא חובה)', 'aria-label': 'הערה' });
    var step = h('select', { 'aria-label': 'עיגול ל' }, [5, 10, 50, 100].map(function(n){ return h('option', { value: String(n), text: n + ' ₪', selected: n === 10 }); }));
    var mark = h('input', { type: 'checkbox', checked: true, id: 'wkAdjMark' });
    var diff = h('div', { class: 'wkm', style: 'font-weight:700' });
    var draw = function(){ var d = Math.round((Number(amt.value) - due) * 100) / 100; diff.textContent = !isFinite(d) || amt.value === '' ? '' : d === 0 ? 'בלי הפרש' : 'הפרש: ' + (d > 0 ? '+' : '−') + money2(Math.abs(d)) + (d > 0 ? ' (שילמת יותר)' : ' (שילמת פחות)'); };
    amt.addEventListener('input', draw); draw();
    var rnd = function(dir){ var n = Number(step.value), v = due / n; amt.value = String(Math.round((dir > 0 ? Math.ceil(v - 1e-9) : Math.floor(v + 1e-9)) * n * 100) / 100); draw(); };
    var hist = h('div', {});
    var drawHist = function(){
      hist.textContent = '';
      var cur = (S.workers.get(wid) || w).adj || [];
      if (!cur.length) return;
      hist.append(h('label', { text: 'התאמות קודמות' }));
      cur.slice().reverse().forEach(function(a){ hist.append(h('div', { class: 'wkr', style: 'grid-template-columns:minmax(0,1fr) auto auto' }, h('span', { text: fmtDay(a.date) + (a.note ? ' · ' + a.note : '') }), h('b', { text: (a.amount > 0 ? '+' : '−') + money2(Math.abs(a.amount)) }), confirmBtn('מחק', function(){ var cw = S.workers.get(wid) || w; save('workers', Object.assign({}, cw, { adj: (cw.adj || []).filter(function(x){ return x.id !== a.id; }) })); toast('ההתאמה נמחקה'); setTimeout(drawHist, 50); }))); });
    };
    drawHist();
    box.append(h('h3', { text: 'עדכון סכום · ' + w.name }),
      h('div', { class: 'wkm', text: unpaid.length ? 'לפי השעות שלא שולמו: ' + money2(due) : 'אין משמרות שלא שולמו. אפשר להוסיף התאמה לפי הסכום שהוזן.' }),
      h('label', { text: 'סכום ששולם בפועל (₪)' }), amt, diff,
      h('label', { text: 'עיגול מהיר' }),
      h('div', { class: 'wkb', style: 'grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);margin-top:4px' }, step, h('button', { class: 'btn', type: 'button', text: 'למעלה', on: { click: function(){ rnd(1); } } }), h('button', { class: 'btn', type: 'button', text: 'למטה', on: { click: function(){ rnd(-1); } } })),
      h('label', { text: 'הערה' }), note,
      h('label', { style: 'display:flex;gap:10px;align-items:center;font-weight:600' }, mark, h('span', { text: 'סמן את המשמרות שלא שולמו כשולמו' })),
      hist,
      h('div', { class: 'wkb' },
        h('button', { class: 'btn primary', type: 'button', text: 'שמור', on: { click: function(){
          var v = Number(amt.value); if (amt.value === '' || !(v >= 0)) { toast('הזן סכום תקין'); return; }
          var d = Math.round((v - due) * 100) / 100, cw = S.workers.get(wid) || w;
          if (d !== 0) save('workers', Object.assign({}, cw, { adj: (cw.adj || []).concat([{ id: newId(), amount: d, date: toDay(new Date()), note: note.value.trim().slice(0, 80) }]) }));
          if (mark.checked) unpaid.forEach(function(s){ save('shifts', Object.assign({}, s, { paid: toDay(new Date()) })); });
          toast(d === 0 ? (mark.checked ? 'סומן כשולם' : 'לא היה שינוי') : 'נשמר. הפרש ' + (d > 0 ? '+' : '−') + money2(Math.abs(d)) + ' נכנס לעלות העובדים'); close();
        } } }),
        h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
  }

  /* ---------- formal PDF of the hours summary (drawn on canvas, wrapped as a PDF) ---------- */
  function wkDmy(d){ return d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : ''; }
  function wkSumData(wid, per){
    var w = S.workers.get(wid), list = Array.from(S.shifts.values()).filter(function(s){ return s.wid === wid && s.out && s.date >= per.from && s.date <= per.to; }).sort(function(a, b){ return ((a.date || '') + (a.in || '')).localeCompare((b.date || '') + (b.in || '')); });
    var mins = 0, pay = 0, paid = 0;
    var rows = list.map(function(s){ var m = wkMins(s), p = wkPay(s); mins += m; pay += p; if (s.paid) paid += p; return { date: wkDmy(s.date), rng: '\u2066' + s.in + ' – ' + s.out + '\u2069', hm: wkHM(m), rate: wkRate(s), pay: p }; });
    pay = Math.round(pay * 100) / 100; paid = Math.round(paid * 100) / 100;
    return { w: w, rows: rows, mins: mins, pay: pay, paid: paid, adj: wkAdjIn(wid, per.from, per.to) };
  }
  function wkLogo(){ return new Promise(function(res){ var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = 'logo-192.png'; setTimeout(function(){ res(null); }, 2500); }); }
  async function wkPdfBlob(wid, per){
    var d = wkSumData(wid, per), b = biz(), W = 1240, H = 1754, M = 90, FF = '"Heebo","Assistant","Segoe UI",Arial,sans-serif';
    try { await document.fonts.load('700 30px Heebo'); await document.fonts.load('400 30px Heebo'); } catch (e) {}
    var logo = await wkLogo(), pages = [], rowH = 58, perFirst = 14, perNext = 24;
    var chunks = []; for (var i = 0, first = true; i < d.rows.length || first; first = false) { var n = chunks.length ? perNext : perFirst; chunks.push(d.rows.slice(i, i + n)); i += n; if (!d.rows.length) break; }
    var lastRoom = chunks[chunks.length - 1].length > (chunks.length === 1 ? 8 : 14);
    if (lastRoom) chunks.push([]);
    var today = new Date(), dm = wkDmy(toDay(today)), cols = [M + 0, 0];
    var CX = { date: W - M, rng: W - M - 210, hm: W - M - 520, rate: W - M - 720, pay: W - M - 900 };
    for (var pi = 0; pi < chunks.length; pi++) {
      var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.direction = 'rtl'; g.textBaseline = 'alphabetic';
      var T = function(txt, x, y, size, wt, col, al){ g.font = (wt || 400) + ' ' + size + 'px ' + FF; g.fillStyle = col || '#12263f'; g.textAlign = al || 'right'; g.fillText(String(txt), x, y); };
      var y = M + 20;
      if (logo) { g.drawImage(logo, W - M - 96, M - 10, 96, 96); }
      T(b.name || 'C.I.P', W - M - (logo ? 120 : 0), M + 36, 44, 700, '#0b3552');
      T([b.phone, b.email].filter(Boolean).join('  ·  '), W - M - (logo ? 120 : 0), M + 76, 26, 400, '#5b6b7c');
      if (b.taxId) T('ע.מ / ח.פ ' + b.taxId, W - M - (logo ? 120 : 0), M + 110, 26, 400, '#5b6b7c');
      T('הופק בתאריך ' + dm, M, M + 36, 26, 400, '#5b6b7c', 'left');
      g.fillStyle = '#0b3552'; g.fillRect(M, M + 130, W - 2 * M, 4);
      y = M + 210;
      if (pi === 0) {
        T('סיכום שעות עבודה', W / 2, y, 60, 700, '#0b3552', 'center'); y += 70;
        T((d.w ? d.w.name : '') + '  ·  ' + per.label, W / 2, y, 36, 600, '#12263f', 'center'); y += 46;
        T('התקופה: ' + wkDmy(per.from) + ' עד ' + wkDmy(per.to), W / 2, y, 28, 400, '#5b6b7c', 'center'); y += 70;
      } else { T('סיכום שעות עבודה · ' + (d.w ? d.w.name : '') + ' · המשך', W - M, y, 34, 700, '#0b3552'); y += 60; }
      g.fillStyle = '#0b3552'; g.fillRect(M, y - 40, W - 2 * M, 54);
      T('תאריך', CX.date - 10, y - 2, 28, 700, '#fff'); T('שעות', CX.rng, y - 2, 28, 700, '#fff'); T('משך', CX.hm, y - 2, 28, 700, '#fff'); T('תעריף', CX.rate, y - 2, 28, 700, '#fff'); T('סכום', CX.pay, y - 2, 28, 700, '#fff');
      y += 14;
      chunks[pi].forEach(function(r, k){
        if (k % 2) { g.fillStyle = '#f3f6f9'; g.fillRect(M, y, W - 2 * M, rowH); }
        var by = y + 38;
        T(r.date, CX.date - 10, by, 28); T(r.rng, CX.rng, by, 28); T(r.hm, CX.hm, by, 28); T(money2(r.rate), CX.rate, by, 28); T(money2(r.pay), CX.pay, by, 28, 700);
        y += rowH;
      });
      if (!d.rows.length && pi === 0) { T('אין משמרות שנסגרו בתקופה זו.', W / 2, y + 60, 30, 400, '#5b6b7c', 'center'); y += 100; }
      g.fillStyle = '#cfd9e2'; g.fillRect(M, y, W - 2 * M, 2);
      if (pi === chunks.length - 1) {
        y += 70;
        var line = function(k, v, bold, col){ T(k, W - M - 10, y, bold ? 36 : 30, bold ? 700 : 400, col); T(v, M + 10, y, bold ? 36 : 30, bold ? 700 : 400, col, 'left'); y += bold ? 62 : 50; };
        line('סה״כ שעות', wkHM(d.mins));
        line('סה״כ לפי שעות', money2(d.pay));
        if (d.adj) line('התאמת סכום (עיגול)', '\u2066' + (d.adj > 0 ? '+' : '−') + money2(Math.abs(d.adj)) + '\u2069');
        var total = Math.round((d.pay + d.adj) * 100) / 100;
        g.fillStyle = '#0b3552'; g.fillRect(M, y - 38, W - 2 * M, 2); y += 22;
        line('סה״כ לתשלום', money2(total), true, '#0b3552');
        if (d.paid > 0) { var pd = Math.round((d.paid + d.adj) * 100) / 100; line('שולם', money2(pd)); line('יתרה לתשלום', money2(Math.max(0, Math.round((total - pd) * 100) / 100)), true); }
        y = Math.max(y + 90, H - 330);
        g.fillStyle = '#12263f'; g.fillRect(W - M - 420, y, 420, 2); g.fillRect(M, y, 420, 2);
        T('חתימת העובד', W - M - 210, y + 44, 26, 400, '#5b6b7c', 'center'); T('חתימת המעסיק', M + 210, y + 44, 26, 400, '#5b6b7c', 'center');
      }
      T('עמוד ' + (pi + 1) + ' מתוך ' + chunks.length, W / 2, H - 50, 22, 400, '#8a97a3', 'center');
      pages.push(c);
    }
    var jpgs = [];
    for (var j = 0; j < pages.length; j++) { var bl = await new Promise(function(r){ pages[j].toBlob(r, 'image/jpeg', 0.92); }); jpgs.push(new Uint8Array(await bl.arrayBuffer())); }
    return wkPdfWrap(jpgs, W, H);
  }
  function wkPdfWrap(jpgs, W, H){
    var enc = new TextEncoder(), parts = [], off = 0, offs = [];
    var put = function(x){ var u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); off += u.length; };
    var n = jpgs.length, objs = 2 + n * 3;
    put('%PDF-1.4\n');
    offs[1] = off; put('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offs[2] = off; put('2 0 obj\n<< /Type /Pages /Count ' + n + ' /Kids [' + jpgs.map(function(_, i){ return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>\nendobj\n');
    jpgs.forEach(function(jp, i){
      var po = 3 + i * 3, co = po + 1, io = po + 2, cs = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
      offs[po] = off; put(po + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + io + ' 0 R >> >> /Contents ' + co + ' 0 R >>\nendobj\n');
      offs[co] = off; put(co + ' 0 obj\n<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream\nendobj\n');
      offs[io] = off; put(io + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jp.length + ' >>\nstream\n'); put(jp); put('\nendstream\nendobj\n');
    });
    var xr = off; put('xref\n0 ' + (objs + 1) + '\n0000000000 65535 f \n');
    for (var k = 1; k <= objs; k++) put(('0000000000' + offs[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + (objs + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  async function wkPdfSend(wid, per, phone, how){
    var w = S.workers.get(wid); if (!w) return;
    toast('מכין PDF…');
    var blob; try { blob = await wkPdfBlob(wid, per); } catch (e) { toast('יצירת ה־PDF נכשלה'); return; }
    var nm = 'סיכום-שעות-' + String(w.name || 'עובד').replace(/[^0-9A-Za-z\u0590-\u05ff ]/g, '').trim().replace(/ +/g, '-') + '-' + per.from + '.pdf';
    var file = new File([blob], nm, { type: 'application/pdf' });
    if (how === 'share' && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'סיכום שעות', text: 'שלום ' + w.name + ', מצורף סיכום השעות שלך (' + per.label + ').' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nm; document.body.append(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    toast(how === 'share' ? 'הקובץ ירד למכשיר. צרף אותו בוואטסאפ' : 'הקובץ ירד למכשיר');
    if (how === 'share' && waPhone(phone)) window.open('https://wa.me/' + waPhone(phone) + '?text=' + encodeURIComponent('שלום ' + w.name + ', מצורף סיכום השעות שלך (' + per.label + ').'), '_blank', 'noopener');
  }
  function wkSumOpen(wid, preset){
    var w = S.workers.get(wid); if (!w) return;
    var old = document.getElementById('wkSumDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'wkSumDlg', class: 'wkdlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    var sel = h('select', { 'aria-label': 'תקופה' }, [['month', 'החודש'], ['today', 'היום'], ['week', 'מתחילת השבוע'], ['prev', 'חודש קודם'], ['range', 'טווח תאריכים']].concat(preset && preset.kind === 'day' ? [['day', 'יום ' + fmtDay(preset.a)]] : []).map(function(o){ return h('option', { value: o[0], text: o[1] }); }));
    sel.value = preset && preset.kind === 'day' ? 'day' : 'month';
    var fa = h('input', { type: 'date', value: toDay(new Date()), 'aria-label': 'מתאריך' }), fb = h('input', { type: 'date', value: toDay(new Date()), 'aria-label': 'עד תאריך' });
    var rng = h('div', { class: 'wkg', style: 'margin-top:8px', hidden: true }, h('div', {}, h('label', { text: 'מתאריך' }), fa), h('div', {}, h('label', { text: 'עד תאריך' }), fb));
    var ph = h('input', { type: 'tel', class: 'ltr', inputmode: 'tel', value: w.phone || '', placeholder: '050-0000000', 'aria-label': 'טלפון' });
    var ta = h('textarea', { rows: '11', readonly: 'readonly', 'aria-label': 'תוכן ההודעה' });
    var draw = function(){ rng.hidden = sel.value !== 'range'; ta.value = wkSumText(wid, wkPeriod(sel.value, sel.value === 'day' ? preset.a : fa.value, fb.value)); };
    [sel, fa, fb].forEach(function(x){ x.addEventListener('change', draw); });
    box.append(h('h3', { text: 'סיכום שעות · ' + w.name }), h('label', { text: 'תקופה' }), sel, rng, h('label', { text: 'ההודעה' }), ta, h('label', { text: 'טלפון העובד' }), ph,
      h('div', { class: 'wkb' },
        h('button', { class: 'btn primary', type: 'button', text: 'שלח PDF מצורף', on: { click: function(){ var per = wkPeriod(sel.value, sel.value === 'day' ? preset.a : fa.value, fb.value); if (ph.value.trim() !== (w.phone || '') && ph.value.trim()) save('workers', Object.assign({}, S.workers.get(wid) || w, { phone: ph.value.trim() })); wkPdfSend(wid, per, ph.value, 'share'); } } }),
        h('button', { class: 'btn', type: 'button', text: 'הורד PDF', on: { click: function(){ wkPdfSend(wid, wkPeriod(sel.value, sel.value === 'day' ? preset.a : fa.value, fb.value), ph.value, 'download'); } } }),
        h('button', { class: 'btn', type: 'button', text: 'שלח טקסט בוואטסאפ', on: { click: function(){
          var num = waPhone(ph.value); if (!num) { toast('חסר מספר טלפון'); return; }
          if (ph.value.trim() !== (w.phone || '')) save('workers', Object.assign({}, S.workers.get(wid) || w, { phone: ph.value.trim() }));
          window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(ta.value), '_blank', 'noopener');
        } } }),
        h('button', { class: 'btn', type: 'button', text: 'העתק טקסט', on: { click: function(ev){ var b = ev.currentTarget; ta.select(); var ok = function(){ b.textContent = 'הועתק'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, function(){ try { document.execCommand('copy'); ok(); } catch (e) {} }); else { try { document.execCommand('copy'); ok(); } catch (e) {} } } } }),
        h('button', { class: 'btn', type: 'button', text: 'סגור', style: 'grid-column:1/-1', on: { click: close } })));
    draw();
  }

  function wkCostAll(){ var t = 0; S.shifts.forEach(function(s){ t += wkPay(s); }); return Math.round((t + wkAdjIn('')) * 100) / 100; }
