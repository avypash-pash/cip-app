  /* ---------- אישור הצעת מחיר בקישור ---------- */
  var QA = { live: {}, subs: {} , done: {} };
  (function(){
    var st = document.createElement('style');
    st.textContent = [
      '#qaDlg{position:fixed;inset:0;z-index:90;background:rgba(10,25,45,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(16px,env(safe-area-inset-top,0px)) 14px 24px}',
      '#qaDlg .box{background:#fff;color:#12263f;width:min(620px,100%);border-radius:22px;padding:22px;margin-top:6vh;font-family:"Heebo","Assistant","Segoe UI",Arial,sans-serif}',
      '#qaDlg h3{margin:0 0 6px;font-size:1.3rem}',
      '#qaDlg .sub{color:#5b6b7c;font-size:.95rem;margin-bottom:12px}',
      '#qaDlg input{box-sizing:border-box;width:100%;min-height:46px;border:0;border-bottom:1.5px solid #b9c6d2;background:transparent;padding:8px 2px;font:inherit;direction:ltr;text-align:left;color:#12263f}',
      '#qaDlg .acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:18px}',
      '#qaDlg .acts .btn,#qaDlg .acts a.btn{min-height:50px;border-radius:14px;justify-content:center;text-decoration:none}',
      '#qaDlg .err{color:#a63d2a;margin-top:10px}'
    ].join('');
    document.head.appendChild(st);
  })();
  function qaToken(){ var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a).map(function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function qaOk(){ return !!(window.FBX && FBX.pub && FBX.user && FBX.user()); }
  function qaUrl(tok){ return location.origin + '/q.html?t=' + tok; }
  function qaSnap(q){
    var t = quoteTotals(q), b = biz(), valid = '', validText = '';
    if (Number(q.days) > 0) { var u = new Date(q.date + 'T12:00'); u.setDate(u.getDate() + Number(q.days)); valid = toDay(u); validText = u.toLocaleDateString('he-IL'); }
    return { quoteId: q.id, number: q.number, dateText: new Date(q.date + 'T12:00').toLocaleDateString('he-IL'), validUntil: valid, validText: validText,
      bizName: b.name || '', bizPhone: b.phone || '', bizEmail: b.email || '', clientName: q.name || '',
      rows: (q.rows || []).filter(function(r){ return (r.desc || '').trim(); }).map(function(r){ return { desc: String(r.desc).slice(0, 300), qty: Number(r.qty) || 0, price: Number(r.price) || 0 }; }),
      sub: t.sub, vatPct: t.pct, vat: t.vat, total: t.sub + t.vat, notes: String(window.msNotes ? window.msNotes(q) : (q.notes || '')).slice(0, 1500), updatedAt: Date.now() };
  }
  async function qaShare(q){
    var cur = S.quotes.get(q.id) || q, tok = cur.qaToken, d = qaSnap(cur);
    if (tok) {
      var sn = await FBX.pub.get(tok), cd = sn.exists() ? sn.data() : null;
      if (!cd) { d.status = 'open'; d.createdAt = Date.now(); await FBX.pub.set(tok, d, false); }
      else if ((cd.status || 'open') === 'open') await FBX.pub.set(tok, d, true);
    } else {
      tok = qaToken(); d.status = 'open'; d.createdAt = Date.now();
      await FBX.pub.set(tok, d, false);
      save('quotes', Object.assign({}, cur, { qaToken: tok, sentAt: cur.sentAt || Date.now() }));
    }
    return tok;
  }
  function qaSync(){
    if (!qaOk()) return;
    S.quotes.forEach(function(q){
      var tok = q.qaToken; if (!tok || QA.subs[tok]) return;
      QA.subs[tok] = FBX.pub.onSnapshot(tok, function(sn){
        var d = sn.exists() ? sn.data() : null, prev = QA.live[tok];
        QA.live[tok] = d;
        qaApply(q.id, tok, d);
        if (JSON.stringify(prev || null) !== JSON.stringify(d || null)) renderAll();
      }, function(){});
    });
  }
  function qaApply(qid, tok, d){
    if (!d) return;
    var q = S.quotes.get(qid); if (!q) return;
    var st = d.status || 'open', ans = { status: st, name: d.answerName || '', note: d.answerNote || '', at: d.answeredAt || Date.now() };
    if (typeof d.signature === 'string' && d.signature.indexOf('data:image/png;base64,') === 0 && d.signature.length <= 60000) ans.sig = d.signature;
    if (st === 'approved' && !QA.done[tok + st]) {
      QA.done[tok + st] = 1;
      if (q.status !== 'approved') approveQuote(q);
      if (!q.qaAnswer) { var q2 = S.quotes.get(qid) || q; save('quotes', Object.assign({}, q2, { qaAnswer: ans })); toast('הלקוח ' + (ans.name || q.name || '') + ' אישר את הצעה ' + q.number); }
    } else if (st === 'declined' && !QA.done[tok + st]) {
      QA.done[tok + st] = 1;
      if (q.status !== 'approved' && q.status !== 'lost') setQuoteStatus(q, 'lost');
      if (!q.qaAnswer) { var q3 = S.quotes.get(qid) || q; save('quotes', Object.assign({}, q3, { qaAnswer: ans })); toast('הלקוח ' + (ans.name || q.name || '') + ' דחה את הצעה ' + q.number); }
    }
  }
  function qaChips(q){
    var out = [], lv = q.qaToken ? QA.live[q.qaToken] : null;
    if (q.qaAnswer && q.qaAnswer.name) out.push(h('span', { class: 'chip ' + (q.qaAnswer.status === 'approved' ? 'ok' : ''), text: (q.qaAnswer.status === 'approved' ? 'אישר: ' : 'דחה: ') + q.qaAnswer.name }));
    if (q.qaAnswer && q.qaAnswer.sig) out.push(h('button', { class: 'chip ok', type: 'button', text: 'חתום ✎', title: 'הצג חתימה', on: { click: function(ev){ ev.stopPropagation(); qaSigShow(q); } } }));
    else if (lv && lv.viewedAt && (lv.status || 'open') === 'open') out.push(h('span', { class: 'chip', text: 'הלקוח צפה בהצעה' }));
    else if (q.qaToken && lv) out.push(h('span', { class: 'chip', text: 'קישור לאישור נשלח' }));
    return out;
  }
  function qaSigShow(q){
    var old = document.getElementById('qaDlg'); if (old) old.remove();
    var a = q.qaAnswer || {}; if (!a.sig || a.sig.indexOf('data:image/png;base64,') !== 0) return;
    var dlg = h('div', { id: 'qaDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    box.append(h('h3', { text: 'חתימת הלקוח · הצעה ' + q.number }),
      h('div', { class: 'sub', text: (a.name || '') + (a.at ? ' · ' + new Date(a.at).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '') }),
      h('img', { src: a.sig, alt: 'חתימה', style: 'display:block;max-width:100%;background:#fff;border:1px solid #ccd;border-radius:10px;padding:6px;margin:10px 0' }),
      h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
  }
  function qaOpen(q){
    var old = document.getElementById('qaDlg'); if (old) old.remove();
    var dlg = h('div', { id: 'qaDlg' }), box = h('div', { class: 'box' }); dlg.append(box); document.body.append(dlg);
    var close = function(){ dlg.remove(); };
    dlg.addEventListener('click', function(ev){ if (ev.target === dlg) close(); });
    box.append(h('h3', { text: 'קישור לאישור הצעה ' + q.number }), h('div', { class: 'sub', text: 'יוצר קישור…' }));
    if (!qaOk()) { box.textContent = ''; box.append(h('h3', { text: 'אין חיבור' }), h('div', { class: 'sub', text: 'צריך להיות מחובר לחשבון כדי ליצור קישור.' }), h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }))); return; }
    qaShare(q).then(function(tok){
      var cur = S.quotes.get(q.id) || q, url = qaUrl(tok), c = quoteClient(cur), ph = waPhone(cur.phone || (c && c.phone));
      var msg = 'שלום' + (cur.name ? ' ' + cur.name : '') + ', הצעת המחיר מ' + (biz().name || 'C.I.P') + ' מוכנה. אפשר לצפות בה ולאשר בקישור (גם מאוחר יותר):\n' + url;
      var inp = h('input', { type: 'text', readonly: 'readonly', value: url, 'aria-label': 'קישור' });
      box.textContent = '';
      box.append(h('h3', { text: 'קישור לאישור הצעה ' + cur.number }),
        h('div', { class: 'sub', text: 'הלקוח פותח, רואה את ההצעה ומאשר בלחיצה. הקישור נשאר פעיל ' + (Number(cur.days) > 0 ? 'עד תום תוקף ההצעה' : 'עד שתבטל אותו') + ', והלקוח יכול לאשר גם אחרי הפעם הראשונה שפתח.' }),
        inp,
        h('div', { class: 'acts' },
          h('button', { class: 'btn primary', type: 'button', text: 'העתק קישור', on: { click: function(ev){ inp.select(); var b = ev.currentTarget; var done = function(){ b.textContent = 'הועתק'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function(){ try { document.execCommand('copy'); done(); } catch (e) {} }); else { try { document.execCommand('copy'); done(); } catch (e) {} } } } }),
          h('button', { class: 'btn', type: 'button', text: 'שלח בוואטסאפ', on: { click: function(){ window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'); } } }),
          h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } }),
          confirmBtn('בטל את הקישור', function(){ FBX.pub.del(tok).then(function(){ var q4 = S.quotes.get(q.id) || q; var n = Object.assign({}, q4); delete n.qaToken; save('quotes', n); if (QA.subs[tok]) { try { QA.subs[tok](); } catch (e) {} delete QA.subs[tok]; } delete QA.live[tok]; toast('הקישור בוטל'); close(); }, function(){ toast('הביטול נכשל'); }); })));
    }, function(e){
      box.textContent = '';
      var denied = e && (e.code === 'permission-denied' || /permission|insufficient/i.test(String(e.message || '')));
      box.append(h('h3', { text: 'לא הצלחתי ליצור קישור' }), h('div', { class: 'err', text: denied ? 'חסרה הרשאה ב־Firebase. צריך להוסיף את כלל ההרשאה של publicQuotes בכללי Firestore (ההוראות בהודעה).' : 'שגיאה: ' + String((e && (e.message || e.code)) || 'לא ידועה').slice(0, 140) }), h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'סגור', on: { click: close } })));
    });
  }
