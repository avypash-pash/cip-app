
  /* ---------- שאל את Claude: שיחה חופשית מתוך המערכת ---------- */
  var ASKK = 'cip-ask-hist';
  var ASK = { msgs: [], busy: false };
  try { ASK.msgs = (JSON.parse(localStorage.getItem(ASKK) || '[]') || []).filter(function(m){ return m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'); }).slice(-30); } catch (e) { ASK.msgs = []; }
  function askSave(){ try { localStorage.setItem(ASKK, JSON.stringify(ASK.msgs.slice(-30))); } catch (e) {} }
  function askStats(){
    var st = JSON.parse(JSON.stringify(advisorStats()));
    (function strip(o){ if (!o || typeof o !== 'object') return; Object.keys(o).forEach(function(k){ if (/title/i.test(k)) delete o[k]; else strip(o[k]); }); })(st);
    return st;
  }
  var ASK_SYS = 'אתה עוזר אישי של בעל עסק קטן בישראל (C.I.P) שמתקין מצלמות אבטחה, אזעקות ואינטרקומים, ועובד לבד. ענה בעברית, בקצרה ובצורה מעשית. אפשר לשאול אותך על התקנות ותקלות, על מערכות (מצלמות, מקליטים, רשת, אזעקות), על ניהול העסק ועל המערכת שהוא משתמש בה לניהול לקוחות, משימות, הצעות מחיר וחשבוניות. אל תמציא עובדות: אם אינך בטוח, אמור זאת. אין לך גישה לשמות לקוחות או לסיסמאות ואין לבקש אותם.';
  function askOpen(){
    var old = document.getElementById('askOv'); if (old) { old.remove(); return; }
    var log = h('div', { id: 'askLog', style: 'flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px', role: 'log', 'aria-live': 'polite' });
    var ta = h('textarea', { id: 'askIn', rows: '2', placeholder: 'שאל כל שאלה…', 'aria-label': 'שאלה', style: 'flex:1;min-width:0;resize:none;font:inherit;padding:10px 12px;border:1px solid var(--line,#ccd);border-radius:12px' });
    var send = h('button', { class: 'btn primary', type: 'button', text: 'שלח' });
    var ctx = h('input', { type: 'checkbox', id: 'askCtx', checked: 'checked' }), deep = h('input', { type: 'checkbox', id: 'askDeep' });
    var newc = h('button', { class: 'btn sm ghost', type: 'button', text: 'שיחה חדשה' }), cls = h('button', { class: 'btn sm ghost', type: 'button', text: 'סגור' });
    var ov = h('div', { id: 'askOv', role: 'dialog', 'aria-label': 'שאל את Claude', style: 'position:fixed;right:10px;bottom:calc(146px + env(safe-area-inset-bottom,0px));width:min(460px,calc(100vw - 20px));height:min(64vh,560px);z-index:92;background:var(--bg,#fff);color:var(--ink,#12263f);display:flex;flex-direction:column;border:1px solid var(--line,#dde);border-radius:16px;box-shadow:0 8px 32px rgba(10,25,45,.35);overflow:hidden' },
      h('div', { style: 'display:flex;align-items:center;gap:10px;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line,#dde)' }, h('b', { text: 'שאל את Claude' }), h('div', { style: 'display:flex;gap:8px' }, newc, cls)),
      log,
      h('div', { style: 'padding:8px 14px;display:flex;gap:14px;flex-wrap:wrap;font-size:.9em;border-top:1px solid var(--line,#dde)' },
        h('label', { style: 'display:flex;gap:6px;align-items:center' }, ctx, h('span', { text: 'צרף סיכום מספרי של המערכת (בלי שמות וסיסמאות)' })),
        h('label', { style: 'display:flex;gap:6px;align-items:center' }, deep, h('span', { text: 'תשובה מעמיקה (יקרה יותר)' }))),
      h('div', { style: 'display:flex;gap:8px;padding:8px 14px calc(10px + env(safe-area-inset-bottom,0px))' }, ta, send));
    var bubble = function(m){
      var me = m.role === 'user';
      return h('div', { style: 'align-self:' + (me ? 'flex-start' : 'flex-end') + ';max-width:92%;white-space:pre-wrap;word-break:break-word;padding:10px 12px;border-radius:14px;line-height:1.5;' + (me ? 'background:var(--blue,#0b3555);color:#fff' : 'background:var(--card,#f1f4f8);color:inherit;border:1px solid var(--line,#dde)'), text: m.content });
    };
    var paint = function(){ log.textContent = ''; if (!ASK.msgs.length) log.append(h('div', { class: 'muted', style: 'text-align:center;margin-top:20px', text: 'שאל על מערכות, תקלות, הצעות מחיר או על העסק. השיחה נשמרת רק בטאבלט הזה.' })); ASK.msgs.forEach(function(m){ log.append(bubble(m)); }); log.scrollTop = log.scrollHeight; };
    var go = async function(){
      var q = ta.value.trim(); if (!q || ASK.busy) return;
      if (typeof sampleFn !== 'function') { toast('העוזר לא זמין כרגע'); return; }
      ASK.busy = true; send.disabled = true; ta.value = '';
      ASK.msgs.push({ role: 'user', content: q }); askSave(); paint();
      var wait = h('div', { class: 'muted', text: 'חושב…', style: 'align-self:flex-end' }); log.append(wait); log.scrollTop = log.scrollHeight;
      try {
        var sys = ASK_SYS + (ctx.checked ? '\nסיכום מספרי של המערכת (ללא שמות וסיסמאות): ' + JSON.stringify(askStats()) : '');
        var r = await sampleFn(ASK.msgs.slice(-20), { cache: false, system: sys, modelTier: deep.checked ? 'complex' : 'default' });
        ASK.msgs.push({ role: 'assistant', content: (r && r.text) || '(אין תשובה)' + (r && r.truncated ? '' : '') }); if (r && r.truncated) ASK.msgs[ASK.msgs.length - 1].content += '\n\n[התשובה נקטעה. בקש "המשך"]';
      } catch (e) { ASK.msgs.pop(); ta.value = q; }
      ASK.busy = false; send.disabled = false; askSave(); paint(); try { ta.focus(); } catch (e2) {}
    };
    send.addEventListener('click', go);
    ta.addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } });
    newc.addEventListener('click', function(){ ASK.msgs = []; askSave(); paint(); });
    cls.addEventListener('click', function(){ ov.remove(); });
    document.addEventListener('keydown', function esc(e){ if (e.key === 'Escape' && document.getElementById('askOv')) { ov.remove(); } if (!document.getElementById('askOv')) document.removeEventListener('keydown', esc); });
    document.body.append(ov); paint(); setTimeout(function(){ try { ta.focus(); } catch (e) {} }, 60);
  }
  (function(){ var b = document.getElementById('bAsk'); if (b) b.addEventListener('click', function(){ var m = document.getElementById('menu'); if (m && m.removeAttribute) try { m.open = false; } catch (e) {} askOpen(); }); })();
  /* כפתור צף לשיחה עם Claude, מכל מסך */
  (function(){
    var st = document.createElement('style');
    st.textContent = '#askFab{position:fixed;right:12px;bottom:calc(82px + env(safe-area-inset-bottom,0px));z-index:91;width:56px;height:56px;border-radius:50%;border:0;background:var(--blue,#0b3555);color:#fff;font-size:26px;line-height:1;box-shadow:0 4px 14px rgba(10,25,45,.4);cursor:pointer;display:flex;align-items:center;justify-content:center}#askOv input[type=checkbox]{width:auto;min-width:0;flex:none;margin:0}#askOv label{width:auto;margin:0}#askFab:active{transform:scale(.94)}body:has(#lock:not([hidden])) #askFab,body:has(#fbGate:not([hidden])) #askFab{display:none}@media print{#askFab,#askOv{display:none!important}}';
    document.head.appendChild(st);
    var f = h('button', { id: 'askFab', type: 'button', 'aria-label': 'שאל את Claude', title: 'שאל את Claude', text: '💬' });
    f.addEventListener('click', askOpen);
    document.body.append(f);
  })();
