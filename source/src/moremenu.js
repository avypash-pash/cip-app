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
    var MODE = ''; try { MODE = localStorage.getItem('cip-more') || ''; } catch (e) {}
    if (MODE === 'full') {
      var fo = h('div', { id: 'sheetOv', role: 'dialog', 'aria-label': 'עוד', 'data-k': 'more', style: 'display:block;background:#f2f6fa;overflow-y:auto;z-index:45;padding:0 0 calc(80px + env(safe-area-inset-bottom,0px))' });
      var hd = h('div', { style: 'position:sticky;top:0;background:#12263f;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px' }, h('b', { text: 'עוד', style: 'font-size:1.15rem' }), h('button', { type: 'button', 'aria-label': 'סגור', style: 'background:transparent;border:1px solid #fff5;color:#fff;border-radius:12px;padding:6px 14px;font:inherit', text: 'סגור', on: { click: function(){ fo.remove(); } } }));
      fo.append(hd);
      groups.forEach(function(g){
        if (!g[1].length) return;
        fo.append(h('div', { style: 'font-size:.8rem;font-weight:700;color:#5b6b7c;margin:16px 18px 6px', text: g[0] }), h('div', { style: 'background:#fff;margin:0 12px;border-radius:16px;border:1px solid #d5dde6;overflow:hidden' }, g[1].map(function(it, k){
          var ic = iconSvg(ICO[it[0]] || it[1] || 'doc'); ic.style.cssText = 'width:22px;height:22px;flex:none;color:#a63d2a';
          return h('button', { type: 'button', style: 'display:flex;align-items:center;gap:14px;width:100%;min-height:54px;padding:10px 16px;border:0;' + (k ? 'border-top:1px solid #e6ecf2;' : '') + 'background:#fff;font:inherit;font-weight:600;color:#12263f;text-align:start;cursor:pointer', on: { click: function(){ fo.remove(); it[2](); } } }, ic, h('span', { text: it[0], style: 'flex:1' }), h('span', { text: '‹', style: 'color:#9aa8b6;font-size:1.3rem' }));
        })));
      });
      (host || document.getElementById('app') || document.body).append(fo); return;
    }
    var ov = h('div', { id: 'sheetOv', role: 'dialog', 'aria-label': 'עוד', 'data-k': 'more', style: 'background:transparent;align-items:flex-end;justify-content:flex-start', on: { click: function(ev){ if (ev.target === ov) ov.remove(); } } });
    var nb = document.getElementById('bnav'), bh = nb ? nb.getBoundingClientRect().height : 64;
    var sh = h('div', { role: 'menu', style: 'position:fixed;left:10px;bottom:calc(' + Math.round(bh + 10) + 'px + env(safe-area-inset-bottom,0px));width:min(340px,calc(100vw - 20px));max-height:calc(100vh - ' + Math.round(bh + 40) + 'px);overflow-y:auto;overscroll-behavior:contain;background:#fff;color:#12263f;border:1px solid #d5dde6;border-radius:18px;box-shadow:0 10px 34px rgba(15,30,50,.28);padding:4px 14px 8px' });
    groups.forEach(function(g){
      if (!g[1].length) return;
      sh.append(h('div', { style: 'font-size:.78rem;font-weight:700;color:#7a8896;margin:14px 2px 2px', text: g[0] }), h('div', { style: 'display:block' }, g[1].map(function(it, k){
        var ic = iconSvg(ICO[it[0]] || it[1] || 'doc'); ic.style.cssText = 'width:20px;height:20px;flex:none;color:#a63d2a';
        return h('button', { type: 'button', role: 'menuitem', style: 'display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:12px;width:100%;min-height:50px;padding:6px 4px;border:0;' + (k ? 'border-top:1px solid #e6ecf2;' : 'border-top:1px solid #e6ecf2;') + 'border-radius:0;background:transparent;font:inherit;font-size:1rem;font-weight:500;color:#12263f;text-align:start;cursor:pointer', on: { click: function(){ ov.remove(); it[2](); } } }, ic, h('span', { text: it[0], style: 'flex:1;min-width:0' }));
      })));
    });
    ov.append(sh); (host || document.getElementById('app') || document.body).append(ov);
  };
})();
