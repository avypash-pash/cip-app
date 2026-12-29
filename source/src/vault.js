
  /* ---------- כספת: סיסמאות לקוחות מוסתרות עד אימות (טביעת אצבע / נעילת מסך, או סיסמת הכניסה) ---------- */
  var VAULT = { until: 0, t: 0, busy: null, ttl: 180000 };
  var VSEC = '#eSysPass,#eCamPass,#eAppPass,#eAlMain,#eAlInst,#eIcPass,#eRtPass,.lg-p,.icd-p,.x-sysPass,.x-camPass,.x-appPass';
  function vaultOpen(){ return Date.now() < VAULT.until; }
  function vaultSet(){ VAULT.until = Date.now() + VAULT.ttl; document.body.classList.add('vlt'); clearTimeout(VAULT.t); VAULT.t = setTimeout(vaultLock, VAULT.ttl + 100); }
  function vaultLock(){
    VAULT.until = 0; clearTimeout(VAULT.t); document.body.classList.remove('vlt');
    try { UI.reveal = {}; var cv = document.getElementById('v-clients'); if (cv && !cv.hidden) renderDetail(); } catch (e) {}
  }
  document.addEventListener('visibilitychange', function(){ if (document.hidden) vaultLock(); });
  function vaultAsk(mode){
    return new Promise(function(res){
      var old = document.getElementById('vltDlg'); if (old) old.remove();
      var done = function(v){ ov.remove(); res(v); };
      var msg = h('div', { class: 'vmsg', role: 'alert', 'aria-live': 'polite' });
      var body = h('div', { class: 'vbox' }), ov = h('div', { id: 'vltDlg', role: 'dialog', 'aria-label': 'אימות לצפייה בסיסמאות' }, body);
      var btn = function(txt, fn, cls){ return h('button', { class: 'btn ' + (cls || 'ghost'), type: 'button', text: txt, on: { click: fn } }); };
      var showPw = function(){
        body.textContent = '';
        var pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'סיסמת הכניסה לאפליקציה', 'aria-label': 'סיסמת כניסה' });
        var go = async function(){
          var v = pw.value; if (!v) return;
          var ok = false;
          try { var em = (window.FBX && FBX.user && FBX.user() && FBX.user().email) || (auStored() || {}).e || ''; ok = window.FBX && FBX.verify ? await FBX.verify(em, v) : false; } catch (e) { ok = false; }
          if (ok) done(true); else { msg.textContent = 'הסיסמה שגויה'; pw.value = ''; pw.focus(); }
        };
        pw.addEventListener('keydown', function(e){ if (e.key === 'Enter') go(); });
        body.append(h('b', { text: 'אימות לצפייה בסיסמאות' }), pw, msg, btn('אשר', go, 'primary'), btn('ביטול', function(){ done(false); }));
        setTimeout(function(){ try { pw.focus(); } catch (e) {} }, 60);
      };
      var showFp = function(){
        body.textContent = '';
        body.append(h('b', { text: 'אימות לצפייה בסיסמאות' }), h('div', { class: 'muted', text: 'אפשר להשתמש בטביעת אצבע או בנעילת המסך של הטאבלט. האימות נשמר לכמה דקות.' }), msg,
          btn('אימות בטביעת אצבע / נעילת מסך', async function(){
            try { await fpEnroll(); var r = await fpVerify(); if (r === true) { done(true); return; } msg.textContent = 'האימות נכשל. אפשר להשתמש בסיסמה.'; }
            catch (e) { try { localStorage.removeItem(FPK); } catch (e2) {} msg.textContent = 'לא ניתן להפעיל אימות במכשיר. אפשר להשתמש בסיסמה.'; }
          }, 'primary'),
          btn('סיסמת כניסה', showPw), btn('ביטול', function(){ done(false); }));
      };
      ov.addEventListener('click', function(e){ if (e.target === ov) done(false); });
      document.body.append(ov);
      if (mode === 'enroll') showFp(); else showPw();
    });
  }
  async function vaultAuth(){
    if (vaultOpen()) { vaultSet(); return true; }
    if (VAULT.busy) return VAULT.busy;
    VAULT.busy = (async function(){
      var ok = false;
      if (fpGet()) { try { ok = (await fpVerify()) === true; } catch (e) { ok = false; } if (!ok) ok = await vaultAsk('pw'); }
      else if (fpSupported()) ok = await vaultAsk('enroll');
      else ok = await vaultAsk('pw');
      if (ok) { vaultSet(); try { audLog('צפייה בסיסמאות לקוחות'); } catch (e) {} }
      return ok;
    })();
    try { return await VAULT.busy; } finally { VAULT.busy = null; }
  }
  window.VLT = { auth: vaultAuth, lock: vaultLock, open: vaultOpen };
  document.addEventListener('focusin', function(e){
    var t = e.target; if (!t || !t.matches || !t.matches(VSEC)) return;
    if (vaultOpen()) { vaultSet(); return; }
    try { t.blur(); } catch (e2) {}
    vaultAuth().then(function(ok){ if (ok) try { t.focus(); } catch (e3) {} });
  }, true);
  (function(){
    var st = document.createElement('style');
    st.textContent = 'body:not(.vlt) :is(' + VSEC + '){-webkit-text-security:disc}#vltDlg{position:fixed;inset:0;z-index:96;background:rgba(10,25,45,.55);display:flex;align-items:center;justify-content:center;padding:16px}#vltDlg .vbox{background:var(--bg,#fff);color:var(--ink,#12263f);border-radius:16px;padding:18px;width:min(380px,100%);display:grid;gap:12px;box-shadow:0 8px 32px rgba(10,25,45,.35)}#vltDlg .btn{width:100%;min-height:46px}#vltDlg input{width:100%;box-sizing:border-box;min-height:46px;font:inherit;padding:8px 12px;border:1px solid var(--line,#ccd);border-radius:12px}#vltDlg .vmsg{color:#b3261e;min-height:1.2em}';
    document.head.appendChild(st);
  })();
