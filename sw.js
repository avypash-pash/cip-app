self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(){});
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
