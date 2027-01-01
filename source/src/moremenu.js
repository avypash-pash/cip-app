/* תפריט "עוד" מקובץ לפי נושאים, גולל, במקום עמודת כפתורים ארוכה */
(function(){
  var GROUPS = [
    ['עבודה יומית', ['מסלול היום', 'מילוי מהיר', 'חלונות לביקור', 'חילוץ משימות משיחה']],
    ['הצעות ומכירות', ['מיקוד לסגירת הצעות', 'מחירונים', 'מוצרים', 'מדריכים ללקוח']],
    ['כסף', ['גבייה', 'גבייה ורווחיות', 'מעשרות']],
    ['ניהול', ['חדר הנהלה', 'עובדים', 'היסטוריית שינויים', 'הגדרות']]
  ];
  var ICO = { 'מסלול היום': 'pin', 'מילוי מהיר': 'list', 'חלונות לביקור': 'clock', 'חילוץ משימות משיחה': 'tasks', 'מיקוד לסגירת הצעות': 'doc', 'מחירונים': 'pdf', 'מוצרים': 'box', 'מדריכים ללקוח': 'eye', 'גבייה': 'coin', 'גבייה ורווחיות': 'coin', 'מעשרות': 'heart', 'חדר הנהלה': 'users', 'עובדים': 'users', 'היסטוריית שינויים': 'copy', 'הגדרות': 'gear' };
  window.moreMenu = function(items, host){
    var cur = document.getElementById('sheetOv'), was = cur && cur.getAttribute('data-k') === 'more';
    if (cur) { cur.remove(); document.documentElement.classList.remove('dialOpen', 'moreOpen'); } if (was) return;
    var by = {}, used = {}; items.forEach(function(it){ by[it[0]] = it; });
    var groups = GROUPS.map(function(g){ return [g[0], g[1].filter(function(n){ return by[n]; }).map(function(n){ used[n] = 1; return by[n]; })]; });
    var rest = items.filter(function(it){ return !used[it[0]]; }); if (rest.length) groups.push(['אחר', rest]);
    var ov = h('div', { id: 'sheetOv', role: 'dialog', 'aria-label': 'עוד', 'data-k': 'more', on: { click: function(ev){ if (ev.target === ov) ov.remove(); } } });
    var sh = h('div', { class: 'sh', style: 'max-height:78vh;overflow-y:auto;overscroll-behavior:contain' }, h('div', { class: 'sht', text: 'עוד' }));
    groups.forEach(function(g){
      if (!g[1].length) return;
      sh.append(h('div', { style: 'font-size:.82rem;font-weight:700;color:#5b6b7c;margin:14px 4px 6px' , text: g[0] }), h('div', { class: 'shg' }, g[1].map(function(it){
        return h('button', { type: 'button', on: { click: function(){ ov.remove(); it[2](); } } }, iconSvg(ICO[it[0]] || it[1] || 'doc'), h('span', { text: it[0] }));
      })));
    });
    ov.append(sh); (host || document.getElementById('app') || document.body).append(ov);
  };
})();
