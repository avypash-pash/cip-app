/* ideas.js: רעיונות שאושרו בחדר ההנהלה: תזכורת ביקור, ציוד, סיכון גבייה, סיכום יום, דוח ביקור קולי,
   בדיקת שחזור, רווחיות, מכשירים מחוברים, שרטוט אתר, מצב לא מקוון */
(function(){
  var P2 = function(n){ return (n < 10 ? '0' : '') + n; };
  function sget(id){ return S.settings.get(id) || null; }
  function sput(id, kind, patch){ save('settings', Object.assign({}, sget(id) || {}, patch, { id: id, kind: kind })); }
  function dayStr(d){ return d.getFullYear() + '-' + P2(d.getMonth() + 1) + '-' + P2(d.getDate()); }
  function tomorrowStr(){ var d = new Date(); d.setDate(d.getDate() + 1); return dayStr(d); }
  function iRow(k, nodes){ return h('div', { class: 'tdrow' }, h('b', { text: k }), h('div', { class: 'tdv' }, nodes)); }

  /* ---------- 1. תזכורת ללקוח לפני ביקור ---------- */
  function visitText(t, c){
    var d = new Date(t.due), tm = P2(d.getHours()) + ':' + P2(d.getMinutes()), tmr = dayStr(d) === tomorrowStr(), td = dayStr(d) === dayStr(new Date());
    var when = (tmr ? 'מחר' : td ? 'היום' : 'ב' + d.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' })) + ' בשעה ' + tm;
    return 'שלום ' + (c.name || '') + ',\nתזכורת: ' + when + ' אגיע אליך' + (c.address ? ' ל' + c.address : '') + '.\nאם צריך לשנות את המועד, אפשר לענות כאן.\n' + (biz().name || 'C.I.P');
  }
  function visitLink(t){
    var c = t.clientId ? S.clients.get(t.clientId) : null; if (!c || !c.phone || !t.due || t.done) return null;
    return h('a', { class: 'btn sm', target: '_blank', rel: 'noopener', text: t.remindedAt ? 'שלח תזכורת שוב' : 'שלח תזכורת בוואטסאפ', href: 'https://wa.me/' + waPhone(c.phone) + '?text=' + encodeURIComponent(visitText(t, c)),
      on: { click: function(){ setTimeout(function(){ save('tasks', Object.assign({}, t, { remindedAt: Date.now() })); }, 400); } } });
  }

  /* ---------- 6. ציוד מומלץ לפי סוג עבודה ---------- */
  var GEAR = [
    [/מצלמ|cctv|dvr|nvr|מקליט|תצפית/i, ['מצלמות', 'מקליט ודיסק', 'כבל רשת Cat6', 'ספק כוח או PoE', 'מחברי RJ45', 'מברגה וקידוחים', 'סולם', 'מסך בדיקה וכבל HDMI', 'ברגים ופקקים', 'תוויות']],
    [/אינטרקום|פעמון|יחידת חוץ|דלת/i, ['יחידת חוץ', 'מוניטור פנים', 'ספק כוח', 'כבל 4 או 6 גידים', 'מנעול חשמלי', 'מברגים דקים', 'מולטימטר']],
    [/אזעק|חיישן|מרכזיי|סירנ/i, ['מרכזייה', 'חיישני תנועה', 'מגנטים לדלתות', 'סירנה', 'סוללת גיבוי', 'כבל 6 גידים', 'סרט הדבקה']],
    [/רשת|wifi|וויפיי|ראוטר|סוויץ|switch|אינטרנט/i, ['סוויץ', 'נקודות גישה', 'כבלי רשת', 'בוחן כבלים', 'מכבש מחברים', 'מדבקות סימון']]
  ];
  function gearFor(t){ var s = (t.title || '') + ' ' + (t.note || ''), out = []; GEAR.forEach(function(g){ if (g[0].test(s)) g[1].forEach(function(x){ if (out.indexOf(x) < 0) out.push(x); }); }); return out.length ? out : ['מולטימטר', 'בוחן רשת', 'סרט בידוד', 'מברגה', 'פנס', 'כבלי רשת חלופיים']; }

  /* ---------- 7. סיכון גבייה ---------- */
  function riskOf(c){
    var open = 0, late = 0, today = dayStr(new Date());
    Array.from(S.debts.values()).forEach(function(d){ if (!(d.clientId === c.id || (!d.clientId && d.name && d.name === c.name))) return; var l = debtLeft(d); if (l <= 0) return; open += l; if (d.due && d.due < today) late = Math.max(late, Math.floor((new Date(today) - new Date(d.due)) / 864e5)); });
    var lv = (late >= 60 || open >= 5000) ? 'high' : (late >= 14 || open >= 1500) ? 'mid' : 'low';
    return { lv: lv, open: open, late: late, txt: lv === 'high' ? 'סיכון גבוה' : lv === 'mid' ? 'סיכון בינוני' : 'סיכון נמוך', adv: lv === 'high' ? 'מומלץ לדרוש מקדמה לפני עבודה' : lv === 'mid' ? 'כדאי לתאם תשלום לפני הביקור' : '' };
  }
  function riskNode(c){ var r = riskOf(c); return h('span', { class: 'chip', style: 'background:' + (r.lv === 'high' ? '#fecaca' : r.lv === 'mid' ? '#fde68a' : '#bbf7d0') + ';color:#1f2937', text: r.txt + (r.open ? ' · חוב ' + money(r.open) : '') + (r.late ? ' · איחור ' + r.late + ' ימים' : '') + (r.adv ? ' · ' + r.adv : '') }); }

  window.ideaTaskExtras = function(t, c){
    var out = [], vl = visitLink(t);
    if (vl) out.push(iRow('תזכורת ללקוח', [vl, t.remindedAt ? h('span', { class: 'muted', text: 'נשלחה ' + new Date(t.remindedAt).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) }) : null]));
    if (!t.done) { var g = gearFor(t); out.push(iRow('ציוד מומלץ', [h('span', { text: g.join(' · ') }), h('button', { class: 'btn sm ghost', type: 'button', text: 'העתק', on: { click: function(){ try { navigator.clipboard.writeText('ציוד ל' + t.title + ':\n- ' + g.join('\n- ')); toast('הרשימה הועתקה'); } catch (e) {} } } })])); }
    if (c) out.push(iRow('גבייה', [riskNode(c)]));
    return out;
  };

  /* ---------- 4. בדיקת שחזור חודשית ---------- */
  function restoreAge(){ var s = sget('restore-check'); var at = s && s.at; if (!at) { var f = s && s.first; if (!f) { sput('restore-check', 'restore-check', { first: Date.now() }); return null; } return Math.floor((Date.now() - f) / 864e5); } return Math.floor((Date.now() - at) / 864e5); }

  /* ---------- 8. מכשירים מחוברים ---------- */
  function devId(){ var v = ''; try { v = localStorage.getItem('cip-dev-id') || ''; if (!v) { v = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); localStorage.setItem('cip-dev-id', v); } } catch (e) { v = 'dx'; } return v; }
  function devName(){ var u = navigator.userAgent || ''; var os = /Android/.test(u) ? 'אנדרואיד' : /iPhone|iPad/.test(u) ? 'אייפון/אייפד' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'מכשיר'; var br = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : /Firefox\//.test(u) ? 'Firefox' : ''; var tb = /Tablet|iPad|SM-T|SM-X/.test(u) ? ' (טאבלט)' : /Mobile/.test(u) ? ' (טלפון)' : ''; return os + ' · ' + br + tb; }
  function devList(){ return Array.from(S.settings.values()).filter(function(x){ return x && x.kind === 'device'; }).sort(function(a, b){ return (b.seen || 0) - (a.seen || 0); }); }
  function devBeat(){
    var id = 'dev-' + devId(), cur = sget(id);
    if (cur && cur.revoked) { toast('המכשיר הזה נותק מרחוק'); try { FBX.signOut(); } catch (e) {} return; }
    if (!cur || Date.now() - (cur.seen || 0) > 10 * 6e4) sput(id, 'device', { name: devName(), first: cur ? cur.first : Date.now(), seen: Date.now(), revoked: false });
  }
  function devWatch(){
    var known = []; try { known = JSON.parse(localStorage.getItem('cip-dev-known') || 'null') || null; } catch (e) {}
    var cur = devList().map(function(d){ return d.id; });
    if (!known) { try { localStorage.setItem('cip-dev-known', JSON.stringify(cur)); } catch (e) {} return; }
    var fresh = devList().filter(function(d){ return known.indexOf(d.id) < 0 && d.id !== 'dev-' + devId(); });
    if (fresh.length) { toast('התחבר מכשיר חדש: ' + fresh[0].name + '. אם זה לא אתה, נתק אותו ב"כלים חכמים".'); try { localStorage.setItem('cip-dev-known', JSON.stringify(known.concat(fresh.map(function(d){ return d.id; })))); } catch (e) {} }
  }

  /* ---------- דיאלוגים ---------- */
  function idCss(){ if (document.getElementById('idCss')) return; var st = document.createElement('style'); st.id = 'idCss';
    st.textContent = '.idtabs{display:flex;gap:6px;overflow-x:auto;padding:4px 0 10px;margin:0 -2px;scrollbar-width:none}.idtabs::-webkit-scrollbar{display:none}.idtabs .btn{flex:0 0 auto;min-height:40px;border-radius:999px;padding:0 16px;white-space:nowrap}' +
      '.idc{display:flex;flex-direction:column;align-items:stretch;gap:8px;border:1px solid #d5dde5;border-radius:14px;padding:12px;margin:8px 0;background:#fff;color:#0b2a3f}.idc>span:first-child{font-weight:700}.idc .chip{align-self:flex-start;border-radius:10px;padding:6px 10px;line-height:1.35;white-space:normal;text-align:right}.idc .btn{align-self:flex-start}' +
      '.idh{margin:6px 0 4px;font-size:1.05rem;font-weight:800;color:#0b2a3f}.idn{color:#4a5b68;line-height:1.5;margin:6px 0}.idpre{white-space:pre-wrap;margin:8px 0;font:inherit;line-height:1.55;background:#f2f6f9;border:1px solid #d5dde5;padding:12px;border-radius:14px;color:#0b2a3f}.idv{border:1px solid #d5dde5;border-radius:12px;padding:8px 10px;margin:6px 0;background:#f8fafc;display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
      '.idv b{font-weight:800}.idv .chip{border-radius:8px;padding:3px 8px;font-size:.85rem}';
    document.head.appendChild(st); }
  window.ideaCss = function(){ idCss(); };
  function sec(title){ return h('div', { class: 'idh', text: title }); }
  function copyBtn(txt, label){ return fieldButton(label || 'העתק', function(){ try { navigator.clipboard.writeText(txt); toast('הועתק'); } catch (e) {} }, 'ghost'); }

  function endDayText(){
    var today = dayStr(new Date()), tasks = Array.from(S.tasks.values()), L = [];
    var done = tasks.filter(function(t){ return t.done && t.doneAt && dayStr(new Date(t.doneAt)) === today; });
    var open = tasks.filter(function(t){ return !t.done && t.due && t.due.slice(0, 10) <= today; });
    var cids = {}; done.concat(open).forEach(function(t){ if (t.clientId) cids[t.clientId] = 1; });
    var collect = Array.from(S.debts.values()).filter(function(d){ return d.clientId && cids[d.clientId] && debtLeft(d) > 0; });
    var low = Array.from(S.products.values()).filter(function(p){ return p.minStock !== '' && p.minStock != null && p.stock !== '' && p.stock != null && Number(p.stock) <= Number(p.minStock); });
    L.push('בוצע היום (' + done.length + '):'); done.forEach(function(t){ L.push('- ' + t.title + (t.clientId ? ' · ' + clientName(t.clientId) : '')); });
    L.push(''); L.push('נשאר פתוח (' + open.length + '):'); open.forEach(function(t){ L.push('- ' + t.title + (t.clientId ? ' · ' + clientName(t.clientId) : '')); });
    L.push(''); L.push('לגבות (' + collect.length + '):'); collect.forEach(function(d){ L.push('- ' + (d.name || clientName(d.clientId)) + ' · ' + money(debtLeft(d))); });
    L.push(''); L.push('להזמין, מלאי נמוך (' + low.length + '):'); low.forEach(function(p){ L.push('- ' + (p.name || p.title || '') + ' · במלאי ' + p.stock); });
    return L.join('\n');
  }

  function voiceOpen(){
    var d = fieldDialog('דוח ביקור קולי'); if (!d) return; var b = d.box;
    var cs = Array.from(S.clients.values()).sort(function(x, y){ return String(x.name).localeCompare(String(y.name), 'he'); });
    var sel = h('select', { style: 'width:100%;margin:8px 0' }, h('option', { value: '', text: 'בחר לקוח' }), cs.map(function(c){ return h('option', { value: c.id, text: c.name }); }));
    var txt = h('textarea', { rows: 5, placeholder: 'הכתב או הקלד בחופשיות: מה נמצא, מה עשית, אילו חלקים הוחלפו, מה נדרש להמשך', style: 'width:100%' });
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, mic = fieldButton('הכתב', function(){
      if (!SR) { toast('הדפדפן לא תומך בהכתבה, אפשר להקליד'); return; }
      if (rec) { try { rec.stop(); } catch (e) {} rec = null; mic.textContent = 'הכתב'; return; }
      rec = new SR(); rec.lang = 'he-IL'; rec.continuous = true; rec.interimResults = false; mic.textContent = 'עצור';
      rec.onresult = function(e){ var s = ''; for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) s += e.results[i][0].transcript + ' '; if (s) txt.value = (txt.value ? txt.value + ' ' : '') + s.trim(); };
      rec.onend = function(){ rec = null; mic.textContent = 'הכתב'; }; try { rec.start(); } catch (e) { rec = null; mic.textContent = 'הכתב'; }
    }, 'ghost');
    var F = { found: h('textarea', { rows: 2, placeholder: 'מה נמצא', style: 'width:100%' }), done: h('textarea', { rows: 2, placeholder: 'מה בוצע', style: 'width:100%' }), parts: h('textarea', { rows: 2, placeholder: 'חלקים שהוחלפו', style: 'width:100%' }), next: h('textarea', { rows: 2, placeholder: 'מה נדרש להמשך', style: 'width:100%' }) };
    var msg = h('div', { class: 'idn', text: '' });
    var sortBtn = fieldButton('מיין לשדות', function(){
      var v = txt.value.trim(); if (v.length < 5) { msg.textContent = 'הכתב או הקלד קודם מה היה בביקור.'; return; }
      msg.textContent = 'ממיין…'; sortBtn.disabled = true;
      var pr = 'מתקין מצלמות ואזעקות מתאר ביקור. מיין את הטקסט לארבעה שדות בעברית. אל תוסיף מידע שלא נאמר. החזר JSON בלבד: {"found":"מה נמצא","done":"מה בוצע","parts":"חלקים שהוחלפו","next":"מה נדרש להמשך"}. שדה ריק אם לא נאמר. הטקסט: ' + v;
      window.claude.use('sample').then(function(sm){ return sm.json(pr, { modelTier: 'default', cache: false }); }).then(function(j){ ['found', 'done', 'parts', 'next'].forEach(function(k){ F[k].value = String((j && j[k]) || ''); }); msg.textContent = 'מוין. בדוק ותקן לפני שמירה.'; }, function(){ F.done.value = v; msg.textContent = 'המיון האוטומטי לא זמין. הטקסט הועבר ל"מה בוצע".'; }).then(function(){ sortBtn.disabled = false; });
    });
    var save1 = fieldButton('שמור דוח', function(){
      if (!sel.value) { msg.textContent = 'בחר לקוח.'; return; }
      var body = ['מה נמצא: ' + F.found.value, 'מה בוצע: ' + F.done.value, 'חלקים: ' + F.parts.value, 'להמשך: ' + F.next.value].filter(function(x){ return x.split(': ')[1]; }).join('\n');
      if (!body) { msg.textContent = 'אין מה לשמור, מלא לפחות שדה אחד.'; return; }
      save('tasks', { id: newId(), title: 'דוח ביקור', clientId: sel.value, note: body, due: '', done: true, doneAt: Date.now(), status: TDONE, createdAt: Date.now() });
      if (F.next.value.trim()) save('tasks', { id: newId(), title: 'המשך: ' + F.next.value.trim().slice(0, 60), clientId: sel.value, note: 'מדוח ביקור קולי', due: '', done: false, createdAt: Date.now() });
      toast('הדוח נשמר' + (F.next.value.trim() ? ', ונוצרה משימת המשך' : '')); d.close();
    }, 'fd-primary');
    b.append(sel, txt, h('div', { class: 'fd-row' }, mic, sortBtn), F.found, F.done, F.parts, F.next, msg, save1);
  }

  function sketchOpen(){
    var d = fieldDialog('שרטוט אתר'); if (!d) return; var b = d.box;
    var cs = Array.from(S.clients.values()).sort(function(x, y){ return String(x.name).localeCompare(String(y.name), 'he'); });
    var sel = h('select', { style: 'width:100%;margin:8px 0' }, h('option', { value: '', text: 'בחר לקוח' }), cs.map(function(c){ return h('option', { value: c.id, text: c.name }); }));
    var file = h('input', { type: 'file', accept: 'image/*', style: 'margin:6px 0' });
    var kinds = [['מצלמה', '#2563eb', 'מ'], ['אינטרקום', '#16a34a', 'א'], ['חיישן', '#ea580c', 'ח'], ['לוח ראשי', '#7c3aed', 'ל'], ['נקודת רשת', '#0891b2', 'ר'], ['אחר', '#6b7280', '•']];
    var ks = h('select', {}, kinds.map(function(k, i){ return h('option', { value: i, text: k[0] }); })), lbl = h('input', { type: 'text', placeholder: 'תיוג, למשל חצר קדמית', maxlength: 40, style: 'flex:1' });
    var cv = h('canvas', { style: 'width:100%;max-width:100%;border:1px solid #ccd;border-radius:10px;touch-action:manipulation;background:#fff' }), msg = h('div', { class: 'idn', text: 'בחר לקוח והעלה שרטוט או תמונה, ואז לחץ על המקום שבו נמצא הרכיב.' });
    var img = null, marks = [], ctx = cv.getContext('2d');
    function paint(){ if (!img) return; cv.width = img.width; cv.height = img.height; ctx.drawImage(img, 0, 0); var r = Math.max(14, img.width / 40); marks.forEach(function(m, i){ var k = kinds[m.t] || kinds[5]; ctx.fillStyle = k[1]; ctx.beginPath(); ctx.arc(m.x * img.width, m.y * img.height, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(r * 1.1) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(k[2], m.x * img.width, m.y * img.height); if (m.l) { ctx.font = Math.round(r * .95) + 'px sans-serif'; var w = ctx.measureText(m.l).width + 10; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(m.x * img.width - w / 2, m.y * img.height + r + 2, w, r * 1.2); ctx.fillStyle = '#111'; ctx.fillText(m.l, m.x * img.width, m.y * img.height + r * 1.6 + 2); } }); }
    function loadData(u){ var i = new Image(); i.onload = function(){ img = i; paint(); }; i.src = u; }
    sel.addEventListener('change', function(){ img = null; marks = []; cv.width = 10; cv.height = 10; var s = sel.value && sget('sketch-' + sel.value); if (s && s.img) { marks = s.marks || []; loadData(s.img); msg.textContent = 'נטען שרטוט שמור (' + marks.length + ' רכיבים).'; } else msg.textContent = 'אין עדיין שרטוט ללקוח הזה. העלה תמונה.'; });
    file.addEventListener('change', function(){ var f = file.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function(){ var i = new Image(); i.onload = function(){ var sc = Math.min(1, 1000 / Math.max(i.width, i.height)), c2 = document.createElement('canvas'); c2.width = Math.round(i.width * sc); c2.height = Math.round(i.height * sc); c2.getContext('2d').drawImage(i, 0, 0, c2.width, c2.height); var u = c2.toDataURL('image/jpeg', .62), j = new Image(); j.onload = function(){ img = j; marks = []; paint(); msg.textContent = 'לחץ על התמונה כדי למקם רכיבים.'; }; j.src = u; }; i.src = fr.result; }; fr.readAsDataURL(f); });
    cv.addEventListener('click', function(e){ if (!img) { msg.textContent = 'העלה קודם תמונה.'; return; } var r = cv.getBoundingClientRect(); marks.push({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, t: Number(ks.value), l: lbl.value.trim() }); paint(); });
    var undo = fieldButton('הסר אחרון', function(){ marks.pop(); paint(); }, 'ghost'), sv = fieldButton('שמור שרטוט', function(){ if (!sel.value || !img) { msg.textContent = 'בחר לקוח והעלה תמונה.'; return; } var c3 = document.createElement('canvas'); c3.width = img.width; c3.height = img.height; c3.getContext('2d').drawImage(img, 0, 0); var u = c3.toDataURL('image/jpeg', .62); if (u.length > 900000) { msg.textContent = 'התמונה גדולה מדי. העלה תמונה קטנה יותר.'; return; } sput('sketch-' + sel.value, 'sketch', { clientId: sel.value, img: u, marks: marks, at: Date.now() }); toast('השרטוט נשמר'); }, 'fd-primary');
    b.append(sel, file, h('div', { class: 'fd-row' }, ks, lbl), cv, msg, h('div', { class: 'fd-row' }, undo, sv));
  }

  function ideasOpen(){
    var d = fieldDialog('גבייה ורווחיות'); if (!d) return; var b = d.box;
    var TABS = [['risk', 'גבייה'], ['prof', 'רווחיות']], cur = 'risk';
    try { var sv = localStorage.getItem('cip-ideas-tab'); if (sv && TABS.some(function(t){ return t[0] === sv; })) cur = sv; } catch (e) {}
    idCss(); var bar = h('div', { class: 'idtabs' }), body = h('div', {});
    var V = {
      visit: function(){
        var tm = tomorrowStr(), vs = Array.from(S.tasks.values()).filter(function(t){ return !t.done && t.due && t.due.slice(0, 10) === tm; }).sort(function(x, y){ return x.due < y.due ? -1 : 1; });
        body.append(sec('ביקורים מחר (' + vs.length + '): תזכורת בוואטסאפ'));
        if (!vs.length) body.append(h('div', { class: 'idn', text: 'אין ביקורים מתוזמנים למחר.' }));
        vs.forEach(function(t){ var l = visitLink(t); body.append(h('div', { class: 'idc' }, h('span', { text: t.due.slice(11, 16) + ' · ' + (t.clientId ? clientName(t.clientId) : t.clientName || '') + ' · ' + t.title }), l || h('span', { class: 'muted', text: 'אין טלפון ללקוח' }))); });
        body.append(h('div', { class: 'idn', text: 'ציוד מומלץ וסיכון גבייה מופיעים בפרטי כל משימה. מעקב הצעות שלא נענו וחיפוש גלובלי קיימים ביועץ החכם ובכפתור החיפוש.' }));
      },
      day: function(){ var ed = endDayText(); body.append(sec('סיכום סוף יום'), h('pre', { class: 'idpre', text: ed }), copyBtn(ed, 'העתק סיכום')); },
      rep: function(){ body.append(sec('דוח ביקור ושרטוט אתר'), h('div', { class: 'fd-row' }, fieldButton('דוח ביקור קולי', function(){ d.close(); voiceOpen(); }), fieldButton('שרטוט אתר', function(){ d.close(); sketchOpen(); }))); },
      risk: function(){
        var rk = Array.from(S.clients.values()).map(function(c){ return [c, riskOf(c)]; }).filter(function(x){ return x[1].lv !== 'low'; }).sort(function(x, y){ return y[1].open - x[1].open; }).slice(0, 12);
        body.append(sec('סיכון גבייה (' + rk.length + ')')); if (!rk.length) body.append(h('div', { class: 'idn', text: 'אין לקוחות בסיכון כרגע.' })); rk.forEach(function(x){ body.append(h('div', { class: 'idc' }, h('span', { text: x[0].name }), riskNode(x[0]))); });
      },
      prof: function(){
        var pj = Array.from(S.projects.values()).map(function(p){ var rev = projRev(p), cost = projCost(p); return { p: p, rev: rev, cost: cost, pf: rev - cost, mg: rev > 0 ? (rev - cost) / rev : null }; }).filter(function(x){ return x.rev > 0; }).sort(function(x, y){ return (x.mg == null ? 9 : x.mg) - (y.mg == null ? 9 : y.mg); }).slice(0, 12);
        body.append(sec('רווחיות פרויקטים: תכנון מול ביצוע (לפני מע"מ)')); if (!pj.length) body.append(h('div', { class: 'idn', text: 'אין פרויקטים עם שורות.' })); pj.forEach(function(x){ body.append(h('div', { class: 'idc' }, h('span', { text: x.p.name || x.p.title || 'פרויקט' }), h('span', { class: 'chip', style: 'background:' + (x.pf < 0 ? '#fecaca' : x.mg < .15 ? '#fde68a' : '#bbf7d0') + ';color:#1f2937', text: 'הצעה ' + money(x.rev) + ' · עלות ' + money(x.cost) + ' · רווח ' + money(x.pf) + ' (' + Math.round(x.mg * 100) + '%)' }))); });
      },
      bk: function(){
        var age = restoreAge(), rs = sget('restore-check');
        body.append(sec('בדיקת שחזור גיבוי'), h('div', { class: 'idn', text: (rs && rs.at ? 'נבדק לפני ' + age + ' ימים. ' : 'טרם סומן שנבדק. ') + 'גיבוי שלא נבדק הוא לא גיבוי: פעם בחודש הורד את הגיבוי האחרון, פתח אותו בכלי השחזור וודא שהלקוחות והמשימות שם.' }), fieldButton('סימנתי: הגיבוי נבדק', function(){ sput('restore-check', 'restore-check', { at: Date.now() }); toast('נרשם. תזכורת הבאה בעוד 30 יום'); d.close(); }, 'ghost'));
      },
      dev: function(){
        var dl = devList(), me = 'dev-' + devId();
        body.append(sec('מכשירים מחוברים (' + dl.length + ')')); if (!dl.length) body.append(h('div', { class: 'idn', text: 'המכשירים יופיעו אחרי שכל מכשיר יפתח את האפליקציה פעם אחת.' }));
        dl.forEach(function(x){ body.append(h('div', { class: 'idc' }, h('span', { text: x.name + (x.id === me ? ' · המכשיר הזה' : '') + ' · נראה ' + new Date(x.seen || 0).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + (x.revoked ? ' · נותק' : '') }), (x.id === me || x.revoked) ? null : fieldButton('נתק', function(){ sput(x.id, 'device', { revoked: true }); toast('המכשיר ינותק ברגע שיפתח את האפליקציה'); d.close(); ideasOpen(); }, 'ghost'))); });
      }
    };
    function draw(){ bar.textContent = ''; body.textContent = ''; TABS.forEach(function(t){ bar.append(h('button', { type: 'button', class: 'btn sm' + (t[0] === cur ? '' : ' ghost'), 'aria-pressed': String(t[0] === cur), text: t[1], on: { click: function(){ cur = t[0]; try { localStorage.setItem('cip-ideas-tab', cur); } catch (e) {} draw(); } } })); }); V[cur](); }
    b.append(bar, body); draw();
  }
  window.ideasOpen = ideasOpen;
  /* רמזים בחלון יציאה מלקוח: סיכון גבייה, ציוד שתוכנן ושרטוט שמור */
  window.ideaVisitHints = function(cid){
    var box = h('div', { class: 'idv' }), c = S.clients.get(cid); idCss(); if (!c) return h('span');
    box.append(riskNode(c));
    var tk = Array.from(S.tasks.values()).filter(function(t){ return t.clientId === cid && !t.done; });
    if (tk.length) box.append(h('span', { class: 'chip', style: 'background:#e0f2fe;color:#0b2a3f', text: 'ציוד: ' + gearFor(tk[0]).slice(0, 4).join(' · ') }));
    var sk = sget('sketch-' + cid);
    if (sk && sk.img) box.append(h('button', { type: 'button', class: 'btn sm ghost', text: 'שרטוט האתר', on: { click: function(){ var w = window.open(); if (w) { w.document.write('<img style="max-width:100%" src="' + sk.img + '">'); } } } }));
    box.append(h('button', { type: 'button', class: 'btn sm', text: 'מילוי מהיר', on: { click: function(){ window.quickFill(cid); } } }));
    return box;
  };
  /* מיון ההכתבה לדוח מובנה, בתוך חלון סיכום הביקור */
  window.ideaSortBtn = function(note, msg){
    var bt = h('button', { type: 'button', class: 'btn sm ghost', text: 'מיין לדוח מובנה' });
    bt.addEventListener('click', function(){
      var v = note.value.trim(); if (v.length < 8) { msg.textContent = 'הכתב או כתוב קודם מה היה בביקור.'; return; }
      msg.textContent = 'ממיין…'; bt.disabled = true;
      var pr = 'מתקין מצלמות ואזעקות מתאר ביקור. מיין את הטקסט לארבעה שדות בעברית. אל תוסיף מידע שלא נאמר. החזר JSON בלבד: {"found":"מה נמצא","done":"מה בוצע","parts":"חלקים שהוחלפו","next":"מה נדרש להמשך"}. שדה ריק אם לא נאמר. הטקסט: ' + v;
      window.claude.use('sample').then(function(sm){ return sm.json(pr, { modelTier: 'default', cache: false }); }).then(function(j){
        var L = []; [['found', 'נמצא'], ['done', 'בוצע'], ['parts', 'חלקים'], ['next', 'להמשך']].forEach(function(k){ var x = String((j && j[k[0]]) || '').trim(); if (x) L.push(k[1] + ': ' + x); });
        if (L.length) { note.value = L.join('\n'); msg.textContent = 'מוין. בדוק ותקן לפני השמירה.'; } else msg.textContent = 'לא הצלחתי למיין, הטקסט נשאר כמו שהוא.';
      }, function(){ msg.textContent = 'המיון האוטומטי לא זמין כרגע.'; }).then(function(){ bt.disabled = false; });
    });
    return bt;
  };

  /* ---------- 5. מצב לא מקוון ---------- */
  function offBar(){
    var bar = document.getElementById('ideaOff');
    if (navigator.onLine) { if (bar) bar.remove(); return; }
    if (bar) return;
    bar = h('div', { id: 'ideaOff', role: 'status', style: 'position:fixed;left:0;right:0;top:0;z-index:99990;background:#92400e;color:#fff;text-align:center;padding:6px 10px;font-size:.9rem', text: 'אין קליטה. אפשר להמשיך לעבוד: השינויים נשמרים במכשיר ויסתנכרנו אוטומטית כשהקליטה תחזור.' });
    document.body.appendChild(bar);
  }
  window.addEventListener('online', function(){ offBar(); toast('הקליטה חזרה, מסנכרן'); }); window.addEventListener('offline', offBar); offBar();

  /* ---------- הפעלה ---------- */
  var tries = 0, tt = setInterval(function(){
    if (++tries > 120) return clearInterval(tt);
    if (typeof ready === 'undefined' || !ready.settings || !repo) return;
    clearInterval(tt);
    setTimeout(function(){
      try { devBeat(); devWatch(); } catch (e) {}
      try { var a = restoreAge(), day = dayStr(new Date()), seen = localStorage.getItem('cip-rt-day'); if (a != null && a >= 30 && seen !== day) { localStorage.setItem('cip-rt-day', day); toast('עברו ' + a + ' ימים מבדיקת השחזור האחרונה של הגיבוי. פתח "כלים חכמים" וסמן כשנבדק.'); } } catch (e) {}
      setInterval(function(){ try { devBeat(); devWatch(); } catch (e) {} }, 5 * 6e4);
    }, 6000);
  }, 500);
})();
