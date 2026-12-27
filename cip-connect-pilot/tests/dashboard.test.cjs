const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
  const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
  const page=await browser.newPage({viewport:{width:1360,height:980}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const network=[];page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto(url);
  assert.equal(await page.locator('.brand-logo').evaluate(img=>img.complete&&img.naturalWidth>0),true);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--navy').trim()),'#002e3c');
  assert.equal(await page.locator('.item').count(),5);
  assert.equal(await page.locator('#m-unknown').textContent(),'3');
  assert.equal(await page.locator('#m-outgoing').textContent(),'2');
  await page.locator('[data-filter="unknown"]').click();assert.equal(await page.locator('.item').count(),3);
  await page.locator('#search').fill('מצלמה');assert.equal(await page.locator('.item').count(),1);
  await page.locator('#search').fill('');await page.locator('#category').selectOption('תשלום / מסמכים');assert.equal(await page.locator('.item').count(),1);
  await page.locator('#category').selectOption('');await page.locator('[data-filter="all"]').click();
  await page.locator('#sort').selectOption('old');assert.match(await page.locator('.item-title b').first().textContent(),/ה׳/);
  await page.locator('#sort').selectOption('new');await page.screenshot({path:'/tmp/cip-connect-desktop.png',fullPage:true});
  await page.setViewportSize({width:400,height:850});await page.screenshot({path:'/tmp/cip-connect-mobile.png',fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  // Native adapter: externally supplied text must not create executable markup.
  const nativePage=await browser.newPage({viewport:{width:400,height:850}});
  await nativePage.addInitScript(()=>{
    window.commands=[];
    window.nativeStatus={mode:'native',access:true,listenerConnected:true,storageReady:true,enabled:true,rows:[{name:'לקוח מבחן',body:'<img src=x onerror=alert(1)>',time:Date.now()-2000,outgoing:false,active:false,category:'הודעה'}],stats:{incoming:1,groups:5}};
    window.CIPNative={snapshot:()=>JSON.stringify(window.nativeStatus),command:x=>window.commands.push(x)};
  });
  await nativePage.goto(url);assert.equal(await nativePage.locator('#mode').textContent(),'מקומי בטלפון');
  assert.equal(await nativePage.locator('.message').textContent(),'<img src=x onerror=alert(1)>');
  assert.equal(await nativePage.locator('.message img').count(),0);
  assert.match(await nativePage.locator('.evidence-note').textContent(),/לא ניתן לקבוע/);
  await nativePage.getByRole('button',{name:'השהיית המעקב'}).click();
  assert.deepEqual(await nativePage.evaluate(()=>window.commands),['pause']);
  const status=async changes=>{
    await nativePage.evaluate(changes=>Object.assign(window.nativeStatus,changes),changes);
    await nativePage.locator('#refresh').click();
  };
  // DB failure must preserve a granted permission and hide fictitious zero metrics.
  await status({access:true,listenerConnected:true,storageReady:false,enabled:false});
  assert.match(await nativePage.locator('#connection-title').textContent(),/הרשאה אושרה.*תקלה באחסון/);
  assert.equal(await nativePage.locator('#m-all').textContent(),'—');
  assert.equal(await nativePage.getByRole('button',{name:'פתיחת הגדרות הרשאה'}).count(),0);
  assert.equal(await nativePage.getByRole('button',{name:'הפעלת ניסיון'}).count(),0);
  await status({access:true,listenerConnected:false,storageReady:true,enabled:false});
  assert.match(await nativePage.locator('#connection-title').textContent(),/הרשאה אושרה.*ממתין לחיבור/);
  assert.equal(await nativePage.getByRole('button',{name:'הפעלת ניסיון'}).count(),0);
  await status({access:null,listenerConnected:null,storageReady:null,enabled:null});
  assert.match(await nativePage.locator('#connection-title').textContent(),/לא ניתן לבדוק/);
  assert.equal(await nativePage.locator('#m-all').textContent(),'—');
  await status({access:false,listenerConnected:false,storageReady:true,enabled:false});
  assert.match(await nativePage.locator('#connection-title').textContent(),/טרם ניתנה הרשאה/);
  await nativePage.getByRole('button',{name:'פתיחת הגדרות הרשאה'}).click();
  await status({access:true,listenerConnected:true,storageReady:true,enabled:false});
  await nativePage.getByRole('button',{name:'הפעלת ניסיון'}).click();
  assert.deepEqual(await nativePage.evaluate(()=>window.commands),['pause','permission','enable']);
  // A broken bridge must not display a denied permission or demo data.
  await nativePage.evaluate(()=>{window.CIPNative.snapshot=()=>{throw Error('bridge');};});
  await nativePage.locator('#refresh').click();
  assert.match(await nativePage.locator('#connection-title').textContent(),/לא ניתן לבדוק/);
  assert.equal(await nativePage.locator('.item').count(),0);
  assert.equal(errors.length,0);assert.equal(network.length,0);
  await browser.close();
  console.log('HTML: desktop, mobile, filters, sorting, native adapter, safe text, offline network checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
