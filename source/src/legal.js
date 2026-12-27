/* כותרת תחתונה משפטית לדפי הלקוח (הפורטל האישי ודף אישור ההצעה): הצהרת נגישות, מדיניות פרטיות, תנאי שימוש.
   נטען בשני הדפים (c.html, q.html). אין בו נתוני לקוח ואין קריאות רשת. כל הטקסטים נכתבים ב־textContent. */
(function(){
  if (window.__cipLegal) return; window.__cipLegal = true;
  /* פרטי העסק. טלפון ושם רכז נגישות מוצגים רק אם מולאו כאן. */
  var BIZ = { name: 'סי איי פי מחשבים תקשורת ואבטחה', email: 'cip@cip-pc.com', phone: '054-2857514', coordinator: 'אברהם פש', updated: '28.12.2026' };

  function contact(){
    var t = 'דוא״ל: ' + BIZ.email;
    if (BIZ.phone) t += ' · טלפון: ' + BIZ.phone;
    return t;
  }
  var DOCS = {
    access: { title: 'הצהרת נגישות', body: function(){ var b = [
      ['p', BIZ.name + ' רואה חשיבות בשירות שוויוני ונגיש לכל הלקוחות, ובהם אנשים עם מוגבלות. אנחנו פועלים להתאים את הדף האישי ואת דף אישור ההצעה להנחיות תקן ישראלי ת״י 5568 (המבוסס על WCAG 2.0 ברמה AA) ולתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע״ג־2013.'],
      ['h', 'מה כבר קיים'],
      ['li', ['העמוד בעברית, וכיוון הכתיבה מימין לשמאל מוגדר בו.',
              'אפשר לנווט בעזרת המקלדת. האלמנט הפעיל מסומן בבירור, ויש קישור "דלג לתוכן" בתחילת העמוד.',
              'חלונות המידע (כמו הצהרה זו) נסגרים בכפתור "סגור" או במקש Esc.',
              'אפשר להגדיל את הטקסט בעזרת הגדרות הדפדפן או המכשיר. העמוד מסתדר לפי רוחב המסך.']],
      ['h', 'מגבלות ידועות'],
      ['p', 'ייתכן שחלקים מהדף עדיין אינם נגישים במלואם. מסמכים שמופקים על ידי מערכות חיצוניות, כמו חשבוניות וקובצי PDF, אינם בשליטתנו המלאה, ואם הם אינם נגישים לך נשלח אותם בדרך אחרת.'],
      ['h', 'פנייה בנושא נגישות'],
      ['p', 'נתקלת בקושי, או שיש לך הצעה לשיפור? נשמח לעזור ולתת לך את המידע או השירות בדרך נגישה.']];
      if (BIZ.coordinator) b.push(['p', 'רכז הנגישות: ' + BIZ.coordinator]);
      b.push(['p', contact()], ['small', 'הצהרה זו עודכנה לאחרונה ב־' + BIZ.updated + '.']);
      return b; } },
    privacy: { title: 'מדיניות פרטיות', body: function(){ return [
      ['p', BIZ.name + ' (להלן "העסק") מתקין מצלמות אבטחה, אזעקות ואינטרקום. מדיניות זו מסבירה איזה מידע נשמר עליך, למה, ומה הזכויות שלך.'],
      ['h', 'איזה מידע נשמר'],
      ['li', ['פרטי קשר שמסרת לנו: שם, טלפון, כתובת ודוא״ל.',
              'פרטי העבודה: הצעות מחיר, חשבוניות ותשלומים, סטטוס ההתקנה ופניות שירות.',
              'פרטי מערכות האבטחה שהותקנו אצלך, כגון כתובות, שמות משתמש וסיסמאות של מצלמות. הם מוצגים בדף האישי שלך, ורק למי שיש לו את הקישור האישי והסיסמה.',
              'פניות שירות ופרטים שאתה מזין בדף.',
              'נתונים טכניים בדפדפן שלך, ראה "שמירה בדפדפן" בהמשך.']],
      ['h', 'למה אנחנו משתמשים במידע'],
      ['p', 'כדי לתת שירות, להתקין ולתחזק, להכין הצעות מחיר, להפיק חשבוניות ולגבות תשלום, לטפל בפניות, ולעמוד בחובות לפי דין, כגון ניהול ספרים. איננו מוכרים מידע עליך.'],
      ['h', 'איפה המידע נשמר ועם מי הוא משותף'],
      ['p', 'המידע נשמר בשירותי ענן של Google (Firebase) ובגישה מוגבלת לבעל העסק. הוא מועבר רק לספקי שירות הנחוצים לפעילות (שירותי ענן, הנהלת חשבונות ורואה החשבון), או כשנדרש על פי דין. אנחנו נוקטים אמצעי אבטחה סבירים, אך אין מערכת חסינה לחלוטין.'],
      ['h', 'שמירה בדפדפן'],
      ['p', 'אם סימנת "זכור אותי", הסיסמה או הקוד האישי נשמרים בדפדפן במכשיר שלך בלבד, כך שלא תצטרך להזין אותם שוב. גם פניות שירות אחרונות נשמרות שם. אפשר למחוק את כל אלה בכל עת בניקוי נתוני האתר בדפדפן. אל תסמן "זכור אותי" במכשיר משותף.'],
      ['h', 'הזכויות שלך'],
      ['p', 'מותר לך לבקש לעיין במידע שנשמר עליך, לתקן אותו ולבקש למחוק אותו. מידע שאנחנו חייבים לשמור על פי דין, כמו מסמכי חשבונאות, יישמר בהתאם לחוק. לבקשות פנה אלינו:'],
      ['p', contact()],
      ['small', 'מדיניות זו עודכנה לאחרונה ב־' + BIZ.updated + '. בכל שינוי מהותי נעדכן את הדף.']]; } },
    terms: { title: 'תנאי שימוש', body: function(){ return [
      ['p', 'הדף האישי ודף אישור ההצעה נמצאים בשימושם של לקוחות ' + BIZ.name + ' בלבד. השימוש בהם מהווה הסכמה לתנאים אלה.'],
      ['li', ['הדף נועד לצפייה בפרטי העבודה והמערכות שהותקנו, להצעות מחיר, לפניות שירות ולהורדת נתונים.',
              'הקישור והסיסמה אישיים. אין להעבירם לאחר. הם מגנים על מידע רגיש על מערכות האבטחה שלך, ואתה אחראי לשמירתם. אם הם הגיעו לגורם לא מורשה, הודע לנו מיד ונעזור להחליף אותם.',
              'המידע בדף נועד להקל עליך ואינו מחליף חשבונית, קבלה או כל מסמך רשמי אחר. המחירים ותנאי ההצעה הם כפי שהם כתובים בהצעה עצמה.',
              'אסור להשתמש בדף כדי לנסות לגשת למידע של לקוחות אחרים, להפריע לשירות או לפגוע בו.',
              'אנחנו משתדלים שהדף יהיה זמין, אך אין התחייבות לזמינות רצופה, ואנחנו רשאים לשנות אותו או להפסיק את פעילותו.',
              'התכנים והעיצוב שייכים לעסק, ואין להעתיקם או להפיצם ללא רשות.',
              'על השימוש בדף חל הדין הישראלי.']],
      ['p', 'שאלות ובקשות: ' + contact()],
      ['small', 'תנאים אלה עודכנו לאחרונה ב־' + BIZ.updated + '.']]; } }
  };

  var css = [
    '.cipl-skip{position:absolute;inset-inline-start:8px;top:-60px;background:#0b3552;color:#fff;padding:10px 16px;border-radius:8px;z-index:9999;font:500 1rem Heebo,Arial,sans-serif;text-decoration:none}',
    '.cipl-skip:focus{top:8px}',
    ':focus-visible{outline:3px solid #0b3552;outline-offset:2px}',
    '.cipl-foot{max-width:720px;margin:28px auto 0;padding:16px 16px calc(24px + env(safe-area-inset-bottom,0px));text-align:center;color:#5b6b7c;font:400 .9rem Heebo,Arial,sans-serif;border-top:1px solid #dfe6ec}',
    '.cipl-links{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 8px;margin:0 0 8px}',
    '.cipl-lk{appearance:none;background:none;border:0;color:#0b3552;font:500 .95rem Heebo,Arial,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:44px;padding:0 10px}',
    '.cipl-dlg{border:0;border-radius:14px;padding:0;width:min(640px,calc(100vw - 24px));max-height:86vh;color:#12263f;background:#fff;box-shadow:0 12px 40px rgba(11,53,82,.35);font:400 1rem/1.6 Heebo,Arial,sans-serif;direction:rtl}',
    '.cipl-dlg::backdrop{background:rgba(11,26,40,.55)}',
    '.cipl-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid #dfe6ec;position:sticky;top:0;background:#fff}',
    '.cipl-hd h2{margin:0;font-size:1.2rem}',
    '.cipl-x{appearance:none;border:1px solid #0b3552;background:#fff;color:#0b3552;border-radius:10px;min-height:44px;min-width:76px;font:500 1rem Heebo,Arial,sans-serif;cursor:pointer}',
    '.cipl-bd{padding:6px 18px 20px;overflow:auto;max-height:calc(86vh - 76px)}',
    '.cipl-bd h3{margin:18px 0 4px;font-size:1.02rem;color:#0b3552}',
    '.cipl-bd p{margin:6px 0}.cipl-bd ul{margin:6px 0;padding-inline-start:22px}.cipl-bd li{margin:4px 0}',
    '.cipl-bd small{display:block;margin-top:14px;color:#5b6b7c}',
    '@media print{.cipl-foot,.cipl-skip{display:none!important}}',
    '@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important;animation:none!important}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.append(st);

  function node(tag, props, kids){ var n = document.createElement(tag); if (props) for (var k in props) { if (k === 'text') n.textContent = props[k]; else n.setAttribute(k, props[k]); } (kids || []).forEach(function(c){ n.append(c); }); return n; }

  function openDoc(key, opener){
    var d = DOCS[key], dlg = node('dialog', { class: 'cipl-dlg', 'aria-labelledby': 'cipl-t-' + key });
    var close = node('button', { type: 'button', class: 'cipl-x', text: 'סגור' });
    var hd = node('div', { class: 'cipl-hd' }, [node('h2', { id: 'cipl-t-' + key, text: d.title }), close]);
    var bd = node('div', { class: 'cipl-bd', tabindex: '0' });
    d.body().forEach(function(b){
      if (b[0] === 'h') bd.append(node('h3', { text: b[1] }));
      else if (b[0] === 'p') bd.append(node('p', { text: b[1] }));
      else if (b[0] === 'small') bd.append(node('small', { text: b[1] }));
      else if (b[0] === 'li') bd.append(node('ul', null, b[1].map(function(t){ return node('li', { text: t }); })));
    });
    dlg.append(hd, bd); document.body.append(dlg);
    var done = function(){ dlg.remove(); if (opener && opener.focus) opener.focus(); };
    close.addEventListener('click', function(){ if (dlg.close) dlg.close(); else done(); });
    dlg.addEventListener('close', done);
    dlg.addEventListener('click', function(e){ if (e.target === dlg && dlg.close) dlg.close(); });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    close.focus();
  }

  var skip = node('a', { class: 'cipl-skip', href: '#app', text: 'דלג לתוכן' });
  skip.addEventListener('click', function(){ var m = document.getElementById('app'); if (m) { m.setAttribute('tabindex', '-1'); setTimeout(function(){ m.focus(); }, 0); } });
  document.body.prepend(skip);

  var links = node('nav', { class: 'cipl-links', 'aria-label': 'מידע משפטי ונגישות' });
  [['access', 'הצהרת נגישות'], ['privacy', 'מדיניות פרטיות'], ['terms', 'תנאי שימוש']].forEach(function(x){
    var b = node('button', { type: 'button', class: 'cipl-lk', text: x[1] });
    b.addEventListener('click', function(){ openDoc(x[0], b); });
    links.append(b);
  });
  var foot = node('footer', { class: 'cipl-foot' }, [links, node('div', { text: '© ' + new Date().getFullYear() + ' ' + BIZ.name })]);
  document.body.append(foot);
})();
