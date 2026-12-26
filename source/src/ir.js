  /* ---------- קריאה מתמונה: כתובות IP ושמות מצלמות, ומדבקת מקליט ----------
     התמונה נשלחת ל־AI דרך השרת ואינה נשמרת. סיסמאות לא נקראות. מלא רק בטופס העריכה, השמירה נעשית ידנית. */
  var IR = { busy: false };
  function irCss(){
    if (document.getElementById('irCss')) return;
    var st = document.createElement('style'); st.id = 'irCss';
    st.textContent = '.irrow{display:grid;grid-template-columns:auto 1fr 1fr;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}' +
      '.irrow input[type=text]{min-width:0}.irrow .irs{grid-column:2/4}.irrow .irt{grid-column:2/4;font-size:.8rem;color:var(--muted,#5b6672)}' +
      '.irrow.bad input.iri{border-color:#a53a1e}.irnote{font-size:.85rem;color:var(--muted,#5b6672);margin:6px 0}';
    document.head.append(st);
  }
  function irIp(v){ var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(:\d{1,5})?$/.exec(String(v || '').trim()); return !!m && [1, 2, 3, 4].every(function(i){ return Number(m[i]) <= 255; }); }
  function irShrink(file){
    return new Promise(function(res, rej){
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function(){
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        var d = cv.toDataURL('image/jpeg', 0.85); res({ mime: 'image/jpeg', data: d.split(',')[1] });
      };
      im.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }
  function irAsk(prompt, file){
    return irShrink(file).then(function(img){
      if (img.data.length > 2400000) throw new Error('big');
      return window.claude.use('sample').then(function(sm){ return sm.json(prompt, { modelTier: 'default', images: [img], cache: false }); });
    });
  }
  /* בחירה: צילום במצלמה, או תמונה מהגלריה / קבצים */
  function irPick(onFile){
    function go(cam){
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (cam) inp.setAttribute('capture', 'environment');
      inp.addEventListener('change', function(){ var f = inp.files && inp.files[0]; if (f) onFile(f); });
      inp.click();
    }
    var close = function(){ var d = document.getElementById('irSrc'); if (d) d.remove(); };
    var box = h('div', { class: 'askbox invbox' });
    var dlg = h('div', { id: 'irSrc', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'מקור התמונה' }, box);
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    box.append(h('h3', { text: 'מאיפה התמונה?' }), h('div', { class: 'evbtns', style: 'justify-content:center;gap:18px;flex-wrap:wrap;margin-top:6px' },
      h('button', { class: 'btn primary', type: 'button', text: 'צלם עכשיו', on: { click: function(){ close(); go(true); } } }),
      h('button', { class: 'btn ghost', type: 'button', text: 'מהגלריה', on: { click: function(){ close(); go(false); } } })));
    document.body.append(dlg);
  }
  function irDialog(title, noteTxt, bodyEls, okTxt, onOk){
    irCss();
    var close = function(){ var d = document.getElementById('irAsk'); if (d) d.remove(); };
    var box = h('div', { class: 'askbox invbox' });
    var dlg = h('div', { id: 'irAsk', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, box);
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    box.append(h('h3', { text: title }), h('div', { class: 'irnote', text: noteTxt }));
    bodyEls.forEach(function(e){ box.append(e); });
    box.append(h('div', { class: 'evbtns' }, h('button', { class: 'btn primary', type: 'button', text: okTxt, on: { click: function(){ if (onOk() !== false) close(); } } }),
      h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: close } })));
    document.body.append(dlg);
  }
  function irRun(btn, prompt, onData){
    if (IR.busy) return;
    if (!window.claude || !window.claude.use) { toast('העוזר לא זמין'); return; }
    irPick(function(file){
      IR.busy = true; var old = btn.textContent; btn.disabled = true; btn.textContent = 'קורא...';
      irAsk(prompt, file).then(function(r){ return onData(r, file); }).catch(function(e){ if (e && e.code) return; toast('לא הצלחתי לקרוא את התמונה, נסה תמונה חדה וקרובה'); })
        .then(function(){ IR.busy = false; btn.disabled = false; btn.textContent = old; });
    });
  }
  var IRP_CAMS = 'בתמונה רשימה של מצלמות אבטחה עם שם או מיקום וכתובת IP, ולפעמים גם מספר סידורי. קרא את כל השורות. החזר JSON בלבד בצורה {"rows":[{"n":"שם או מיקום","ip":"כתובת IP","s":"מספר סידורי או ריק"}]}. אל תנחש: אם ערך לא קריא השאר אותו ריק. התעלם לחלוטין מסיסמאות ושמות משתמש ואל תחזיר אותם.';
  var IRP_REC = 'בתמונה מדבקה או מסך של מקליט מצלמות. החזר JSON בלבד בצורה {"model":"יצרן ודגם","serial":"מספר סידורי","cams":מספר ערוצים או null}. אל תנחש: ערך לא קריא השאר ריק. התעלם מסיסמאות.';
  /* שמירת התמונה המקורית בתמונות הלקוח (דרייב), כתיעוד. רק ללקוח קיים ואם הדרייב מחובר */
  function irArch(tag){
    var cid = (document.getElementById('editor') || {}).dataset ? document.getElementById('editor').dataset.id : '';
    var can = !!cid && typeof mcp !== 'undefined' && !!mcp;
    var cb = h('input', { type: 'checkbox', checked: can, disabled: !can, 'aria-label': 'שמור תמונה' });
    var lab = h('label', { class: 'chk', style: 'display:flex;gap:8px;align-items:center;margin:10px 0' }, cb, h('span', { text: can ? 'שמור את התמונה גם בתמונות הלקוח (דרייב)' : (cid ? 'שמירת התמונה זמינה כשהחיבור לדרייב פעיל' : 'שמירת התמונה זמינה אחרי שהלקוח נשמר') }));
    return { el: lab, run: function(file){
      if (!can || !cb.checked) return;
      (async function(){
        try {
          var c = S.clients.get(cid); if (!c) return;
          var buf = await shrinkImage(file), nm = safeName(c.name + ' ' + tag + ' ' + toDay(new Date()) + ' ' + pad(new Date().getHours()) + pad(new Date().getMinutes())) + '.jpg';
          var r = await driveUpload(nm, { contentMimeType: 'image/jpeg', base64Content: b64(buf) }, 'תמונות - ' + c.name);
          var th = ''; try { th = await thumbOf(file); } catch (e2) {}
          var cur = S.clients.get(cid) || c;
          save('clients', Object.assign({}, cur, { photos: (cur.photos || []).concat([{ id: r.id || newId(), url: r.url || '', name: nm, at: Date.now(), th: th }]) }));
          toast('התמונה נשמרה בתמונות הלקוח');
        } catch (e) { toast('התמונה לא נשמרה בדרייב'); }
      })();
    } };
  }
  function irCurRows(){
    var out = [];
    document.querySelectorAll('#eLogins .lrow').forEach(function(r){ out.push({ el: r, n: ($('.lg-n', r).value || '').trim().toLowerCase() }); });
    return out;
  }
  function irCams(btn){
    irRun(btn, IRP_CAMS, function(r, file){
      var arch = irArch('כתובות IP');
      var rows = ((r && r.rows) || []).slice(0, 60).map(function(x){ return { n: String((x && x.n) || '').slice(0, 60), ip: String((x && x.ip) || '').trim().slice(0, 25), s: String((x && x.s) || '').slice(0, 40) }; })
        .filter(function(x){ return x.n || x.ip || x.s; });
      if (!rows.length) { toast('לא נמצאו שורות בתמונה'); return; }
      var cur = irCurRows(), els = [], state = [];
      rows.forEach(function(x){
        var ex = x.n && cur.filter(function(c){ return c.n === x.n.toLowerCase(); })[0] || null;
        var st = { on: true, n: x.n, ip: x.ip, s: x.s, ex: ex };
        var cb = h('input', { type: 'checkbox', checked: true, 'aria-label': 'הוסף' }), n = h('input', { type: 'text', value: x.n, placeholder: 'שם / מיקום', 'aria-label': 'שם' }),
            ip = h('input', { type: 'text', class: 'iri ltr', value: x.ip, placeholder: 'IP', 'aria-label': 'כתובת IP', dir: 'ltr' }), sr = h('input', { type: 'text', class: 'ltr', value: x.s, placeholder: 'מספר סידורי', 'aria-label': 'מספר סידורי', dir: 'ltr', style: 'width:100%' });
        var row = h('div', { class: 'irrow' }, cb, n, ip, h('div', { class: 'irs' }, sr), h('div', { class: 'irt', text: ex ? 'קיימת מצלמה בשם הזה, הכתובת תעודכן' : 'מצלמה חדשה' }));
        var chk = function(){ row.classList.toggle('bad', !!ip.value.trim() && !irIp(ip.value)); };
        cb.addEventListener('change', function(){ st.on = cb.checked; });
        n.addEventListener('input', function(){ st.n = n.value; }); ip.addEventListener('input', function(){ st.ip = ip.value; chk(); }); sr.addEventListener('input', function(){ st.s = sr.value; });
        chk(); els.push(row); state.push(st);
      });
      els.push(arch.el);
      irDialog('נקרא מהתמונה', 'בדוק ותקן. שורות עם כתובת לא תקינה מסומנות באדום. הנתונים יתווספו לטופס, ויישמרו רק כשתשמור את הלקוח.', els, 'הוסף לטופס', function(){
        var bad = state.filter(function(x){ return x.on && x.ip.trim() && !irIp(x.ip); }).length;
        if (bad) { toast('יש ' + bad + ' כתובות IP לא תקינות, תקן או בטל סימון'); return false; }
        var box = document.getElementById('eLogins'), added = 0, upd = 0;
        state.forEach(function(x){
          if (!x.on) return;
          if (x.ex && document.contains(x.ex.el)) {
            if (x.ip.trim()) { $('.lg-i', x.ex.el).value = x.ip.trim(); }
            if (x.s.trim()) { $('.lg-s', x.ex.el).value = x.s.trim(); }
            upd++;
          } else { loginRow(box, { n: x.n.trim(), ip: x.ip.trim(), s: x.s.trim() }, true); added++; }
        });
        arch.run(file);
        toast('נוספו ' + added + ', עודכנו ' + upd + '. זכור לשמור את הלקוח');
      });
    });
  }
  function irRec(btn){
    irRun(btn, IRP_REC, function(r, file){
      r = r || {}; var arch = irArch('מדבקת מקליט');
      var mod = String(r.model || '').slice(0, 60), ser = String(r.serial || '').slice(0, 40), cams = Number(r.cams) > 0 ? Number(r.cams) : '';
      if (!mod && !ser && !cams) { toast('לא נמצא מקליט בתמונה'); return; }
      var st = { m: mod, s: ser, c: cams, om: true, os: true, oc: true };
      function line(lab, key, on, val, ltr){
        var cb = h('input', { type: 'checkbox', checked: true, 'aria-label': lab }), inp = h('input', { type: 'text', value: val, class: ltr ? 'ltr' : '', 'aria-label': lab, placeholder: lab, dir: ltr ? 'ltr' : 'rtl' });
        cb.addEventListener('change', function(){ st[on] = cb.checked; }); inp.addEventListener('input', function(){ st[key] = inp.value; });
        return h('div', { class: 'irrow' }, cb, h('div', { class: 'irs', style: 'grid-column:2/4' }, h('small', { text: lab }), inp));
      }
      irDialog('נקרא מהמדבקה', 'בדוק ותקן. ערכים שיסומנו יוחלפו בטופס, ויישמרו רק כשתשמור את הלקוח.', [line('מקליט / מותג', 'm', 'om', mod, false), line('מספר סידורי', 's', 'os', ser, true), line('כמות מצלמות', 'c', 'oc', String(cams), true), arch.el], 'עדכן בטופס', function(){
        var set = function(id, v){ var el = document.getElementById(id); if (el && String(v).trim()) { el.value = String(v).trim(); el.dispatchEvent(new Event('input', { bubbles: true })); } };
        if (st.om) set('eRec', st.m); if (st.os) set('eSerial', st.s); if (st.oc) set('eCams', st.c);
        arch.run(file);
        toast('הטופס עודכן. זכור לשמור את הלקוח');
      });
    });
  }
  (function(){
    function mk(txt, f){ var b = h('button', { class: 'addb', type: 'button', text: txt }); b.addEventListener('click', function(){ f(b); }); return b; }
    var add = document.getElementById('eLoginAdd');
    if (add && !document.getElementById('eLoginRead')) { var b1 = mk('קרא מתמונה', irCams); b1.id = 'eLoginRead'; add.insertAdjacentElement('afterend', b1); }
    var ser = document.getElementById('eSerial');
    if (ser && !document.getElementById('eRecRead')) { var host = ser.parentElement; var b2 = mk('קרא מדבקת מקליט מתמונה', irRec); b2.id = 'eRecRead'; host.append(b2); }
  })();
  /* "ערוך מערכות": פותח את העריכה ישר על לשונית המערכות */
  (function(){
    var b = document.getElementById('dSysEdit'); if (!b) return;
    b.addEventListener('click', function(){ var c = S.clients.get(UI.sel); if (!c) return; openEditor(c); setETab('sys'); });
  })();
