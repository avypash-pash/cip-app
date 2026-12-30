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
    thoughts: {
      sec: ['האם הגיבוי האחרון נבדק?', 'מי נכנס מהמכשיר החדש?', 'כדאי לסובב מפתחות ישנים'],
      innov: ['אפשר לתת ל-AI לנסח הודעות ללקוח', 'מה אפשר לעשות מהתמונות מהשטח?', 'רעיון: סיכום ביקור בהקלטה'],
      qa: ['איזה מסך עוד לא נבדק בטאבלט?', 'מה קורה בלי קליטה?', 'צריך בדיקה לפני כל העלאה'],
      cx: ['הלקוח שואל מתי מגיעים', 'כדאי לשלוח תזכורת ביקור', 'איך הלקוח רואה את הסטטוס?'],
      field: ['כבל רשת, מקליט ובורג: האם הכל בתיק?', 'הביקור הבא רחוק, אפשר לחבר?', 'לצלם לפני ואחרי'],
      support: ['איזו סיסמה לא תועדה?', 'תקלה חוזרת אצל אותו לקוח', 'כתובת IP חדשה לעדכן'],
      fin: ['יש הצעות שלא נענו', 'מי חייב מעל 30 יום?', 'מה הרווח בפועל מהעבודה הזו?'],
      dev: ['מה הכי משתלם לבנות עכשיו?', 'מחכה לאישור שלך', 'אפשר לפשט את המסך הזה']
    },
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
      '.brdS.on .st{background:#fbbf24;color:#241a00}.brdS.on .pl{outline:.6cqw solid #fbbf24}.brdR.on svg{animation:brdb .55s infinite alternate}.brdR.on .ch{border-color:#fbbf24;box-shadow:0 0 3cqw rgba(251,191,36,.7)}@keyframes brdb{to{transform:translateY(-1.2cqw)}}.brdUp{display:none}.brdR.hand .brdUp{display:block}.brdR.hand .bd{background:#15803d;border-color:#4ade80;box-shadow:0 0 2cqw #4ade80}.brdR.down .bd{background:#7f1d1d;border-color:#f87171;box-shadow:0 0 2cqw #f87171}.brdR .ch{inset:3cqw -1.6cqw 0 -1.6cqw!important;border-radius:5cqw 5cqw 3cqw 3cqw!important;background:linear-gradient(rgba(120,160,190,.55),rgba(40,80,105,.55))!important;border:.5cqw solid rgba(180,210,230,.7)!important}.brdS .vt{display:none;margin-top:.5cqw;padding:.3cqw 1.2cqw;border-radius:.8cqw;font-size:2cqw;font-weight:700;background:#14532d;color:#bbf7d0}.brdS .vt.on{display:inline-block}.brdS .vt.no{background:#7f1d1d;color:#fecaca}.brdTal{display:none;gap:10px;justify-content:center;margin:8px 0}.brdTal.on{display:flex}.brdTal div{min-width:92px;padding:6px 12px;border-radius:10px;font-size:.78rem;text-align:center}.brdTal b{display:block;font-size:1.5rem}.brdTal .y{background:#14532d;border:1px solid #4ade80}.brdTal .n{background:#5b1d1d;border:1px solid #f87171}.brdH .e{background:#991b1b;color:#fff;border:2px solid #f87171;display:none}.brdH .e.on{display:inline-block}.brdEy{transform-box:fill-box;transform-origin:center;animation:brdbl 5s infinite}@keyframes brdbl{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}.brdR svg{filter:drop-shadow(0 1cqw 1.2cqw rgba(0,0,0,.45))}.brdS.sel .pl{outline:.6cqw solid #4ade80}' +
      '.brdSay{text-align:center;color:#c3d4df;font-size:.95rem;min-height:1.4em;margin:2px 0 8px}.brdTabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.brdTabs button{font:inherit;background:#0f3a52;color:#e8f1f7;border:1px solid #2c5c7e;border-radius:99px;padding:5px 14px;cursor:pointer}.brdTabs button.on{background:#e8f1f7;color:#0b2233}' +
      '.brdI{background:#0c2f44;border-radius:12px;padding:10px 12px;margin:8px 0;border-inline-start:5px solid var(--rc,#3b82f6)}.brdI.ap{outline:2px solid #34d399}.brdI.rj{opacity:.5}.brdI .t{font-weight:700}.brdI .w{color:#c3d4df;font-size:.92rem;margin:2px 0}' +
      '.brdI .m{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:.78rem;color:#9db4c4}.brdI .m i{font-style:normal;background:#082433;border-radius:99px;padding:1px 8px}.brdI .m i.v{background:#14532d;color:#bbf7d0}.brdI .vn{color:#a9bfcd;font-size:.82rem;margin-top:4px}' +
      '.brdI .b{display:flex;gap:6px;margin-top:6px}.brdI .b button{font:inherit;font-size:.82rem;border:0;border-radius:10px;padding:5px 12px;cursor:pointer;background:#1c4a6b;color:#fff}.brdI .b .ok{background:#059669}.brdI .b .no{background:#6b2c2c}.brdNote{color:#7f98a8;font-size:.8rem;text-align:center;margin-top:14px}' +
      '.brdK{position:absolute;left:50%;bottom:calc(100% - 1cqw);transform:translateX(-50%);z-index:8;min-width:9cqw;max-width:17cqw;padding:.8cqw 1.3cqw;border-radius:2.4cqw;background:#f8fafc;color:#0b2233;font-size:1.9cqw;max-height:11cqw;line-height:1.25;font-weight:600;text-align:center;box-shadow:0 .8cqw 2cqw rgba(0,0,0,.4);pointer-events:none;transition:opacity .45s;opacity:0}.brdK.show{opacity:1;animation:brdp 3.2s ease-in-out infinite}.brdK::after{content:"";position:absolute;left:50%;top:100%;width:2cqw;height:2cqw;margin:-.6cqw 0 0 -1cqw;background:#f8fafc;border-radius:50%;box-shadow:0 .5cqw 1cqw rgba(0,0,0,.25)}.brdK .dt{display:inline-block;width:1.3cqw;height:1.3cqw;margin:0 .35cqw;border-radius:50%;background:#0b2233;animation:brdd 1s infinite}.brdK .dt:nth-child(2){animation-delay:.2s}.brdK .dt:nth-child(3){animation-delay:.4s}.brdK.act{background:#fde68a}.brdR.b .brdK{left:100%;bottom:45%;transform:none;margin-left:1cqw;max-width:20cqw}.brdR.b .brdK::after{left:-.4cqw;top:60%;margin:0}@keyframes brdq{50%{transform:translateY(-.8cqw)}}.brdR.b .brdK.show{animation:brdq 3.2s ease-in-out infinite}@keyframes brdp{50%{transform:translateX(-50%) translateY(-.8cqw)}}@keyframes brdd{0%,80%,100%{opacity:.25}40%{opacity:1}}'+
      '.brdX{background:#0c2f44;border:2px solid #22c55e;border-radius:14px;padding:10px 12px;margin:10px 0}.brdX .h{display:flex;justify-content:space-between;gap:8px;align-items:center;font-weight:800}.brdX .h small{color:#9db4c4;font-weight:400}.brdX .c{color:#c3d4df;margin:4px 0 6px}.brdX .it{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid #1f4a63;font-size:.9rem}.brdX .it i{font-style:normal;border-radius:99px;padding:1px 10px;background:#082433;white-space:nowrap}.brdX .it i.live{background:#14532d;color:#bbf7d0}.brdX .it i.building,.brdX .it i.testing{background:#78350f;color:#fde68a}.brdX .it i.waiting{background:#1e3a8a;color:#bfdbfe}.brdI .m i.ex{background:#78350f;color:#fde68a}.brdI .m i.ex.live{background:#14532d;color:#bbf7d0}'+
