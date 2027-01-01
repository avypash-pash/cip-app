import re,sys,json
SRC='/home/claude/work/field-board.html'
s=open(SRC,encoding='utf-8').read()
cfg=open('/home/claude/sa/firebase-config.json',encoding='utf-8').read().strip()
fb=open('/home/claude/sa/dist/fb.js',encoding='utf-8').read() if len(sys.argv)<2 else open(sys.argv[1],encoding='utf-8').read()

def rep(a,b):
    global s
    assert s.count(a)==1,('patch anchor missing',a[:60])
    s=s.replace(a,b)


rep('<button class="btn primary" type="submit" id="qSubmit">הפקה</button>','<button class="btn primary" type="submit" id="qSubmit">הפק</button>')
rep('<button class="btn sm primary" type="button" id="dQuote">הצעת מחיר</button>','<button class="btn sm primary" type="button" id="dQuote">הצעת מחיר</button>\n            <button class="btn sm" type="button" id="dPortal">קישור ללקוח</button>')
rep('<input id="dealTotal" type="number" min="0" step="any" inputmode="decimal" class="ltr"></div>','<input id="dealTotal" type="number" min="0" step="any" inputmode="decimal" class="ltr"><label class="chk dvchk" style="margin-top:8px"><input type="checkbox" id="dealVat" checked><span>הסכום כולל מע״מ</span></label></div>')
rep('<input id="eDeal" type="number" min="0" step="any" inputmode="decimal" class="ltr"></div>','<input id="eDeal" type="number" min="0" step="any" inputmode="decimal" class="ltr"><label class="chk dvchk" style="margin-top:8px"><input type="checkbox" id="eDealVat" checked><span>הסכום כולל מע״מ</span></label></div>')
rep("advisorRun().then(function(){ toast('יועץ המערכת עדכן את הרעיונות להיום'); }).catch(function(){});", "window.__quiet = 1; advisorRun().then(function(){ window.__quiet = 0; toast('יועץ המערכת עדכן את הרעיונות להיום'); }).catch(function(){ window.__quiet = 0; });")

rep("            for (var i = 0; i < cl.length; i++) await save('clients', cl[i]);\n            for (var j = 0; j < tk.length; j++) await save('tasks', tk[j]);\n            for (var k = 0; k < st.length; k++) await save('settings', st[k]);\n            for (var m = 0; m < pr.length; m++) await save('products', pr[m]);\n            for (var n2 = 0; n2 < qt.length; n2++) await save('quotes', qt[n2]);\n            for (var d2 = 0; d2 < dt.length; d2++) await save('debts', dt[d2]);\n            for (var p2 = 0; p2 < pj.length; p2++) await save('projects', pj[p2]);\n            for (var t2 = 0; t2 < tt.length; t2++) await save('tithe', tt[t2]);\n            toast('השחזור הסתיים');", "            var jobs = [['clients', cl, 'לקוחות'], ['tasks', tk, 'משימות'], ['settings', st, 'הגדרות ומחירונים'], ['products', pr, 'מוצרים'], ['quotes', qt, 'הצעות'], ['debts', dt, 'חובות'], ['projects', pj, 'פרויקטים'], ['tithe', tt, 'מעשרות']], rpt = [];\n            for (var ji = 0; ji < jobs.length; ji++) { var okn = 0; for (var jj = 0; jj < jobs[ji][1].length; jj++) { try { await save(jobs[ji][0], jobs[ji][1][jj]); okn++; } catch (e) {} } if (jobs[ji][1].length) rpt.push(jobs[ji][2] + ' ' + okn + '/' + jobs[ji][1].length); }\n            toast('השחזור הסתיים: ' + rpt.join(', '));")

rep("#menu[open]>.menu-list>.btn:hover{background:#f3f6f9;color:#12263f;border-color:#eef2f5}","#menu[open]>.menu-list>.btn{display:flex;align-items:center}\n#menu[open]>.menu-list>.btn::after{display:none!important}\n#menu[open]>.menu-list>.btn:hover{background:#f3f6f9;color:#12263f;border-color:#eef2f5}")
rep('<button class="tab" role="tab" id="tab-quote" data-view="quote" type="button">הצעת מחיר</button>','<button class="tab" role="tab" id="tab-quote" data-view="quote" type="button">הנהלת חשבונות</button>')
rep('<div class="panel"><h3>מי חייב לי</h3><ul class="list" id="hmDebts"></ul></div>','<div class="panel"><h3>מי חייב לי</h3><ul class="list" id="hmDebts"></ul></div>\n      <div class="panel"><h3>חשבוניות פתוחות</h3><ul class="list" id="hmInv"></ul></div>')
rep('<button class="tab" role="tab" id="tab-tithe" data-view="tithe" type="button">מעשרות</button>','<button class="tab" role="tab" id="tab-tithe" data-view="tithe" type="button">מעשרות</button>\n      <button class="tab" role="tab" id="tab-wk" data-view="wk" type="button">עובדים</button>')
rep('<div class="homegrid">\n      <div class="panel"><h3>היום שלי</h3>','<div class="homegrid">\n      <div class="panel wide" id="hmWk" hidden></div>\n      <div class="panel"><h3>היום שלי</h3>')
rep('<section id="v-pricelist" hidden>','<section id="v-wk" hidden></section>\n  <section id="v-pricelist" hidden>')
rep('<div><label for="tDue">תזכורת / מועד</label><input id="tDue" type="datetime-local"></div>','<div><label for="tDue">תזכורת / מועד</label><input id="tDue" type="datetime-local"></div>\n      <div class="t1"><label for="tBring">להביא (לא חובה)</label><input id="tBring" maxlength="200" placeholder="למשל: מקליט, כבל רשת 20 מ׳"></div>')

# 0. restore with full replace (no duplicates)
rep("""          h('button', { class: 'btn', type: 'button', text: 'ביטול', on: { click: function(){ box.hidden = true; } } })));
  }""", """          h('button', { class: 'btn', type: 'button', text: 'שחזר מוצרים בלבד', on: { click: async function(){
            box.hidden = true; toast('משחזר ' + pr.length + ' מוצרים…');
            var okp = 0;
            for (var pj3 = 0; pj3 < pr.length; pj3++) { try { await save('products', pr[pj3]); okp++; } catch (e) {} }
            toast('שוחזרו ' + okp + ' מוצרים מתוך ' + pr.length);
          } } }),
          h('button', { class: 'btn', type: 'button', text: 'שחזר משימות בלבד', on: { click: async function(){
            box.hidden = true; toast('משחזר ' + tk.length + ' משימות…');
            var okc = 0;
            for (var j = 0; j < tk.length; j++) { try { await save('tasks', tk[j]); okc++; } catch (e) {} }
            toast('שוחזרו ' + okc + ' משימות מתוך ' + tk.length);
          } } }),
          h('button', { class: 'btn', type: 'button', text: 'שחזר והחלף הכל', on: { click: async function(ev){
            var b = ev.currentTarget;
            if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = 'זה ימחק את מה שיש באתר ויטען את הגיבוי. לחץ שוב לאישור'; return; }
            box.hidden = true; toast('מנקה ומשחזר…');
            var kinds = ['clients', 'tasks', 'products', 'quotes', 'debts', 'projects', 'tithe'];
            for (var ki = 0; ki < kinds.length; ki++) { var ids = Array.from(S[kinds[ki]].keys()); for (var ii = 0; ii < ids.length; ii++) BIN.off = true; try { await remove(kinds[ki], ids[ii]); } finally { BIN.off = false; } }
            for (var i = 0; i < cl.length; i++) await save('clients', cl[i]);
            for (var j = 0; j < tk.length; j++) await save('tasks', tk[j]);
            for (var k = 0; k < st.length; k++) await save('settings', st[k]);
            for (var m = 0; m < pr.length; m++) await save('products', pr[m]);
            for (var n2 = 0; n2 < qt.length; n2++) await save('quotes', qt[n2]);
            for (var d2 = 0; d2 < dt.length; d2++) await save('debts', dt[d2]);
            for (var p2 = 0; p2 < pj.length; p2++) await save('projects', pj[p2]);
            for (var t2 = 0; t2 < tt.length; t2++) await save('tithe', tt[t2]);
            toast('השחזור הסתיים');
          } } }),
          h('button', { class: 'btn', type: 'button', text: 'ביטול', on: { click: function(){ box.hidden = true; } } })));
  }""")

# 1. lock-screen login now checks the Firebase password
rep("function auStored(){\n","function auStored(){\n    if (window.FBX) { var fu = FBX.user(); return fu ? { e: fu.email, s: '', h: 'fb', rs: '', rh: '' } : null; }\n")
rep("try { ok = e === String(st.e || '').toLowerCase() && (await pwHash(pw, st.s)) === st.h; } catch (x) {}",
    "try { ok = e === String(st.e || '').toLowerCase() && (window.FBX ? await FBX.verify(e, pw) : (await pwHash(pw, st.s)) === st.h); } catch (x) {}")
rep("link('שכחתי סיסמה', function(){ auShow('recover'); })",
    "link('שכחתי סיסמה', function(){ var em = ($('#auEmail').value || '').trim() || (auStored() || {}).e; FBX.reset(em).then(function(){ say('נשלח אליך מייל לאיפוס הסיסמה'); }, function(){ say('לא ניתן לשלוח מייל איפוס'); }); })")
