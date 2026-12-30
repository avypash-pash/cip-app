  /* ---------- תפריט הגדרות: קבוצות, תוויות קצרות, איקון אחיד ונקודת מצב ---------- */
  (function(){
    try {
      var ml = document.querySelector('#menu .menu-list'); if (!ml) return;
      var ok = function(t){ return /✓/.test(t) ? 'on' : 'off'; };
      var SM = {
        bDark: { ic: 'moon' }, bFinger: { ic: 'finger', lab: function(t){ return ['טביעת אצבע', /^כבה/.test(t) ? 'on' : 'off']; } },
        bLock: { ic: 'lock' }, bSettings: { ic: 'building' }, bCatalog: { ic: 'box' }, bImp: { ic: 'doc' },
        bAsk: { ic: 'spark' }, bAdvisor: { ic: 'list' },
        bAKey: { ic: 'gear', lab: function(t){ return ['עוזרים בשרת', ok(t)]; } },
        bGConnect: { ic: 'cloud', lab: function(t){ return ['Google Drive', /^חבר/.test(t) ? 'off' : 'on']; } },
        bEZ: { ic: 'doc', lab: function(t){ var m = t.match(/\(([^)]+)\)/); return ['EasyCount' + (m && m[1] === 'בדיקה' ? ' · בדיקה' : ''), ok(t)]; } },
        bSrv: { ic: 'refresh', lab: function(){ return ['בדיקת שרת מאובטח']; } },
        bPush: { ic: 'bell', lab: function(){ return ['התראות יומיות']; } },
        bBackup: { ic: 'download' }, bRestore: { ic: 'restore' }, bBin: { ic: 'trash' },
        bBkPw: { ic: 'lock', lab: function(t){ return ['סיסמת גיבוי', ok(t)]; } },
        bDrive: { ic: 'cloud' }, bSyncNow: { ic: 'refresh' }, bDriveRestore: { ic: 'restore' },
        bOut: { ic: 'lock', lab: function(){ return ['התנתקות מהחשבון']; } },
        bMfa: { ic: 'lock', lab: function(){ return ['אימות דו־שלבי']; } },
        bAud: { ic: 'check', lab: function(){ return ['יומן אבטחה']; } },
        bVc: { ic: 'lock', lab: function(t){ return [(window.VCX ? VCX.label() : 'הצפנת סיסמאות בענן'), /✓/.test(t) ? 'on' : 'off']; } },
        bCpAu: { ic: 'check', lab: function(){ return ['בדיקת קישורי לקוחות']; } }
      };
      if (SM.bSmart) SM.bSmart.lab = function(){ return ['C.I.P Smart']; };
      var G = [['תצוגה ואבטחה', ['bDark', 'bFinger', 'bLock']], ['העסק', ['bSettings', 'bCatalog', 'bImp']], ['עוזרים', ['bAsk', 'bAdvisor', 'bAKey']],
        ['חיבורים', ['bGConnect', 'bEZ', 'bSrv', 'bPush']], ['גיבוי', ['bBackup', 'bRestore', 'bBin', 'bBkPw', 'bVc', 'bAud', 'bMfa', 'bOut', 'bDrive', 'bSyncNow', 'bDriveRestore', 'autoWrap', 'driveInfo']], ['בדיקות', ['bCpAu']]];
      function item(b){
        var f = SM[b.id]; if (!f || b.querySelector(':scope > .smt')) return;
        var raw = (b.textContent || '').trim(), r = f.lab ? f.lab(raw) : [raw];
        b.textContent = ''; b.title = raw;
        if (typeof iconSvg === 'function') { b.append(iconSvg(f.ic)); b.classList.add('hasic'); }
        var sp = document.createElement('span'); sp.className = 'smt'; sp.textContent = r[0]; b.append(sp);
        if (r[1]) { var d = document.createElement('i'); d.className = 'smd ' + r[1]; b.append(d); }
      }
      function arrange(){
        Object.keys(SM).forEach(function(id){ var b = document.getElementById(id); if (b) item(b); });
        var oa = document.getElementById('bAdvisor'); if (oa) oa.style.display = 'none';
        var want = [];
        G.forEach(function(g){ want.push('h:' + g[0]); g[1].forEach(function(id){ want.push(id); }); });
        var cur = [].map.call(ml.children, function(e){ return e.classList.contains('smh') ? 'h:' + e.textContent : e.id; }).filter(function(x){ return want.indexOf(x) >= 0; });
        var wantNow = want.filter(function(x){ return x.indexOf('h:') === 0 ? cur.indexOf(x) >= 0 || true : !!document.getElementById(x); });
        var same = cur.length === wantNow.length && cur.every(function(x, i){ return x === wantNow[i]; });
        if (same) return;
        var tail = [].filter.call(ml.children, function(e){ return !e.classList.contains('smh') && want.indexOf(e.id) < 0; });
        G.forEach(function(g){
          var h = [].find.call(ml.children, function(e){ return e.classList.contains('smh') && e.textContent === g[0]; });
          if (!h) { h = document.createElement('div'); h.className = 'smh'; h.textContent = g[0]; }
          ml.append(h);
          g[1].forEach(function(id){ var e = document.getElementById(id); if (e) ml.append(e); });
        });
        tail.forEach(function(e){ ml.append(e); });
      }
      var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(arrange, 60); }).observe(ml, { childList: true, subtree: true, characterData: true });
      setTimeout(arrange, 300);
      var st = document.createElement('style');
      st.textContent = '#menu .menu-list .smh{grid-column:1/-1;padding:12px 6px 4px;font-size:.78rem;font-weight:700;letter-spacing:.04em;color:#8392a2}#menu .menu-list .smd{display:inline-block;flex:none;width:9px;height:9px;border-radius:50%;margin-inline-start:auto;background:#c4ccd4}#menu .menu-list .smd.on{background:#1f9d55}';
      document.head.append(st);
    } catch (e) {}
  })();
