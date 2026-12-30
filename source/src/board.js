  /* ---------- חדר ישיבות להנהלה: סוכנים סביב שולחן מציעים רעיונות לשיפור המערכת, מצביעים, והבעלים מאשר. נפתח בחלון חדש (#board) ---------- */
  var BRD = {
    id: 'devboard', kind: 'cip-devboard-v1', busy: false, win: location.hash === '#board', role: '', filter: 'new', els: null,
    roles: [
      { k: 'sec', n: 'יועץ אבטחה', b: '🛡️', c: '#ef4444', f: 'הגנה על מידע לקוחות, גיבויים והרשאות', s: 'l', t: 22 },
      { k: 'innov', n: 'יועץ רעיונות וחדשנות', b: '⚙️', c: '#94a3b8', f: 'יכולות חדשות ושימוש חכם ב-AI', s: 'l', t: 44 },
      { k: 'qa', n: 'מנהל איכות ובדיקות', b: '✅', c: '#10b981', f: 'בדיקות, מניעת תקלות ושגיאות', s: 'l', t: 66 },
      { k: 'cx', n: 'מנהל חוויית לקוח', b: '💬', c: '#38bdf8', f: 'פורטל הלקוח, הודעות, פניות שירות', s: 'r', t: 19 },
      { k: 'field', n: 'מנהל שטח', b: '📦', c: '#f59e0b', f: 'עבודה בשטח מהטאבלט והטלפון, ציוד', s: 'r', t: 33 },
      { k: 'support', n: 'מנהל תמיכה טכנית', b: '💻', c: '#6366f1', f: 'תיעוד מערכות לקוחות ופתרון תקלות', s: 'r', t: 47 },
      { k: 'fin', n: 'מנהל כספים', b: '📈', c: '#ec4899', f: 'הצעות מחיר, גבייה, רווחיות, חשבוניות', s: 'r', t: 61 },
      { k: 'dev', n: 'Claude · מנהל הפיתוח', b: '🧪', c: '#22c55e', f: 'ארכיטקטורה, מהירות ויציבות', s: 'b', t: 78 }
    ],
    starters: [
      { id: 's1', role: 'cx', title: 'תזכורת אוטומטית ללקוח יום לפני ביקור', why: 'פחות ביטולים והפתעות, הודעת וואטסאפ בלחיצה אחת עם שעה וכתובת.', value: 'גבוה', effort: 'נמוך', status: 'new' },
      { id: 's2', role: 'field', title: 'סיכום סוף יום לטכנאי', why: 'מסך אחד: מה בוצע, מה נשאר פתוח, מה לגבות ומה להזמין.', value: 'בינוני', effort: 'נמוך', status: 'new' },
      { id: 's3', role: 'fin', title: 'מעקב הצעות מחיר שלא נענו', why: 'רשימה עם ימים מאז השליחה ונוסח מוכן להמשך. כסף שנשכח.', value: 'גבוה', effort: 'בינוני', status: 'new' },
      { id: 's4', role: 'qa', title: 'צילום תקלה לפני ואחרי', why: 'תמונות מקושרות לביקור ונשלחות ללקוח כהוכחת עבודה.', value: 'בינוני', effort: 'בינוני', status: 'new' },
      { id: 's5', role: 'sec', title: 'בדיקת שחזור גיבוי חודשית אוטומטית', why: 'גיבוי שלא נבדק הוא לא גיבוי. תזכורת וסימון "נבדק".', value: 'בינוני', effort: 'נמוך', status: 'new' }
    ]
  };
  function brdRec(){ var r = S.settings.get(BRD.id); return (r && typeof r === 'object') ? r : {}; }
  function brdIdeas(){ var r = brdRec(); return Array.isArray(r.ideas) ? r.ideas : BRD.starters.map(function(x){ return Object.assign({}, x); }); }
  function brdPut(patch){ var r = brdRec(), o = { id: BRD.id, kind: BRD.kind, ideas: brdIdeas(), ceoImg: r.ceoImg || '', at: Date.now() }; Object.keys(patch).forEach(function(k){ o[k] = patch[k]; }); o.ideas = o.ideas.slice(-120); return save('settings', o); }
  function brdRole(k){ for (var i = 0; i < BRD.roles.length; i++) if (BRD.roles[i].k === k) return BRD.roles[i]; return BRD.roles[BRD.roles.length - 1]; }
  var BRD_STOP = /^(של|עם|את|על|אל|או|גם|כל|לכל|לא|זה|הוא|היא|ב|ל|ה|ו|מ|ש|כ|בין|לפי|אחרי|לפני|ידי|אוטומטית|אוטומטי|חדש|חדשה|מערכת)$/;
  function brdTok(t){ return String(t || '').toLowerCase().replace(/[^\u0590-\u05ffa-z0-9\s]/g, ' ').split(/\s+/).map(function(w){ return w.replace(/^[בלהוכמש]{1,2}(?=.{3,})/, ''); }).filter(function(w){ return w.length > 1 && !BRD_STOP.test(w); }); }
  function brdSim(a, b){ var A = brdTok(a), B = brdTok(b); if (!A.length || !B.length) return 0; var sa = {}, n = 0; A.forEach(function(w){ sa[w] = 1; }); var ub = {}; B.forEach(function(w){ ub[w] = 1; if (sa[w]) n++; }); var u = Object.keys(sa).length + Object.keys(ub).length - n; return u ? n / u : 0; }
  function brdDup(x, list){ for (var i = 0; i < list.length; i++) { var y = list[i]; if (brdSim(x.title, y.title) >= 0.5 || (brdSim(x.title + ' ' + (x.why || ''), y.title + ' ' + (y.why || '')) >= 0.45 && x.role === y.role)) return y; } return null; }
  var BRD_STT = { queued: 'בתור', building: 'בבנייה', testing: 'בבדיקות', waiting: 'ממתין לאישורך להעלאה', live: 'עלה' };
  function brdStFor(title){ var it = (BRD.st && Array.isArray(BRD.st.items)) ? BRD.st.items : []; for (var i = 0; i < it.length; i++) if (it[i] && it[i].title === title) return it[i]; return null; }
  function brdCss(){
    if (document.getElementById('brdCss')) return;
    var s = document.createElement('style'); s.id = 'brdCss';
    s.textContent = '#brdPage{position:fixed;inset:0;z-index:99990;overflow:auto;background:radial-gradient(120% 80% at 50% 0,#12445c 0,#082433 60%,#051a26 100%);color:#e8f1f7;direction:rtl;font-family:inherit}' +
      '#brdPage .wrap{max-width:720px;margin:0 auto;padding:max(10px,env(safe-area-inset-top)) 12px 40px}' +
      '#brdPage .bar{display:flex;justify-content:space-between;align-items:center;padding:6px 2px;color:#9db4c4;font-size:.9rem}#brdPage .bar button{font:inherit;background:#0f3a52;color:#e8f1f7;border:1px solid #2c5c7e;border-radius:10px;padding:5px 12px;cursor:pointer}' +
      '.brdH{border:3px solid #6f8798;border-radius:22px;background:#0a2d41;padding:14px 12px;text-align:center;box-shadow:0 0 0 4px #14384d inset}.brdH .tt{display:flex;gap:10px;justify-content:center;align-items:center;font-size:1.25rem;font-weight:800}.brdH .tt img{width:54px;height:54px;border-radius:12px;background:#fff;object-fit:contain}' +
      '.brdH .l1{font-weight:700;font-size:1.05rem;margin:8px 0 2px}.brdH .l2{color:#a9bfcd;font-size:.92rem;margin-bottom:10px}.brdH .bt{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}' +
      '.brdH button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:9px 18px;cursor:pointer;font-size:1rem}.brdH .g{background:#15803d;color:#fff;border:2px solid #4ade80}.brdH .w{background:#dce7ee;color:#0b2233}.brdH button:disabled{opacity:.6;cursor:default}' +
      '.brdPanel{margin:12px 0;padding:10px;border-radius:26px;border:1px solid #234e68;background:repeating-linear-gradient(90deg,rgba(255,255,255,.03) 0 1px,transparent 1px 9%),linear-gradient(#0e3147,#0a2232);box-shadow:0 10px 30px rgba(0,0,0,.45)}.brdStage{container-type:inline-size;position:relative;width:100%;aspect-ratio:3/4.35;margin:8px 0 0;overflow:hidden}.brdFoot{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px;color:#9db4c4;font-size:.78rem;text-align:center}.brdFoot span{padding:4px 6px}' +
      '.brdTab{position:absolute;left:29%;right:29%;top:19%;bottom:14%;border-radius:9cqw;background:repeating-linear-gradient(92deg,#e0bd92 0 3cqw,#d6b085 3cqw 6cqw);border:1.8cqw solid #8f6439;box-shadow:0 2cqw 4cqw rgba(0,0,0,.5),inset 0 0 6cqw rgba(0,0,0,.18)}' +
      '.brdTab img{position:absolute;left:50%;top:50%;width:34cqw;transform:translate(-50%,-50%);mix-blend-mode:multiply;background:none;border-radius:0;padding:0}' +
      '.brdCeo{position:absolute;left:50%;top:1%;transform:translateX(-50%);width:23cqw;text-align:center;z-index:3}.brdCeo .av{width:19cqw;height:19cqw;margin:0 auto;border-radius:50%;border:1cqw solid #e8f1f7;background:#0f3a52 center/cover;display:grid;place-items:center;font-size:9cqw;box-shadow:0 1cqw 3cqw rgba(0,0,0,.5)}' +
      '.brdCeo .pl{margin-top:-1.5cqw;background:#f1e4cf;color:#2a1c0c;border-radius:1.4cqw;padding:.8cqw 1cqw;font-size:2.7cqw;font-weight:800;line-height:1.25}.brdCeo .pl u{display:block;font-weight:400;font-size:2.3cqw;cursor:pointer}' +
      '.brdS{position:absolute;width:18.5cqw;z-index:2;cursor:pointer}.brdS .pl{background:#f1e4cf;color:#2a1c0c;border-radius:1.4cqw;padding:.9cqw 1cqw;text-align:center;box-shadow:0 .8cqw 1.6cqw rgba(0,0,0,.35);line-height:1.2}.brdS .pl b{display:block;font-size:2.5cqw}.brdS .st{display:inline-block;margin-top:.5cqw;padding:.3cqw 1.6cqw;border-radius:99px;background:#0b2233;color:#e8f1f7;font-size:2.2cqw;font-weight:700}' +
      '.brdS.l{left:29.8%}.brdS.r{right:29.8%}.brdS.b{left:50%;transform:translateX(-50%);width:29cqw}.brdR{position:absolute;width:19cqw;z-index:1}.brdR .ch{position:absolute;inset:3cqw 0 0;border-radius:4cqw;background:linear-gradient(#34607a,#1b3d52);border:.5cqw solid #5b8aa6}.brdR svg{position:relative;width:100%;display:block}' +
      '.brdR .bd{position:absolute;top:-2cqw;width:7.5cqw;height:7.5cqw;border-radius:50%;display:grid;place-items:center;font-size:4.2cqw;background:#0f3a52;border:.5cqw solid var(--rc);box-shadow:0 0 2cqw var(--rc)}.brdR.l .bd{right:-2cqw}.brdR.r .bd{left:-2cqw}.brdR.b .bd{right:-4cqw;top:2cqw}' +
      '.brdR.l{left:7%}.brdR.r{right:7%}.brdR.b{left:50%;transform:translateX(-50%);width:18cqw}' +
      '.brdS.on .st{background:#fbbf24;color:#241a00}.brdS.on .pl{outline:.6cqw solid #fbbf24}.brdR.on svg{animation:brdb .55s infinite alternate}.brdR.on .ch{border-color:#fbbf24;box-shadow:0 0 3cqw rgba(251,191,36,.7)}@keyframes brdb{to{transform:translateY(-1.2cqw)}}.brdS.sel .pl{outline:.6cqw solid #4ade80}' +
      '.brdSay{text-align:center;color:#c3d4df;font-size:.95rem;min-height:1.4em;margin:2px 0 8px}.brdTabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.brdTabs button{font:inherit;background:#0f3a52;color:#e8f1f7;border:1px solid #2c5c7e;border-radius:99px;padding:5px 14px;cursor:pointer}.brdTabs button.on{background:#e8f1f7;color:#0b2233}' +
      '.brdI{background:#0c2f44;border-radius:12px;padding:10px 12px;margin:8px 0;border-inline-start:5px solid var(--rc,#3b82f6)}.brdI.ap{outline:2px solid #34d399}.brdI.rj{opacity:.5}.brdI .t{font-weight:700}.brdI .w{color:#c3d4df;font-size:.92rem;margin:2px 0}' +
      '.brdI .m{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:.78rem;color:#9db4c4}.brdI .m i{font-style:normal;background:#082433;border-radius:99px;padding:1px 8px}.brdI .m i.v{background:#14532d;color:#bbf7d0}.brdI .vn{color:#a9bfcd;font-size:.82rem;margin-top:4px}' +
      '.brdI .b{display:flex;gap:6px;margin-top:6px}.brdI .b button{font:inherit;font-size:.82rem;border:0;border-radius:10px;padding:5px 12px;cursor:pointer;background:#1c4a6b;color:#fff}.brdI .b .ok{background:#059669}.brdI .b .no{background:#6b2c2c}.brdNote{color:#7f98a8;font-size:.8rem;text-align:center;margin-top:14px}' +
      '.brdX{background:#0c2f44;border:2px solid #22c55e;border-radius:14px;padding:10px 12px;margin:10px 0}.brdX .h{display:flex;justify-content:space-between;gap:8px;align-items:center;font-weight:800}.brdX .h small{color:#9db4c4;font-weight:400}.brdX .c{color:#c3d4df;margin:4px 0 6px}.brdX .it{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid #1f4a63;font-size:.9rem}.brdX .it i{font-style:normal;border-radius:99px;padding:1px 10px;background:#082433;white-space:nowrap}.brdX .it i.live{background:#14532d;color:#bbf7d0}.brdX .it i.building,.brdX .it i.testing{background:#78350f;color:#fde68a}.brdX .it i.waiting{background:#1e3a8a;color:#bfdbfe}.brdI .m i.ex{background:#78350f;color:#fde68a}.brdI .m i.ex.live{background:#14532d;color:#bbf7d0}'+
      '@media (prefers-reduced-motion:reduce){.brdR.on svg{animation:none}}';
    document.head.appendChild(s);
  }
  function brdBot(c){
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 48 56'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<line x1="24" y1="3" x2="24" y2="11" stroke="' + c + '" stroke-width="2.5"/><circle cx="24" cy="4" r="3" fill="' + c + '"/><rect x="9" y="11" width="30" height="22" rx="9" fill="#dbe7ef" stroke="' + c + '" stroke-width="2.5"/><rect x="14" y="17" width="20" height="9" rx="4.5" fill="#0b2233"/><circle cx="20" cy="21.5" r="2.4" fill="#7dd3fc"/><circle cx="28" cy="21.5" r="2.4" fill="#7dd3fc"/><rect x="12" y="35" width="24" height="15" rx="6" fill="#c9d8e3" stroke="' + c + '" stroke-width="2"/><rect x="4" y="37" width="8" height="11" rx="4" fill="#dbe7ef"/><rect x="36" y="37" width="8" height="11" rx="4" fill="#dbe7ef"/>';
    return s;
  }
  function brdOpen(){
    if (!BRD.win) { var w = null; try { w = window.open(location.origin + location.pathname + '#board', 'cipboard'); } catch (e) {} if (w) return; }
    brdCss(); var old = document.getElementById('brdPage'); if (old) old.remove();
    var page = h('div', { id: 'brdPage', role: 'dialog', 'aria-label': 'חדר הנהלה לפיתוחים' }), wrap = h('div', { class: 'wrap' }); page.append(wrap);
    var say = h('div', { class: 'brdSay', text: '' }), list = h('div', {}), seats = {}, stage = h('div', { class: 'brdStage' });
    function closeP(){ if (BRD.win) { try { window.close(); } catch (e) {} } page.remove(); }
    wrap.append(h('div', { class: 'bar' }, h('span', { text: 'C.I.P · חדר ישיבות' }), h('button', { type: 'button', text: 'סגור', on: { click: closeP } })));
    var goD = h('button', { class: 'w', type: 'button', text: 'פתח דיון' }), goV = h('button', { class: 'g', type: 'button', text: 'פתח הצבעה' });
    var panel = h('div', { class: 'brdPanel' }); wrap.append(panel);
    panel.append(h('div', { class: 'brdH' }, h('div', { class: 'tt' }, h('span', { text: 'מסך ההנהלה' }), h('img', { src: 'logo-192.png', alt: '', on: { error: function(e){ e.target.style.display = 'none'; } } })), h('div', { class: 'l1', text: 'דיווח מה הוצע לשיפור המערכת ומה אושר לבנייה' }), h('div', { class: 'l2', id: 'brdSub', text: 'חוות דעת מוכנות · ממתין לפתיחת דיון' }), h('div', { class: 'bt' }, goD, goV)), say);
    stage.append(h('div', { class: 'brdTab' }, h('img', { src: 'logo-512.png', alt: '', on: { error: function(e){ e.target.style.display = 'none'; } } })));
    var av = h('div', { class: 'av', text: '👤' }), pick = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    function setAv(){ var r = brdRec(); if (r.ceoImg) { av.textContent = ''; av.style.backgroundImage = 'url(' + r.ceoImg + ')'; } }
    var chg = h('u', { text: 'החלף תמונה', on: { click: function(){ pick.click(); } } });
    pick.addEventListener('change', function(){ var f = pick.files && pick.files[0]; if (!f) return; var im = new Image(), u = URL.createObjectURL(f);
      im.onload = function(){ var c = document.createElement('canvas'), z = Math.min(1, 160 / Math.max(im.width, im.height)); c.width = Math.round(im.width * z); c.height = Math.round(im.height * z); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); brdPut({ ceoImg: c.toDataURL('image/jpeg', 0.8) }); setAv(); };
      im.onerror = function(){ URL.revokeObjectURL(u); }; im.src = u; });
    stage.append(h('div', { class: 'brdCeo' }, av, h('div', { class: 'pl' }, 'המנכ"ל · אתה', chg), pick)); setAv();
    BRD.roles.forEach(function(r){
      var st = h('span', { class: 'st', text: 'לא זומן' }), pl = h('div', { class: 'pl' }, h('b', { text: r.n }), st);
      var sc = h('div', { class: 'brdS ' + r.s, style: 'top:' + r.t + '%', title: r.f, on: { click: function(){ BRD.role = BRD.role === r.k ? '' : r.k; draw(); } } }, pl);
      var rb = h('div', { class: 'brdR ' + r.s, style: 'top:' + (r.s === 'b' ? r.t + 6.5 : r.t - 2) + '%;--rc:' + r.c }, h('div', { class: 'ch' }), brdBot(r.c), h('div', { class: 'bd', text: r.b }));
      seats[r.k] = { s: sc, r: rb, st: st }; stage.append(rb, sc);
    });
    panel.append(stage, h('div', { class: 'brdFoot' }, h('span', { text: 'ההצבעה לפי חוות הדעת של הסוכנים בלבד' }), h('span', { text: 'הרעיונות נשמרים בחשבון שלך ומסונכרנים' }), h('span', { text: 'אישור כאן רק מסמן, הבנייה מתבצעת בצ\'אט' })));
    var xp = h('div', { class: 'brdX' }); wrap.append(xp);
    var tabs = h('div', { class: 'brdTabs' }); wrap.append(tabs, list, h('div', { class: 'brdNote', text: 'אישור כאן רק מסמן רעיון. הבנייה בפועל מתבצעת כשאתה מבקש ממני בצ\'אט, ורק אחרי אישור שלך להעלאה. לחיצה על סוכן מסננת את הרעיונות שלו.' }));
    document.body.append(page); BRD.els = { page: page }; if (BRD.win) { try { document.title = 'C.I.P · חדר ישיבות הנהלה'; } catch (e) {} }
    function sit(k, on, txt){ var s = seats[k]; if (!s) return; s.s.classList.toggle('on', !!on); s.r.classList.toggle('on', !!on); if (txt != null) s.st.textContent = txt; }
    function idle(){ var all = brdIdeas(); BRD.roles.forEach(function(r){ sit(r.k, false); var n = all.filter(function(x){ return x.role === r.k && x.status === 'new'; }).length; seats[r.k].st.textContent = r.k === 'dev' ? ((BRD.st && BRD.st.state === 'working') ? 'בונה עכשיו' : (BRD.st && BRD.st.state === 'waiting') ? 'ממתין לאישורך' : 'פנוי לבנייה') : (n ? (n === 1 ? 'רעיון אחד' : n + ' רעיונות') : 'לא זומן'); if (r.k === 'dev') { var wk = BRD.st && BRD.st.state === 'working'; seats.dev.s.classList.toggle('on', !!wk); seats.dev.r.classList.toggle('on', !!wk); } seats[r.k].s.classList.toggle('sel', BRD.role === r.k); }); }
    function tabsDraw(){ tabs.textContent = ''; [['new', 'חדשים'], ['approved', 'אושרו'], ['rejected', 'נדחו'], ['all', 'הכל']].forEach(function(t){ tabs.append(h('button', { type: 'button', class: BRD.filter === t[0] ? 'on' : '', text: t[1], on: { click: function(){ BRD.filter = t[0]; draw(); } } })); });
      tabs.append(h('button', { type: 'button', text: 'העתק רשימת אושרו', on: { click: function(){ var ap = brdIdeas().filter(function(x){ return x.status === 'approved'; }), tx = ap.length ? 'רעיונות שאושרו לבנייה:\n' + ap.map(function(x, i){ return (i + 1) + '. ' + x.title + ' — ' + x.why + ' [' + brdRole(x.role).n + ', ערך ' + x.value + ', מאמץ ' + x.effort + ']'; }).join('\n') : 'אין רעיונות מאושרים.';
        var done = function(){ say.textContent = ap.length ? 'הרשימה הועתקה (' + ap.length + '). הדבק אותה בצ\'אט איתי.' : 'אין עדיין רעיונות מאושרים.'; };
        var fb = function(){ var ta = h('textarea', { readonly: 'readonly', style: 'width:100%;height:120px;margin:6px 0;background:#082433;color:#e8f1f7;border:1px solid #2c5c7e;border-radius:10px;padding:8px', text: tx }); say.textContent = 'סמן והעתק את הטקסט:'; say.after(ta); ta.focus(); ta.select(); };
        try { navigator.clipboard.writeText(tx).then(done, fb); } catch (e) { fb(); } } } })); }
    function mark(id, st){ var all = brdIdeas(), ti = ''; all.forEach(function(x){ if (x.id === id) { x.status = st; ti = x.title; } }); brdPut({ ideas: all }); draw(); if (st === 'approved') toast('סומן לבנייה. כתוב לי בצ\'אט: תבנה את "' + ti + '"'); }
    function draw(){
      tabsDraw(); idle(); list.textContent = ''; var all = brdIdeas();
      var shown = all.filter(function(x){ return (BRD.role ? x.role === BRD.role : true) && (BRD.filter === 'all' ? true : x.status === BRD.filter); });
      if (!shown.length) list.append(h('div', { class: 'brdSay', text: 'אין רעיונות בקטגוריה הזו.' }));
      shown.slice().reverse().forEach(function(x){
        var r = brdRole(x.role), vs = x.votes ? Object.keys(x.votes) : [], fo = vs.filter(function(k){ return x.votes[k] === 'for'; }).length;
        var card = h('div', { class: 'brdI' + (x.status === 'approved' ? ' ap' : x.status === 'rejected' ? ' rj' : ''), style: '--rc:' + r.c }, h('div', { class: 't', text: x.title }), h('div', { class: 'w', text: x.why }),
          h('div', { class: 'm' }, h('i', { text: r.n }), h('i', { text: 'ערך: ' + (x.value || '—') }), h('i', { text: 'מאמץ: ' + (x.effort || '—') }), vs.length ? h('i', { class: 'v', text: 'הצבעה: ' + fo + ' בעד, ' + (vs.length - fo) + ' נגד' }) : null, x.status === 'approved' ? h('i', { text: 'אושר לבנייה' }) : null, (brdStFor(x.title) ? h('i', { class: 'ex ' + brdStFor(x.title).status, text: 'ביצוע: ' + (BRD_STT[brdStFor(x.title).status] || brdStFor(x.title).status) }) : null), x.status === 'rejected' ? h('i', { text: 'נדחה' }) : null));
        if (x.vnote) card.append(h('div', { class: 'vn', text: x.vnote }));
        card.append(x.status === 'new' ? h('div', { class: 'b' }, h('button', { class: 'ok', type: 'button', text: 'אשר לבנייה', on: { click: function(){ mark(x.id, 'approved'); } } }), h('button', { class: 'no', type: 'button', text: 'דחה', on: { click: function(){ mark(x.id, 'rejected'); } } })) : h('div', { class: 'b' }, h('button', { type: 'button', text: 'החזר לרשימה', on: { click: function(){ mark(x.id, 'new'); } } })));
        list.append(card);
      });
    }
    function xdraw(){
      xp.textContent = ''; var st = BRD.st;
      if (!st) { xp.append(h('div', { class: 'h' }, h('span', { text: 'Claude · סטטוס ביצוע' })), h('div', { class: 'c', text: 'הסטטוס לא זמין כרגע.' })); return; }
      var when = st.updatedAt ? new Date(st.updatedAt).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      xp.append(h('div', { class: 'h' }, h('span', { text: 'Claude · סטטוס ביצוע' }), h('small', { text: when ? 'עודכן ' + when : '' })), h('div', { class: 'c', text: (st.state === 'working' ? 'עכשיו בבנייה: ' : st.state === 'waiting' ? 'ממתין לך: ' : 'פנוי. ') + (st.current || '') }));
      (Array.isArray(st.items) ? st.items : []).slice(-8).reverse().forEach(function(it){ if (!it || !it.title) return; xp.append(h('div', { class: 'it' }, h('span', { text: it.title + (it.note ? ' · ' + it.note : '') }), h('i', { class: it.status, text: BRD_STT[it.status] || it.status }))); });
    }
    function xload(){ try { fetch('SYNC/claude-status.json?t=' + Date.now(), { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ if (j && typeof j === 'object') { BRD.st = j; xdraw(); idle(); draw(); } }, function(){}); } catch (e) {} }
    function lock(on, t){ BRD.busy = on; goD.disabled = on; goV.disabled = on; if (!on) { goD.textContent = 'פתח דיון'; goV.textContent = 'פתח הצבעה'; } else if (t) t.textContent = 'מתקיים…'; }
    function fail(e){ BRD.roles.forEach(function(r){ sit(r.k, false); }); draw(); say.textContent = 'הפעולה לא הושלמה: ' + String((e && e.message) || 'שגיאה'); }
    function ask(pr){ return window.claude.use('sample').then(function(sm){ return sm.json(pr, { modelTier: 'default', cache: false }); }); }
    var CTX = 'אתה צוות הנהלה לפיתוח מערכת ניהול לעסק קטן של מתקין מצלמות אבטחה, אזעקות ואינטרקום בישראל. המערכת: אפליקציית ווב בעברית (טאבלט, טלפון, מחשב) עם לקוחות ופרטי מערכות, משימות וביקורים, הצעות מחיר, גבייה וחובות, פרויקטים, פורטל לקוח מאובטח, גיבויים מוצפנים, אימות דו־שלבי, חיבור ל-EasyCount, עוזר AI, סנכרון בין מכשירים, יומן אבטחה, תזכורות מעשרות, מעקב הבטחות תשלום, זיהוי תקלות חוזרות, שיתוף משימות ללא מועד. אל תציע דברים שכבר קיימים, ואל תציע הפקת מסמכי מס אוטומטית. ';
    var ROLES = BRD.roles.map(function(r){ return r.k + ' (' + r.n + ': ' + r.f + ')'; }).join('; ');
    goD.addEventListener('click', function(){
      if (BRD.busy) return; lock(true, goD);
      var have = brdIdeas().map(function(x){ return x.title + ' [' + (x.status === 'rejected' ? 'נדחה' : x.status === 'approved' ? 'אושר' : 'קיים') + ']'; }).slice(-60).join('\n');
      var pr = CTX + 'רעיונות שכבר קיימים (אל תחזור עליהם, ואל תציע שוב מה שנדחה):\n' + have + '\n\nכל אחד מ-8 התפקידים מציע רעיון חדש וקונקרטי אחד בתחומו, שניתן לבנות בתוך האפליקציה ללא הנחות על מערכות שאין לבעל העסק. תפקידים: ' + ROLES +
        '. החזר רק מערך JSON של 8 אובייקטים: {"role":"מפתח התפקיד","title":"כותרת קצרה","why":"משפט אחד על התועלת","value":"גבוה|בינוני|נמוך","effort":"נמוך|בינוני|גבוה"}';
      BRD.roles.forEach(function(r, i){ setTimeout(function(){ if (BRD.busy) sit(r.k, true, 'חושב…'); }, i * 300); }); say.textContent = 'הסוכנים מתכנסים ומתייעצים…';
      ask(pr).then(function(arr){
        var cur = brdIdeas(), add = 0, keys = BRD.roles.map(function(r){ return r.k; });
        var dup = 0;
        (Array.isArray(arr) ? arr : []).forEach(function(x, i){ if (!x || typeof x.title !== 'string' || keys.indexOf(x.role) < 0) return;
          if (brdDup(x, cur)) { dup++; return; }
          cur.push({ id: 'i' + Date.now().toString(36) + i, role: x.role, title: String(x.title).slice(0, 120), why: String(x.why || '').slice(0, 300), value: /^(גבוה|בינוני|נמוך)$/.test(x.value) ? x.value : 'בינוני', effort: /^(גבוה|בינוני|נמוך)$/.test(x.effort) ? x.effort : 'בינוני', status: 'new' }); add++; var k = x.role; setTimeout(function(){ sit(k, true, 'מציע'); }, i * 220); });
        brdPut({ ideas: cur }); BRD.filter = 'new'; BRD.role = '';
        setTimeout(function(){ draw(); }, 1700); say.textContent = add ? 'הדיון הסתיים: ' + add + ' רעיונות חדשים' + (dup ? ' (' + dup + ' כפילויות סוננו)' : '') + '. אפשר לפתוח הצבעה או לאשר ישירות.' : (dup ? 'כל ההצעות היו כפילויות של רעיונות קיימים (' + dup + '). נסה שוב.' : 'לא התקבלו רעיונות תקינים, נסה שוב.');
      }, fail).then(function(){ lock(false); });
    });
    goV.addEventListener('click', function(){
      var pend = brdIdeas().filter(function(x){ return x.status === 'new'; }).slice(-8);
      if (BRD.busy) return; if (!pend.length) { say.textContent = 'אין רעיונות חדשים להצבעה. פתח דיון קודם.'; return; }
      lock(true, goV);
      var pr = CTX + 'כל אחד מ-8 התפקידים מצביע על כל רעיון, מנקודת המבט של תחומו: for או against. תפקידים: ' + ROLES + '.\nרעיונות:\n' + pend.map(function(x){ return x.id + ': ' + x.title + ' — ' + x.why + ' (ערך ' + x.value + ', מאמץ ' + x.effort + ')'; }).join('\n') +
        '\n\nהחזר רק מערך JSON, אובייקט לכל רעיון: {"id":"מזהה","votes":{"sec":"for","innov":"against", ... כל 8 התפקידים},"note":"משפט סיכום אחד על ההצבעה"}';
      BRD.roles.forEach(function(r, i){ setTimeout(function(){ if (BRD.busy) sit(r.k, true, 'מצביע…'); }, i * 250); }); say.textContent = 'ההצבעה נפתחה…';
      ask(pr).then(function(arr){
        var cur = brdIdeas(), n = 0, keys = BRD.roles.map(function(r){ return r.k; });
        (Array.isArray(arr) ? arr : []).forEach(function(v){ if (!v || !v.votes) return; cur.forEach(function(x){ if (x.id !== v.id) return; var vt = {}; keys.forEach(function(k){ if (v.votes[k] === 'for' || v.votes[k] === 'against') vt[k] = v.votes[k]; }); if (Object.keys(vt).length) { x.votes = vt; x.vnote = String(v.note || '').slice(0, 240); n++; } }); });
        brdPut({ ideas: cur }); setTimeout(function(){ draw(); }, 1200); say.textContent = n ? 'ההצבעה הסתיימה על ' + n + ' רעיונות. ההחלטה שלך.' : 'לא התקבלו הצבעות תקינות, נסה שוב.';
      }, fail).then(function(){ lock(false); });
    });
    draw(); xdraw(); xload(); var xt = setInterval(function(){ if (!document.getElementById('brdPage')) return clearInterval(xt); xload(); }, 60000);
  }
  (function(){
    function hook(){ var b = document.getElementById('bBoard'); if (b) b.addEventListener('click', brdOpen); }
    hook();
    if (!BRD.win) return;
    var tries = 0, t = setInterval(function(){ var lk = document.getElementById('lock'); if (++tries > 900) return clearInterval(t); if (typeof ready !== 'undefined' && ready.settings && repo && lk && lk.hidden) { clearInterval(t); brdOpen(); } }, 400);
  })();