rep("    var shEl = document.createElement('claude-share'); shEl.id = 'claudeShare'; if (ml) ml.insertBefore(shEl, ml.children[1] || null);\n","")
# 1b. Google Drive
rep("    var c = e && e.code;\n    if (c === 'approval_required'", "    var c = e && e.code;\n    if (c === 'gauth') return 'צריך להתחבר ל־Google Drive: הגדרות ← חבר Google Drive';\n    if (c === 'not_supported') return 'הפעולה ב־' + what + ' עוד לא זמינה בגרסה העצמאית';\n    if (c === 'approval_required'")
rep("if (mcp && driveOn() && (!m.liveFiles || getDirty())) scheduleDrive(3000);","if (mcp && driveOn() && window.GDRV.has() && (!m.liveFiles || getDirty())) scheduleDrive(3000);")
rep("setDirty(true);\n    if (!mcp || !driveOn()) return;","setDirty(true);\n    if (!mcp || !driveOn() || !window.GDRV.has()) return;")
rep('<button class="btn sm" id="bDrive" type="button" hidden>','<button class="btn sm" id="bGConnect" type="button">חבר Google Drive</button>\n          <button class="btn sm" id="bEZ" type="button">חיבור EasyCount</button>\n          <button class="btn sm" id="bImp" type="button">חשבוניות ספקים</button>\n          <button class="btn sm" id="bPush" type="button">התראות בטאבלט</button>\n          <button class="btn sm" id="bAKey" type="button">מפתח לעוזרים (Gemini או Claude)</button>\n          <button class="btn sm" id="bSrv" type="button">בדיקת חיבור לשרת מאובטח</button>\n          <button class="btn sm" id="bDrive" type="button" hidden>')
rep('<button class="btn sm" id="bEZ" type="button">חיבור EasyCount</button>','<button class="btn sm" id="bEZ" type="button">חיבור EasyCount</button>\n          <button class="btn sm" id="bBkPw" type="button">סיסמת גיבוי (הצפנה)</button>\n          <button class="btn sm" id="bCpAu" type="button">בדיקת הצפנת קישורי לקוחות</button>\n          <button class="btn sm" id="bVc" type="button">הפעלת הצפנת סיסמאות</button>\n          <button class="btn sm" id="bAud" type="button">יומן אבטחה</button>\n          <button class="btn sm" id="bBoard" type="button">חדר הנהלה לפיתוחים</button>\n          <button class="btn sm" id="bMfa" type="button">אימות דו־שלבי</button>\n          <button class="btn sm" id="bOut" type="button">התנתקות מהחשבון</button>')
rep('<button class="btn sm" id="bAdvisor" type="button">יועץ המערכת</button>','<button class="btn sm" id="bAsk" type="button">שאל את Claude</button>\n          <button class="btn sm" id="bAdvisor" type="button">יועץ המערכת</button>')
# 1c. separate Drive folder for the standalone site (and ignore Drive ids restored from the artifact)
rep("if (m.driveFolderId) return m.driveFolderId;","if (m.driveFolderIdX) return m.driveFolderIdX;")
rep("{ driveFolderId: id }","{ driveFolderIdX: id }")
rep("key = 'sub_' + name;","key = 'subx_' + name;")
rep("query: \"title = 'C.I.P' and mimeType","query: \"title = 'C.I.P - חיצוני' and mimeType")
rep("{ title: 'C.I.P', contentMimeType","{ title: 'C.I.P - חיצוני', contentMimeType")
rep("m0.liveFiles || {}","m0.liveFilesX || {}")
rep("liveFiles: live,","liveFilesX: live,")
rep("(!m.liveFiles || getDirty())","(!m.liveFilesX || getDirty())")
# 2. split out the main script so it can start after sign-in
# מק"ט בקטלוג המוצרים: שדה בטופס, בעריכה, ביבוא וביצוא מאקסל (ההתאמה מול חשבוניות ספקים נעשית לפי מק"ט ולא לפי שם)
rep('      <div><label for="cPrice">מחיר מכירה (₪)</label>','      <div><label for="cSku">מק״ט</label><input id="cSku" class="ltr" maxlength="60" placeholder="למשל: R650" autocomplete="off"></div>\n      <div><label for="cPack">יח׳ באריזה</label><input id="cPack" class="ltr" inputmode="numeric" maxlength="4" placeholder="1" autocomplete="off"></div>\n      <div><label for="cPrice">מחיר מכירה (₪)</label>')
rep('.catrow,.catadd{display:grid;grid-template-columns:1fr 100px 100px auto;','.catrow,.catadd{display:grid;grid-template-columns:1fr 120px 76px 100px 100px auto;')
rep('.catrow,.catadd{grid-template-columns:1fr 80px 80px auto}','.catrow,.catadd{grid-template-columns:repeat(4,minmax(0,1fr))}.catrow>:first-child,.catadd>:first-child,.catrow>:last-child,.catadd>:last-child{grid-column:1/-1}')

rep('          <button class="btn sm" id="bRestore" type="button">שחזור</button>\n','          <button class="btn sm" id="bRestore" type="button">שחזור</button>\n          <button class="btn sm" id="bBin" type="button">סל מחזור</button>\n')
rep('    <button class="btn" type="button" id="newTask" style="margin-bottom:14px">משימה חדשה</button>\n','    <button class="btn" type="button" id="newTask" style="margin-bottom:14px">משימה חדשה</button>\n    <button class="btn" type="button" id="pasteMsg" style="margin-bottom:14px;width:100%">הדבק הודעה</button>\n')
m=re.search(r'<script>\n(.*)\n</script>',s,re.S)
main=m.group(1)
assert '</script' not in main
head=s[:m.start()]
tail=s[m.end():]

gd=open('/home/claude/sa/src/gdrive.js',encoding='utf-8').read().replace('__CID__',open('/home/claude/sa/google-client.txt').read().strip())
shim = r"""
(function(){
  var DL = { save: function(o){ return new Promise(function(res, rej){ try {
    var b = o.data instanceof Blob ? o.data : new Blob([o.data]); var a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = o.filename; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500); res({}); } catch (e) { rej(e); } }); } };
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function mkDict(){
    if (!SR) return null;
    var rec = null, act = false, pc = function(){}, fc = function(){}, sc = function(){};
    return {
      active: function(){ return act; },
      start: function(){ return new Promise(function(res, rej){
        try { rec = new SR(); rec.lang = 'he-IL'; rec.interimResults = true; rec.continuous = true;
          rec.onresult = function(e){ var it = ''; for (var i = e.resultIndex; i < e.results.length; i++) { var r = e.results[i]; if (r.isFinal) fc({ text: r[0].transcript }); else it += r[0].transcript; } if (it) pc({ text: it }); };
          rec.onstart = function(){ act = true; sc({ state: 'listening' }); res(); };
          rec.onend = function(){ act = false; sc({ state: 'idle', reason: 'stopped' }); };
          rec.onerror = function(ev){ act = false; sc({ state: 'idle', reason: ev.error }); if (ev.error === 'not-allowed') rej({ code: 'not_granted' }); };
          rec.start(); } catch (e) { rej(e); } }); },
      stop: function(){ try { if (rec) rec.stop(); } catch (e) {} return Promise.resolve(); },
      onPartial: function(f){ pc = f; }, onFinal: function(f){ fc = f; }, onState: function(f){ sc = f; }
    };
  }
  var AK = { get: function(){ return ''; }, set: function(){ try { localStorage.removeItem('cip-ak'); } catch (e) {} }, ask: function(){ return false; } };
  try { localStorage.removeItem('cip-ak'); } catch (e) {}
  window.CIP_AK = AK;
  function smpCall(input, opts){
    opts = opts || {};
    var msgs = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    if (window.CIP_SRV && CIP_SRV.st && CIP_SRV.st.ai && window.FBX && FBX.fn) {
      return FBX.fn('ai', { messages: msgs, tier: opts.modelTier || '', model: opts.model || '', system: opts.system || '', images: opts.images || [] }).then(function(r){ return { text: r.text || '', truncated: !!r.truncated }; }, function(e){
        var c = String((e && e.code) || ''); throw { code: /resource-exhausted/.test(c) ? 'rate_limited' : (/permission|unauth/.test(c) ? 'not_granted' : 'error'), message: String((e && e.message) || 'שגיאת שרת').replace(/^functions\//, '') }; });
    }
    return Promise.reject({ code: 'not_granted', message: 'העוזר זמין רק דרך השרת המאובטח. בדוק את החיבור בהגדרות (בדיקת חיבור לשרת מאובטח)' });
  }
  function errBar(e){ if (window.__quiet) return; try { var d = document.getElementById('aiErr') || document.body.appendChild(document.createElement('div')); d.id = 'aiErr'; d.dir = 'rtl'; d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:100000;background:#7a1d1d;color:#fff;padding:12px 14px;border-radius:12px;font:14px sans-serif;direction:rtl'; d.textContent = 'שגיאת עוזר: ' + ((e && (e.message || e.code)) || 'לא ידוע') + ' (לחץ לסגירה)'; d.onclick = function(){ d.remove(); }; } catch (x) {} }
  var SMP = function(input, opts){ return smpCall(input, opts).catch(function(e){ errBar(e); throw e; }); };
  SMP.json = function(input, opts){ return smpCall(input, opts).catch(function(e){ errBar(e); throw e; }).then(function(r){
    var t = r.text.replace(/```json|```/g, ''), a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
    if (a < 0 || b < a) throw { code: 'bad_json', message: 'תשובה לא תקינה' };
    return JSON.parse(t.slice(a, b + 1)); }); };
  SMP.limits = async function(){ return { images: true, webSearch: false }; };
  var dict = mkDict();
  window.claude = { use: async function(n){
    if (n === 'sample') return SMP;
    if (n === 'db') return FBX.db;
    if (n === 'user') return { id: async function(){ return FBX.user() && FBX.user().uid; } };
    if (n === 'downloads') return DL;
    if (n === 'dictation') return dict;
    if (n === 'mcp') return window.CIP_MCP;
    return null;
  } };
})();
"""

gate = r"""
<style>
#fbGate{position:fixed;inset:0;z-index:99999;background:linear-gradient(180deg,#0b3550 0,#0b3550 35%,#f4f7fa 35%);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Heebo,Rubik,sans-serif}
#fbGate form{width:min(400px,100%);background:#fff;border-radius:22px;padding:28px 26px;box-shadow:0 18px 50px rgba(11,53,80,.22);display:flex;flex-direction:column;gap:12px;text-align:center;color:#0b3550}
#fbGate h2{margin:0;font-size:1.3rem}#fbGate input{font:inherit;padding:13px 14px;border:1px solid #cbd5e0;border-radius:12px;background:#f8fafc}
#fbGate button{font:inherit;padding:13px;border:0;border-radius:12px;background:#0b3550;color:#fff;font-weight:600;cursor:pointer}
#fbGate button.g{background:none;color:#0b3550;border:1px solid #0b3550;padding:6px 14px;font-weight:500;align-self:center}
#fbGate .e{color:#b3261e;min-height:1.2em;font-size:.95rem}
</style>
<div id="fbGate" dir="rtl" lang="he" hidden></div>
"""

loader = r"""
(function(){
  var MAIN = document.getElementById('appjs').textContent;
  function boot(fresh){ var g = document.getElementById('fbGate'); if (g) g.hidden = true; if (fresh) { try { sessionStorage.setItem('cip-alive', '1'); localStorage.setItem('cip-sess', String(Date.now())); } catch (e) {} }
    var sc = document.createElement('script'); sc.textContent = MAIN; document.body.appendChild(sc); wireG(); }
  function wireG(){ var ak = document.getElementById('bAKey'); if (ak) { var al = function(){ var sv = window.CIP_SRV && window.CIP_SRV.st; var tx = sv && sv.ai ? 'מפתח לעוזרים בשרת מאובטח ✓ (לחץ לבדיקה)' : 'העוזרים: לא מחובר לשרת (לחץ לבדיקה)'; if (ak.textContent !== tx) ak.textContent = tx; }; al(); setInterval(al, 3000); ak.onclick = function(){ if (window.CIP_SRV) window.CIP_SRV.check(true); }; } var sv0 = document.getElementById('bSrv'); if (sv0) sv0.onclick = function(){ if (window.CIP_SRV) window.CIP_SRV.check(true); }; var b = document.getElementById('bGConnect'); if (!b) return; function lab(){ var G = window.GDRV; var tx = G.has() ? 'Google Drive מחובר ✓ (עד ' + new Date(G.exp()).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) + ')' : (G.seen() ? 'Google Drive: ייחבר מחדש בלחיצה הבאה (לחץ לחיבור עכשיו)' : 'חבר Google Drive'); if (b.textContent !== tx) b.textContent = tx; } lab(); setInterval(lab, 5000); window.addEventListener('cip-drive-ok', lab);
    b.onclick = function(){ window.GDRV.connect().then(function(){ lab(); var s = document.getElementById('bSyncNow'); if (s) s.click(); }, function(){ var t = document.getElementById('toast'); if (t) { t.querySelector('span').textContent = 'החיבור ל־Google נכשל או בוטל'; t.classList.add('on'); setTimeout(function(){ t.classList.remove('on'); }, 2500); } }); }; }
  function gate(){
    var g = document.getElementById('fbGate'); g.hidden = false; g.textContent = '';
    var f = document.createElement('form'), err = document.createElement('div'); err.className = 'e';
    f.innerHTML = '<h2>כניסה ל־C.I.P</h2><input id="gEmail" type="email" name="username" placeholder="אימייל" autocomplete="username" dir="ltr"><input id="gPw" type="password" name="password" placeholder="סיסמה" autocomplete="current-password"><button type="submit">כניסה</button>';
    f.insertBefore(err, f.querySelector('button'));
    var rs = document.createElement('button'); rs.type = 'button'; rs.className = 'g'; rs.textContent = 'שכחתי סיסמה'; f.appendChild(rs);
    rs.onclick = function(){ var em = f.querySelector('#gEmail').value.trim(); if (!em) { err.textContent = 'הזן אימייל קודם'; return; } FBX.reset(em).then(function(){ err.textContent = 'נשלח אליך מייל לאיפוס הסיסמה'; }, function(){ err.textContent = 'לא ניתן לשלוח מייל איפוס'; }); };
    f.onsubmit = function(ev){ ev.preventDefault(); err.textContent = '';
      FBX.signIn(f.querySelector('#gEmail').value.trim(), f.querySelector('#gPw').value).then(function(){ boot(true); }, function(e){
        if (e && e.mfa) { mfaStep(e.mfa); return; }
        err.textContent = 'אימייל או סיסמה שגויים'; }); };
    g.appendChild(f);
  }
  function mfaStep(mfa){
    var g = document.getElementById('fbGate'); g.textContent = '';
    var f = document.createElement('form'), err = document.createElement('div'); err.className = 'e';
    f.innerHTML = '<h2>קוד אימות</h2><div>הקלד את הקוד בן 6 הספרות מאפליקציית האימות</div><input id="gCode" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="קוד" dir="ltr"><button type="submit">אימות</button>';
    f.insertBefore(err, f.querySelector('button'));
    f.onsubmit = function(ev){ ev.preventDefault(); err.textContent = '';
      FBX.mfaResolve(mfa, f.querySelector('#gCode').value).then(function(){ try { localStorage.setItem('cip-mfa-at', String(Date.now())); } catch (e) {} boot(true); }, function(){ err.textContent = 'הקוד שגוי או שפג תוקפו'; }); };
    g.appendChild(f); setTimeout(function(){ var c = f.querySelector('#gCode'); if (c) c.focus(); }, 50);
  }
  FBX.ready().then(function(u){
    if (!u) { gate(); return; }
    var n = 0, at = 0, days = 14; try { n = FBX.mfaCount ? FBX.mfaCount() : 0; at = +localStorage.getItem('cip-mfa-at') || 0; days = parseInt(localStorage.getItem('cip-mfa-days'), 10) || 14; } catch (e) {}
    if (n > 0 && Date.now() - at > days * 864e5) { FBX.signOut().then(gate, gate); return; }
    boot(false);
  }, function(){ gate(); });
})();
"""

