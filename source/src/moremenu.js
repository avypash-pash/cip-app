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
    var ov = h('div', { id: 'sheetOv', role: 'dialog', 'aria-label': 'עוד', 'data-k': 'more', style: 'background:transparent;align-items:flex-end;justify-content:flex-start', on: { click: function(ev){ if (ev.target === ov) ov.remove(); } } });
    var nb = document.getElementById('bnav'), bh = nb ? nb.getBoundingClientRect().height : 64;
    var sh = h('div', { role: 'menu', style: 'position:fixed;left:10px;bottom:calc(' + Math.round(bh + 10) + 'px + env(safe-area-inset-bottom,0px));width:min(380px,calc(100vw - 20px));max-height:calc(100vh - ' + Math.round(bh + 40) + 'px);overflow-y:auto;overscroll-behavior:contain;background:#fff;color:#12263f;border:1px solid #d5dde6;border-radius:18px;box-shadow:0 10px 34px rgba(15,30,50,.28);padding:6px 10px 10px' });
    groups.forEach(function(g){
      if (!g[1].length) return;
      sh.append(h('div', { style: 'font-size:.75rem;font-weight:700;color:#7a8896;margin:10px 4px 4px', text: g[0] }), h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:4px' }, g[1].map(function(it){
        var ic = iconSvg(ICO[it[0]] || it[1] || 'doc'); ic.style.cssText = 'width:20px;height:20px;flex:none;color:#a63d2a';
        return h('button', { type: 'button', role: 'menuitem', style: 'display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:8px;min-height:44px;padding:6px 10px;border:0;border-radius:12px;background:#f2f6fa;font:inherit;font-size:.88rem;font-weight:600;color:#12263f;text-align:start;cursor:pointer', on: { click: function(){ ov.remove(); it[2](); } } }, ic, h('span', { text: it[0], style: 'flex:1;min-width:0' }));
      })));
    });
    ov.append(sh); (host || document.getElementById('app') || document.body).append(ov);
  };
})();
