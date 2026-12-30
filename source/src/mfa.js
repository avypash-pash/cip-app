  /* ---------- אימות דו־שלבי (קוד מאפליקציית אימות), נדרש בכניסה חדשה ובכל כמה ימים ---------- */
  function mfaDays(){ var d = 14; try { d = parseInt(localStorage.getItem('cip-mfa-days'), 10) || 14; } catch (e) {} return d; }
  function mfaErr(e){
    var c = (e && e.code) || '';
    if (/requires-recent-login/.test(c)) return 'צריך להתנתק ולהיכנס מחדש, ואז לנסות שוב';
    if (/unverified-email/.test(c)) return 'כתובת האימייל עוד לא אומתה. נשלח אליך מייל אימות';
    if (/operation-not-allowed|admin-restricted|configuration-not-found/.test(c)) return 'אימות דו־שלבי עוד לא הופעל בפרויקט (נדרש שדרוג Firebase ל־Identity Platform והפעלה)';
    if (/invalid-verification-code|code/.test(c)) return 'הקוד שגוי או שפג תוקפו';
    return 'הפעולה נכשלה';
  }
  function mfaOpen(){
    if (!window.FBX || !FBX.mfaCount) { toast('אימות דו־שלבי זמין רק בגרסה המחוברת לחשבון'); return; }
    var d = fieldDialog('אימות דו־שלבי'); if (!d) return;
    var msg = h('div', { class: 'muted', style: 'min-height:1.4em' });
    var n = FBX.mfaCount();
    if (n > 0) {
      var sel = h('select', { id: 'mfaDays' }, [7, 14, 30].map(function(v){ return h('option', { value: String(v), text: 'כל ' + v + ' ימים' }); }));
      sel.value = String(mfaDays());
      sel.addEventListener('change', function(){ try { localStorage.setItem('cip-mfa-days', sel.value); } catch (e) {} msg.textContent = 'נשמר'; });
      var off = h('button', { class: 'btn', type: 'button', text: 'בטל אימות דו־שלבי' }), armed = false;
      off.addEventListener('click', function(){
        if (!armed) { armed = true; off.textContent = 'לחץ שוב לאישור הביטול'; setTimeout(function(){ armed = false; off.textContent = 'בטל אימות דו־שלבי'; }, 6000); return; }
        FBX.mfaRemove().then(function(){ try { localStorage.removeItem('cip-mfa-at'); audLog('בוטל אימות דו־שלבי'); } catch (e) {} toast('האימות הדו־שלבי בוטל'); d.close(); }, function(e){ msg.textContent = mfaErr(e); });
      });
      d.box.append(h('div', { class: 'panel', text: 'פעיל ✓ הקוד נדרש בכל כניסה חדשה למכשיר, וגם מכל כניסה ישנה אחרי תקופה שתבחר. עד אז אין צורך להקליד קוד.' }), h('label', { text: 'לבקש קוד שוב' }), sel, msg, off, h('button', { class: 'btn ghost', type: 'button', text: 'סגור', on: { click: d.close } }));
      return;
    }
    var go = h('button', { class: 'btn primary', type: 'button', text: 'התחל הפעלה' });
    d.box.append(h('div', { class: 'panel', text: 'נדרשת אפליקציית אימות בטלפון (Google Authenticator או דומה). אחרי ההפעלה הכניסה לאפליקציה תדרוש סיסמה וקוד בן 6 ספרות, ואת הקוד תתבקש להקליד רק בכניסה חדשה או אחרי התקופה שתבחר.' }), go, msg);
    go.addEventListener('click', function(){
      go.disabled = true; msg.textContent = '';
      if (!FBX.emailVerified()) { FBX.verifyEmail().then(function(){ msg.textContent = 'נשלח אליך מייל אימות. אשר אותו, התנתק, היכנס מחדש וחזור לכאן'; }, function(e){ msg.textContent = mfaErr(e); go.disabled = false; }); return; }
      FBX.mfaStart().then(function(s){
        go.remove();
        var code = h('input', { id: 'mfaCode', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', placeholder: 'קוד בן 6 ספרות', dir: 'ltr' });
        var ok = h('button', { class: 'btn primary', type: 'button', text: 'אשר והפעל' });
        d.box.append(h('div', { class: 'panel' }, h('div', { text: '1. באפליקציית האימות בחר "הוסף חשבון" ו"הזנת מפתח ידנית".' }), h('div', { text: '2. הקלד את המפתח הבא:' }), h('div', { id: 'mfaKey', dir: 'ltr', style: 'font-family:monospace;font-size:1.1em;word-break:break-all;user-select:all;padding:8px;background:var(--soft,#eef)', text: s.key }), h('div', { text: '3. הקלד כאן את הקוד שהאפליקציה מציגה:' })), code, ok);
        ok.addEventListener('click', function(){
          ok.disabled = true;
          FBX.mfaEnroll(s.secret, code.value).then(function(){ try { localStorage.setItem('cip-mfa-at', String(Date.now())); audLog('הופעל אימות דו־שלבי'); } catch (e) {} toast('אימות דו־שלבי פעיל'); d.close(); }, function(e){ msg.textContent = mfaErr(e); ok.disabled = false; });
        });
      }, function(e){
        go.disabled = false;
        if (e && /requires-recent-login/.test(e.code || '') && FBX.reauth) {
          go.hidden = true; msg.textContent = 'לאבטחה, הקלד שוב את סיסמת החשבון ונמשיך';
          var pw = h('input', { id: 'mfaPw', type: 'password', autocomplete: 'current-password', placeholder: 'סיסמת החשבון' });
          var rb = h('button', { class: 'btn primary', type: 'button', text: 'אמת והמשך' });
          d.box.append(pw, rb);
          rb.addEventListener('click', function(){
            rb.disabled = true; msg.textContent = '';
            FBX.reauth(pw.value).then(function(){ pw.remove(); rb.remove(); go.hidden = false; go.click(); }, function(){ msg.textContent = 'הסיסמה שגויה'; rb.disabled = false; });
          });
          return;
        }
        msg.textContent = mfaErr(e);
      });
    });
  }
  (function(){ var b = document.getElementById('bMfa'); if (b) b.addEventListener('click', mfaOpen); })();

  /* התנתקות מהחשבון: חלון אישור אחד, אחר כך יציאה מלאה (כולל ניקוי ההתחברות השמורה בדפדפן). הנתונים נשארים בענן */
  (function(){
    var b = document.getElementById('bOut'); if (!b) return;
    b.addEventListener('click', function(){
      var d = fieldDialog('התנתקות מהחשבון'); if (!d) return;
      var go = h('button', { class: 'btn primary', type: 'button', text: 'התנתק עכשיו' }), msg = h('div', { class: 'muted' });
      d.box.append(h('div', { class: 'panel', text: 'אחרי ההתנתקות תצטרך להיכנס שוב עם אימייל וסיסמה' + ((window.FBX && FBX.mfaCount && FBX.mfaCount() > 0) ? ' וקוד אימות' : '') + '. הנתונים נשארים שמורים בחשבון בענן, ומפתח ההצפנה יוסר מהמכשיר הזה.' }), go, msg, h('button', { class: 'btn ghost', type: 'button', text: 'ביטול', on: { click: d.close } }));
      go.addEventListener('click', function(){
        go.disabled = true; msg.textContent = 'מתנתק...';
        try { audLog('התנתקות מהחשבון'); } catch (e) {}
        var fin = function(){
          try { VC.key = null; vcIdb('readwrite', function(st){ return st.delete('vc'); }).catch(function(){}); } catch (e) {}
          try { sessionStorage.removeItem('cip-alive'); localStorage.removeItem('cip-sess'); } catch (e) {}
          var go2 = function(){ location.replace(location.pathname); };
          try { var rq = indexedDB.deleteDatabase('firebaseLocalStorageDb'); rq.onsuccess = rq.onerror = rq.onblocked = go2; setTimeout(go2, 1500); } catch (e) { go2(); }
        };
        setTimeout(function(){ try { FBX.signOut().then(fin, fin); } catch (e) { fin(); } }, 600);
      });
    });
  })();