# standalone: own Drive folders (ignore ids restored from the internal version, which drive.file cannot access)
for _a,_b in [("driveFolderId","xDriveFolderId"),("liveFiles","xLiveFiles")]:
    assert main.count(_a)>=1,_a
    main=main.replace(_a,_b)
_g="if (files.length < 100) {\n        var ids = {};"
assert main.count(_g)==1
main=main.replace(_g,"if (false) {\n        var ids = {};")
# products panel (and other floats) must close on every screen change, not only via setView; the + button adapts to the products panel
_sv="  function setViewNow(v, noPush){\n    if (UI.view && UI.view !== v) resetSearches();"
assert main.count(_sv)==1
main=main.replace(_sv,"  function setViewNow(v, noPush){\n    try { closeFloats(); } catch (e) {}\n    if (UI.view && UI.view !== v) resetSearches();")
_cx="    function ctxActs(){\n      var v = UI.view;"
assert main.count(_cx)==1
main=main.replace(_cx,"    function ctxActs(){\n      var v = UI.view;\n      if ($('#catalog') && !$('#catalog').hidden) return [['מוצר חדש', 'box', function(){ focusIn('#cName'); }]];")
# EasyCount: issue documents through the API (demo first), always after an explicit confirmation screen
_ezc=open('/home/claude/sa/src/ezc.js',encoding='utf-8').read()
_oi="  function openInvoice(c){"
assert main.count(_oi)==1
_acct=open('/home/claude/sa/src/acct.js',encoding='utf-8').read()
_mic=open('/home/claude/sa/src/mic.js',encoding='utf-8').read()
_imp=open('/home/claude/sa/src/imp.js',encoding='utf-8').read()
_wk=open('/home/claude/sa/src/wk.js',encoding='utf-8').read()
_qa=open('/home/claude/sa/src/qa.js',encoding='utf-8').read()
_pu=open('/home/claude/sa/src/push.js',encoding='utf-8').read()
_ca=open('/home/claude/sa/src/camauto.js',encoding='utf-8').read()
_ui=open('/home/claude/sa/src/ui.js',encoding='utf-8').read()+open('/home/claude/sa/src/lucide.js',encoding='utf-8').read()
_cp=open('/home/claude/sa/src/cp.js',encoding='utf-8').read()
_qd=open('/home/claude/sa/src/qd.js',encoding='utf-8').read()+open('/home/claude/sa/src/sr.js',encoding='utf-8').read()+open('/home/claude/sa/src/bk.js',encoding='utf-8').read()+open('/home/claude/sa/src/tc.js',encoding='utf-8').read()+open('/home/claude/sa/src/ask.js',encoding='utf-8').read()+open('/home/claude/sa/src/vault.js',encoding='utf-8').read()+open('/home/claude/sa/src/dw.js',encoding='utf-8').read()+open('/home/claude/sa/src/sm.js',encoding='utf-8').read()+open('/home/claude/sa/src/ev.js',encoding='utf-8').read()+open('/home/claude/sa/src/sales-visit.js',encoding='utf-8').read()+open('/home/claude/sa/src/field.js',encoding='utf-8').read()+open('/home/claude/sa/src/oneclick.js',encoding='utf-8').read()+open('/home/claude/sa/src/si.js',encoding='utf-8').read()+open('/home/claude/sa/src/ir.js',encoding='utf-8').read()+open('/home/claude/sa/src/recurring-faults.js',encoding='utf-8').read()+open('/home/claude/sa/src/bin.js',encoding='utf-8').read()+open('/home/claude/sa/src/rf-quote.js',encoding='utf-8').read()+open('/home/claude/sa/src/share.js',encoding='utf-8').read()+open('/home/claude/sa/src/income.js',encoding='utf-8').read()+open('/home/claude/sa/src/home.js',encoding='utf-8').read()+open('/home/claude/sa/src/promise.js',encoding='utf-8').read()+open('/home/claude/sa/src/debtbar.js',encoding='utf-8').read()+open('/home/claude/sa/src/photos.js',encoding='utf-8').read()+open('/home/claude/sa/src/vcrypt.js',encoding='utf-8').read()+open('/home/claude/sa/src/audit.js',encoding='utf-8').read()+open('/home/claude/sa/src/mfa.js',encoding='utf-8').read()+open('/home/claude/sa/src/board.js',encoding='utf-8').read()+open('/home/claude/sa/src/cal.js',encoding='utf-8').read()+open('/home/claude/sa/src/ideas.js',encoding='utf-8').read()+open('/home/claude/sa/src/quick.js',encoding='utf-8').read()+open('/home/claude/sa/src/guard.js',encoding='utf-8').read()+open('/home/claude/sa/src/ac.js',encoding='utf-8').read()+open('/home/claude/sa/src/topsearch.js',encoding='utf-8').read()+open('/home/claude/sa/src/handover.js',encoding='utf-8').read()+open('/home/claude/sa/src/batch1.js',encoding='utf-8').read()+open('/home/claude/sa/src/partial.js',encoding='utf-8').read()+open('/home/claude/sa/src/guides.js',encoding='utf-8').read()+open('/home/claude/sa/src/milestones.js',encoding='utf-8').read()+open('/home/claude/sa/src/extras.js',encoding='utf-8').read()+open('/home/claude/sa/src/route.js',encoding='utf-8').read()+open('/home/claude/sa/src/moremenu.js',encoding='utf-8').read()+open('/home/claude/sa/src/menuback.js',encoding='utf-8').read()

main=main.replace(_oi,_ezc+_mic+_acct+_imp+_qd+_wk+_qa+_cp+_ca+_pu+_ui+_oi)
_eb="h('a', { class: 'btn rust', href: EZ_URL, target: '_blank', rel: 'noopener', text: 'פתח ב־EZcount' }),"
assert main.count(_eb)==1
main=main.replace(_eb,"h('button', { class: 'btn rust', type: 'button', text: 'הפק', on: { click: function(){ ezStart(c, { name: F.name.value.trim(), email: F.email.value.trim(), taxId: F.taxId.value.trim(), address: F.address.value.trim(), phone: F.phone.value.trim(), t: calc() }, src.value); } } }),\n          ")
main=main.replace("h('h3', { text: 'חשבונית ל־EZcount' }),","h('h3', { text: 'חשבונית' }),")
_pp="h('p', { text: 'השדות מסודרים כמו ב־EZcount. פתח שם חשבונית מס חדשה, ולכל שדה לחץ כאן \"העתק\" והדבק אותו שם. ב־EZcount השאר את \"כולל מע״מ\" לא מסומן, כי המחירים כאן לפני מע״מ.' }),"
assert main.count(_pp)==1
main=main.replace(_pp,"h('p', { text: 'בדוק את הפרטים ולחץ הפק. לפני ההפקה תוצג תצוגה מקדימה לאישור. המחירים כאן לפני מע״מ.' }),")
# accounting (הנהלת חשבונות): replaces the quotes tab, new document screen, client-card invoice button opens it
def mrep(old,new):
    global main
    assert main.count(old)==1,('main anchor',old[:70])
    main=main.replace(old,new)

# בוררי מוצרים ולקוחות אחידים: מוצר חדש / לקוח חדש בכל מקום
mrep("    if (cur && S.products.has(cur)) pick.value = cur;\n    if ($('#catalog').hidden) return;","    pick.append(h('option', { value: '__newprod', text: '＋ מוצר חדש' }));\n    if (cur && S.products.has(cur)) pick.value = cur;\n    if ($('#catalog').hidden) return;")
mrep("    var p = S.products.get($('#qProd').value);\n    if (!p) { toast('בחר מוצר מהרשימה'); return; }","    if ($('#qProd').value === '__newprod') { productQuickAdd('', function(np){ renderCatalog(true); $('#qProd').value = np.id; $('#qAddProd').click(); }); return; }\n    var p = S.products.get($('#qProd').value);\n    if (!p) { toast('בחר מוצר מהרשימה'); return; }")
mrep("    prodList().forEach(function(x){ pick.append(h('option', { value: x.id, text: x.name + ' · מכירה '","    pick.append(h('option', { value: '__newprod', text: '＋ מוצר חדש' }));\n    prodList().forEach(function(x){ pick.append(h('option', { value: x.id, text: x.name + ' · מכירה '")
mrep("      var x = S.products.get(pick.value); if (!x) return;\n      var ls = pjLines(cur()).slice();","      if (pick.value === '__newprod') { pick.value = ''; productQuickAdd('', function(np){ var l2 = pjLines(cur()).slice(); l2.push({ id: newId(), name: np.name, qty: 1, price: Number(np.price) || 0, cost: Number(np.cost) || 0 }); put({ lines: l2 }, true); drawLines(); }); return; }\n      var x = S.products.get(pick.value); if (!x) return;\n      var ls = pjLines(cur()).slice();")
mrep("    var cs = h('select', { on: { change: function(e){ d.clientId = e.target.value; } } }, h('option', { value: '', text: 'ללא לקוח' }));","    var cs = h('select', { on: { change: function(e){ if (e.target.value === '__new') { e.target.value = d.clientId || ''; clientQuickAdd('', function(c){ d.clientId = c.id; renderAll(); }); return; } d.clientId = e.target.value; } } }, h('option', { value: '', text: 'ללא לקוח' }), h('option', { value: '__new', text: '＋ לקוח חדש' }));")

