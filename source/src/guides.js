/* מדריכי שימוש קצרים ללקוח בפורטל, לפי סוג המערכת */
(function(){
  var KEY = 'guides';
  var SEED = [
    { t: 'צפייה במצלמות מהטלפון (Hik-Connect)', brand: 'hikvision', pdf: 'https://app.cip-pc.com/guides/hikvision-app.pdf', url: 'https://www.hikvision.com/content/dam/hikvision/ca/how-to-document1/software/How-to-add-device-into-Hik-Connect-App.pdf', body: 'התקן את האפליקציה Hik-Connect והתחבר לחשבון שלך\nלחץ על הכפתור + בפינה העליונה\nסרוק את קוד ה־QR שעל המקליט, או הקלד את המספר הסידורי\nהקלד את קוד האימות שנמסר לך בהתקנה ולחץ הוסף\nלחץ על שם המקליט כדי לראות את המצלמות\nלהקלטות ישנות: בחר מצלמה, הקלטות, ואז תאריך ושעה' },
    { t: 'צפייה במצלמות מהמחשב בדפדפן', brand: 'hikvision', pdf: 'https://app.cip-pc.com/guides/hikvision-browser.pdf', url: 'https://us-legacy.hikvision.com/sites/default/files/tb/dvrnvr_web_component_qsg.pdf', body: 'חבר את המחשב לאותה רשת של המקליט\nבשורת הכתובת של הדפדפן הקלד את כתובת ה־IP שנמסרה לך ולחץ Enter\nהכנס שם משתמש וסיסמה\nבצפייה חיה בחר מצלמה מהרשימה\nלהקלטות: לחץ הקלטות, בחר תאריך, מצלמה ושעה' },
    { t: 'הורדת קטע הקלטה מהמחשב (iVMS-4200)', brand: 'hikvision', pdf: 'https://app.cip-pc.com/guides/hikvision-ivms4200.pdf', url: 'https://www.hikvision.com/content/dam/hikvision/ca/how-to-document/IVMS-4200-part-4-playback.pdf', body: 'פתח את התוכנה iVMS-4200 ועבור ל־Remote Playback\nבחר מצלמה, תאריך ושעה והפעל\nסמן את הקטע הרצוי\nלחץ על ייצוא או הורדה ובחר תיקייה\nאם אפשר, בחר פורמט MP4 כדי שהקובץ ייפתח בכל נגן' }
,
    { t: 'הפעלה וניתוק של אזעקת פימה', brand: 'pima', url: 'https://www.pima-alarms.com/download/', body: 'להפעלה מלאה: הקלד את קוד המשתמש שלך ויצא מהבית לפני שזמן היציאה נגמר\nלניתוק: הקלד את קוד המשתמש שלך בכניסה\nבהפעלה חלקית (שהייה בבית) השתמש במקש ההפעלה הביתית במקלדת ואחר כך הקלד את הקוד\nאם המקלדת מציגה אזור פתוח, סגור את הדלת או החלון לפני ההפעלה\nאל תמסור את הקוד לאחרים. לשינוי קוד או הוספת משתמש פנה אלינו' }
,
    { t: 'מדריך למשתמש: אזעקת ויזוניק PowerMaster (בעברית)', brand: 'visonic', url: 'https://docs.johnsoncontrols.com/visonic/api/khub/documents/lQjCG7bThIFuKVGAjfoxtA/content', body: 'המדריך המלא של היצרן בעברית נמצא בקישור שלמטה\nלהפעלה וניתוק: השתמש בקוד המשתמש שלך במקלדת של המערכת\nאל תמסור את הקוד לאחרים. לשינוי קוד או הוספת משתמש פנה אלינו' }
  ];
  function items(){ var c = S.settings.get(KEY); return (c && Array.isArray(c.items)) ? c.items : null; }
  function put(list){ save('settings', { id: KEY, kind: 'cip-guides-v1', items: list }); try { cpSync(); } catch (e) {} }
  var BR = [['', 'כולם'], ['hikvision', 'Hikvision'], ['provision', 'Provision'], ['pima', 'פימה (Pima)'], ['visonic', 'ויזוניק (Visonic)']];
  function brandOf(c){
    if (c.brand) return c.brand;
    var t = String(c.recorder || '').toLowerCase();
    return /hik/.test(t) ? 'hikvision' : /provision/.test(t) ? 'provision' : /pima|פימה/.test(t) ? 'pima' : /visonic|ויזוניק/.test(t) ? 'visonic' : '';
  }
  function gBrand(g){ if (g.brand != null) return g.brand; var k = String(g.kw || '').toLowerCase(); return /hik/.test(k) ? 'hikvision' : /provision/.test(k) ? 'provision' : ''; }
  window.guidesFor = function(c){
    var list = items() || [], b = brandOf(c);
    return list.filter(function(g){ if (!g.on) return false; var gb = gBrand(g); return !gb || gb === b; }).slice(0, 6).map(function(g){
      return { t: String(g.t || '').slice(0, 80), s: String(g.body || '').split('\n').map(function(x){ return x.trim().slice(0, 200); }).filter(Boolean).slice(0, 12), u: /^https:\/\//.test(String(g.url || '')) ? String(g.url).slice(0, 300) : '', p: /^https:\/\/app\.cip-pc\.com\/guides\/[A-Za-z0-9._-]+\.pdf$/.test(String(g.pdf || '')) ? String(g.pdf) : '' };
    }).filter(function(g){ return g.t && g.s.length; });
  };
  window.guidesOpen = function(){
    var d = fieldDialog('מדריכים ללקוח'); if (!d) return; if (window.ideaCss) window.ideaCss();
    var list = items(); if (!list) { list = SEED.map(function(g){ return Object.assign({ id: newId(), on: false }, g); }); put(list); }
    var body = h('div'), tmr = null;
    function persist(){ clearTimeout(tmr); tmr = setTimeout(function(){ put(list); }, 900); }
    function inp(g, key, label, ph, ltr){ var i = h('input', { type: 'text', maxlength: 300, placeholder: ph || '', 'aria-label': label }); if (ltr) i.setAttribute('dir', 'ltr'); i.value = g[key] || ''; i.addEventListener('input', function(){ g[key] = i.value; persist(); }); return h('label', { text: label }, i); }
    function brandSel(g){ var sl = h('select', { 'aria-label': 'למי להציג' }); BR.forEach(function(o){ sl.append(h('option', { value: o[0], text: o[1] })); }); sl.value = gBrand(g); sl.addEventListener('change', function(){ g.brand = sl.value; persist(); }); return h('label', { text: 'למי להציג (לפי מותג המערכת בכרטיס הלקוח)' }, sl); }
    function paint(){
      body.textContent = '';
      list.forEach(function(g, idx){
        var cb = h('input', { type: 'checkbox', 'aria-label': 'מוצג ללקוחות' }); cb.checked = !!g.on; cb.addEventListener('change', function(){ g.on = cb.checked; persist(); });
        var ta = h('textarea', { rows: 5, placeholder: 'שלב בכל שורה', 'aria-label': 'שלבים' }); ta.value = g.body || ''; ta.addEventListener('input', function(){ g.body = ta.value; persist(); });
        body.append(h('div', { class: 'idc' }, h('label', { style: 'display:flex;gap:8px;align-items:center' }, cb, h('b', { text: 'מוצג ללקוחות' })), brandSel(g), inp(g, 't', 'כותרת', ''), ta, inp(g, 'url', 'קישור למדריך רשמי (https)', 'https://', true), confirmBtn('מחק מדריך', function(){ list.splice(idx, 1); put(list); paint(); }, 'ghost')));
      });
      if (!list.length) body.append(h('div', { class: 'fd-sub', text: 'אין מדריכים. לחץ הוסף מדריך.' }));
    }
    d.box.append(h('div', { class: 'fd-sub', text: 'המדריכים מופיעים בפורטל הלקוח רק אם סימנת "מוצג ללקוחות". הטיוטות הראשונות כבויות עד שתעבור עליהן. כתוב בלי סיסמאות וקודים.' }), body, h('div', { class: 'fd-actions' }, fieldButton('הוסף מדריך', function(){ list.push({ id: newId(), on: false, t: '', kw: '', url: '', body: '' }); put(list); paint(); }, 'fd-primary'), fieldButton('סיום', function(){ clearTimeout(tmr); put(list); d.close(); }, 'ghost')));
    paint();
  };
})();
