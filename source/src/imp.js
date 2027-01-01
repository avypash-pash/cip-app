  /* ---------- קליטת חשבוניות ספקים מהדרייב ---------- */
  var IMP = { FID: '1LyHJsTk_rVNw-dirVtDA0EhfTUmIBrE4', busy: false };
  (function(){
    var st = document.createElement('style');
    st.textContent = [
      '#impDlg{position:fixed;inset:0;z-index:90;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(16px,env(safe-area-inset-top,0px)) 14px 24px}',
      '#impDlg .box{background:#fff;color:#12263f;width:min(720px,100%);border-radius:22px;padding:22px 22px 24px;margin-top:4vh;font-family:"Heebo","Assistant","Segoe UI",Arial,sans-serif}',
      '#impDlg h3{margin:0 0 6px;font-size:1.35rem;color:#12263f}',
      '#impDlg h4{margin:22px 0 10px;font-size:1.08rem;color:#a63d2a}',
      '#impDlg .sub{color:#5b6b7c;font-size:.95rem}',
      '#impDlg .it{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:10px 16px;align-items:center;padding:14px 0;border-bottom:1px solid #e3e9ee}',
      '#impDlg .it .nm{font-weight:700;min-width:0;overflow-wrap:anywhere}',
      '#impDlg .it .mt{grid-column:1/-1;color:#5b6b7c;font-size:.88rem;margin-top:-4px}',
      '#impDlg input,#impDlg select{box-sizing:border-box;width:100%;min-height:46px;border:0;border-bottom:1.5px solid #b9c6d2;border-radius:0;background:transparent;padding:8px 2px;font:inherit;font-size:1.05rem;color:#12263f}',
      '#impDlg input.ltr{direction:ltr;text-align:right}',
      '#impDlg .acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:20px}',
      '#impDlg .acts .btn,#impDlg .mk{min-height:48px;border-radius:14px;justify-content:center;font-size:1.02rem}',
      '#impDlg .mk{display:flex;gap:12px;align-items:end;margin-top:14px}',
      '#impDlg .mk>div{flex:1}',
      '#impDlg .cc{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #e3e9ee}',
      '#impDlg .none{color:#5b6b7c;padding:10px 0}'
    ].join('');
    document.head.appendChild(st);
  })();
  function impZero(p){ return !!p.needsPrice || !(Number(p.price) > 0); }
  function impHomeTile(){
    var box = $('#hmSum'); if (!box) return;
    var old = document.getElementById('impTile'); if (old) old.remove();
    var n = Array.from(S.products.values()).filter(impZero).length; if (!n) return;
    var t = h('div', { id: 'impTile', class: 'sum hmtile left', role: 'button', tabindex: '0', on: { click: function(){ impModal({ files: 0, bad: 0, dup: 0, added: [], changed: [] }); } } }, h('div', { class: 'k', text: 'מוצרים לעדכון מחיר' }), h('div', { class: 'v', text: String(n) }), h('div', { class: 'hmsub', text: 'לחץ כדי לקבוע מחיר' }));
    box.append(t);
  }
  window.impHomeTile = impHomeTile;
  function impNorm(s){ return String(s || '').toLowerCase().replace(/[^0-9a-z\u0590-\u05ff]/g, ''); }
  function impStr(v, n){ return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200); }
  function impNum(v){ var x = Number(v); return isFinite(x) && x >= 0 && x < 1e7 ? Math.round(x * 100) / 100 : null; }
  function impMatch(it, extra){
    var ns = impNorm(it.sku), nn = impNorm(it.name), all = Array.from(S.products.values()).concat(extra || []), i, p;
    if (ns) for (i = 0; i < all.length; i++) { p = all[i]; if (impNorm(p.sku) && impNorm(p.sku) === ns) return p; }
    if (ns.length >= 4) for (i = 0; i < all.length; i++) { p = all[i]; if (impNorm(p.name).indexOf(ns) >= 0) return p; }
    for (i = 0; i < all.length; i++) { p = all[i]; var ps = impNorm(p.sku); if (ps.length >= 4 && nn.indexOf(ps) >= 0) return p; }
    if (nn) for (i = 0; i < all.length; i++) { p = all[i]; if (impNorm(p.name) === nn) return p; }
    return null;
  }
  /* יחידות באריזה: עלות ליחידה = מחיר השורה לחלק לגודל האריזה. אם בקובץ אין גודל אריזה אבל במוצר יש,
     נבחר את הפירוש (מחיר יחידה או מחיר אריזה) הקרוב יותר לעלות הקיימת */
  function impUnit(it, ex){
    var packN = it.pack || 0, unitCost = it.cost;
    if (packN > 1) unitCost = it.cost / packN;
    else if (ex && Number(ex.pack) > 1 && ex.cost != null && Number(ex.cost) > 0) {
      var perUnit = it.cost / Number(ex.pack);
      if (Math.abs(perUnit - Number(ex.cost)) < Math.abs(it.cost - Number(ex.cost))) { unitCost = perUnit; packN = Number(ex.pack); }
    }
    return Object.assign({}, it, { cost: Math.round(unitCost * 100) / 100, pack: packN });
  }
  function impParse(txt){
    var j; try { j = JSON.parse(txt); } catch (e) { return null; }
    if (!j || j.type !== 'cip-invoice-import' || Number(j.version) !== 1 || !Array.isArray(j.items)) return null;
    var items = [];
    j.items.slice(0, 500).forEach(function(x){
      if (!x) return; var name = impStr(x.name), sku = impStr(x.sku, 60), cost = impNum(x.cost);
      if (!name && !sku) return; if (cost === null) return;
      var pk = Math.floor(impNum(x.packSize != null ? x.packSize : (x.unitsPerPack != null ? x.unitsPerPack : x.pack)) || 0);
      items.push({ sku: sku, name: name || sku, qty: impNum(x.qty) || 1, cost: cost, pack: pk > 1 && pk <= 1000 ? pk : 0 });
    });
    return { supplier: impStr(j.supplier, 60), invoice: impStr(j.invoice, 60), date: impStr(j.date, 20), total: impNum(j.total), items: items };
  }
  async function impDrive(path){ var r = await window.GDRV.api('https://www.googleapis.com/drive/v3/' + path); return r; }
  async function impListFiles(){
    var out = [], tok = '';
    for (var pg = 0; pg < 10; pg++) {
      var q = "'" + IMP.FID + "' in parents and trashed=false and mimeType!='application/vnd.google-apps.folder'";
      var r = await impDrive('files?q=' + encodeURIComponent(q) + '&fields=' + encodeURIComponent('nextPageToken,files(id,name,size)') + '&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
      var j = await r.json(); (j.files || []).forEach(function(f){ if (/^(invoice|quote)-.+\.json$/i.test(f.name || '') && Number(f.size || 0) < 300000) out.push(f); });
      tok = j.nextPageToken || ''; if (!tok) break;
    }
    return out;
  }
  async function impRun(manual){
    if (IMP.busy) return; IMP.busy = true;
    try {
      if (!window.GDRV) throw { code: 'gauth' };
      if (!window.GDRV.has() && !(navigator.userActivation && navigator.userActivation.isActive)) { if (manual) toast('לחץ שוב כדי להתחבר לדרייב'); return; }
      var rec = S.settings.get('impProcessed') || { id: 'impProcessed', ids: [], keys: [] };
      var done = {}, keys = {}; (rec.ids || []).forEach(function(i){ done[i] = 1; }); (rec.keys || []).forEach(function(k){ keys[k] = 1; });
      if (!S.settings.size) await new Promise(function(r){ setTimeout(r, 3000); });
      var files = (await impListFiles()).filter(function(f){ return !done[f.id] || (/^quote-/i.test(f.name || '') && !S.settings.has('qd-' + f.id)); }).slice(0, 40);
      var res = { files: 0, bad: 0, added: [], changed: [], dup: 0 }, created = [];
      for (var i = 0; i < files.length; i++) {
        var f = files[i], txt;
        try { txt = await (await impDrive('files/' + encodeURIComponent(f.id) + '?alt=media&supportsAllDrives=true')).text(); } catch (e) { continue; }
        done[f.id] = 1;
        if (/^quote-/i.test(f.name || '')) { try { var qr = qdIngest(txt, f); if (qr === true) res.quotes = (res.quotes || 0) + 1; else if (qr !== 'dup') res.bad++; } catch (e) { res.bad++; } continue; }
        var inv = impParse(txt);
        if (!inv) { res.bad++; continue; }
        var key = inv.supplier + '|' + inv.invoice;
        if (inv.invoice && keys[key]) { res.dup++; continue; }
        keys[key] = 1; res.files++;
        inv.items.forEach(function(it){
          var ex = impMatch(it, created);
          it = impUnit(it, ex);
          if (ex) {
            var oldC = ex.cost == null ? null : Number(ex.cost);
            if (oldC === null || Math.abs(oldC - it.cost) > 0.005) {
              var pct = oldC ? (it.cost - oldC) / oldC * 100 : null;
              var np = Object.assign({}, ex, { cost: it.cost, costLast: { from: oldC, to: it.cost, pct: pct, supplier: inv.supplier, invoice: inv.invoice, at: Date.now() } });
              if (created.indexOf(ex) >= 0) { ex.cost = it.cost; return; }
              save('products', np);
              if (oldC !== null) res.changed.push({ id: np.id, name: np.name, sku: np.sku, from: oldC, to: it.cost, pct: pct, supplier: inv.supplier, invoice: inv.invoice });
            }
            return;
          }
          var np2 = { id: newId(), name: it.name, price: 0, cost: it.cost, sku: it.sku, needsPrice: true, supplier: inv.supplier, lastInvoice: inv.supplier + ' ' + inv.invoice, createdAt: Date.now() };
          if (it.pack > 1) np2.pack = it.pack;
          created.push(np2); save('products', np2); res.added.push(np2.id);
        });
      }
      if (files.length) {
        var ids = Object.keys(done).slice(-2000), ks = Object.keys(keys).slice(-2000);
        save('settings', { id: 'impProcessed', ids: ids, keys: ks });
      }
      var pend = Array.from(S.products.values()).filter(impZero).length;
      if (res.quotes) { toast(res.quotes + ' טיוטות הצעה חדשות מסיכום פגישה'); try { qdModal(); } catch (e) {} }
      else if (res.added.length || res.changed.length || (manual && (pend || res.files))) impModal(res);
      else if (!manual && res.bad) toast(res.bad + ' קבצי חשבונית לא נקלטו: פורמט לא נתמך');
      else if (manual) toast(res.bad ? 'אין חשבוניות חדשות (' + res.bad + ' קבצים לא תקינים)' : 'אין חשבוניות ספקים חדשות');
    } catch (e) {
      if (manual) toast(e && e.code === 'gauth' ? 'צריך להתחבר ל־Google Drive' : 'קליטת החשבוניות נכשלה');
    } finally { IMP.busy = false; }
  }
  function impModal(res){
    var old = document.getElementById('impDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'impDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    var draw = function(){
      box.textContent = '';
      var pend = Array.from(S.products.values()).filter(impZero).sort(function(a, b){ return (a.name || '').localeCompare(b.name || '', 'he'); });
      var chg = res.changed;
      box.append(h('h3', { text: 'חשבוניות ספקים' }), h('div', { class: 'sub', text: (res.files ? res.files + ' חשבוניות חדשות נקלטו. ' : '') + (res.dup ? res.dup + ' כפולות דולגו. ' : '') + (res.bad ? res.bad + ' קבצים לא תקינים. ' : '') + (pend.length ? pend.length + ' פריטים מחכים למחיר.' : '') }));
      box.append(h('h4', { text: 'פריטים חדשים: קבע מחיר ללקוח (לפני מע״מ)' }));
      var inputs = [];
      if (!pend.length) box.append(h('div', { class: 'none', text: 'אין פריטים שמחכים למחיר.' }));
      else {
        var pctI = h('input', { class: 'ltr', type: 'number', inputmode: 'decimal', value: '30', 'aria-label': 'אחוז רווח' });
        box.append(h('div', { class: 'mk' }, h('div', {}, h('label', { text: 'הצע מחיר: עלות + אחוז רווח' }), pctI), h('button', { class: 'btn', type: 'button', text: 'מלא מחירים ריקים', on: { click: function(){ var m = Number(pctI.value) || 0; inputs.forEach(function(z){ if (!z.i.value) z.i.value = String(Math.round(Number(z.p.cost || 0) * (1 + m / 100))); }); } } })));
        pend.forEach(function(p){
          var pi = h('input', { class: 'ltr', type: 'number', inputmode: 'decimal', step: 'any', placeholder: 'מחיר ללקוח', 'aria-label': 'מחיר ללקוח' }); inputs.push({ p: p, i: pi });
          box.append(h('div', { class: 'it' }, h('div', { class: 'nm', text: p.name }), pi, h('div', { class: 'mt', text: (p.sku ? 'מק״ט ' + p.sku + ' · ' : '') + 'עלות ' + money2(p.cost || 0) + (p.supplier ? ' · ' + p.supplier : '') })));
        });
      }
      chg.forEach(function(n){
        var up = n.to > n.from, pc = n.pct == null ? '' : ' (' + (up ? '+' : '') + n.pct.toFixed(1) + '%)';
        box.append(h('div', { class: 'cc' }, h('div', {}, h('h4', { text: up ? 'עליית מחיר' : 'ירידת מחיר', style: 'margin:0 0 4px;color:' + (up ? '#c0392b' : '#2e8b57') }), h('div', { class: 'nm', text: n.name, style: 'font-weight:700' }), h('div', { class: 'sub', text: 'עלות ישנה ' + money2(n.from) + ' ← חדשה ' + money2(n.to) + pc }), h('div', { class: 'sub', text: (n.supplier || '') + ' ' + (n.invoice || '') + ' · המחיר ללקוח לא שונה' }))));
      });
      box.append(h('div', { class: 'acts' }, h('button', { class: 'btn primary', type: 'button', text: 'שמור מחירים', on: { click: function(){
        var n = 0; inputs.forEach(function(z){ var v = Number(z.i.value); if (z.i.value !== '' && v > 0) { var np = Object.assign({}, z.p, { price: v }); delete np.needsPrice; save('products', np); n++; } });
        if (n) toast('נשמרו ' + n + ' מחירים'); draw(); try { impHomeTile(); } catch (e) {}
      } } }), h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
    };
    draw();
  }
  (function(){
    var b = $('#bImp'); if (b) b.addEventListener('click', function(){ var mn = $('#menu'); if (mn) mn.open = false; impRun(true); });
    var started = false, go = function(){ if (started) return; started = true; setTimeout(function(){ impRun(false); }, 1500); };
    var seen = false; try { seen = localStorage.getItem('cip-gd') === '1'; } catch (e) {}
    /* בדיקה חוזרת גם כשהמערכת נשארת פתוחה, בלי להפריע באמצע הקלדה או כשחלון אחר פתוח */
    var last = Date.now(), typing = function(){ var a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.offsetParent !== null && !a.closest('[hidden],[inert]'); };
    var again = function(){
      if (document.hidden || IMP.busy || Date.now() - last < 600000) return;
      if (!(window.GDRV && window.GDRV.has()) || typing()) return;
      if (document.querySelector('[id$="Dlg"]:not([hidden]),dialog[open]')) return;
      last = Date.now(); impRun(false);
    };
    setInterval(again, 60000); document.addEventListener('visibilitychange', again); window.addEventListener('cip-drive-ok', again);
    if (window.GDRV && window.GDRV.has()) go();
    else if (seen) document.addEventListener('click', function f(){ document.removeEventListener('click', f, true); go(); }, true);
  })();
  /* תיקון חד־פעמי לבקשת המשתמש (28.12.2026): עלות רמקול R650 היא 179.50 ליחידה (359 הוא מחיר הזוג), באריזה של 2.
     רץ פעם אחת בלבד, רק אם נמצא מוצר אחד בדיוק עם מק״ט R650 ועלות 359, ולא נוגע בשום דבר אחר */
  function impFixR650(){
    try {
      var FIX = 'cip-fix-r650-v1';
      if (typeof loaded !== 'undefined' && !loaded) return;
      if (S.settings.has(FIX)) return;
      var hits = Array.from(S.products.values()).filter(function(p){ return impNorm(p.sku) === 'r650'; });
      if (hits.length !== 1) return;
      var p = hits[0];
      if (Number(p.cost) === 359) {
        var np = Object.assign({}, p, { cost: 179.5, pack: 2, costLast: { from: 359, to: 179.5, pct: -50, supplier: p.supplier || '', invoice: 'תיקון ידני: מחיר זוג', at: Date.now() } });
        save('products', np);
        toast('עלות הרמקול R650 עודכנה ל-179.50 ליחידה');
      }
      if (Number(p.cost) === 359 || Number(p.cost) === 179.5) save('settings', { id: FIX, kind: 'cip-fix-v1', at: Date.now() });
    } catch (e) {}
  }
  setTimeout(impFixR650, 14000);
