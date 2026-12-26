  /* ---------- רעיונות היועץ בתחתית מסך C.I.P Smart ---------- */
  function smartIdeas(root){
    var m = S.settings.get('main') || {}, last = m.advisorLast;
    var box = h('div', { class: 'si-body' });
    var btn = h('button', { class: 'btn', type: 'button', text: last ? 'נתח שוב' : 'נתח את המערכת עכשיו', on: { click: async function(){
      btn.disabled = true; btn.textContent = 'לומד את הנתונים…';
      try { var out = await advisorRun(); renderAdvice(box, out.r, out.at); }
      catch (e) { toast('הבדיקה לא הצליחה, נסה שוב'); }
      btn.disabled = false; btn.textContent = 'נתח שוב';
    } } });
    root.append(h('div', { class: 'panel si-panel' }, h('h3', { text: 'רעיונות מהיועץ' }),
      h('p', { class: 'muted', text: 'נשלח סיכום מספרים בלבד, בלי שמות, טלפונים, כתובות או סיסמאות. כל בדיקה נשמרת ונשווית לקודמת.' }), btn, box));
    renderAdvice(box, last ? last.result : null, last ? last.at : '');
  }