# הבטחת תשלום בחובות
mrep("      b.insertBefore(iconSvg(hit[1]), b.firstChild);\n      b.classList.add('hasic');","      if (hit[1] === 'plus') { var pfn = b.firstChild; if (pfn && pfn.nodeType === 3) pfn.nodeValue = pfn.nodeValue.replace(/^\\s*[+＋]\\s*/, ''); }\n      b.insertBefore(iconSvg(hit[1]), b.firstChild);\n      b.classList.add('hasic');")
mrep("clientId: $('#dbClient').value || '',","clientId: $('#dbClient').value || ((clientNamed(name) || {}).id || ''),")
mrep("        h('button', { class: 'btn sm ghost', type: 'button', text: 'ערוך', on: { click: function(){ DB.edit = d.id; DB.draft = {","        (!paid) ? h('button', { class: 'btn sm', type: 'button', text: d.promiseAt ? 'הבטיח ב־' + new Date(d.promiseAt + 'T12:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) : 'הבטיח לשלם', on: { click: function(){ promiseDialog(d, renderDebts); } } }) : null,\n        h('button', { class: 'btn sm ghost', type: 'button', text: 'ערוך', on: { click: function(){ DB.edit = d.id; DB.draft = {")
# שדה "להביא" במשימות
mrep("due: $('#tDue').value || '', repeat: $('#tRepeat').value || '', status:","due: $('#tDue').value || '', bring: ($('#tBring').value || '').trim().slice(0, 200), repeat: $('#tRepeat').value || '', status:")
mrep("$('#tStat').value = ''; $('#tTitle').value = '';","$('#tStat').value = ''; $('#tTitle').value = ''; $('#tBring').value = ''; $('#tClient').value = ''; $('#tCName').value = ''; $('#tSaveClient').checked = true;")
mrep("$('#cancelTask').addEventListener('click', function(){ $('#newTaskBox').hidden = true; });","$('#cancelTask').addEventListener('click', function(){ $('#newTaskBox').hidden = true; $('#tClient').value = ''; $('#tCName').value = ''; });")
mrep("inp('הערה', 'text', 'note', 'full'),","inp('הערה', 'text', 'note', 'full'),\n        inp('להביא', 'text', 'bring', 'full'),")
mrep("note: t.note || '', clientId: t.clientId || '', due: t.due || ''","note: t.note || '', bring: t.bring || '', clientId: t.clientId || '', due: t.due || ''")
mrep("note: (d.note || '').trim(),","note: (d.note || '').trim(), bring: (d.bring || '').trim().slice(0, 200),")
mrep("t.note ? h('div', { class: 't-note', text: t.note }) : null,","t.note ? h('div', { class: 't-note', text: t.note }) : null,\n        t.bring ? h('div', { class: 't-note', text: 'להביא: ' + t.bring }) : null,")
_o="h('div', { class: 'hmmain' }, h('div', { class: 't-title', text: t.title }), cc ? h('div', { class: 'muted', text: cc.name + (cc.address ? ' · ' + cc.address : '') }) : null),"
assert main.count(_o)==2
main=main.replace(_o,"h('div', { class: 'hmmain' }, h('div', { class: 't-title', text: t.title }), cc ? h('div', { class: 'muted', text: cc.name + (cc.address ? ' · ' + cc.address : '') }) : null, t.bring ? h('div', { class: 'muted', text: 'להביא: ' + t.bring }) : null),")

# מק"ט בקטלוג: לוגיקה (שמירה, עריכה, יבוא/יצוא אקסל)
mrep("""$('#cPrice').value || $('#cCost').value); }, save:""","""$('#cPrice').value || $('#cCost').value || $('#cSku').value.trim() || $('#cPack').value.trim()); }, save:""")
mrep("""  function addProduct(name, price, cost){""","""  function addProduct(name, price, cost, sku, pack){""")
mrep("""    if (cost !== undefined && cost !== '' && cost !== null && Number(cost) >= 0) upd.cost = Number(cost);
    save('products',""","""    if (cost !== undefined && cost !== '' && cost !== null && Number(cost) >= 0) upd.cost = Number(cost);
    var sk = String(sku == null ? '' : sku).trim().slice(0, 60); if (sk) upd.sku = sk;
    var pk = Math.floor(Number(pack)); if (pk > 1 && pk <= 1000) upd.pack = pk;
    save('products',""")
mrep("""if (addProduct(nm, pr, cs)) { if (had)""","""if (addProduct(nm, pr, cs, rows[i][3])) { if (had)""")
mrep("""if (addProduct($('#cName').value, $('#cPrice').value, $('#cCost').value)) { $('#cName').value = ''; $('#cPrice').value = ''; $('#cCost').value = '';""","""if (addProduct($('#cName').value, $('#cPrice').value, $('#cCost').value, $('#cSku').value, $('#cPack').value)) { $('#cName').value = ''; $('#cSku').value = ''; $('#cPack').value = ''; $('#cPrice').value = ''; $('#cCost').value = '';""")
mrep("""p.id + '|' + p.name + '|' + p.price + '|' + p.cost; }).join(';');""","""p.id + '|' + p.name + '|' + p.price + '|' + p.cost + '|' + p.sku + '|' + p.pack; }).join(';');""")
mrep("""placeholder: 'עלות', 'aria-label': 'מחיר עלות' });""","""placeholder: 'עלות', 'aria-label': 'מחיר עלות' });
      var sk = h('input', { class: 'ltr', value: p.sku || '', maxlength: '60', placeholder: 'מק״ט', 'aria-label': 'מק״ט' });
      var pk = h('input', { class: 'ltr', value: p.pack > 1 ? String(p.pack) : '', inputmode: 'numeric', maxlength: '4', placeholder: 'באריזה', 'aria-label': 'יחידות באריזה' });""")
mrep("""cost = cs.value === '' ? null : Number(cs.value);
        if (!name""","""cost = cs.value === '' ? null : Number(cs.value), sku = sk.value.trim().slice(0, 60), pack = Math.floor(Number(pk.value)) > 1 ? Math.min(1000, Math.floor(Number(pk.value))) : 0;
        if (!name""")
mrep("""cost === (p.cost == null ? null : Number(p.cost))) return;""","""cost === (p.cost == null ? null : Number(p.cost)) && sku === (p.sku || '') && pack === (p.pack > 1 ? Number(p.pack) : 0)) return;""")
mrep("""        if (cost === null) delete np.cost; else np.cost = cost;
        save('products', np);""","""        if (cost === null) delete np.cost; else np.cost = cost;
        if (sku) np.sku = sku; else delete np.sku;
        if (pack) np.pack = pack; else delete np.pack;
        save('products', np);""")
mrep("""n.addEventListener('change', commit); pr.addEventListener('change', commit); cs.addEventListener('change', commit);""","""n.addEventListener('change', commit); sk.addEventListener('change', commit); pk.addEventListener('change', commit); pr.addEventListener('change', commit); cs.addEventListener('change', commit);""")
mrep("""h('div', { class: 'catrow' }, n, pr, cs, confirmBtn""","""h('div', { class: 'catrow' }, n, sk, pk, pr, cs, confirmBtn""")
mrep("""var prods = [['מוצר', 'מחיר מכירה', 'מחיר עלות']]; prodList().forEach(function(pr){ prods.push([pr.name, pr.price, pr.cost == null ? '' : pr.cost]); });""","""var prods = [['מוצר', 'מחיר מכירה', 'מחיר עלות', 'מק״ט']]; prodList().forEach(function(pr){ prods.push([pr.name, pr.price, pr.cost == null ? '' : pr.cost, pr.sku || '']); });""")
mrep("        h('a', { class: 'btn sm', href: waLink(q), target: '_blank', rel: 'noopener', text: 'וואטסאפ', on: { click: function(){ markSent(q); } } }),","        h('a', { class: 'btn sm', href: waLink(q), target: '_blank', rel: 'noopener', text: 'וואטסאפ', on: { click: function(){ markSent(q); } } }),\n        h('button', { class: 'btn sm', type: 'button', text: 'קישור', title: 'קישור לאישור הלקוח', on: { click: function(){ qaOpen(q); } } }),")
mrep("  async function produceQuote(q){\n    await pdfQuote(q);\n    if (!q.sentAt) { q = Object.assign({}, q, { sentAt: Date.now() }); save('quotes', q); }\n    if (mcp) await quoteToDrive(q);\n  }","  async function produceQuote(q){ ezQuote(q); }")
main=main.replace("$('#qSubmit').textContent = 'הפקה';","$('#qSubmit').textContent = 'הפק';")
mrep("    saveFile('cip-backup-' + toDay(new Date()) + '.json', JSON.stringify(buildBackup(), null, 2), 'הגיבוי נשמר');",
     "    BKX.pack().then(function(t){ saveFile('cip-backup-' + toDay(new Date()) + '.enc.json', t, 'הגיבוי המוצפן נשמר'); }, function(e){ if (e && e.code === 'nopw') BKX.setPw(function(){ $('#bBackup').click(); }); else toast('ההצפנה נכשלה'); });")
mrep("{ key: 'json', title: 'CIP-data.json', args: { contentMimeType: 'application/json', textContent: JSON.stringify(buildBackup(), null, 2) } }",
     "{ key: 'json', title: 'CIP-data.json', args: { contentMimeType: 'application/json', textContent: BKX.live() } }")
mrep("      await driveUpload('CIP-backup-weekly-' + toDay(new Date()) + '.json', { contentMimeType: 'application/json', textContent: JSON.stringify(buildBackup(), null, 2) }, 'גיבויים שבועיים');",
     "      await bkRun(false);")
mrep("    if (m.lastWeekly && Date.now() - m.lastWeekly < 7 * 86400000) return;", "    if (!bkDue()) return;")
mrep("(m.lastWeekly ? ' · גיבוי שבועי: ' + fmt(new Date(m.lastWeekly)) : '')", "(bkMeta().at ? ' · גיבוי יומי: ' + fmt(new Date(bkMeta().at)) : ' · גיבוי יומי: טרם')")
mrep("      await driveUpload(name, { contentMimeType: 'application/json', textContent: JSON.stringify(buildBackup(), null, 2) });\n      save('settings', Object.assign({ id: 'main' }, S.settings.get('main') || {}, { lastDrive: Date.now() }));",
     "      var dbt; try { dbt = await BKX.pack(); } catch (e0) { driveBusy = false; if (e0 && e0.code === 'nopw') BKX.setPw(function(){ $('#bDrive').click(); }); else toast('ההצפנה נכשלה'); return; }\n      await driveUpload(name.replace(/\\.json$/, '.enc.json'), { contentMimeType: 'application/json', textContent: dbt });\n      save('settings', Object.assign({ id: 'main' }, S.settings.get('main') || {}, { lastDrive: Date.now() }));")
mrep("  function restoreFromText(txt){\n      var o;\n      try { o = JSON.parse(txt); }",
     "  function restoreFromText(txt){\n      try { audLog('שחזור מגיבוי'); } catch (e) {}\n      var o, o0 = null; try { o0 = JSON.parse(txt); } catch (e0) {}\n      if (o0 && o0.app === 'cip-field-board-enc') { BKX.ask(o0).then(function(pt){ if (pt) restoreFromText(pt); }); return; }\n      try { o = JSON.parse(txt); }")
mrep("      h('div', { class: 't-actions' },\n        h('button', { class: 'btn sm ghost', type: 'button', text: OPENT === t.id ? 'סגור פרטים' : 'פרטים',",
     "      h('div', { class: 't-actions' },\n        taskClientOf(t) ? h('button', { class: 'btn sm primary', type: 'button', text: 'כרטיס לקוח', on: { click: function(){ openClientFromTask(t); } } }) : null,\n        h('button', { class: 'btn sm ghost', type: 'button', text: OPENT === t.id ? 'סגור פרטים' : 'פרטים',")
