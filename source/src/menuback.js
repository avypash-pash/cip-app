/* חלון שנפתח מתוך תפריט ההגדרות: ההגדרות נסגרות, החלון מציג מאיפה נפתח וכפתור חזרה שפותח שוב את ההגדרות */
(function(){
  var pending = [];
  function menu(){ var m = document.getElementById('menu'); return (m && m.tagName === 'DETAILS') ? m : null; }
  function adopt(el){
    var m = menu(); if (!m || !m.open) return;
    if (el.getAttribute('data-mb')) return; el.setAttribute('data-mb', '1');
    m.open = false; pending.push(el);
    var box = el.querySelector('.askbox') || el.firstElementChild || el;
    var back = h('button', { type: 'button', class: 'btn ghost', text: 'חזרה', on: { click: function(){
      var b = Array.from(el.querySelectorAll('button')).find(function(x){ return /^(ביטול|סגור|אחר כך|לא עכשיו)$/.test((x.textContent || '').trim()); });
      if (b) b.click(); setTimeout(function(){ if (el.isConnected) el.remove(); }, 60);
    } } });
    var bar = h('div', { class: 'fd-row', style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px' }, h('span', { class: 'fd-sub', text: 'נפתח מתוך: הגדרות' }), back);
    box.insertBefore(bar, box.firstChild);
  }
  new MutationObserver(function(muts){
    muts.forEach(function(mu){ Array.prototype.forEach.call(mu.addedNodes, function(n){ if (n.nodeType === 1 && n.classList && n.classList.contains('askov')) adopt(n); }); });
    pending = pending.filter(function(el){ if (el.isConnected) return true; setTimeout(function(){ var m = menu(); if (m) m.open = true; }, 30); return false; });
  }).observe(document.body, { childList: true, subtree: true });
})();
