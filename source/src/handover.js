/* בדיקות מסירה לפני יציאה מלקוח: הרשימה נבנית לפי המערכות שרשומות אצל הלקוח ובדוח של הביקור */
(function(){
  var GROUPS = [
    { id: 'cam', t: 'מצלמות והקלטה', re: /מצלמ|NVR|DVR|מקליט|hikvision|dahua|cctv|hik/i, items: [
      'תמונה תקינה בכל המצלמות (ניקיון, זווית, פוקוס)',
      'המקליט מקליט: נבדקה הקלטה שנשמרה והפעלה שלה בחזרה',
      'שעה ותאריך נכונים במקליט',
      'צפייה מרחוק עובדת בטלפון של הלקוח',
      'הלקוח קיבל הסבר קצר: צפייה, הקלטות, שמירת קטע' ] },
    { id: 'alm', t: 'אזעקה', re: /אזעק|מרכזיית|חיישן|סירנה|alarm|ax pro|פאראדוקס|paradox/i, items: [
      'הפעלה וניתוק בקוד עובדים',
      'כל החיישנים נבדקו (תנועה, דלת)',
      'סירנה וצופר נבדקו',
      'הלקוח יודע להפעיל ולנתק ומה לעשות באזעקת שווא' ] },
    { id: 'ic', t: 'אינטרקום', re: /אינטרקום|פעמון|יחידת חוץ|מוניטור|דלת|intercom/i, items: [
      'צלצול מהיחידה החיצונית מגיע לפנים',
      'שמע ותמונה תקינים בשני הכיוונים',
      'פתיחת דלת או שער עובדת',
      'שעת ועוצמת צלצול הותאמו ללקוח' ] },
    { id: 'net', t: 'רשת וחשמל', re: /מצלמ|NVR|DVR|מקליט|אזעק|אינטרקום|רשת|ראוטר|switch|poe/i, items: [
      'חיבור הרשת יציב והציוד לא מתנתק',
      'ספקי כוח וכבלים מסודרים ומקובעים' ] }
  ];
  var BASE = ['הציוד והמספרים הסידוריים תועדו בכרטיס הלקוח (מילוי מהיר)', 'תוספות ושינויים מההצעה נרשמו בכרטיס הלקוח', 'האתר נוקה והכלים נאספו'];
  function sysText(c, note){
    var tk = Array.from(S.tasks.values()).filter(function(t){ return t.clientId === c.id && !t.done; }).map(function(t){ return t.title; }).join(' ');
    return [c.recorder, c.sysNote, c.cams ? 'מצלמות' : '', c.hasCams ? 'מצלמות' : '', tk, note].join(' ');
  }
  window.handoverItems = function(cid, note){
    var c = S.clients.get(cid) || { id: cid }, txt = sysText(c, note), out = [];
    GROUPS.forEach(function(g){ if (g.re.test(txt)) out.push({ t: g.t, items: g.items }); });
    out.push({ t: 'כללי', items: BASE });
    return out;
  };
  /* go(extraNoteLine) נקרא כשממשיכים ליציאה. ביטול סוגר בלי להמשיך */
  window.handoverCheck = function(cid, note, go){
    var groups = window.handoverItems(cid, note); if (document.getElementById('hoDialog')) return;
    var hbox = h('div', { class: 'askbox invbox fd-dialog' }), hov = h('div', { id: 'hoDialog', class: 'askov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'בדיקות לפני יציאה', style: 'z-index:200' }, hbox);
    var dlg = { box: hbox, close: function(){ hov.remove(); } };
    hbox.append(h('div', { class: 'fd-row' }, h('h3', { text: 'בדיקות לפני יציאה' }), fieldButton('ביטול', function(){ dlg.close(); }, 'ghost')));
    document.body.append(hov);
    var box = dlg.box, boxes = [], c = S.clients.get(cid) || {};
    var known = groups.length > 1;
    box.append(h('h4', { text: c.name || '' }), h('div', { class: 'fd-sub', text: known ? 'הרשימה נבנתה לפי המערכת שרשומה אצל הלקוח ולפי הדוח שכתבת. סמן מה שבדקת.' : 'לא מצאתי פרטי מערכת אצל הלקוח, לכן זו רשימה כללית. אפשר להוסיף פרטי מערכת במילוי מהיר.' }));
    groups.forEach(function(g){
      var sec = h('div', { style: 'margin:10px 0' }, h('b', { text: g.t }));
      g.items.forEach(function(it){
        var cb = h('input', { type: 'checkbox', 'aria-label': it }); boxes.push({ cb: cb, t: it });
        sec.append(h('label', { class: 'fd-check', style: 'display:flex;gap:8px;align-items:flex-start;margin:6px 0' }, cb, h('span', { text: it })));
      });
      box.append(sec);
    });
    var cnt = h('div', { class: 'fd-sub', role: 'status' }), cont = fieldButton('', function(){
      var no = boxes.filter(function(b){ return !b.cb.checked; }).map(function(b){ return b.t; }), n = boxes.length - no.length, line;
      line = no.length ? 'בדיקות סיום: בוצעו ' + n + ' מתוך ' + boxes.length + '. לא נבדק: ' + no.join('; ') + '.' : 'בדיקות סיום: בוצעו כל ' + boxes.length + ' הבדיקות.';
      try { var cc = S.clients.get(cid); if (cc) save('clients', Object.assign({}, cc, { handovers: (cc.handovers || []).concat([{ id: newId(), at: Date.now(), done: boxes.filter(function(b){ return b.cb.checked; }).map(function(b){ return b.t; }), missing: no }]).slice(-30) })); } catch (e) {}
      dlg.close(); go(line);
    }, 'fd-primary');
    function paint(){ var n = boxes.filter(function(b){ return b.cb.checked; }).length; cnt.textContent = 'סומנו ' + n + ' מתוך ' + boxes.length; cont.textContent = n === boxes.length ? 'בוצעו הכול, המשך ליציאה' : 'המשך בלי הבדיקות שלא סומנו'; }
    boxes.forEach(function(b){ b.cb.addEventListener('change', paint); });
    var acts = h('div', { class: 'fd-actions' }, cont, fieldButton('מילוי מהיר', function(){ if (window.quickFill) window.quickFill(cid); }, 'ghost'), fieldButton('חזרה', function(){ dlg.close(); }, 'ghost'));
    box.append(cnt, acts); paint();
  };
})();