mrep("      h('div', { class: 'qact' },\n        h('button', { class: 'btn sm ghost', type: 'button', text: 'שמור כמוצר',",
     "      h('div', { class: 'qact' },\n        h('button', { class: 'btn sm ghost qpk', type: 'button', text: 'מהקטלוג', on: { click: function(){ qRowPick(row); } } }),\n        h('button', { class: 'btn sm ghost', type: 'button', text: 'שמור כמוצר',")

main=main.replace("h('button', { class: 'btn sm', type: 'button', text: 'הפקה', on: { click: function(){ produceQuote(q); } } }),","h('button', { class: 'btn sm', type: 'button', text: (q.ez && q.ez.mode === 'real' ? 'הופק ' + q.ez.num : 'הפק'), on: { click: function(){ produceQuote(q); } } }),")
mrep("    var out = [];\n    if (q.status === 'approved') out.push(","    var out = qaChips(q);\n    if (q.status === 'approved') out.push(")
mrep("    auMirror(); auDecide();","    try { qaSync(); } catch (e) {}\n    auMirror(); auDecide();")
mrep("    var stEl = $('#dSteps'); stEl.textContent = '';","    try { flRender(c); } catch (e) {}\n    try { dsBal(c); } catch (e) {}\n    var stEl = $('#dSteps'); stEl.textContent = '';")
mrep("    save('quotes', q); bumpNext(num); autoCatalog(q.rows);","    save('quotes', q); bumpNext(num); autoCatalog(q.rows); try { qdDone(); } catch (e) {}")

mrep("total = Number(c.dealTotal) || 0;\n    var totals = [];","total = dealIncl(c);\n    var totals = [];")
# --- אינטרקום: "ראשי" לפאנל/מסך + שדה מיקום למסכים בלבד ---
mrep("    ICF.forEach(function(f){ grid.append(h('div', f[0] === 'note' ? { class: 'full' } : {}, h('label', { text: f[1] }), h('input', { class: 'icd-' + f[0] + ' ' + f[2], value: v[f[0]] || '', autocomplete: 'off', spellcheck: 'false' }))); });",
     "    ICF.forEach(function(f){ grid.append(h('div', f[0] === 'note' ? { class: 'full' } : {}, h('label', { text: (kind === 'מסך' && f[0] === 'n') ? 'שם' : f[1] }), h('input', { class: 'icd-' + f[0] + ' ' + f[2], value: v[f[0]] || '', autocomplete: 'off', spellcheck: 'false' })));\n      if (f[0] === 'n' && kind === 'מסך') grid.append(h('div', {}, h('label', { text: 'מיקום' }), h('input', { class: 'icd-loc', value: v.loc || '', autocomplete: 'off', spellcheck: 'false' }))); });\n    var mainCb = h('input', { type: 'checkbox', class: 'icd-main' }); mainCb.checked = !!v.main;\n    grid.append(h('label', { class: 'chk full' }, mainCb, h('span', { text: kind === 'מסך' ? 'מסך ראשי' : 'פאנל ראשי' })));")
mrep("      var o = {}; ICF.forEach(function(f){ o[f[0]] = $('.icd-' + f[0], card).value.trim(); });\n      if (ICF.some(function(f){ return o[f[0]]; })) out.push(o);",
     "      var o = {}; ICF.forEach(function(f){ o[f[0]] = $('.icd-' + f[0], card).value.trim(); });\n      var lcEl = $('.icd-loc', card); if (lcEl && lcEl.value.trim()) o.loc = lcEl.value.trim();\n      var mnEl = $('.icd-main', card); if (mnEl && mnEl.checked) o.main = true;\n      if (o.loc || ICF.some(function(f){ return o[f[0]]; })) out.push(o);")
mrep("        var nm = kind + ' · ' + (d.n || (i + 1));\n        if (d.m) icf.push(userF(nm + ' · דגם', d.m));",
     "        var nm = kind + ' · ' + (d.n || (i + 1)) + (d.main ? ' (ראשי)' : '');\n        if (d.loc) icf.push(fact(nm + ' · מיקום', d.loc));\n        if (d.m) icf.push(userF(nm + ' · דגם', d.m));")
mrep("title: 'אינטרקום · ' + kind + ' · ' + (d.n || (i + 1)), rows: [['דגם / מותג', d.m],",
     "title: 'אינטרקום · ' + kind + ' · ' + (d.n || (i + 1)) + (d.main ? ' (ראשי)' : ''), rows: [['מיקום', d.loc], ['דגם / מותג', d.m],")
# --- גיליונות Drive בלי סיסמאות (הסיסמאות נשארות באפליקציה ובגיבוי המוצפן בלבד) ---
mrep("  function systemsTable(){\n    var rows = [['לקוח'", "  function systemsTable(){\n    var PWM = function(v){ return v ? '••• (באפליקציה בלבד)' : ''; };\n    var rows = [['לקוח'")
mrep("' · ' + (l.u || '') + ' / ' + (l.p || '') : ''); }).join(' ; ');", "' · ' + (l.u ? '•••' : '') + (l.p ? ' / •••' : '') : ''); }).join(' ; ');")
mrep("src.sysUser || src.camUser, src.sysPass, src.camPass, src.extIp, src.intIp, src.port, src.webPort, src.appUser, src.appPass,", "PWM(src.sysUser || src.camUser), PWM(src.sysPass), PWM(src.camPass), src.extIp, src.intIp, src.port, src.webPort, PWM(src.appUser), PWM(src.appPass),")
mrep("'ראשי: ' + (c.alMain || '') + ' | מתקין: ' + (c.alInst || '')", "PWM(c.alMain || c.alInst)")
mrep("'ראוטר', '', '', c.rtUser, c.rtPass,", "'ראוטר', '', '', PWM(c.rtUser), PWM(c.rtPass),")
mrep("c.icBrand || '', '', c.icUser, c.icPass,", "c.icBrand || '', '', PWM(c.icUser), PWM(c.icPass),")
mrep("'', d.u, d.p, '', d.ip, '', '', '', '', '', d.note]", "'', PWM(d.u), PWM(d.p), '', d.ip, '', '', '', '', '', d.note]")
mrep("camRows.push([c.name, 'מצלמות', l.n || '', l.ip || '', l.p || '']);", "camRows.push([c.name, 'מצלמות', l.n || '', l.ip || '', l.p ? '•••' : '']);")
mrep("l.n || '', l.ip || '', l.p || '']); }); });\n      [['פאנל חיצוני'", "l.n || '', l.ip || '', l.p ? '•••' : '']); }); });\n      [['פאנל חיצוני'")
mrep("camRows.push([c.name, 'אינטרקום · ' + g[0], d.n || '', d.ip || '', d.p || '']);", "camRows.push([c.name, 'אינטרקום · ' + g[0], d.n || '', d.ip || '', d.p ? '•••' : '']);")
mrep("['מערכות וסיסמאות', systemsTable()]", "['מערכות', systemsTable()]")
mrep("var camRows = [['לקוח', 'מערכת', 'מיקום / שם', 'כתובת IP', 'סיסמה']];", "var camRows = [['לקוח', 'מערכת', 'מיקום / שם', 'כתובת IP', 'סיסמה (באפליקציה בלבד)']];")
# --- כספת: צפייה/העתקה/ייצוא של סיסמאות רק אחרי אימות ---
mrep("        h('button', { class: 'btn sm ghost', type: 'button', text: on ? 'הסתר' : 'הצג', on: { click: function(){ UI.reveal[key] = !on; renderDetail(); } } }),\n        copyBtn(v)]);",
     "        h('button', { class: 'btn sm ghost', type: 'button', text: on ? 'הסתר' : 'הצג', on: { click: function(){ if (on) { UI.reveal[key] = false; renderDetail(); return; } vaultAuth().then(function(ok){ if (ok) { UI.reveal[key] = true; renderDetail(); } }); } } }),\n        h('button', { class: 'btn sm ghost', type: 'button', text: 'העתק', on: { click: function(){ vaultAuth().then(function(ok){ if (ok) copy(v); }); } } })]);")
mrep("  async function systemsXlsx(c, sink){\n    try {", "  async function systemsXlsx(c, sink){\n    if (!vaultOpen()) { vaultAuth().then(function(ok){ if (ok) systemsXlsx(c, sink); else if (sink) sink(null); }); return; }\n    try {")
mrep("  function systemsPdf(c, sink){\n    var secs = systemsSecs(c);", "  function systemsPdf(c, sink){\n    if (!vaultOpen()) { vaultAuth().then(function(ok){ if (ok) systemsPdf(c, sink); else if (sink) sink(null); }); return; }\n    var secs = systemsSecs(c);")
if len(sys.argv)>=2:
    mrep("  function wbSets(){", "  window.__wbSets = function(){ return wbSets(); };\n  function wbSets(){")
