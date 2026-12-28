  /* ---------- סל מחזור: כל מחיקה נשמרת 30 יום ואפשר לשחזר אותה ---------- */
  var BIN = { kind: 'cip-bin-v1', days: 30, maxBytes: 600000, kinds: { clients: 'לקוח', tasks: 'משימה', products: 'מוצר', quotes: 'הצעה', debts: 'חוב', projects: 'פרויקט', settings: 'ביקור שטח' }, purged: false, off: false };
  function binOk(kind, obj){
    if (!BIN.kinds[kind] || !obj) return false;
    if (kind === 'settings') return obj.kind === 'cip-field-visit-v1';
    return true;
  }
  function binLabel(e){
    var o = e.obj || {}, k = e.from;
    if (k === 'clients') return o.name || 'לקוח';
    if (k === 'tasks') return o.title || 'משימה';
    if (k === 'products') return o.name || 'מוצר';
    if (k === 'quotes') { var c = o.clientId && S.clients.get(o.clientId); return (c && c.name ? c.name : 'הצעה') + (o.number ? ' · ' + o.number : ''); }
    if (k === 'debts') return o.name || o.title || o.who || 'חוב';
    if (k === 'projects') return o.name || o.title || 'פרויקט';
    if (k === 'settings') return typeof fieldName === 'function' ? fieldName(o.clientId) : 'ביקור';
    return 'פריט';
  }
  /* נקרא לפני כל מחיקה. לא זורק שגיאה ולא חוסם את המחיקה */
  function binPut(kind, id){
    try {
      if (BIN.off) return;
      var obj = S[kind] && S[kind].get(id);
      if (!binOk(kind, obj)) return;
      var copy = JSON.parse(JSON.stringify(obj));
      if (JSON.stringify(copy).length > BIN.maxBytes) return;
      var rec = { id: 'cip-bin-' + kind + '-' + id, kind: BIN.kind, from: kind, obj: copy, at: Date.now() };
      S.settings.set(rec.id, rec);
      if (repo) repo.settings.doc(rec.id).set(rec).catch(function(){});
      else lsSave();
    } catch (e) {}
  }
  function binList(){
    return Array.from(S.settings.values()).filter(function(x){ return x && x.kind === BIN.kind && x.obj; }).sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
  }
  function binDrop(id){ remove('settings', id); }
  function binPurge(){
    var cut = Date.now() - BIN.days * 864e5;
    binList().forEach(function(e){ if ((e.at || 0) < cut) binDrop(e.id); });
    Array.from(S.settings.values()).forEach(function(x){ if (x && x.kind === BIN.kind && !x.obj) binDrop(x.id); });
  }
  function binRestore(e){
    var o = JSON.parse(JSON.stringify(e.obj));
    if (!binOk(e.from, o)) { toast('לא ניתן לשחזר פריט זה'); return; }
    if (e.from !== 'settings' && S[e.from] && S[e.from].has(o.id)) { toast('פריט עם אותו מזהה כבר קיים'); return; }
    save(e.from, o); binDrop(e.id);
    toast('שוחזר: ' + binLabel(e));
  }
  function binOpen(){
    if (typeof fieldDialog !== 'function') return;
    var dlg = fieldDialog('סל מחזור'); if (!dlg) return;
    var box = h('div', { class: 'bin-list' });
    dlg.box.append(h('div', { class: 'fd-sub', text: 'מחיקות נשמרות כאן ' + BIN.days + ' ימים ואז נמחקות סופית.' }), box);
    function paint(){
      box.textContent = '';
      var items = binList();
      if (!items.length) { box.append(h('div', { class: 'fd-sub', text: 'הסל ריק' })); return; }
      items.forEach(function(e){
        var left = Math.max(0, BIN.days - Math.floor((Date.now() - (e.at || 0)) / 864e5));
        box.append(h('div', { class: 'fd-card' },
          h('div', { class: 'fd-row' }, h('b', { text: binLabel(e) }), h('span', { class: 'fd-tag', text: BIN.kinds[e.from] || 'פריט' })),
          h('div', { class: 'fd-sub', text: 'נמחק ' + new Date(e.at || 0).toLocaleDateString('he-IL') + ' · יימחק סופית בעוד ' + left + ' ימים' }),
          h('div', { class: 'fd-actions' },
            h('button', { class: 'btn fd-primary', type: 'button', text: 'שחזר', on: { click: function(){ binRestore(e); paint(); } } }),
            confirmBtn('מחק סופית', function(){ binDrop(e.id); paint(); }, 'ghost'))));
      });
    }
    paint();
  }
  (function(){
    var b = document.getElementById('bBin');
    if (b && !b.dataset.binOn) { b.dataset.binOn = '1'; b.addEventListener('click', function(){ try { var m = document.getElementById('menu'); if (m) m.open = false; } catch (e) {} binOpen(); }); }
    setTimeout(function(){ try { if (!BIN.purged && typeof loaded !== 'undefined' && loaded) { BIN.purged = true; binPurge(); } } catch (e) {} }, 12000);
  })();
