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

/* Web Share Target: local, short-lived in-memory handoff only; never cache or fetch audio.
   Existing text sharing remains routed through share.js. */
const CIP_SALES_SHARE_LIMIT=60*1024*1024, CIP_SALES_SHARE_TTL=120000;
let cipSalesPending=null;
function cipDropShare(){
  if(cipSalesPending){const p=cipSalesPending;cipSalesPending=null;p.done?.();}
}
function cipShareAudio(form){
  const clips=form.getAll('audio');
  if(!clips.length){if(String(form.get('text')||'').startsWith('CIP-SALES-RECEIPT:'))throw Error('missing audio');return null;}
  const pattern=/^CIP-Sales-(cip-field-visit-[A-Za-z0-9_-]{1,140})--segment-[0-9]{3}\.m4a$/;
  const receipt=/^CIP-SALES-RECEIPT:([a-f0-9]{64}):([0-9.,]{1,400})$/.exec(String(form.get('text')||''));
  if(!receipt||clips.length>20)throw Error('invalid share');
  let visit='',total=0;const seen=new Set(),manifest=[];
  for(const clip of clips){
    const m=typeof clip.name==='string'&&pattern.exec(clip.name);
    if(!m||!Number.isSafeInteger(clip.size)||clip.size<16||clip.size>6*1024*1024||seen.has(clip.name)||visit&&visit!==m[1])throw Error('invalid clip');
    visit=m[1];seen.add(clip.name);total+=clip.size;manifest.push(clip.name.slice(-7,-4)+'.'+clip.size);
  }
  if(total>CIP_SALES_SHARE_LIMIT||manifest.sort().join(',')!==receipt[2].split(',').sort().join(','))throw Error('incomplete audio set');
  return {visit,receipt:receipt[1],clips};
}
async function cipHandleShare(request){
  const dest=new URL('/',self.location.origin);
  try{
    const origin=request.headers.get('origin');
    if(origin&&origin!=='null'&&origin!==self.location.origin)throw Error('wrong origin');
    const len=Number(request.headers.get('content-length'));
    if(len>CIP_SALES_SHARE_LIMIT+65536)throw Error('too much audio');
    const form=await request.formData(), share=cipShareAudio(form);
    if(share){
      const id=crypto.randomUUID();
      // Single pending share; replacement/timeout drops all references.
      cipDropShare();
      let done;const lifetime=new Promise(resolve=>{done=resolve;});
      cipSalesPending={...share,id,expires:Date.now()+CIP_SALES_SHARE_TTL,lifetime,done};
      setTimeout(()=>{if(cipSalesPending?.id===id)cipDropShare();},CIP_SALES_SHARE_TTL);
      dest.searchParams.set('saleShare',id);
    }else{
      dest.searchParams.set('share','1');
      for(const [k,max] of [['title',200],['text',4000],['url',500]])dest.searchParams.set(k,String(form.get(k)||'').slice(0,max));
    }
  }catch(e){dest.searchParams.set('saleShare','invalid');}
  return Response.redirect(dest.href,303);
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.origin===self.location.origin&&u.pathname==='/cip-share-target'){
    const response=cipHandleShare(e.request);
    e.respondWith(response);
    e.waitUntil(response.then(()=>cipSalesPending?.lifetime));
  }
});
self.addEventListener('message',e=>{
  const d=e.data,port=e.ports?.[0];
  if(!port||d?.type!=='cip-sales-claim'||!e.source?.url)return;
  const u=new URL(e.source.url), p=cipSalesPending;
  if(u.origin!==self.location.origin||u.pathname!=='/'||u.searchParams.get('saleShare')!==d.id||!p||p.id!==d.id||Date.now()>=p.expires){
    if(p&&Date.now()>=p.expires)cipDropShare();
    port.postMessage({ok:false});return;
  }
  cipDropShare();
  port.postMessage({ok:true,visit:p.visit,receipt:p.receipt,clips:p.clips});
});
