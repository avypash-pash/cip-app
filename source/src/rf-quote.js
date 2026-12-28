  /* ---------- תקלות חוזרות: המלצה לפתוח הצעת מחיר ללקוח (לא שולח ולא מפיק כלום) ---------- */
  function rfSuggest(list, tasks, clientId){
    try {
      if (!list || typeof rfCollect !== 'function') return;
      var box = list.firstElementChild;
      if (!box || !/חשד לתקלות חוזרות/.test(box.textContent || '') || box.querySelector('.rf-suggest')) return;
      var found = rfCollect(tasks, clientId); if (!found.groups.length) return;
      var c = S.clients.get(clientId); if (!c) return;
      if (typeof fieldCss === 'function') fieldCss();
      var top = found.groups[0], n = top.entries.length;
      box.append(h('div', { class: 'rf-suggest fd-card' },
        h('b', { text: 'המלצה' }),
        h('div', { class: 'fd-sub', text: 'התקלה "' + top.title + '" חזרה ' + n + ' פעמים. במקום עוד קריאת שירות, שווה לבדוק את שורש התקלה ולשקול להציע ללקוח החלפה או שדרוג של הציוד.' }),
        h('div', { class: 'fd-actions' }, h('button', { class: 'btn fd-primary', type: 'button', text: 'פתח הצעת מחיר ללקוח', on: { click: function(){ openQuote(c); } } }))));
    } catch (e) {}
  }