'#brdPage .brdStage{aspect-ratio:100/114}#brdPage .brdTab{left:26cqw;right:26cqw;top:12.9cqw;bottom:14cqw;border-radius:6cqw;border-width:1.1cqw;background:repeating-linear-gradient(92deg,#e3c196 0 2.2cqw,#d8b489 2.2cqw 4.4cqw)}#brdPage .brdTab img{width:25cqw}' +
      '#brdPage .brdCeo{top:1cqw;width:14cqw}#brdPage .brdCeo::before{content:"";position:absolute;left:50%;top:5.2cqw;width:11cqw;height:6cqw;margin-left:-5.5cqw;border-radius:3cqw 3cqw 1cqw 1cqw;background:linear-gradient(#35607a,#1d4157);border:.3cqw solid #5b8aa6;z-index:-1}#brdPage .brdCeo .av{width:8.4cqw;height:8.4cqw;border-width:.5cqw;font-size:4.4cqw}#brdPage .brdCeo .pl{margin-top:3.6cqw;font-size:1.9cqw;padding:.5cqw .6cqw;border-radius:.8cqw}#brdPage .brdCeo .pl u{font-size:1.5cqw}' +
      '#brdPage .brdS{width:13.3cqw}#brdPage .brdS.l{left:26.9cqw}#brdPage .brdS.r{right:26.7cqw}#brdPage .brdS.b{width:13.3cqw;transform:translateX(-50%)}#brdPage .brdS .pl{padding:.6cqw .5cqw .7cqw;border-radius:.7cqw;border:.2cqw solid #c9a877;background:linear-gradient(#f6ead6,#ecd9b9)}#brdPage .brdS .pl b{font-size:1.9cqw;line-height:1.15}#brdPage .brdS .st{font-size:1.45cqw;padding:.25cqw 1cqw;margin-top:.4cqw}#brdPage .brdS .vt{font-size:1.4cqw;padding:.25cqw .8cqw;margin-top:.35cqw}' +
      '#brdPage .brdR{width:10.9cqw}#brdPage .brdR.l{left:15.8cqw}#brdPage .brdR.r{right:15.8cqw;left:auto}#brdPage .brdR.b{width:9cqw;left:50%;transform:translateX(-50%)}#brdPage .brdR .ch{inset:1.6cqw -1.5cqw 0 -1.5cqw!important;border-radius:3cqw 3cqw 1.6cqw 1.6cqw!important}' +
      '#brdPage .brdR .bd{width:4.2cqw;height:4.2cqw;font-size:2.3cqw;top:-1cqw;border-width:.3cqw}#brdPage .brdR.l .bd{right:-1.6cqw}#brdPage .brdR.r .bd{left:-1.6cqw}#brdPage .brdR.b .bd{right:-2.4cqw;top:1cqw}' +
      '#brdPage .brdK{max-width:13cqw;min-width:6cqw;font-size:1.45cqw;padding:.5cqw .9cqw;border-radius:1.6cqw;max-height:7cqw;bottom:calc(100% - .4cqw)}#brdPage .brdK::after{width:1.2cqw;height:1.2cqw;margin:-.4cqw 0 0 -.6cqw}#brdPage .brdR.b .brdK{max-width:15cqw;margin-left:.6cqw}' +
      '#brdPage .brdR.l .brdK,#brdPage .brdR.r .brdK{bottom:auto;top:.5cqw;transform:none;max-width:12.4cqw;font-size:1.55cqw;max-height:10cqw;animation-name:brdq}#brdPage .brdR.l .brdK{left:auto;right:calc(100% + 1.8cqw)}#brdPage .brdR.r .brdK{left:calc(100% + 1.8cqw)}#brdPage .brdR.l .brdK::after{left:100%;top:35%;margin:0 0 0 -.4cqw}#brdPage .brdR.r .brdK::after{left:-.8cqw;top:35%;margin:0}#brdPage .brdR.l .brdK.show,#brdPage .brdR.r .brdK.show{animation:brdq 3.2s ease-in-out infinite}' +
      '#brdPage .brdR.b .brdK{bottom:auto;top:1cqw;left:calc(100% + 2.2cqw);max-width:24cqw;max-height:13cqw;margin:0}#brdPage .brdR.b .brdK::after{left:-.8cqw;top:40%}'+
      '#brdPage .brdR.l .ch,#brdPage .brdR.r .ch,#brdPage .brdR.b .ch{display:none}#brdPage .brdR.b{width:13cqw}#brdPage .brdR.b .bd{right:-2.2cqw;top:1.4cqw}.brdR.hand .brdFw{display:none}#brdPage .brdTal{margin:6px 0}'+
      '@media (prefers-reduced-motion:reduce){.brdR.on svg,.brdK.show,.brdK .dt,.brdEy{animation:none}}';
    document.head.appendChild(s);
  }
  var BRD_SENT0 = ['תזכורת אוטומטית ללקוח יום לפני ביקור', 'סיכום סוף יום לטכנאי', 'מעקב הצעות מחיר שלא נענו', 'בדיקת שחזור גיבוי חודשית אוטומטית', 'עבודה במצב לא מקוון עם תור סנכרון', 'צ\'קליסט ציוד לפני יציאה לפי סוג משימה', 'דירוג סיכון גבייה לכל לקוח', 'ניהול מכשירים מחוברים וניתוק מרחוק', 'הכתבה קולית שהופכת לדוח ביקור מובנה', 'פתיחת קריאת שירות מונחית בפורטל', 'שרטוט אתר עם סימון מיקום רכיבים', 'רווחיות לפי פרויקט: תכנון מול ביצוע', 'חיפוש גלובלי מהיר עם אינדקס מקומי'];
  function brdDone(x){ var st = brdStFor(x.title); return !!x.done || !!(st && st.status === 'live'); }
  function brdPend(){ return brdIdeas().filter(function(x){ return x.status === 'approved' && !x.sent && !brdDone(x); }); }
  function brdMigrate(){ var all = brdIdeas(), ch = false; all.forEach(function(x){ if (x.status === 'approved' && !x.sent && BRD_SENT0.indexOf(String(x.title || '').trim()) >= 0) { x.sent = Date.now(); ch = true; } }); if (ch) brdPut({ ideas: all }); }
  var BRD_LAY = { sec: [20.1, 21.6], innov: [49, 50.8], qa: [77.7, 79.4], cx: [20.1, 21.6], field: [39.4, 40.9], support: [58.6, 60], fin: [77.7, 80.2], dev: [96.8, 83] };
  var brdN = 0;
  function brdBot(c, side){
    if (side === 'b') return brdBotB(c);
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = 'rp' + (++brdN);
    s.setAttribute('viewBox', '0 0 100 110'); s.setAttribute('aria-hidden', 'true');
    var g = function(id, a, b2){ return '<linearGradient id="' + u + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b2 + '"/></linearGradient>'; };
    var body = '<g' + (side === 'r' ? ' transform="translate(100 0) scale(-1 1)"' : '') + '>' +
      '<rect x="3" y="28" width="46" height="76" rx="15" fill="url(#' + u + 'c)" stroke="rgba(205,238,248,.75)" stroke-width="1.6"/>' +
      '<rect x="3" y="86" width="84" height="20" rx="10" fill="url(#' + u + 'c)" stroke="rgba(205,238,248,.75)" stroke-width="1.6"/>' +
      '<rect x="14" y="52" width="36" height="42" rx="13" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.5"/>' +
      '<circle cx="35" cy="68" r="4.6" fill="#0b2233"/><circle cx="35" cy="68" r="3.2" fill="' + c + '"/>' +
      '<rect x="26" y="45" width="13" height="10" rx="3.5" fill="#8aa0b0"/>' +
      '<rect x="38" y="76" width="44" height="14" rx="7" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.2" opacity=".85"/>' +
      '<line x1="40" y1="9" x2="40" y2="3" stroke="#9db5c7" stroke-width="2" stroke-linecap="round"/><circle cx="40" cy="3.5" r="2.8" fill="' + c + '"/>' +
      '<rect x="12" y="8" width="56" height="42" rx="15" fill="url(#' + u + 'h)" stroke="#6f8ba0" stroke-width="1.5"/>' +
      '<path d="M20 13c6-3 14-4 22-3" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".85"/>' +
      '<rect x="29" y="20" width="34" height="17" rx="8.5" fill="#081a28" stroke="' + c + '" stroke-width="1.3"/>' +
      '<g class="brdEy"><ellipse cx="40" cy="28.5" rx="4" ry="4.6" fill="url(#' + u + 'e)"/><ellipse cx="53" cy="28.5" rx="4" ry="4.6" fill="url(#' + u + 'e)"/><circle cx="38.8" cy="26.6" r="1.3" fill="#fff"/><circle cx="51.8" cy="26.6" r="1.3" fill="#fff"/></g>' +
      '<rect x="36" y="42" width="18" height="2.6" rx="1.3" fill="#7d97a9"/>' +
      '<circle cx="17" cy="31" r="8" fill="url(#' + u + 'b)" stroke="' + c + '" stroke-width="2.2"/><circle cx="17" cy="31" r="3" fill="' + c + '"/>' +
      '<g class="brdFw"><rect x="36" y="66" width="50" height="16" rx="8" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.4"/><circle cx="86" cy="74" r="9.5" fill="url(#' + u + 'h)" stroke="#6f8ba0" stroke-width="1.4"/></g>' +
      '<g class="brdUp"><rect x="68" y="22" width="12" height="52" rx="6" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.4"/><circle cx="74" cy="17" r="9" fill="url(#' + u + 'h)" stroke="#6f8ba0" stroke-width="1.4"/><circle cx="74" cy="17" r="3" fill="' + c + '"/></g></g>';
    s.innerHTML = '<defs>' + g('h', '#ffffff', '#aebfcc') + g('b', '#e8f0f6', '#8aa5b9') + g('c', 'rgba(150,205,220,.8)', 'rgba(35,80,98,.9)') + '<radialGradient id="' + u + 'e" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#e0f7ff"/><stop offset=".5" stop-color="#38bdf8"/><stop offset="1" stop-color="#0369a1"/></radialGradient></defs><ellipse cx="50" cy="108" rx="38" ry="2.4" fill="#000" opacity=".25"/>' + body;
    return s;
  }
  function brdBotB(c){
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = 'rq' + (++brdN);
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<defs><linearGradient id="' + u + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#a9bccb"/></linearGradient>' +
      '<linearGradient id="' + u + 'c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(160,210,225,.85)"/><stop offset="1" stop-color="rgba(35,80,98,.92)"/></linearGradient>' +
      '<linearGradient id="' + u + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(25,60,78,.9)"/><stop offset="1" stop-color="rgba(12,38,52,.95)"/></linearGradient></defs>' +
      '<ellipse cx="50" cy="97" rx="42" ry="2.6" fill="#000" opacity=".25"/>' +
      '<line x1="50" y1="6" x2="50" y2="0.5" stroke="#9db5c7" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="1.8" r="2.6" fill="' + c + '"/>' +
      '<rect x="22" y="22" width="9" height="20" rx="4.5" fill="#6e8798" stroke="' + c + '" stroke-width="1.8"/><rect x="69" y="22" width="9" height="20" rx="4.5" fill="#6e8798" stroke="' + c + '" stroke-width="1.8"/>' +
      '<rect x="28" y="6" width="44" height="40" rx="14" fill="url(#' + u + 'h)" stroke="#6f8ba0" stroke-width="1.5"/>' +
      '<path d="M36 11c5-2 12-3 20-2" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".85"/>' +
      '<rect x="38" y="20" width="24" height="3" rx="1.5" fill="#8aa0b0"/><rect x="38" y="27" width="24" height="3" rx="1.5" fill="#8aa0b0"/>' +
      '<rect x="43" y="45" width="14" height="9" rx="3" fill="#8aa0b0"/>' +
      '<rect x="22" y="52" width="56" height="22" rx="10" fill="url(#' + u + 'h)" stroke="#6f8ba0" stroke-width="1.4"/>' +
      '<rect x="12" y="38" width="76" height="58" rx="16" fill="url(#' + u + 'c)" stroke="rgba(205,238,248,.8)" stroke-width="1.6"/>' +
      '<rect x="22" y="50" width="56" height="38" rx="11" fill="url(#' + u + 'p)" stroke="rgba(190,225,238,.55)" stroke-width="1.2"/>' +
      '<rect x="3" y="58" width="13" height="38" rx="6.5" fill="url(#' + u + 'c)" stroke="rgba(205,238,248,.8)" stroke-width="1.4"/><rect x="84" y="58" width="13" height="38" rx="6.5" fill="url(#' + u + 'c)" stroke="rgba(205,238,248,.8)" stroke-width="1.4"/>' +
      '<rect x="40" y="64" width="20" height="3" rx="1.5" fill="' + c + '" opacity=".8"/>';
    return s;
  }
  function brdBotF(c){
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = 'rb' + (++brdN);
    s.setAttribute('viewBox', '0 0 64 76'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<defs>' +
      '<linearGradient id="' + u + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#dce8f1"/><stop offset="1" stop-color="#9db5c7"/></linearGradient>' +
      '<linearGradient id="' + u + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf2f8"/><stop offset="1" stop-color="#8aa5b9"/></linearGradient>' +
      '<radialGradient id="' + u + 'e" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#e0f7ff"/><stop offset=".5" stop-color="#38bdf8"/><stop offset="1" stop-color="#0369a1"/></radialGradient>' +
      '<radialGradient id="' + u + 'c" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".2"/></radialGradient>' +
      '</defs>' +
      '<ellipse cx="32" cy="73" rx="19" ry="2.6" fill="#000" opacity=".28"/>' +
      '<line x1="32" y1="3" x2="32" y2="12" stroke="#9db5c7" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="4.5" r="3.6" fill="url(#' + u + 'c)"/>' +
      '<rect x="3" y="21" width="6" height="12" rx="3" fill="' + c + '" stroke="#0b2233" stroke-opacity=".35"/><rect x="55" y="21" width="6" height="12" rx="3" fill="' + c + '" stroke="#0b2233" stroke-opacity=".35"/>' +
      '<rect x="8" y="12" width="48" height="31" rx="14" fill="url(#' + u + 'h)" stroke="#6f8ba0" stroke-width="1.6"/>' +
      '<path d="M15 16.5c4-3 9-3.6 14-3.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".85"/>' +
      '<rect x="13" y="20" width="38" height="17" rx="8.5" fill="#081a28" stroke="' + c + '" stroke-width="1.4"/>' +
      '<g class="brdEy"><ellipse cx="23.5" cy="28.5" rx="4.6" ry="5" fill="url(#' + u + 'e)"/><ellipse cx="40.5" cy="28.5" rx="4.6" ry="5" fill="url(#' + u + 'e)"/><circle cx="22" cy="26.5" r="1.4" fill="#fff"/><circle cx="39" cy="26.5" r="1.4" fill="#fff"/></g>' +
      '<path d="M27.5 40.5q4.5 2.6 9 0" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
      '<rect x="27" y="43" width="10" height="4" rx="1.5" fill="#6f8ba0"/>' +
      '<rect x="15" y="46" width="34" height="23" rx="10" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.6"/>' +
      '<circle cx="32" cy="57" r="5.6" fill="#0b2233"/><circle cx="32" cy="57" r="4" fill="url(#' + u + 'c)"/>' +
      '<rect x="19" y="62.5" width="8" height="2.2" rx="1.1" fill="' + c + '" opacity=".7"/><rect x="37" y="62.5" width="8" height="2.2" rx="1.1" fill="' + c + '" opacity=".7"/>' +
      '<rect x="6" y="48" width="9.5" height="18" rx="4.7" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.4"/><rect x="48.5" y="48" width="9.5" height="18" rx="4.7" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.4"/>' +
      '<circle cx="10.7" cy="64" r="3" fill="' + c + '"/><circle cx="53.3" cy="64" r="3" fill="' + c + '"/>' +
      '<g class="brdUp"><rect x="50" y="22" width="9" height="30" rx="4.5" fill="url(#' + u + 'b)" stroke="#6f8ba0" stroke-width="1.4"/><circle cx="54.5" cy="19" r="6.5" fill="url(#' + u + 'h)" stroke="#6f8ba0" stroke-width="1.4"/><circle cx="54.5" cy="19" r="2.6" fill="' + c + '"/></g>';
    return s;
  }
  function brdOpen(inPlace){
    if (!BRD.win && inPlace !== true) {
      var w = null; try { w = window.open(location.origin + location.pathname + '#board', 'cipboard'); } catch (e) {}
      if (w) {
        try { w.focus(); } catch (e) {}
        var bc = null, got = false, n = 0; try { bc = new BroadcastChannel('cipboard'); bc.onmessage = function(e){ if (e.data === 'ready') got = true; }; } catch (e) {}
        if (!bc) return;
        var iv = setInterval(function(){ n++; if (got) { clearInterval(iv); try { bc.close(); } catch (e) {} return; } try { bc.postMessage('ping'); } catch (e) {} try { w.focus(); } catch (e) {} if (w.closed || n >= 6) { clearInterval(iv); try { bc.close(); } catch (e) {} brdOpen(true); } }, 700);
        return;
      }
    }
    brdCss(); var old = document.getElementById('brdPage'); if (old) old.remove();
    var page = h('div', { id: 'brdPage', role: 'dialog', 'aria-label': 'חדר הנהלה לפיתוחים' }), wrap = h('div', { class: 'wrap' }); page.append(wrap);
    var say = h('div', { class: 'brdSay', text: '' }), list = h('div', {}), seats = {}, stage = h('div', { class: 'brdStage' });
    function closeP(){ if (BRD.win) { try { window.close(); } catch (e) {} } page.remove(); }
    wrap.append(h('div', { class: 'bar' }, h('span', { text: 'C.I.P · חדר ישיבות' }), h('button', { type: 'button', text: 'סגור', on: { click: closeP } })));
    var goD = h('button', { class: 'w', type: 'button', text: 'פתח דיון' }), goV = h('button', { class: 'g', type: 'button', text: 'פתח הצבעה' });
    var goE = h('button', { class: 'e', type: 'button', text: 'סיים הצבעה' }), panel = h('div', { class: 'brdPanel' }); wrap.append(panel);
    panel.append(h('div', { class: 'brdH' }, h('div', { class: 'tt' }, h('span', { text: 'מסך ההנהלה' }), h('img', { src: 'logo-192.png', alt: '', on: { error: function(e){ e.target.style.display = 'none'; } } })), h('div', { class: 'l1', text: 'דיווח מה הוצע לשיפור המערכת ומה אושר לבנייה' }), h('div', { class: 'l2', id: 'brdSub', text: 'חוות דעת מוכנות · ממתין לפתיחת דיון' }), h('div', { class: 'brdTal', id: 'brdTal' }, h('div', { class: 'n' }, h('b', { id: 'brdNo', text: '0' }), 'נגד / מתנגד'), h('div', { class: 'y' }, h('b', { id: 'brdYes', text: '0' }), 'בעד')), h('div', { class: 'bt' }, goD, goV, goE)), say);
    stage.append(h('div', { class: 'brdTab' }, h('img', { src: 'logo-512.png', alt: '', on: { error: function(e){ e.target.style.display = 'none'; } } })));
    var av = h('div', { class: 'av', text: '👤' }), pick = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    function setAv(){ var r = brdRec(); if (r.ceoImg) { av.textContent = ''; av.style.backgroundImage = 'url(' + r.ceoImg + ')'; } }
    var chg = h('u', { text: 'החלף תמונה', on: { click: function(){ pick.click(); } } });
    pick.addEventListener('change', function(){ var f = pick.files && pick.files[0]; if (!f) return; var im = new Image(), u = URL.createObjectURL(f);
      im.onload = function(){ var c = document.createElement('canvas'), z = Math.min(1, 160 / Math.max(im.width, im.height)); c.width = Math.round(im.width * z); c.height = Math.round(im.height * z); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); brdPut({ ceoImg: c.toDataURL('image/jpeg', 0.8) }); setAv(); };
      im.onerror = function(){ URL.revokeObjectURL(u); }; im.src = u; });
    stage.append(h('div', { class: 'brdCeo' }, av, h('div', { class: 'pl' }, 'המנכ"ל · אתה', chg), pick)); setAv();
    BRD.roles.forEach(function(r){
      var st = h('span', { class: 'st', text: 'לא זומן' }), vt = h('span', { class: 'vt' }), pl = h('div', { class: 'pl' }, h('b', { text: r.n }), st, h('br'), vt);
      var sc = h('div', { class: 'brdS ' + r.s, style: 'top:' + BRD_LAY[r.k][1] + 'cqw', title: r.f, on: { click: function(){ BRD.role = BRD.role === r.k ? '' : r.k; draw(); } } }, pl);
      var rb = h('div', { class: 'brdR ' + r.s, style: 'top:' + BRD_LAY[r.k][0] + 'cqw;--rc:' + r.c }, h('div', { class: 'ch' }), brdBot(r.c, r.s), h('div', { class: 'bd', text: r.b }));
      var kb = h('div', { class: 'brdK' }); rb.append(kb); seats[r.k] = { s: sc, r: rb, st: st, k: kb, vt: vt, bd: rb.querySelector('.bd') }; stage.append(rb, sc);
    });
    panel.append(stage, h('div', { class: 'brdFoot' }, h('span', { text: 'ההצבעה לפי חוות הדעת של הסוכנים בלבד' }), h('span', { text: 'הרעיונות נשמרים בחשבון שלך ומסונכרנים' }), h('span', { text: 'אישור כאן רק מסמן, הבנייה מתבצעת בצ\'אט' })));
    var xp = h('div', { class: 'brdX' }); wrap.append(xp);
    var tabs = h('div', { class: 'brdTabs' }); wrap.append(tabs, list, h('div', { class: 'brdNote', text: 'אישור כאן רק מסמן רעיון. הבנייה בפועל מתבצעת כשאתה מבקש ממני בצ\'אט, ורק אחרי אישור שלך להעלאה. לחיצה על סוכן מסננת את הרעיונות שלו.' }));
    document.body.append(page); BRD.els = { page: page }; if (BRD.win) { try { document.title = 'C.I.P · חדר ישיבות הנהלה'; } catch (e) {} }
    function bub(k, t, act){ var s = seats[k]; if (!s) return; var kb = s.k; kb.classList.toggle('act', !!act); if (t === 'dots') { kb.textContent = ''; for (var i = 0; i < 3; i++) kb.append(h('span', { class: 'dt' })); } else kb.textContent = t; kb.classList.add('show'); }
    function thoughtOf(k, n){ var own = brdIdeas().filter(function(x){ return x.role === k && x.status === 'new'; }).map(function(x){ return x.title; }), pool = (k === 'dev' && BRD.st && BRD.st.state === 'working' && BRD.st.current) ? [BRD.st.current] : own.concat(BRD.thoughts[k] || []); return pool.length ? pool[n % pool.length] : ''; }
    var tn = 0; function rotate(){ if (!document.getElementById('brdPage')) return; if (BRD.busy) return; tn++; BRD.roles.forEach(function(r, i){ var s = seats[r.k]; setTimeout(function(){ if (BRD.busy || !document.getElementById('brdPage')) return; s.k.classList.remove('show'); setTimeout(function(){ if (BRD.busy) return; var t = thoughtOf(r.k, tn + i); if (t) bub(r.k, t, false); }, 450); }, i * 700); }); }
    function sit(k, on, txt){ var s = seats[k]; if (!s) return; if (on && BRD.round && txt === 'מצביע…') endRound(); if (on && (txt === 'חושב…' || txt === 'מצביע…')) bub(k, 'dots', true); s.s.classList.toggle('on', !!on); s.r.classList.toggle('on', !!on); if (txt != null) s.st.textContent = txt; }
    function idle(){ var all = brdIdeas(); BRD.roles.forEach(function(r){ sit(r.k, false); var n = all.filter(function(x){ return x.role === r.k && x.status === 'new'; }).length; seats[r.k].st.textContent = r.k === 'dev' ? ((BRD.st && BRD.st.state === 'working') ? 'בונה עכשיו' : (BRD.st && BRD.st.state === 'waiting') ? 'ממתין לאישורך' : 'פנוי לבנייה') : (n ? (n === 1 ? 'רעיון אחד' : n + ' רעיונות') : 'לא זומן'); if (r.k === 'dev') { var wk = BRD.st && BRD.st.state === 'working'; seats.dev.s.classList.toggle('on', !!wk); seats.dev.r.classList.toggle('on', !!wk); } seats[r.k].s.classList.toggle('sel', BRD.role === r.k); }); }
    function tabsDraw(){ tabs.textContent = ''; [['new', 'חדשים'], ['approved', 'אושרו'], ['rejected', 'נדחו'], ['all', 'הכל']].forEach(function(t){ tabs.append(h('button', { type: 'button', class: BRD.filter === t[0] ? 'on' : '', text: t[1], on: { click: function(){ BRD.filter = t[0]; draw(); } } })); });
      var pc = brdPend().length;
      function cp(list, markSent){
        var tx = list.length ? 'רעיונות חדשים שאושרו לבנייה:\n' + list.map(function(x, i){ return (i + 1) + '. ' + x.title + ' — ' + x.why + ' [' + brdRole(x.role).n + ', ערך ' + x.value + ', מאמץ ' + x.effort + ']'; }).join('\n') : '';
        if (!list.length) { say.textContent = 'אין רעיונות חדשים לביצוע. כל המאושרים כבר נשלחו או בוצעו.'; return; }
        var done = function(){ if (markSent) { var all = brdIdeas(), ids = list.map(function(x){ return x.id; }); all.forEach(function(x){ if (ids.indexOf(x.id) >= 0) x.sent = Date.now(); }); brdPut({ ideas: all }); draw(); } say.textContent = 'הועתקו ' + list.length + (markSent ? ' ונוסמנו כנשלחו' : '') + '. הדבק אותם בצ\'אט איתי.'; };
        var fb = function(){ var ta = h('textarea', { readonly: 'readonly', style: 'width:100%;height:120px;margin:6px 0;background:#082433;color:#e8f1f7;border:1px solid #2c5c7e;border-radius:10px;padding:8px', text: tx }); say.textContent = 'סמן והעתק את הטקסט, ואז לחץ שוב על "העתק חדשים":'; say.after(ta); ta.focus(); ta.select(); if (markSent) { var all = brdIdeas(), ids = list.map(function(x){ return x.id; }); all.forEach(function(x){ if (ids.indexOf(x.id) >= 0) x.sent = Date.now(); }); brdPut({ ideas: all }); } };
        try { navigator.clipboard.writeText(tx).then(done, fb); } catch (e) { fb(); } }
      tabs.append(h('button', { type: 'button', text: 'העתק חדשים לביצוע (' + pc + ')', on: { click: function(){ cp(brdPend(), true); } } }), h('button', { type: 'button', text: 'העתק את כל המאושרים', on: { click: function(){ cp(brdIdeas().filter(function(x){ return x.status === 'approved' && !brdDone(x); }), false); } } })); }
    function mark(id, st){ var all = brdIdeas(), ti = ''; all.forEach(function(x){ if (x.id === id) { x.status = st; ti = x.title; if (st !== 'approved') { delete x.sent; delete x.done; } } }); brdPut({ ideas: all }); draw(); if (st === 'approved') toast('סומן לבנייה. כתוב לי בצ\'אט: תבנה את "' + ti + '"'); }
    function draw(){
      tabsDraw(); idle(); list.textContent = ''; var all = brdIdeas();
      var shown = all.filter(function(x){ return (BRD.role ? x.role === BRD.role : true) && (BRD.filter === 'all' ? true : x.status === BRD.filter); });
      if (!shown.length) list.append(h('div', { class: 'brdSay', text: 'אין רעיונות בקטגוריה הזו.' }));
      shown.slice().reverse().forEach(function(x){
        var r = brdRole(x.role), vs = x.votes ? Object.keys(x.votes) : [], fo = vs.filter(function(k){ return x.votes[k] === 'for'; }).length;
        var card = h('div', { class: 'brdI' + (x.status === 'approved' ? ' ap' : x.status === 'rejected' ? ' rj' : ''), style: '--rc:' + r.c }, h('div', { class: 't', text: x.title }), h('div', { class: 'w', text: x.why }),
          h('div', { class: 'm' }, h('i', { text: r.n }), h('i', { text: 'ערך: ' + (x.value || '—') }), h('i', { text: 'מאמץ: ' + (x.effort || '—') }), vs.length ? h('i', { class: 'v', text: 'הצבעה: ' + fo + ' בעד, ' + (vs.length - fo) + ' נגד' }) : null, x.status === 'approved' ? h('i', { text: brdDone(x) ? 'בוצע ✓' : x.sent ? 'נשלח לביצוע' : 'אושר, ממתין לשליחה' }) : null, (brdStFor(x.title) ? h('i', { class: 'ex ' + brdStFor(x.title).status, text: 'ביצוע: ' + (BRD_STT[brdStFor(x.title).status] || brdStFor(x.title).status) }) : null), x.status === 'rejected' ? h('i', { text: 'נדחה' }) : null));
        if (x.vnote) card.append(h('div', { class: 'vn', text: x.vnote }));
        card.append(x.status === 'new' ? h('div', { class: 'b' }, h('button', { class: 'ok', type: 'button', text: 'אשר לבנייה', on: { click: function(){ mark(x.id, 'approved'); } } }), h('button', { class: 'no', type: 'button', text: 'דחה', on: { click: function(){ mark(x.id, 'rejected'); } } })) : h('div', { class: 'b' }, x.status === 'approved' ? h('button', { type: 'button', text: brdDone(x) && x.done ? 'בטל סימון בוצע' : 'סמן כבוצע', on: { click: function(){ var all = brdIdeas(); all.forEach(function(y){ if (y.id === x.id) y.done = !y.done; }); brdPut({ ideas: all }); draw(); tabsDraw(); } } }) : null, x.status === 'approved' && x.sent ? h('button', { type: 'button', text: 'החזר לממתין לשליחה', on: { click: function(){ var all = brdIdeas(); all.forEach(function(y){ if (y.id === x.id) delete y.sent; }); brdPut({ ideas: all }); draw(); tabsDraw(); } } }) : null, h('button', { type: 'button', text: 'החזר לרשימה', on: { click: function(){ mark(x.id, 'new'); } } })));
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
    function endRound(){ BRD.round = null; BRD.roles.forEach(function(r){ var x = seats[r.k]; x.r.classList.remove('hand', 'down'); x.bd.textContent = r.b; x.vt.className = 'vt'; x.vt.textContent = ''; }); var tl = document.getElementById('brdTal'); if (tl) tl.classList.remove('on'); goE.classList.remove('on'); }
    function showRound(){ var R = BRD.round; if (!R) return; var Y = 0, N = 0; BRD.roles.forEach(function(r){ var x = seats[r.k], t = R[r.k] || { f: 0, a: 0 }, up = t.f >= t.a; Y += t.f; N += t.a; x.r.classList.toggle('hand', up); x.r.classList.toggle('down', !up); x.bd.textContent = up ? '✋' : '✖'; x.vt.className = 'vt on' + (up ? '' : ' no'); x.vt.textContent = (up ? 'יד מורמת · בעד ' : 'יד למטה · נגד ') + (up ? t.f : t.a) + '/' + (t.f + t.a); }); document.getElementById('brdYes').textContent = Y; document.getElementById('brdNo').textContent = N; document.getElementById('brdTal').classList.add('on'); goE.classList.add('on'); }
    goE.addEventListener('click', function(){ endRound(); say.textContent = 'ההצבעה נסגרה.'; });
    function lock(on, t){ BRD.busy = on; goD.disabled = on; goV.disabled = on; if (!on) { goD.textContent = 'פתח דיון'; goV.textContent = 'פתח הצבעה'; setTimeout(rotate, 4000); } else if (t) t.textContent = 'מתקיים…'; }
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
          cur.push({ id: 'i' + Date.now().toString(36) + i, role: x.role, title: String(x.title).slice(0, 120), why: String(x.why || '').slice(0, 300), value: /^(גבוה|בינוני|נמוך)$/.test(x.value) ? x.value : 'בינוני', effort: /^(גבוה|בינוני|נמוך)$/.test(x.effort) ? x.effort : 'בינוני', status: 'new' }); add++; var k = x.role, tt = String(x.title).slice(0, 120); setTimeout(function(){ sit(k, true, 'מציע'); bub(k, tt, true); }, i * 220); });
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
        BRD.round = {}; BRD.roles.forEach(function(r){ var f = 0, a = 0; pend.forEach(function(x){ var y = cur.filter(function(z){ return z.id === x.id; })[0]; if (y && y.votes && y.votes[r.k] === 'for') f++; else if (y && y.votes && y.votes[r.k] === 'against') a++; }); BRD.round[r.k] = { f: f, a: a }; });
        setTimeout(showRound, 300);
        brdPut({ ideas: cur }); setTimeout(function(){ draw(); }, 1200); say.textContent = n ? 'ההצבעה הסתיימה על ' + n + ' רעיונות. ההחלטה שלך.' : 'לא התקבלו הצבעות תקינות, נסה שוב.';
      }, fail).then(function(){ lock(false); });
    });
    brdMigrate(); draw(); xdraw(); xload(); setTimeout(rotate, 600); var rt = setInterval(function(){ if (!document.getElementById('brdPage')) return clearInterval(rt); rotate(); }, 6500); var xt = setInterval(function(){ if (!document.getElementById('brdPage')) return clearInterval(xt); xload(); }, 60000);
  }
  (function(){
    function hook(){ var b = document.getElementById('bBoard'); if (b) b.addEventListener('click', function(){ brdOpen(); }); }
    hook();
    if (!BRD.win) return;
    try { var bc2 = new BroadcastChannel('cipboard'); bc2.onmessage = function(e){ if (e.data === 'ping' && document.getElementById('brdPage')) bc2.postMessage('ready'); }; } catch (e) {}
    var tries = 0, t = setInterval(function(){ var lk = document.getElementById('lock'); if (++tries > 900) return clearInterval(t); if (typeof ready !== 'undefined' && ready.settings && repo && lk && lk.hidden) { clearInterval(t); brdOpen(); } }, 400);
  })();
