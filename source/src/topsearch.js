/* חיפוש מהיר קבוע בשורה העליונה, בכל מסך ובכל לשונית */
(function(){
  var b = document.getElementById('gSearchBox'), inp = document.getElementById('gSearch'), app = document.getElementById('app'); if (!b || !inp || !app) return;
  b.hidden = false; b.removeAttribute('hidden'); b.id = 'gSearchBox'; b.classList.add('tsBar');
  inp.placeholder = 'חיפוש מהיר: לקוח, טלפון, משימה, הצעה, חוב…';
  var hd = app.querySelector('header.bar');
  if (hd && hd.parentNode === app) app.insertBefore(b, hd.nextSibling); else app.insertBefore(b, app.firstChild);
  function place(){ if (hd) b.style.top = (hd.getBoundingClientRect().height + 8 + (parseFloat(getComputedStyle(hd).top) || 0)) + 'px'; }
  place(); window.addEventListener('resize', place); setTimeout(place, 600); setTimeout(place, 2000);
  if (window.ResizeObserver && hd) new ResizeObserver(place).observe(hd);
  var st = document.createElement('style');
  st.textContent = '#gSearchBox.tsBar{position:sticky;top:0;z-index:35;margin:0 0 10px;padding:8px 0 6px;background:var(--bg,#0b1f33);border:0;box-shadow:none}' +
    '#gSearchBox.tsBar input{width:100%;box-sizing:border-box;min-height:46px;border-radius:14px;padding:0 14px;font:inherit}' +
    '#gSearchBox.tsBar #gRes{position:absolute;left:0;right:0;top:100%;max-height:62vh;overflow:auto;background:#fff;color:#0b2a3f;border:1px solid #c4cfd9;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.3);margin-top:2px}' +
    '#gSearchBox.tsBar #gRes:empty{display:none}#gSearchBox.tsBar #gRes h4{margin:8px 12px 2px;color:#5b6b78;font-size:.85rem}' +
    '#gSearchBox.tsBar #gRes button{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:right;border:0;border-bottom:1px solid #e5ebf0;background:#fff;color:inherit;font:inherit;padding:12px 14px;min-height:44px}';
  document.head.appendChild(st);
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { var f = document.querySelector('#gRes button'); if (f) { e.preventDefault(); f.click(); } } });
  document.addEventListener('click', function(e){ if (!b.contains(e.target)) { var r = document.getElementById('gRes'); if (r && r.firstChild) { r.textContent = ''; } } }, true);
  inp.addEventListener('focus', function(){ if (inp.value.trim().length >= 2) inp.dispatchEvent(new Event('input')); });
})();
