  function camIpN(s){ var m = /^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(s || ''); if (!m) return null; var o = [1, 2, 3, 4].map(function(i){ return +m[i]; }); if (o.some(function(x){ return x > 255; })) return null; return ((o[0] * 256 + o[1]) * 256 + o[2]) * 256 + o[3]; }
  function camNIp(n){ return [Math.floor(n / 16777216) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256].join('.'); }
  function camAuto(lbox, passIn){
    var mk = function(lbl, ph){ var i = h('input', { class: 'ltr', placeholder: ph || '', autocomplete: 'off', spellcheck: 'false', 'aria-label': lbl, style: 'box-sizing:border-box;width:100%;min-height:44px' }); return [i, h('div', {}, h('label', { text: lbl }), i)]; };
    var a = mk('IP התחלה', '192.168.1.101'), u = mk('משתמש מצלמות', 'admin'), p = mk('סיסמת מצלמות');
    var fill = function(inp, val, force){ if (val == null || val === '') return; if (force || !inp.value || inp.dataset.auto === '1') { inp.value = val; inp.dataset.auto = '1'; } };
    var run = function(force){
      var base = camIpN(a[0].value), rows = lbox.querySelectorAll('.lrow');
      rows.forEach(function(r, i){ fill($('.lg-i', r), base == null ? null : camNIp(base + i), force); fill($('.lg-u', r), u[0].value.trim(), force); fill($('.lg-p', r), p[0].value.trim(), force); });
    };
    lbox.addEventListener('input', function(ev){ if (ev.target && ev.target.dataset) delete ev.target.dataset.auto; });
    [a[0], u[0], p[0]].forEach(function(i){ i.addEventListener('input', function(){ if (i === p[0] && passIn) passIn.value = p[0].value.trim(); run(false); }); });
    lbox._auto = run;
    return h('div', { class: 'camauto', style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px;align-items:end;margin:6px 0 14px;padding:12px 0;border-top:1px dashed var(--line,#d9e2ea)' },
      h('div', { style: 'grid-column:1/-1;font-weight:700', text: 'מילוי אוטומטי לכל המצלמות' }),
      a[1], h('div', {}, h('button', { class: 'btn sm', type: 'button', style: 'width:100%;min-height:44px;justify-content:center', text: 'מלא לכל המצלמות', on: { click: function(){ run(true); } } })),
      u[1], p[1]);
  }
