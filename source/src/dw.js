  /* ---------- סיכום יום / שבוע במסך הבית + אחריות ברירת מחדל ---------- */
  var DW = { range: (function(){ try { return localStorage.getItem('cip-dw') === 'week' ? 'week' : 'day'; } catch (e) { return 'day'; } })() };
  function warIsInstall(st){ return st === TDONE || st === 'התקנה הושלמה' || st === 'הושלם'; }
  function warAuto(c){
    try {
      if (!c || !warIsInstall(c.status)) return c;
      var prev = S.clients.get(c.id);
      if (prev && warIsInstall(prev.status)) return c;
      var p = {};
      if (!c.installDate) p.installDate = toDay(new Date());
      if (c.warMonths == null) { p.warMonths = 24; if (c.hasSvc == null) p.hasSvc = true; }
      return Object.keys(p).length ? Object.assign({}, c, p) : c;
    } catch (e) { return c; }
  }
  function dwStyle(){
    if (document.getElementById('dwCss')) return;
    var st = document.createElement('style'); st.id = 'dwCss';
    st.textContent = '#hmDW .dwtog{display:flex;gap:8px;margin:0 0 10px}#hmDW .dwtog .btn{flex:1;min-width:0}#hmDW .dwtog .btn[aria-pressed="false"]{background:transparent;color:inherit}#v-home #hmDW .sums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:6px}#hmDW h4{margin:14px 0 8px;font-size:1rem}#hmDW .dwmore{margin:8px 0 0;font-size:.9rem;opacity:.85}';
    document.head.append(st);
  }
  function dwWindow(){
    var s = new Date(), e = new Date();
    s.setHours(0, 0, 0, 0); e.setHours(23, 59, 59, 999);
    var back = new Date(s), fwd = new Date(e);
    if (DW.range === 'week') { back.setDate(back.getDate() - 6); fwd.setDate(fwd.getDate() + 7); }
    return { from: back.getTime(), to: e.getTime(), until: fwd.getTime(), today: s.getTime() };
  }
  function dwRender(){
    var box = document.getElementById('hmDW'); if (!box) return;
    dwStyle();
    var W = dwWindow(), now = Date.now(), week = DW.range === 'week';
    var inR = function(ms){ return ms != null && ms >= W.from && ms <= W.to; };
    var tasks = Array.from(S.tasks.values()), clients = Array.from(S.clients.values()), debts = Array.from(S.debts.values()), quotes = Array.from(S.quotes.values());
    var doneT = tasks.filter(function(t){ return t.done && inR(t.doneAt); }).length;
    var got = 0;
    var addPay = function(p){ var ms = new Date(p.at || 0).getTime(); if (inR(ms)) got += Number(p.amount) || 0; };
    clients.forEach(function(c){ (c.payments || []).forEach(addPay); });
    debts.forEach(function(d){ (d.payments || []).forEach(addPay); });
    var newC = clients.filter(function(c){ return inR(c.createdAt); }).length;
    var sent = quotes.filter(function(q){ return inR(q.sentAt); }).length;
    var appr = quotes.filter(function(q){ return q.status === 'approved' && inR(q.approvedAt || (q.qaAnswer && q.qaAnswer.at)); }).length;
    var openT = tasks.filter(function(t){ return !t.done; });
    var lateT = openT.filter(function(t){ var d = dueMs(t); return d != null && d < W.today; });
    var ahead = openT.filter(function(t){ var d = dueMs(t); return d != null && d >= W.today && d <= W.until; }).sort(function(a, b){ return dueMs(a) - dueMs(b); });
    var todayStr = toDay(new Date());
    var overdue = debts.filter(function(d){ return debtLeft(d) > 0 && d.due && d.due < todayStr; });
    var overSum = overdue.reduce(function(t, d){ return t + debtLeft(d); }, 0);
    var waitQ = quotes.filter(function(q){ return q.sentAt && !q.status && now - q.sentAt > 3 * 86400000; }).length;
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var war = [], svc = [], lim = week ? 7 : 1;
    clients.forEach(function(c){
      var we = warrantyEnd(c), ns = nextService(c);
      if (we) { var dw = Math.round((new Date(we + 'T00:00') - t0) / 864e5); if (dw >= 0 && dw <= 30) war.push({ c: c, d: dw, date: we }); }
      if (ns) { var ds = Math.round((new Date(ns + 'T00:00') - t0) / 864e5); if (ds <= lim) svc.push({ c: c, d: ds, date: ns }); }
    });
    war.sort(function(a, b){ return a.d - b.d; }); svc.sort(function(a, b){ return a.d - b.d; });
    var tile = function(k, v, sub, cls, go){
      return h('div', Object.assign({ class: 'sum hmtile ' + (cls || '') }, go ? { role: 'button', tabindex: '0', on: { click: function(){ setView(go); } } } : {}),
        h('div', { class: 'k', text: k }), h('div', { class: 'v', text: v }), sub ? h('div', { class: 'hmsub', text: sub }) : null);
    };
    var setR = function(r){ DW.range = r; try { localStorage.setItem('cip-dw', r); } catch (e) {} dwRender(); };
    box.textContent = '';
    box.append(h('div', { class: 'dwtog', role: 'group', 'aria-label': 'טווח הסיכום' },
      h('button', { class: 'btn' + (week ? ' ghost' : ''), type: 'button', text: 'היום', 'aria-pressed': String(!week), on: { click: function(){ setR('day'); } } }),
      h('button', { class: 'btn' + (week ? '' : ' ghost'), type: 'button', text: 'שבוע', 'aria-pressed': String(week), on: { click: function(){ setR('week'); } } })));
    box.append(h('h4', { text: week ? 'מה קרה ב־7 הימים האחרונים' : 'מה קרה היום' }),
      h('div', { class: 'sums' },
        tile('נגבה', money(got), '', got ? 'clear' : ''),
        tile('משימות שבוצעו', String(doneT), '', '', 'tasks'),
        tile('הצעות', sent + ' נשלחו', appr + ' אושרו', '', 'quote'),
        tile('לקוחות חדשים', String(newC), '', '', 'clients')));
    box.append(h('h4', { text: week ? 'מה בפתח ב־7 הימים הקרובים' : 'מה בפתח להיום' }),
      h('div', { class: 'sums' },
        tile('משימות פתוחות', String(ahead.length), lateT.length ? lateT.length + ' באיחור' : 'אין איחורים', lateT.length ? 'left' : '', 'tasks'),
        tile('חובות שעבר מועדם', String(overdue.length), overdue.length ? money(overSum) : 'אין', overdue.length ? 'left' : 'clear', 'debts'),
        tile('הצעות שממתינות', String(waitQ), 'מעל 3 ימים', waitQ ? 'left' : 'clear', 'quote'),
        tile('אחריות ושירות', String(war.length + svc.length), war.length + ' אחריות · ' + svc.length + ' שירות', (war.length + svc.length) ? 'left' : 'clear', 'clients')));
    var ul = h('ul', { class: 'list' });
    ahead.slice(0, 5).forEach(function(t){
      var cc = t.clientId ? S.clients.get(t.clientId) : null;
      ul.append(h('li', { class: 'task hmrow hmjump', title: 'פתח את המשימה', on: { click: function(ev){ if (ev.target.closest('a,button')) return; jumpToTask(t.id); } } },
        h('div', { class: 'hmmain' }, h('div', { class: 't-title', text: t.title }), cc ? h('div', { class: 'muted', text: cc.name + (cc.address ? ' · ' + cc.address : '') }) : null),
        h('span', { class: 'chip', text: new Date(t.due).toLocaleString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) })));
    });
    war.slice(0, 3).forEach(function(a){ ul.append(h('li', { class: 'task hmrow hmjump', on: { click: function(){ openClient(a.c.id); } } }, h('div', { class: 'hmmain' }, h('div', { class: 't-title', text: 'אחריות מסתיימת: ' + a.c.name }), h('div', { class: 'muted', text: 'עד ' + fmtDay(a.date) + ' (בעוד ' + a.d + ' ימים)' })))); });
    svc.slice(0, 3).forEach(function(a){ ul.append(h('li', { class: 'task hmrow hmjump', on: { click: function(){ openClient(a.c.id); } } }, h('div', { class: 'hmmain' }, h('div', { class: 't-title', text: 'ביקור שירות: ' + a.c.name }), h('div', { class: 'muted', text: a.d < 0 ? 'באיחור של ' + (-a.d) + ' ימים' : a.d === 0 ? 'היום' : fmtDay(a.date) })))); });
    if (ul.children.length) box.append(ul);
    else box.append(h('div', { class: 'empty', text: week ? 'אין משימות, אחריות או ביקורי שירות לשבוע הקרוב.' : 'אין משימות, אחריות או ביקורי שירות להיום.' }));
    if (ahead.length > 5) box.append(h('div', { class: 'dwmore', text: 'ועוד ' + (ahead.length - 5) + ' משימות בלשונית משימות' }));
  }
  /* ---------- כרטיסי הצעות: איקונים בשורה אחת, כפתורי מילה בשורה אחת ---------- */
  function qTidy(){
    var box = document.getElementById('qHistory'); if (!box) return;
    box.querySelectorAll('li.payrow').forEach(function(li){
      if (li.dataset.tidy === '1') return;
      var kids = Array.from(li.children), head = kids.slice(0, 3), rest = kids.slice(3);
      if (!rest.length) return;
      var txt = [], ico = [], chips = [];
      rest.forEach(function(k){
        var isBtn = k.matches && k.matches('button.btn, a.btn');
        if (isBtn) (k.classList.contains('iconly') ? ico : txt).push(k); else chips.push(k);
      });
      li.dataset.tidy = '1';
      var grp = function(cls, items){ if (!items.length) return null; var d = document.createElement('div'); d.className = 'qg ' + cls; items.forEach(function(x){ d.append(x); }); return d; };
      [grp('qgt', txt), grp('qgi', ico), grp('qgs', chips)].forEach(function(g){ if (g) li.append(g); });
    });
  }
  try {
    var qtT = null;
    new MutationObserver(function(){ clearTimeout(qtT); qtT = setTimeout(qTidy, 120); }).observe(document.getElementById('app'), { childList: true, subtree: true });
    var qst = document.createElement('style');
    qst.textContent = '#dSysGo{display:inline-flex;align-items:center;justify-content:center;gap:8px}#v-quote #qHistory.list{grid-template-columns:minmax(0,1fr)}#qHistory .qg{display:flex;flex-wrap:wrap;gap:8px;flex:1 1 100%;align-items:center;margin-top:8px}#qHistory .qg:empty{display:none}';
    document.head.append(qst);
  } catch (e) {}
