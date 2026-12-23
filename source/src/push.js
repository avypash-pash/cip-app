  /* ---------- התראות בטאבלט (סיכום משימות יומי) ---------- */
  (function(){
    var st = document.createElement('style');
    st.textContent = [
      '#pushDlg{position:fixed;inset:0;z-index:90;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(16px,env(safe-area-inset-top,0px)) 14px 24px}',
      '#pushDlg .box{background:#fff;color:#12263f;width:min(620px,100%);border-radius:22px;padding:22px;margin-top:6vh;font-family:"Heebo","Assistant","Segoe UI",Arial,sans-serif}',
      '#pushDlg h3{margin:0 0 6px;font-size:1.3rem}',
      '#pushDlg .sub{color:#5b6b7c;font-size:.95rem;margin-bottom:12px}',
      '#pushDlg label{display:block;font-weight:700;margin-top:10px}',
      '#pushDlg input{box-sizing:border-box;width:100%;min-height:46px;border:0;border-bottom:1.5px solid #b9c6d2;background:transparent;padding:8px 2px;font:inherit;direction:ltr;text-align:left;color:#12263f}',
      '#pushDlg .acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:18px}',
      '#pushDlg .acts .btn{min-height:50px;border-radius:14px;justify-content:center}',
      '#pushDlg .ok{color:#2e8b57;font-weight:700}#pushDlg .err{color:#a63d2a;margin-top:10px}'
    ].join('');
    document.head.appendChild(st);
  })();
  async function pushOpen(){
    var old = document.getElementById('pushDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'pushDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    var sup = !!(window.FBX && FBX.push && await FBX.push.supported());
    var draw = function(msg, bad){
      box.textContent = '';
      var s = sup ? FBX.push.state() : { perm: 'unsupported', on: false }, vk = '';
      try { vk = localStorage.getItem('cip-vapid') || ''; } catch (e) {}
      box.append(h('h3', { text: 'התראות בטאבלט' }), h('div', { class: 'sub', text: 'כל יום בשמונה בבוקר תקבל התראה עם המשימות של היום, גם כשהאפליקציה סגורה.' }));
      if (!sup) { box.append(h('div', { class: 'err', text: 'הדפדפן הזה לא תומך בהתראות. בטאבלט צריך Chrome, ועדיף להתקין את האתר כאפליקציה.' })); }
      else if (s.perm === 'denied') box.append(h('div', { class: 'err', text: 'ההתראות חסומות לאתר. בכרום: סמל המנעול ליד הכתובת ← הרשאות ← התראות ← אפשר.' }));
      else {
        box.append(h('div', { class: s.on ? 'ok' : 'sub', text: s.on ? 'ההתראות פעילות במכשיר הזה.' : 'ההתראות עוד לא מופעלות במכשיר הזה.' }));
        if (!s.on) box.append(h('label', { text: 'מפתח התראות (Web Push key pair מ־Firebase)' }), h('input', { id: 'pushKey', value: vk, placeholder: 'מתחיל ב־B…', autocomplete: 'off', spellcheck: 'false' }));
      }
      if (msg) box.append(h('div', { class: bad ? 'err' : 'ok', text: msg }));
      var acts = h('div', { class: 'acts' });
      if (sup && s.perm !== 'denied') {
        if (!s.on) acts.append(h('button', { class: 'btn primary', type: 'button', text: 'הפעל התראות', on: { click: async function(){
          var k = ($('#pushKey').value || '').trim();
          if (k.length < 60) { draw('חסר מפתח התראות. מפיקים אותו ב־Firebase: Project settings ← Cloud Messaging ← Web Push certificates.', true); return; }
          try { localStorage.setItem('cip-vapid', k); } catch (e) {}
          try { await FBX.push.enable(k); draw('ההתראות הופעלו.'); } catch (e) { draw(e && e.code === 'denied' ? 'לא אושרה הרשאת התראות.' : 'ההפעלה נכשלה: ' + String((e && (e.code || e.message)) || '').slice(0, 120), true); }
        } } }));
        else {
          acts.append(h('button', { class: 'btn primary', type: 'button', text: 'התראת בדיקה', on: { click: async function(){
            try { var reg = await navigator.serviceWorker.ready; await reg.showNotification('C.I.P', { body: 'בדיקה: ההתראות מגיעות לטאבלט הזה.', icon: 'logo-192.png', lang: 'he', dir: 'rtl', tag: 'cip-test' }); draw('נשלחה התראת בדיקה.'); } catch (e) { draw('הבדיקה נכשלה.', true); }
          } } }));
          acts.append(h('button', { class: 'btn', type: 'button', text: 'כבה התראות', on: { click: async function(){ await FBX.push.disable(); draw('ההתראות כובו.'); } } }));
        }
      }
      acts.append(h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }));
      box.append(acts);
    };
    draw();
  }
  (function(){ var b = $('#bPush'); if (b) b.addEventListener('click', function(){ var mn = $('#menu'); if (mn) mn.open = false; pushOpen(); }); })();