mrep("  setInterval(weeklyBackup, 3600000);", "  setInterval(weeklyBackup, 3600000);\n  window.addEventListener('cip-drive-ok', function(){ if (getDirty()) { clearTimeout(syncT); syncDrive(); } setTimeout(weeklyBackup, 1500); });")
_hm='  </section>\n  <section id="v-debts" hidden>'
assert head.count(_hm)==1
_a='          <div id="dNotes"></div>\n          </div>\n          <div data-pane="pay" hidden>'
assert head.count(_a)==1
head=head.replace(_a,'          <div id="dNotes"></div>\n          <style>#dSysEdit{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(85px + env(safe-area-inset-bottom,0px));z-index:36;width:56px;height:56px;min-height:0;padding:0;border-radius:50%;border:0;background:#e0661a;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 22px rgba(224,102,26,.45)}#dSysEdit svg{width:26px;height:26px}</style><button class="btn" type="button" id="dSysEdit" title="ערוך מערכות" aria-label="ערוך מערכות">ערוך מערכות</button>\n          </div>\n          <div data-pane="pay" hidden>')
head=head.replace(_hm,'    <div class="panel wide" id="hmEVp" style="margin-top:14px"><h3>יומן שטח</h3><div id="hmEV"></div></div>\n'+'    <div class="panel wide" style="margin-top:14px"><h3>סיכום</h3><div id="hmDW"></div></div>\n'+_hm)
mrep("    renderBring(); setTimeout(advisorAuto, 2500);","    renderBring(); try { dwRender(); } catch (e) {} try { evRender(); } catch (e) {} setTimeout(advisorAuto, 2500);")
mrep("    mine.forEach(function(t){ dt.append(taskRow(t, now)); });","    mine.forEach(function(t){ dt.append(taskRow(t, now)); });\n    try { if (typeof rfRender === 'function') rfRender(dt, mine, c.id); } catch (e) {}\n    try { if (typeof rfSuggest === 'function') rfSuggest(dt, mine, c.id); } catch (e) {}\n    try { if (typeof fieldClientHistory === 'function') fieldClientHistory(c); } catch (e) {}\n    try { if (typeof fieldClientBar === 'function') fieldClientBar(c); } catch (e) {}")
mrep("  function remove(kind, id){\n    S[kind].delete(id);","  function remove(kind, id){\n    if (kind === 'clients') { try { audLog('מחיקת לקוח'); } catch (e) {} }\n    try { if (typeof binPut === 'function') binPut(kind, id); } catch (e) {}\n    S[kind].delete(id);")
mrep("  function auOpen(){ sessTouch();","  function auOpen(){ try { audLog('כניסה לאפליקציה'); } catch (e) {} sessTouch();")
mrep("  function save(kind, obj){\n    S[kind].set(obj.id, obj);","  var __srT = null, __srAt = 0;\n  function snapRender(){ clearTimeout(__srT); var w = Math.max(150, 400 - (Date.now() - __srAt)); __srT = setTimeout(function(){ __srAt = Date.now(); try { renderAll(); } catch (e) { console.error(e); } }, w); }\n  function save(kind, obj){\n    if (kind === 'clients') obj = warAuto(obj);\n    S[kind].set(obj.id, obj);")
mrep("      return repo[kind].doc(obj.id).set(obj).catch(function(){ toast('השמירה נכשלה, נסה שוב'); });","      return vcOut(kind, obj).then(function(o){ return repo[kind].doc(obj.id).set(o); }).catch(function(){ toast('השמירה נכשלה, נסה שוב'); });")
mrep("      S[kind] = m;\n      if (!snap.metadata.fromCache) { loaded = true; ready[kind] = true; setStatus('נשמר בחשבון שלך'); }\n      renderAll();","      var fin = function(mm){ var sg = ''; try { sg = JSON.stringify(Array.from(mm.entries()).filter(function(en){ return !(kind === 'settings' && en[0] === 'audit-log'); }), function(k, v){ return (typeof v === 'string' && v.length > 2000) ? (v.length + ':' + v.slice(0, 40) + v.slice(-40)) : v; }); } catch (e) { sg = String(Math.random()); }\n        var same = (window.__snapSig = window.__snapSig || {})[kind] === sg; window.__snapSig[kind] = sg;\n        S[kind] = mm; if (!snap.metadata.fromCache) { loaded = true; ready[kind] = true; setStatus('נשמר בחשבון שלך'); } if (!same) snapRender(); };\n      if (kind === 'clients') { try { vcStat(m, snap.metadata.hasPendingWrites || snap.metadata.fromCache); } catch (e) {} }\n      var dp = kind === 'clients' ? vcInMap(m) : null;\n      if (dp) { var sq = ++VC.seq; dp.then(function(mm){ if (sq === VC.seq) fin(mm); }); } else { if (kind === 'clients') VC.seq++; fin(m); }")
mrep("save('quotes', Object.assign({}, cur, { status: 'approved', clientId: c.id, sentAt: cur.sentAt || Date.now() }));","save('quotes', Object.assign({}, cur, { status: 'approved', clientId: c.id, sentAt: cur.sentAt || Date.now(), approvedAt: cur.approvedAt || Date.now() }));")
mrep("    $('#eWar').value = c && c.warMonths ? String(c.warMonths) : '';","    $('#eWar').value = c && c.warMonths ? String(c.warMonths) : (!c || c.warMonths == null ? '24' : '');")
mrep("$('#hSvc').checked = !!c && (c.hasSvc != null ? !!c.hasSvc : !!(c.warMonths || c.serviceEvery || c.lastService));","$('#hSvc').checked = !c || (c.hasSvc != null ? !!c.hasSvc : (c.warMonths == null || !!(c.warMonths || c.serviceEvery || c.lastService)));")
mrep("    var total = Number(c.dealTotal) || 0, left = total - paid;","    var total = dealIncl(c), left = total - paid;")
mrep("      var total = Number(c.dealTotal) || 0; if (!total) return;","      var total = dealIncl(c); if (!total) return;")
mrep("return t + (Number(p.amount) || 0); }, 0), tot = Number(c.dealTotal) || 0;","return t + (Number(p.amount) || 0); }, 0), tot = dealIncl(c);")
mrep("    var dealEl = $('#dealTotal');\n","    var dealEl = $('#dealTotal'); if (document.activeElement !== $('#dealVat')) $('#dealVat').checked = c.dealVat !== false;\n")
mrep("    save('clients', Object.assign({}, c, { dealTotal: v === '' ? '' : Number(v) }));","    save('clients', Object.assign({}, c, { dealTotal: v === '' ? '' : Number(v), dealVat: $('#dealVat').checked }));")
mrep("    $('#eDeal').value = c && c.dealTotal != null && c.dealTotal !== '' ? c.dealTotal : '';","    $('#eDeal').value = c && c.dealTotal != null && c.dealTotal !== '' ? c.dealTotal : ''; $('#eDealVat').checked = !c || c.dealVat !== false;")
mrep("    c.dealTotal = dv === '' ? '' : Number(dv);","    c.dealTotal = dv === '' ? '' : Number(dv); c.dealVat = $('#eDealVat').checked;")
mrep("{ dealTotal: t, status: c.status || 'תואם התקנה', gear: gear }","{ dealTotal: t, dealVat: true, status: c.status || 'תואם התקנה', gear: gear }")

# --- statuses: install track vs service-call track ---
mrep("  var STATUSES = ['קריאת שרות', 'הצעת מחיר', 'תואם התקנה', 'בוצע פריסה', 'התקנת אביזרים', 'הגדרות', 'ההתקנה הסתיימה'];",
"  var SVC_ST = ['קריאת שירות נפתחה', 'קריאת שירות נסגרה'];\n  var STATUSES = ['הצעת מחיר', 'תואם התקנה', 'בוצע פריסה', 'התקנת אביזרים', 'הגדרות', 'ההתקנה הסתיימה'];\n  var TSTAT_ALL = SVC_ST.concat(STATUSES);\n  function isSvc(x){ return x === 'קריאת שרות' || SVC_ST.indexOf(x) >= 0; }")
mrep("  function isDoneStatus(x){ return x === TDONE || x === 'התקנה הושלמה' || x === 'הושלם'; }","  function isDoneStatus(x){ return x === TDONE || x === 'קריאת שירות נסגרה' || x === 'התקנה הושלמה' || x === 'הושלם'; }")
mrep("  function stCls(s){ var i = STATUSES.indexOf(s); if (i < 0 && isDoneStatus(s)) i = 6; return i >= 0 ? ' sc' + i : ''; }","  function stCls(s){ var k = STATUSES.indexOf(s), i = (s === 'קריאת שרות' || s === 'קריאת שירות נפתחה') ? 0 : s === 'קריאת שירות נסגרה' ? 6 : k >= 0 ? k + 1 : isDoneStatus(s) ? 6 : -1; return i >= 0 ? ' sc' + i : ''; }")
mrep("    if (!st || isDoneStatus(st) || !t || !t.clientId) return;\n    var c = S.clients.get(t.clientId); if (c && c.status !== st) save('clients', Object.assign({}, c, { status: st }));","    if (!st || isDoneStatus(st) || isSvc(st) || !t) return;\n    var c = t.clientId ? S.clients.get(t.clientId) : ((t.clientName ? clientNamed(t.clientName) : null) || clientNamed(String(t.title || '').trim()));\n    if (!c) { toast('המשימה לא מקושרת ללקוח, לכן הסטטוס לא עודכן בכרטיס הלקוח'); return; }\n    if (c.status !== st) save('clients', Object.assign({}, c, { status: st }));\n    if (!t.clientId) { var t2 = S.tasks.get(t.id) || t; save('tasks', Object.assign({}, t2, { clientId: c.id, status: st })); }")
mrep("    if (!st || isDoneStatus(st) || !c) return;","    if (!st || isDoneStatus(st) || isSvc(st) || !c) return;")
mrep("  var TSTAT = STATUSES;","  var TSTAT = TSTAT_ALL;")
mrep("    if (st === TDONE) { if (!t.done) toggleTask(t);","    if (st === TDONE || st === SVC_ST[1]) { if (!t.done) toggleTask(t);")
mrep("    if (n.done) n.status = TDONE; else if (t.status === TDONE || t.status === 'הושלם') n.status = '';","    if (n.done) n.status = isSvc(t.status) ? SVC_ST[1] : TDONE; else if (t.status === TDONE || t.status === 'הושלם' || t.status === SVC_ST[1]) n.status = isSvc(t.status) ? SVC_ST[0] : '';")
mrep("  STATUSES.forEach(function(s){ $('#eStatus').append(h('option', { value: s, text: s })); });","  TSTAT_ALL.forEach(function(s){ $('#eStatus').append(h('option', { value: s, text: s })); });")
mrep("""    var idx = STATUSES.indexOf(c.status);
    STATUSES.forEach(function(s, i){""","""    var svcMode = isSvc(c.status), stl = svcMode ? SVC_ST : STATUSES, idx = c.status === 'קריאת שרות' ? 0 : stl.indexOf(c.status);
    var tg = document.getElementById('dSType'); if (!tg) { tg = h('div', { id: 'dSType', class: 'sType' }); stEl.before(tg); }
    tg.textContent = '';
    tg.append(h('button', { type: 'button', class: svcMode ? '' : 'on', text: 'התקנה', 'aria-pressed': String(!svcMode), on: { click: function(){ if (svcMode) save('clients', Object.assign({}, c, { status: '' })); } } }),
      h('button', { type: 'button', class: svcMode ? 'on' : '', text: 'קריאת שירות', 'aria-pressed': String(svcMode), on: { click: function(){ if (!svcMode) save('clients', Object.assign({}, c, { status: SVC_ST[0] })); } } }));
    stl.forEach(function(s, i){""")
