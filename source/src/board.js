  /* ---------- חדר הנהלה לפיתוחים: סוכנים סביב שולחן מציעים רעיונות לשיפור המערכת. נשמר בחשבון, נפתח גם דרך #board ---------- */
  var BRD = {
    id: 'devboard', kind: 'cip-devboard-v1', busy: false,
    roles: [
      { k: 'dev', n: 'מנהל פיתוח', c: '#3b82f6', f: 'ארכיטקטורה, מהירות ויציבות המערכת' },
      { k: 'sec', n: 'יועץ אבטחה', c: '#ef4444', f: 'הגנה על מידע לקוחות, גיבויים והרשאות' },
      { k: 'cx', n: 'מנהל חוויית לקוח', c: '#10b981', f: 'פורטל הלקוח, הודעות, פניות שירות' },
      { k: 'field', n: 'מנהל שטח', c: '#f59e0b', f: 'עבודה בשטח מהטאבלט והטלפון, ביקורים, ציוד' },
      { k: 'fin', n: 'מנהל כספים', c: '#8b5cf6', f: 'הצעות מחיר, גבייה, רווחיות, חשבוניות' },
      { k: 'qa', n: 'מנהל איכות ובדיקות', c: '#06b6d4', f: 'בדיקות, מניעת תקלות ושגיאות' }
    ],
    starters: [
      { id: 's1', role: 'cx', title: 'תזכורת אוטומטית ללקוח יום לפני ביקור', why: 'פחות ביטולים והפתעות, הודעת וואטסאפ בלחיצה אחת עם שעה וכתובת.', value: 'גבוה', effort: 'נמוך', status: 'new' },
      { id: 's2', role: 'field', title: 'סיכום סוף יום לטכנאי', why: 'מסך אחד: מה בוצע, מה נשאר פתוח, מה לגבות ומה להזמין.', value: 'בינוני', effort: 'נמוך', status: 'new' },
      { id: 's3', role: 'fin', title: 'מעקב הצעות מחיר שלא נענו', why: 'רשימה עם ימים מאז השליחה ונוסח מוכן להמשך. כסף שנשכח.', value: 'גבוה', effort: 'בינוני', status: 'new' },
      { id: 's4', role: 'qa', title: 'צילום תקלה לפני ואחרי', why: 'תמונות מקושרות לביקור ונשלחות ללקוח כהוכחת עבודה.', value: 'בינוני', effort: 'בינוני', status: 'new' },
      { id: 's5', role: 'sec', title: 'בדיקת שחזור גיבוי חודשית אוטומטית', why: 'גיבוי שלא נבדק הוא לא גיבוי. תזכורת וסימון "נבדק".', value: 'בינוני', effort: 'נמוך', status: 'new' }
    ]
  };
  function brdRec(){ var r = S.settings.get(BRD.id); return (r && Array.isArray(r.ideas)) ? r : null; }
  function brdIdeas(){ var r = brdRec(); return r ? r.ideas : BRD.starters.map(function(x){ return Object.assign({}, x); }); }
  function brdSave(ideas){ return save('settings', { id: BRD.id, kind: BRD.kind, ideas: ideas.slice(-120), at: Date.now() }); }
  function brdRole(k){ for (var i = 0; i < BRD.roles.length; i++) if (BRD.roles[i].k === k) return BRD.roles[i]; return BRD.roles[0]; }
  function brdCss(){
    if (document.getElementById('brdCss')) return;
    var s = document.createElement('style'); s.id = 'brdCss';
    s.textContent = '.brd{background:#0b2233;color:#e8f1f7;border-radius:16px;padding:14px;margin:8px 0}.brd h3{margin:0 0 4px;font-size:1.15rem;color:#fff}.brd .sub{color:#9db4c4;font-size:.9rem;margin-bottom:10px}' +
      '.brdT{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:10px 56px;padding:18px 12px;margin:10px 0;border-radius:90px;background:linear-gradient(#c9a272,#a97d4f);border:6px solid #7b5732}' +
      '.brdS{background:#102f45;border:2px solid #2c5c7e;border-radius:14px;padding:8px;text-align:center;transition:.3s}.brdS svg{width:46px;height:46px}.brdS b{display:block;font-size:.88rem}.brdS small{display:block;color:#9db4c4;font-size:.74rem;min-height:2em}' +
      '.brdS .st{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:99px;background:#0b2233;font-size:.72rem}.brdS.on{border-color:#fbbf24;box-shadow:0 0 0 3px rgba(251,191,36,.35);transform:scale(1.03)}.brdS.on .st{background:#fbbf24;color:#222}' +
      '.brdS.on svg{animation:brdb .6s infinite alternate}@keyframes brdb{to{transform:translateY(-4px)}}' +
      '.brdI{background:#102f45;border-radius:12px;padding:10px 12px;margin:8px 0;border-inline-start:5px solid var(--rc,#3b82f6)}.brdI.ap{outline:2px solid #34d399}.brdI.rj{opacity:.5}' +
      '.brdI .t{font-weight:700}.brdI .w{color:#c3d4df;font-size:.9rem;margin:2px 0}.brdI .m{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:.78rem;color:#9db4c4}.brdI .m i{font-style:normal;background:#0b2233;border-radius:99px;padding:1px 8px}' +
      '.brdI .b{display:flex;gap:6px;margin-top:6px}.brdI .b button{font:inherit;font-size:.82rem;border:0;border-radius:10px;padding:5px 12px;cursor:pointer;background:#1c4a6b;color:#fff}.brdI .b .ok{background:#059669}.brdI .b .no{background:#6b2c2c}' +
      '@media (prefers-reduced-motion:reduce){.brdS.on svg{animation:none}}';
    document.head.appendChild(s);
  }
  function brdBot(c, on){
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<line x1="24" y1="4" x2="24" y2="11" stroke="' + c + '" stroke-width="3"/><circle cx="24" cy="4" r="3" fill="' + c + '"/><rect x="8" y="11" width="32" height="26" rx="9" fill="#dbe7ef" stroke="' + c + '" stroke-width="3"/><circle cx="17" cy="23" r="4" fill="#0b2233"/><circle cx="31" cy="23" r="4" fill="#0b2233"/><rect x="16" y="31" width="16" height="3" rx="1.5" fill="' + c + '"/><rect x="14" y="39" width="20" height="6" rx="3" fill="' + c + '"/>';
    return s;
  }
  function brdOpen(){
    var d = fieldDialog('חדר הנהלה לפיתוחים'); if (!d) return; brdCss();
    var seats = {}, list = h('div', {}), filter = 'new', say = h('div', { class: 'sub', text: 'ממתינים לכינוס. לחץ "כנס ישיבה" והסוכנים יציעו רעיונות חדשים.' });
    var tbl = h('div', { class: 'brdT' });
    BRD.roles.forEach(function(r){
      var st = h('span', { class: 'st', text: 'ממתין' }), el = h('div', { class: 'brdS' }, brdBot(r.c), h('b', { text: r.n }), h('small', { text: r.f }), st);
      seats[r.k] = { el: el, st: st }; tbl.append(el);
    });
    function sit(k, on, txt){ var s = seats[k]; if (!s) return; s.el.classList.toggle('on', !!on); s.st.textContent = txt; }
    function draw(){
      list.textContent = ''; var all = brdIdeas();
      var shown = all.filter(function(x){ return filter === 'all' ? true : (filter === 'new' ? (x.status === 'new') : x.status === filter); });
      BRD.roles.forEach(function(r){ var n = all.filter(function(x){ return x.role === r.k && x.status === 'new'; }).length; if (!seats[r.k].el.classList.contains('on')) seats[r.k].st.textContent = n ? (n === 1 ? 'רעיון אחד' : n + ' רעיונות') : 'ממתין'; });
      if (!shown.length) list.append(h('div', { class: 'sub', text: 'אין רעיונות בקטגוריה הזו.' }));
      shown.slice().reverse().forEach(function(x){
        var r = brdRole(x.role), card = h('div', { class: 'brdI' + (x.status === 'approved' ? ' ap' : x.status === 'rejected' ? ' rj' : ''), style: '--rc:' + r.c },
          h('div', { class: 't', text: x.title }), h('div', { class: 'w', text: x.why }),
          h('div', { class: 'm' }, h('i', { text: r.n }), h('i', { text: 'ערך: ' + (x.value || '—') }), h('i', { text: 'מאמץ: ' + (x.effort || '—') }), x.status === 'approved' ? h('i', { text: 'אושר לבנייה' }) : null, x.status === 'rejected' ? h('i', { text: 'נדחה' }) : null));
        if (x.status === 'new') card.append(h('div', { class: 'b' }, h('button', { class: 'ok', type: 'button', text: 'אשר לבנייה', on: { click: function(){ mark(x.id, 'approved'); } } }), h('button', { class: 'no', type: 'button', text: 'דחה', on: { click: function(){ mark(x.id, 'rejected'); } } })));
        else card.append(h('div', { class: 'b' }, h('button', { type: 'button', text: 'החזר לרשימה', on: { click: function(){ mark(x.id, 'new'); } } })));
        list.append(card);
      });
    }
    function mark(id, st){ var all = brdIdeas(); all.forEach(function(x){ if (x.id === id) x.status = st; }); brdSave(all); draw(); if (st === 'approved') toast('סומן לבנייה. כתוב לי בצ\'אט "תבנה את ' + (all.filter(function(x){ return x.id === id; })[0] || {}).title + '"'); }
    var tabs = h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:8px 0' });
    [['new', 'חדשים'], ['approved', 'אושרו'], ['rejected', 'נדחו'], ['all', 'הכל']].forEach(function(t){ tabs.append(h('button', { class: 'btn sm', type: 'button', text: t[1], on: { click: function(){ filter = t[0]; draw(); } } })); });
    var go = h('button', { class: 'btn', type: 'button', text: 'כנס ישיבה' });
    function convene(){
      if (BRD.busy) return; BRD.busy = true; go.disabled = true; go.textContent = 'הישיבה מתקיימת…';
      var all = brdIdeas(), have = all.map(function(x){ return x.title + ' [' + (x.status === 'rejected' ? 'נדחה' : x.status === 'approved' ? 'אושר' : 'קיים') + ']'; }).slice(-60).join('\n');
      var pr = 'אתה צוות הנהלה לפיתוח מערכת ניהול לעסק קטן של מתקין מצלמות אבטחה, אזעקות ואינטרקום בישראל. המערכת: אפליקציית ווב בעברית (טאבלט, טלפון, מחשב) עם לקוחות ופרטי מערכות, משימות וביקורים, הצעות מחיר, גבייה וחובות, פרויקטים, פורטל לקוח מאובטח, גיבויים מוצפנים, אימות דו־שלבי, חיבור ל-EasyCount, עוזר AI, סנכרון בין מכשירים. ' +
        'רעיונות שכבר קיימים (אל תחזור עליהם, ואל תציע שוב מה שנדחה):\n' + have + '\n\nכל אחד מ-6 התפקידים מציע רעיון חדש וקונקרטי אחד בתחומו: dev (ארכיטקטורה ומהירות), sec (אבטחה), cx (חוויית לקוח), field (עבודת שטח), fin (כספים), qa (איכות). הרעיון חייב להיות ניתן לבנייה בתוך האפליקציה, ללא הנחות על מערכות שאין לבעל העסק. ' +
        'אל תציע הפקת מסמכי מס אוטומטית. החזר רק מערך JSON של 6 אובייקטים: {"role":"dev|sec|cx|field|fin|qa","title":"כותרת קצרה","why":"משפט אחד על התועלת","value":"גבוה|בינוני|נמוך","effort":"נמוך|בינוני|גבוה"}';
      BRD.roles.forEach(function(r, i){ setTimeout(function(){ if (BRD.busy) sit(r.k, true, 'חושב…'); }, i * 350); });
      say.textContent = 'הסוכנים מתכנסים ומתייעצים…';
      window.claude.use('sample').then(function(sm){ return sm.json(pr, { modelTier: 'default', cache: false }); }).then(function(arr){
        var cur = brdIdeas(), add = 0, order = BRD.roles.map(function(r){ return r.k; });
        (Array.isArray(arr) ? arr : []).forEach(function(x, i){
          if (!x || typeof x.title !== 'string' || order.indexOf(x.role) < 0) return;
          cur.push({ id: 'i' + Date.now().toString(36) + i, role: x.role, title: String(x.title).slice(0, 120), why: String(x.why || '').slice(0, 300), value: /^(גבוה|בינוני|נמוך)$/.test(x.value) ? x.value : 'בינוני', effort: /^(גבוה|בינוני|נמוך)$/.test(x.effort) ? x.effort : 'בינוני', status: 'new' }); add++;
          setTimeout(function(){ sit(x.role, true, 'מציע'); }, i * 250);
        });
        brdSave(cur); filter = 'new';
        setTimeout(function(){ BRD.roles.forEach(function(r){ sit(r.k, false, ''); }); draw(); }, 1800);
        say.textContent = add ? 'הישיבה הסתיימה: ' + add + ' רעיונות חדשים. אשר או דחה כל אחד.' : 'לא התקבלו רעיונות תקינים, נסה שוב.';
      }, function(e){ BRD.roles.forEach(function(r){ sit(r.k, false, ''); }); draw(); say.textContent = 'הישיבה לא התקיימה: ' + String((e && e.message) || 'שגיאה'); }).then(function(){ BRD.busy = false; go.disabled = false; go.textContent = 'כנס ישיבה'; });
    }
    go.addEventListener('click', convene);
    d.box.append(h('div', { class: 'brd' }, h('h3', { text: 'חדר הנהלה לפיתוחים' }), say, tbl, go, tabs, list, h('div', { class: 'sub', style: 'margin-top:10px', text: 'אישור כאן רק מסמן רעיון. הבנייה בפועל מתבצעת כשאתה מבקש ממני בצ\'אט, ורק אחרי אישור שלך להעלאה.' })), h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: d.close } }));
    draw();
  }
  (function(){
    var b = document.getElementById('bBoard'); if (b) b.addEventListener('click', brdOpen);
    var want = location.hash === '#board', tries = 0;
    if (!want) return;
    var t = setInterval(function(){ var lk = document.getElementById('lock'); if (++tries > 600) return clearInterval(t); if (typeof ready !== 'undefined' && ready.settings && repo && lk && lk.hidden) { clearInterval(t); try { history.replaceState(null, '', location.pathname); } catch (e) {} brdOpen(); } }, 400);
  })();
