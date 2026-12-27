// Lightweight state regression: runs the actual inline script in a minimal DOM
// stub, without browser dependencies. Layout and Android API tests are separate.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../web/index.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class Element {
  constructor(tag){this.tag=tag;this.value='';this.children=[];this.textContent='';this.events={};this.classList={toggle(){}};}
  addEventListener(name,fn){this.events[name]=fn;}
  setAttribute(){}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  click(){this.events.click?.();}
  set innerHTML(_){throw new Error('unexpected innerHTML write');}
}
function run(initial){
 const nodes=new Map(),commands=[];
 const get=id=>{if(!nodes.has(id))nodes.set(id,new Element('id'));return nodes.get(id);};
 get('sort').value='new';
 const window=initial?{CIPNative:{snapshot:()=>JSON.stringify(initial),command:c=>commands.push(c)}}:{};
 const context={window,document:{getElementById:get,createElement:tag=>new Element(tag),querySelectorAll:()=>[]},setInterval:()=>{}};
 vm.runInNewContext(script,context);
 const text=id=>String(get(id).textContent);
 const buttons=()=>get('controls').children.filter(e=>e.tag==='button');
 const button=label=>buttons().find(e=>e.textContent===label);
 const change=fields=>{Object.assign(initial,fields);get('refresh').click();};
 return {window,get,text,button,change,commands};
}
const n=run({mode:'native',access:true,listenerConnected:true,storageReady:true,enabled:false,
 rows:[{name:'מבחן',body:'<img src=x onerror=alert(1)>',time:Date.now(),outgoing:false,active:false}],stats:{}});
assert.equal(n.text('m-all'),'1');
assert.match(n.text('connection-title'),/בהשהיה/);
assert.ok(n.button('הפעלת ניסיון'));
n.button('הפעלת ניסיון').click();
assert.deepEqual(n.commands,['enable']);
n.change({enabled:true});assert.match(n.text('connection-title'),/מופעל/);
n.button('השהיית המעקב').click();
assert.deepEqual(n.commands,['enable','pause']);
n.change({storageReady:false});
assert.match(n.text('connection-title'),/הרשאה אושרה.*תקלה באחסון/);
assert.match(n.text('connection-text'),/מאזין מחובר/);
assert.equal(n.text('m-all'),'—');assert.equal(n.button('פתיחת הגדרות הרשאה'),undefined);
assert.ok(n.button('השהיית המעקב')); // User can pause even in a storage failure.
n.change({enabled:false});assert.equal(n.button('הפעלת ניסיון'),undefined);
n.change({storageReady:true,listenerConnected:false});
assert.match(n.text('connection-title'),/הרשאה אושרה.*ממתין לחיבור/);
assert.equal(n.button('הפעלת ניסיון'),undefined);
n.change({access:false});assert.match(n.text('connection-title'),/טרם ניתנה הרשאה/);
n.button('פתיחת הגדרות הרשאה').click();assert.deepEqual(n.commands,['enable','pause','permission']);
n.change({access:null});assert.match(n.text('connection-title'),/לא ניתן לבדוק/);
assert.equal(n.button('פתיחת הגדרות הרשאה'),undefined);
n.window.CIPNative.snapshot=()=>{throw new Error('bridge error');};
n.get('refresh').click();assert.match(n.text('connection-title'),/לא ניתן לבדוק/);
assert.equal(n.text('m-all'),'—');assert.equal(n.text('mode'),'מקומי בטלפון');
assert.equal(n.get('list').children.length,1);
assert.match(n.get('list').children[0].children[0].textContent,/אינם זמינים/);
n.window.CIPNative.snapshot=()=>JSON.stringify({mode:'demo',rows:[]});
n.get('refresh').click();assert.equal(n.text('mode'),'מקומי בטלפון');
// Standalone demonstration and existing authenticated host contract still work.
const demo=run();assert.equal(demo.text('mode'),'הדגמה');assert.equal(demo.text('m-all'),'5');
assert.equal(demo.window.CIPConnectDashboard.renderSnapshot({rows:[],stats:{}}),true);
assert.equal(demo.text('mode'),'מערכת מחוברת');assert.equal(demo.text('m-all'),'0');
console.log('Passed native permission/listener/storage, bridge failure, pause/enable and demo/host state regression tests.');