mrep("(!paid && ph) ? h('a', { class: 'btn sm', href: 'https://wa.me/' + waPhone(ph) + '?text=' + encodeURIComponent(debtText(d)), target: '_blank', rel: 'noopener', text: 'תזכורת בוואטסאפ' }) : null,","(!paid && ph) ? h('button', { class: 'btn sm', type: 'button', text: drLabel(d), on: { click: function(){ drSend(d, ph); } } }) : null,")
mrep("    rows.forEach(function(r, i){ $('.lg-n', r).placeholder = 'מיקום מצלמה ' + (i + 1); });","    rows.forEach(function(r, i){ $('.lg-n', r).placeholder = 'מיקום מצלמה ' + (i + 1); });\n    if (box._auto) box._auto(false);")
mrep("  $('#eCams').addEventListener('input', syncCamRows);","  $('#eCams').addEventListener('input', syncCamRows);\n  try { $('#eLogins').previousElementSibling.before(camAuto($('#eLogins'), $('#eCamPass'))); } catch (e) {}")
mrep("    card._lbox = lbox;","    card._lbox = lbox;\n    try { $('.lhead', card).before(camAuto(lbox, $('.x-camPass', card))); } catch (e) {}")
mrep("    $('#eCams').value = c && c.cams != null ? c.cams : '';","    document.querySelectorAll('#editor .camauto input').forEach(function(i){ i.value = ''; });\n    $('#eCams').value = c && c.cams != null ? c.cams : '';")
mrep("on: { click: function(){ dial(ctxActs(), 160, 'fab'); } }","on: { click: function(){ var fa = ctxActs(); if (fa.length === 1) { closeSheet(); fa[0][2](); return; } dial(fa, 160, 'fab'); } }")
mrep("  var ICMAP = [","  IC.link = \"<path d='M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1'/><path d='M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'/>\";\n  try { Object.keys(LUCIDE).forEach(function(k){ if (IC[k]) IC[k] = LUCIDE[k]; }); } catch (e) {}\n  var ICMAP = [\n    [/^(כניסה ללקוח|זיהוי מיקום)$/, 'pin'], [/^יציאה מלקוח$/, 'back'], [/^התחל ביקור$/, 'check'], [/^(המשך לסגירת עבודה|אשר ועדכן הכל|השלם OneClick)$/, 'check'], [/^שמור דיווח בלבד$/, 'save'], [/^פתח טיוטה/, 'doc'], [/^היסטוריית ביקורים$/, 'clock'], [/^(שמור וסגור ביקור|שמור תיקון)$/, 'save'], [/^שכפל$/, 'copy', 1], [/^שמור כלקוח$/, 'userplus', 1], [/^לפרויקט$/, 'folder'], [/^ציוד$/, 'list'], [/^קישור$/, 'link'], [/^קישור ללקוח$/, 'link'], [/^מחק לקוח$/, 'trash', 1], [/^ערוך מערכות$/, 'edit', 1], [/^הוסף תמונות/, 'camera'], [/^(הכתב|עצור)$/, 'mic'], [/^הורד/, 'download'], [/^שתף/, 'upload'], [/^צלם עכשיו$/, 'camera'], [/^מהגלריה$/, 'folder'], [/^מלא לפי ההכתבה/, 'list'], [/^רשום תשלום$/, 'coin'], [/^מהקטלוג/, 'box'], [/^הפק ב/, 'doc'], [/^אפס סימונים/, 'refresh'], [/^כרטיס לקוח/, 'user'], [/^פרטים$/, 'eye'], [/הנהלת חשבונות$/, 'doc'], [/^לשונית הצעות ותשלומים/, 'coin'], [/^הנהלת חשבונות$/, 'doc'], [/^אושרה$/, 'check', 1], [/^נדחתה$/, 'x', 1], [/^הפק$/, 'doc'], [/^הופק \\d+$/, 'check'],")
mrep("projects: new Map(), tithe: new Map() };","projects: new Map(), tithe: new Map(), workers: new Map(), shifts: new Map() };")
mrep("      (o.tithe || []).forEach(function(c){ S.tithe.set(c.id, c); });","      (o.tithe || []).forEach(function(c){ S.tithe.set(c.id, c); });\n      (o.workers || []).forEach(function(c){ S.workers.set(c.id, c); });\n      (o.shifts || []).forEach(function(c){ S.shifts.set(c.id, c); });")
mrep("tithe: Array.from(S.tithe.values()) })); } catch (e) {}","tithe: Array.from(S.tithe.values()), workers: Array.from(S.workers.values()), shifts: Array.from(S.shifts.values()) })); } catch (e) {}")
mrep("tithe: base.collection('tithe') };","tithe: base.collection('tithe'), workers: base.collection('workers'), shifts: base.collection('shifts') };")
mrep("subscribe('projects'); subscribe('tithe');","subscribe('projects'); subscribe('tithe'); subscribe('workers'); subscribe('shifts');")
mrep("projects: Array.from(S.projects.values()), tithe: Array.from(S.tithe.values()) };","projects: Array.from(S.projects.values()), tithe: Array.from(S.tithe.values()), workers: Array.from(S.workers.values()), shifts: Array.from(S.shifts.values()) };")
mrep("['projects', pj, 'פרויקטים'], ['tithe', tt, 'מעשרות']]","['projects', pj, 'פרויקטים'], ['tithe', tt, 'מעשרות'], ['workers', (Array.isArray(o.workers) ? o.workers : []).filter(okDoc), 'עובדים'], ['shifts', (Array.isArray(o.shifts) ? o.shifts : []).filter(okDoc), 'משמרות']]")
mrep("            for (var t2 = 0; t2 < tt.length; t2++) await save('tithe', tt[t2]);","            for (var t2 = 0; t2 < tt.length; t2++) await save('tithe', tt[t2]);\n            var wkj = [(Array.isArray(o.workers) ? o.workers : []).filter(okDoc).map(function(x){ return ['workers', x]; }), (Array.isArray(o.shifts) ? o.shifts : []).filter(okDoc).map(function(x){ return ['shifts', x]; })].reduce(function(a, b){ return a.concat(b); }, []);\n            for (var wi = 0; wi < wkj.length; wi++) await save(wkj[wi][0], wkj[wi][1]);")
mrep("  var VIEWS = ['home', 'tasks', 'clients', 'quote', 'debts', 'projects', 'tithe', 'pricelist'];","  var VIEWS = ['home', 'tasks', 'clients', 'quote', 'debts', 'projects', 'tithe', 'pricelist', 'wk'];")
mrep("    $('#v-pricelist').hidden = v !== 'pricelist';","    $('#v-pricelist').hidden = v !== 'pricelist';\n    $('#v-wk').hidden = v !== 'wk';\n    if (v === 'wk') { try { wkRender(); } catch (e) {} }")
mrep("['home', 'tasks', 'clients', 'quote', 'debts', 'projects', 'tithe', 'pricelist'].forEach(function(n){ $('#tab-' + n)","['home', 'tasks', 'clients', 'quote', 'debts', 'projects', 'tithe', 'pricelist', 'wk'].forEach(function(n){ $('#tab-' + n)")
mrep("h('div', { class: 'tdv' }, nodes)); };\n    var out = [];\n    if (c) {", "h('div', { class: 'tdv' }, nodes)); };\n    var out = [].concat(window.ideaTaskExtras ? window.ideaTaskExtras(t, c) : []);\n    if (c) {")
mrep("['products', 'מוצרים', 'box'], ['settings', 'הגדרות', 'gear']];","['products', 'מוצרים', 'box'], ['board', 'חדר הנהלה', 'users'], ['quick', 'מילוי מהיר', 'doc'], ['slots', 'חלונות לביקור', 'doc'], ['hist', 'היסטוריית שינויים', 'doc'], ['wa', 'חילוץ משימות משיחה', 'doc'], ['guides', 'מדריכים ללקוח', 'doc'], ['route', 'מסלול היום', 'doc'], ['ideas', 'גבייה ורווחיות', 'doc'], ['settings', 'הגדרות', 'gear']];")
mrep("else if (m[0] === 'products') { window.scrollTo(0, 0); $('#bCatalog').click(); }","else if (m[0] === 'products') { window.scrollTo(0, 0); $('#bCatalog').click(); } else if (m[0] === 'board') { $('#bBoard').click(); } else if (m[0] === 'ideas') { ideasOpen(); } else if (m[0] === 'quick') { quickFill(); } else if (m[0] === 'slots') { slotsOpen(); } else if (m[0] === 'hist') { histOpen(); } else if (m[0] === 'wa') { waExtract(); } else if (m[0] === 'guides') { guidesOpen(); } else if (m[0] === 'route') { routeOpen(); }")
mrep("    if (kind === 'clients') obj = warAuto(obj);\n    S[kind].set(obj.id, obj);","    if (kind === 'clients') obj = warAuto(obj);\n    try { if (window.histRec) window.histRec(kind, obj); } catch (e) {}\n    S[kind].set(obj.id, obj);")
mrep("    try { if (typeof binPut === 'function') binPut(kind, id); } catch (e) {}\n    S[kind].delete(id);","    try { if (typeof binPut === 'function') binPut(kind, id); } catch (e) {}\n    try { if (window.histRec) window.histRec(kind, id, true); } catch (e) {}\n    S[kind].delete(id);")
mrep("  function openClient(id){\n    UI.sel = id;","  function openClient(id){\n    try { if (window.guardView) window.guardView(id); } catch (e) {}\n    UI.sel = id;")
mrep("    if (!num) num = nextNum();\n    var cid = linkedClient(name);","    if (window.quoteCheck && !window.__qcOk) { var __w = window.quoteCheck(); if (__w.length) { window.quoteWarn(__w, function(){ window.__qcOk = true; $('#qSubmit').click(); }); return; } }\n    window.__qcOk = false;\n    if (!num) num = nextNum();\n    var cid = linkedClient(name);")
mrep("['projects', 'פרויקטים', 'folder'], ['search', 'חיפוש', 'search'], ['more'","['projects', 'פרויקטים', 'folder'], ['more'")
mrep("  function closeSearch(){ $('#gSearchBox').hidden = true; $('#gSearch').value = ''; $('#gRes').textContent = ''; }","  function closeSearch(){ $('#gSearch').value = ''; $('#gRes').textContent = ''; try { $('#gSearch').blur(); } catch (e) {} }")
mrep("    var b = $('#gSearchBox'); b.hidden = !b.hidden;\n    if (!b.hidden) { $('#gSearch').focus(); try { window.scrollTo(0, 0); } catch (e) {} } else closeSearch();","    $('#gSearch').focus(); try { window.scrollTo(0, 0); } catch (e) {}")
mrep("    ];\n    var any = false;\n    groups.forEach(function(g){","      ,['חובות', Array.from(S.debts.values()).filter(function(d){ return debtLeft(d) > 0 && has([d.name, d.phone, d.note, clientName(d.clientId)]); }).map(function(d){ return [d.name || clientName(d.clientId), money(debtLeft(d)), function(){ setView('debts'); DB.q = d.name || ''; var q = $('#dbQ'); if (q) q.value = DB.q; renderDebts(); }]; })]\n    ];\n    var any = false;\n    groups.forEach(function(g){")
mrep("h('button', { class: 'btn sm', type: 'button', text: 'אושרה', on: { click: function(){ approveQuote(q); } } }),","h('button', { class: 'btn sm', type: 'button', text: 'אושרה', on: { click: function(){ approveAsk(q); } } }),")
mrep("out.push(h('button', { class: 'btn sm', type: 'button', text: 'אושרה', on: { click: function(){ approveQuote(q); } } }));","out.push(h('button', { class: 'btn sm', type: 'button', text: 'אושרה', on: { click: function(){ approveAsk(q); } } }));")
_hq='<div class="full"><label for="qNotes">הערה מצורפת</label><textarea id="qNotes"></textarea></div>'
assert head.count(_hq)==1
head=head.replace(_hq,_hq+'\n        <div class="full" id="qMsBox"></div>')
_o="$('#qNotes').value = biz().quoteNote || '';"
assert main.count(_o)==2
main=main.replace(_o,_o+" msLoad(null);")
mrep("$('#qNotes').value = q.notes || '';","$('#qNotes').value = q.notes || ''; msLoad(q);")
mrep("notes: $('#qNotes').value.trim()","notes: $('#qNotes').value.trim(), ms: msRead()")
mrep("notes: q.notes, bank: biz().bank","notes: msNotes(q), bank: biz().bank")
mrep("    toast('ההצעה אושרה, העסקה נפתחה בכרטיס הלקוח","    var _msN = msCreate(cur, c);\n    toast('ההצעה אושרה, העסקה נפתחה בכרטיס הלקוח")
mrep("if (n[0] === 'more') dial(MORE_ITEMS.map(","if (n[0] === 'more') window.moreMenu(MORE_ITEMS.map(")
mrep("else go(m[0]); }]; }), 92, 'more');","else go(m[0]); }]; }));")
mrep("function openQuote(c){ setViewNow('quote'); resetQuote(c); window.scrollTo(0, 0); }","function openQuote(c){ setViewNow('quote'); resetQuote(c); window.scrollTo(0, 0); if (c && c.id && window.ideaDebtAsk) window.ideaDebtAsk(c.id); }")
mrep("    var MORE = ['debts', 'tithe', 'pricelist'];","    var MORE = ['debts', 'tithe', 'pricelist', 'wk'];")
mrep("['tithe', 'מעשרות', 'heart'], ['pricelist', 'מחירונים', 'pdf'],","['tithe', 'מעשרות', 'heart'], ['wk', 'עובדים', 'users'], ['pricelist', 'מחירונים', 'pdf'],")
mrep("['tasks','clients','quote','debts','projects','tithe','pricelist'].indexOf(sv)","['tasks','clients','quote','debts','projects','tithe','pricelist','wk'].indexOf(sv)")
mrep("    auMirror(); auDecide();","    try { wkRender(); } catch (e) {}\n    auMirror(); auDecide();")
mrep("    var pjProfitM = pjM.reduce(function(t, p){ return t + projProfit(p); }, 0);","    var pjProfitM = pjM.reduce(function(t, p){ return t + projProfit(p); }, 0) - wkCostMonth(ym);")
mrep("'אחרי עלויות, לפני מע״מ'","'אחרי עלויות ועובדים, לפני מע״מ'")
mrep("['quote', 'הצעות', 'doc']","['quote', 'חשבונות', 'doc']")
mrep("  function setViewNow(v, noPush){\n    try { closeFloats(); } catch (e) {}","  function setViewNow(v, noPush){\n    try { closeFloats(); } catch (e) {}\n    if (v === 'quote' && UI.view !== 'quote') { try { acSet(''); } catch (e) {} }")
mrep("class: 'q-qty ltr', type: 'number', min: '0', step: 'any', 'aria-label': 'כמות',","class: 'q-qty ltr', type: 'number', min: '0', step: 'any', 'aria-label': 'כמות', placeholder: 'כמות',")
mrep("var IDLE_MS = 300000;","var IDLE_MS = 60000;")
mrep("      var cs = h('input', { class: 'ltr', type: 'number', min: '0', step: 'any', value: p.cost == null ? '' : p.cost, placeholder: 'עלות', 'aria-label': 'מחיר עלות' });","      var cs = h('input', { class: 'ltr', type: 'number', min: '0', step: 'any', value: p.cost == null ? '' : p.cost, placeholder: 'עלות', 'aria-label': 'מחיר עלות' });\n      if (p.needsPrice) { pr.style.borderColor = '#d9534f'; pr.placeholder = 'צריך מחיר'; }\n      if (p.costLast) { cs.title = 'עודכנה מחשבונית ספק ' + (p.costLast.supplier || '') + ': ' + (p.costLast.from == null ? '' : p.costLast.from + ' ← ') + p.costLast.to; }")
mrep("        var np = Object.assign({}, p, { name: name, price: price });","        var np = Object.assign({}, p, { name: name, price: price }); if (price > 0) delete np.needsPrice;")
mrep("    var st = $('#hmStat'); st.textContent = '';","    try { acHomeInv(); } catch (e) {}\n    try { impHomeTile(); } catch (e) {}\n    try { qdHomeTile(); } catch (e) {}\n    try { drHome(); } catch (e) {}\n    try { srHome(); } catch (e) {}\n    try { bkHome(); } catch (e) {}\n    try { wkHome(); } catch (e) {}\n    try { wkHomeTile(); } catch (e) {}\n    try { uiSparks(); } catch (e) {}\n    try { uiHome(); } catch (e) {}\n    var st = $('#hmStat'); st.textContent = '';")
mrep("$('#dInv').addEventListener('click', function(){ var c = S.clients.get(UI.sel); if (c) openInvoice(c); });","$('#dInv').addEventListener('click', function(){ var c = S.clients.get(UI.sel); if (c) acOpenDoc('305', c); });")
mrep("$('#dQuote').addEventListener('click', function(){ var c = S.clients.get(UI.sel); if (c) openQuote(c); });","$('#dQuote').textContent = 'הנהלת חשבונות'; $('#dInv').style.display = 'none'; $('#dQuote').addEventListener('click', function(){ var c = S.clients.get(UI.sel); if (c) acOpenHub(c); });")
mrep("go('quote', function(){ $('#qNew').click(); focusIn('#qName'); })","go('quote', function(){ acSet('quote'); $('#qNew').click(); focusIn('#qName'); })")
mrep("      ['מחירון', 'pdf', function(){ go('pricelist'); }]\n    ];","      ['מחירון', 'pdf', function(){ go('pricelist'); }],\n      ['חשבונית מס', 'doc', function(){ go('quote', function(){ acSet('305'); }); }],\n      ['חשבונית מס קבלה', 'doc', function(){ go('quote', function(){ acSet('320'); }); }],\n      ['קבלה', 'doc', function(){ go('quote', function(){ acSet('400'); }); }]\n    ];")
mrep("      if (v === 'quote') return [ACT[2]];","      if (v === 'quote') return [ACT[2], ACT[6], ACT[7], ACT[8]];")
mrep("  function resetQuote(c){","  function resetQuote(c){\n    try { if (UI.view === 'quote' && AC.mode !== 'quote') { AC.mode = 'quote'; acRender(); } } catch (e) {}")
mrep("  function loadQuote(q){","  function loadQuote(q){\n    try { if (UI.view === 'quote' && AC.mode !== 'quote') { AC.mode = 'quote'; acRender(); } } catch (e) {}")
mrep("if (sv && sv !== 'home' && sessFresh() && ['tasks'", "if (sv && sv !== 'home' && false && ['tasks'")
mrep("  function titheOwed(){ var t = Array.from(S.projects.values()).reduce(function(s, p){ return s + Math.max(0, projProfit(p)); }, 0); return t * TITHE_RATE; }","  function titheOwed(){ var t = Array.from(S.projects.values()).reduce(function(s, p){ return s + Math.max(0, projProfit(p)); }, 0); return Math.max(0, t - wkCostAll()) * TITHE_RATE; }")
mrep("    var nb = $('#dNotes'); nb.textContent = '';","    try { ezDocsList(c, dq, cq); } catch (e) {}\n    var nb = $('#dNotes'); nb.textContent = '';")
mrep("    auMirror(); auDecide();","    auMirror(); auDecide();\n    try { cpSync(); } catch (e) {}\n    try { srSync(); } catch (e) {}")
mrep("h('div', { class: 'k', text: 'סה״כ עסקה' })","h('div', { class: 'k', text: 'סה״כ עסקה' })")
mrep("  function quoteItems(q){ return (q.rows || []).filter(function(r){ return (r.desc || '').trim(); }).map(function(r){ return { t: r.qty + ' × ' + r.desc, d: false }; }); }","  function quoteItems(q){\n    var its = (q.rows || []).filter(function(r){ return (r.desc || '').trim(); }).map(function(r){ return { t: r.qty + ' × ' + r.desc, d: false }; });\n    ['תעלות', 'כבלים', 'צינורות'].forEach(function(w){ if (!its.some(function(i){ return i.t.indexOf(w) >= 0 || (w === 'כבלים' && i.t.indexOf('כבל') >= 0) || (w === 'צינורות' && i.t.indexOf('צינור') >= 0) || (w === 'תעלות' && i.t.indexOf('תעלה') >= 0); })) its.push({ t: w, d: false }); });\n    return its;\n  }")
mrep("function(){ setView('quote'); }]","function(){ setView('quote', false, function(){ acSet('quote'); loadQuote(x); }); }]")
mrep("  acRender();\n\n  function acOpenDoc","  acRender();\n\n  function acOpenDoc") if False else None
# standalone: closing the tab for less than 5 minutes does not lock the app
_s1="return t > 0 && Date.now() - t < IDLE_MS && sessAlive(); }"
assert main.count(_s1)==1
main=main.replace(_s1,"return t > 0 && Date.now() - t < IDLE_MS; }")
# standalone: price-list refresh connects to Google inside the tap, with a readable error
_p1="$('#plSync').addEventListener('click', function(){ plSync(true); });"
assert main.count(_p1)==1
main=main.replace(_p1,"$('#plSync').addEventListener('click', function(){ var go = function(){ plSync(true); }; if (window.GDRV && !window.GDRV.has()) { $('#plInfo').textContent = 'מתחבר לגוגל…'; window.GDRV.connect().then(go, function(){ $('#plInfo').textContent = 'החיבור לגוגל נכשל או בוטל. לחץ שוב ובחר את החשבון'; }); } else go(); });")
_p2="'הבדיקה נכשלה: ' + String((err && (err.message || err.code)) || 'שגיאה').slice(0, 150)"
assert main.count(_p2)==1
main=main.replace(_p2,"(err && err.code === 'gauth' ? 'צריך לחבר את הדרייב מחדש. לחץ שוב על רענן' : 'הבדיקה נכשלה: ' + String((err && (err.message || err.code || err.status)) || 'שגיאה').slice(0, 150))")
out = head + gate + '<script>' + fb + '</script>\n<script>window.CIP_FIREBASE=' + cfg + ';</script>\n'
# config must exist before the bundle runs: reorder
out0 = None
out = head + gate + '<script>window.CIP_FIREBASE=' + cfg + ';</script>\n<script>' + fb + '</script>\n<script>' + shim + '</script>\n<script>' + gd + '</script>\n<script type="text/plain" id="appjs">\n' + main + '\n</script>\n<script>' + loader + '</script>\n' + tail
sk='<!doctype html><html lang="he" dir="rtl"><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=manifest href=manifest.webmanifest><meta name=theme-color content=#ffffff><link rel=icon type=image/png href=logo-64.png><link rel=apple-touch-icon href=logo-192.png><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n'
import time
BUILD=time.strftime('%y%m%d-%H%M',time.gmtime())
upd=('<script>(function(){window.CIP_BUILD="%s";var B=window.CIP_BUILD;'
 'function tag(){var l=document.querySelector("#menu .menu-list");if(l&&!document.getElementById("cipVer")){var d=document.createElement("div");d.id="cipVer";d.className="muted";d.style.cssText="font-size:.78rem;padding:8px 6px";d.textContent="גרסה "+B;l.appendChild(d);}}'
 'setInterval(tag,2000);setTimeout(tag,800);'
 'try{if(!sessionStorage.getItem("cip-upd")){fetch(location.pathname,{cache:"reload"}).then(function(r){return r.text()}).then(function(t){var m=t.match(/CIP_BUILD="([^"]+)"/);if(m&&m[1]!==B){sessionStorage.setItem("cip-upd","1");location.reload();}}).catch(function(){});}else{sessionStorage.removeItem("cip-upd");}}catch(e){}'
 '})()</script>')%BUILD
