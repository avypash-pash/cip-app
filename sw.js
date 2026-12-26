self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
/* עבודה בלי אינטרנט: רשת קודם (תמיד הגרסה העדכנית), ואם אין חיבור, העותק האחרון שנשמר */
var CIP_CACHE = 'cip-shell-v1';
self.addEventListener('fetch',function(e){
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  var page = r.mode === 'navigate' || /\.html$/.test(u.pathname) || u.pathname === '/' || /\/$/.test(u.pathname);
  e.respondWith((page ? fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r)).then(function(res){
    if (res && res.ok && res.type === 'basic') { var c = res.clone(); caches.open(CIP_CACHE).then(function(k){ k.put(r.mode === 'navigate' ? u.pathname : r, c); }).catch(function(){}); }
    return res;
  }).catch(function(){
    return caches.match(r.mode === 'navigate' ? u.pathname : r).then(function(m){
      return m || (r.mode === 'navigate' ? caches.match('/index.html').then(function(x){ return x || caches.match('/'); }) : Response.error());
    });
  }));
});
self.addEventListener('push',function(e){
  var d = {};
  try { var j = e.data ? e.data.json() : {}; d = j.data || j.notification || j || {}; } catch (x) { try { d = { body: e.data.text() }; } catch (y) {} }
  e.waitUntil(self.registration.showNotification(d.title || 'C.I.P', {
    body: d.body || '', icon: 'logo-192.png', badge: 'logo-64.png', lang: 'he', dir: 'rtl',
    tag: d.tag || 'cip', renotify: true, requireInteraction: d.tag === 'cip-service', vibrate: d.tag === 'cip-service' ? [300, 150, 300, 150, 300] : undefined, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) return list[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
