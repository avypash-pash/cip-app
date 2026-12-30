(function(){
  var CID = '__CID__', SCOPE = 'https://www.googleapis.com/auth/drive';
  var tok = null, exp = 0, gisReady = null;
  try { var sv = JSON.parse(sessionStorage.getItem('cip-gt') || 'null'); if (sv && sv.exp > Date.now() + 60000) { tok = sv.t; exp = sv.exp; } } catch (e) {}
  function has(){ return !!tok && Date.now() < exp - 30000; }
  function loadGIS(){
    if (gisReady) return gisReady;
    gisReady = new Promise(function(res, rej){
      if (window.google && google.accounts && google.accounts.oauth2) return res();
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function(){ res(); }; s.onerror = function(){ gisReady = null; rej({ code: 'gauth' }); };
      document.head.appendChild(s);
    });
    return gisReady;
  }
  var lastFail = 0, inflight = null;
  function connect(){
    if (inflight) return inflight;
    inflight = connect0().then(function(r){ inflight = null; return r; }, function(e){ inflight = null; lastFail = Date.now(); throw e; });
    return inflight;
  }
  function connect0(){
    return loadGIS().then(function(){ return new Promise(function(res, rej){
      var done = false;
      var c = google.accounts.oauth2.initTokenClient({ client_id: CID, scope: SCOPE,
        callback: function(r){
          if (done) return; done = true;
          if (!r || r.error || !r.access_token) return rej({ code: 'gauth' });
          tok = r.access_token; exp = Date.now() + (Number(r.expires_in) || 3600) * 1000;
          try { sessionStorage.setItem('cip-gt', JSON.stringify({ t: tok, exp: exp })); localStorage.setItem('cip-gd', '1'); } catch (e) {}
          try { fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', { headers: { Authorization: 'Bearer ' + tok } }).then(function(x){ return x.json(); }).then(function(j){ var em = j && j.user && j.user.emailAddress; if (em) localStorage.setItem('cip-gh', em); }).catch(function(){}); } catch (e) {}
          res();
        },
        error_callback: function(){ if (!done) { done = true; rej({ code: 'gauth' }); } } });
      var seen = false; try { seen = localStorage.getItem('cip-gd') === '1'; } catch (e) {}
      var hint = ''; try { hint = localStorage.getItem('cip-gh') || ''; } catch (e) {}
      var o = { prompt: seen ? '' : 'consent' }; if (hint) o.hint = hint;
      c.requestAccessToken(o);
    }); });
  }
  function active(){ try { return !!(navigator.userActivation && navigator.userActivation.isActive); } catch (e) { return false; } }
  var wantAuth = false, trying = false, lastTry = 0, lastBad = false;
  async function ensure(){
    if (has()) return;
    if (!active()) { wantAuth = true; throw { code: 'gauth' }; }
    if (Date.now() - lastFail < 15000) throw { code: 'gauth' };
    await connect();
  }
  /* הטוקן של גוגל תקף שעה בלבד וחידושו דורש לחיצה. לכן בלחיצה הראשונה אחרי שפג, אם יש סנכרון או גיבוי שממתין, מתחברים מחדש אוטומטית וממשיכים */
  function seenBefore(){ try { return localStorage.getItem('cip-gd') === '1'; } catch (e) { return false; } }
  function dirtyNow(){ try { return localStorage.getItem('cip-drive-dirty') === '1'; } catch (e) { return false; } }
  function auto(){
    if (trying || has() || !seenBefore() || !(wantAuth || dirtyNow())) return;
    if (Date.now() - lastTry < (lastBad ? 7200000 : 1800000)) return;
    trying = true; lastTry = Date.now();
    connect().then(function(){ trying = false; wantAuth = false; lastTry = 0; lastBad = false; try { window.dispatchEvent(new Event('cip-drive-ok')); } catch (e) {} }, function(){ trying = false; lastBad = true; });
  }
  ['pointerup', 'click', 'keydown'].forEach(function(ev){ document.addEventListener(ev, auto, true); });
  async function api(url, opt){
    await ensure();
    opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + tok }, opt.headers || {});
    var r;
    try { r = await fetch(url, opt); } catch (e) { throw { code: 'server_unavailable' }; }
    if (r.status === 401 || r.status === 403) { var t = ''; try { t = await r.text(); } catch (e) {} if (r.status === 401 || /insufficient|expired|invalid_token/i.test(t)) { tok = null; try { sessionStorage.removeItem('cip-gt'); } catch (e) {} throw { code: 'gauth' }; } throw { code: 'tool_error', status: r.status, text: t }; }
    if (!r.ok) throw { code: 'tool_error', status: r.status };
    return r;
  }
  function q2(q){
    return String(q || '')
      .replace(/\btitle\s+contains\b/g, 'name contains')
      .replace(/\btitle\s*=/g, 'name =')
      .replace(/parentId\s*=\s*'((?:[^'\\]|\\.)*)'/g, "'$1' in parents");
  }
  function bytesOf(inp){
    if (inp.textContent != null) return new TextEncoder().encode(String(inp.textContent));
    var b = inp.base64Content != null ? inp.base64Content : inp.content;
    if (b && b.$file) return b.$file.data instanceof ArrayBuffer ? new Uint8Array(b.$file.data) : b.$file.data;
    if (typeof b === 'string') { var bin = atob(b), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
    return null;
  }
  var GFOLDER = 'application/vnd.google-apps.folder';
  var tools = {
    search_files: async function(inp){
      var u = 'https://www.googleapis.com/drive/v3/files?fields=' + encodeURIComponent('files(id,name,mimeType,modifiedTime,webViewLink)') + '&pageSize=' + (inp.pageSize || 20) + '&q=' + encodeURIComponent(q2(inp.query));
      if (inp.orderBy) u += '&orderBy=' + encodeURIComponent(inp.orderBy);
      var j = await (await api(u)).json();
      return { payload: { files: (j.files || []).map(function(f){ return { id: f.id, title: f.name, mimeType: f.mimeType, modifiedTime: f.modifiedTime, viewUrl: f.webViewLink }; }) } };
    },
    create_file: async function(inp){
      var mt = inp.contentMimeType || 'application/octet-stream';
      var meta = { name: inp.title };
      if (inp.parentId) meta.parents = [inp.parentId];
      var f;
      if (mt === GFOLDER) {
        meta.mimeType = GFOLDER;
        f = await (await api('https://www.googleapis.com/drive/v3/files?fields=id,webViewLink', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(meta) })).json();
      } else {
        var data = bytesOf(inp) || new Uint8Array(0);
        if (inp.disableConversionToGoogleType === false) {
          if (/spreadsheetml/.test(mt) || mt === 'text/csv') meta.mimeType = 'application/vnd.google-apps.spreadsheet';
        }
        var bd = 'cipb' + Math.random().toString(36).slice(2);
        var body = new Blob(['--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bd + '\r\nContent-Type: ' + mt + '\r\n\r\n', data, '\r\n--' + bd + '--']);
        f = await (await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body: body })).json();
      }
      return { payload: { id: f.id, viewUrl: f.webViewLink } };
    },
    download_file_content: async function(inp){
      var r = await api('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(inp.fileId) + '?alt=media');
      return { payload: await r.text() };
    },
    trash_file: async function(inp){
      await api('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(inp.fileId), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
      return { payload: { ok: true } };
    }
  };
  window.GDRV = { has: has, connect: connect, api: api, exp: function(){ return exp; }, seen: seenBefore };
  window.CIP_MCP = {
    listTools: async function(){ return { fileArgs: true }; },
    callTool: async function(server, tool, inp){
      if (server !== 'Google Drive' || !tools[tool]) throw { code: 'not_supported' };
      return tools[tool](inp || {});
    }
  };
  loadGIS().catch(function(){});
})();