from integrate_smart import integrate_smart
open('/home/claude/sa/dist/index.html','w',encoding='utf-8').write(integrate_smart(sk+out+upd+'<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){})</script></body></html>'))
print('ok',len(sk+out))
_legal=open('/home/claude/sa/src/legal.js',encoding='utf-8').read()
# public quote-approval page (q.html)
_q=open('/home/claude/sa/src/q.html',encoding='utf-8').read()
if len(sys.argv)<2:
    _qp=open('/home/claude/sa/dist/qpub.js',encoding='utf-8').read().replace('</script','<\\/script')
else:
    _qp="window.QPUBX={get:function(t){var p=JSON.parse(localStorage.getItem('fake-pub')||'{}');return Promise.resolve(p[t]||null)},update:function(t,o){var p=JSON.parse(localStorage.getItem('fake-pub')||'{}');if(!p[t])return Promise.reject(new Error('x'));if((p[t].status||'open')!=='open')return Promise.reject(new Error('denied'));Object.assign(p[t],o);localStorage.setItem('fake-pub',JSON.stringify(p));return Promise.resolve()}};"
_q=_q.replace('/*CFG*/',cfg).replace('/*QPUB*/',_qp).replace('/*LEGAL*/',_legal)
open('/home/claude/sa/dist/q.html','w',encoding='utf-8').write(_q)

_c=open('/home/claude/sa/src/c.html',encoding='utf-8').read()
if len(sys.argv)>=2:
    _qp+=";"+open('/home/claude/sa/test/portalsim.js',encoding='utf-8').read()+";window.QPUBX.portal=function(n,d){return window.__portalSim(n,d,false)}"
    _qp+=";window.QPUBX.getc=function(t){var p=JSON.parse(localStorage.getItem('fake-pubc')||'{}');return Promise.resolve(p[t]||null)};window.QPUBX.req=function(o){var m=JSON.parse(localStorage.getItem('fake-reqs')||'{}');var id='r'+Date.now();m[id]=o;localStorage.setItem('fake-reqs',JSON.stringify(m));return Promise.resolve(id)};window.QPUBX.reqCancel=function(id){var m=JSON.parse(localStorage.getItem('fake-reqs')||'{}');if(m[id])m[id].status='withdrawn';localStorage.setItem('fake-reqs',JSON.stringify(m));return Promise.resolve()};"
_c=_c.replace('/*CFG*/',cfg).replace('/*QPUB*/',_qp).replace('/*LEGAL*/',_legal)
open('/home/claude/sa/dist/c.html','w',encoding='utf-8').write(_c)

