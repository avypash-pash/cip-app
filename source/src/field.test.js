// Run: node source/src/field.test.js
// No credentials, network, or real customers. Tests the actual source modules.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'field.js'),'utf8');
const ev=fs.readFileSync(path.join(__dirname,'ev.js'),'utf8');
const sales=fs.readFileSync(path.join(__dirname,'sales-visit.js'),'utf8');
class El {
  constructor(tag,attrs={}) {
    this.tagName=tag;this.children=[];this.parentNode=null;this.events={};this.dataset={};this.attrs={};this._text='';this.value='';this.disabled=false;this.checked=false;this.hidden=false;this.maxLength=-1;this.style={};
    for(const [k,v] of Object.entries(attrs)){
      if(k==='text')this.textContent=v;else if(k==='on')for(const [e,fn] of Object.entries(v))this.addEventListener(e,fn);else if(k==='class')this.className=v;else this.setAttribute(k,v);
    }
  }
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v);if(k==='value')this.value=String(v);if(k==='maxlength')this.maxLength=Number(v);if(k==='disabled')this.disabled=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,a)=>a.toUpperCase())]=String(v);}
  get isConnected(){return this.tagName==='document'||Boolean(this.parentNode?.isConnected)}
  set textContent(t){for(const c of this.children)c.parentNode=null;this.children=[];this._text=String(t);}
  get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
  append(...args){for(const x of args.flat()){if(x==null||x===false)continue;let c=x instanceof El?x:new El('text',{text:x});c.parentNode=this;this.children.push(c);}}
  remove(){if(this.parentNode){let p=this.parentNode;p.children=p.children.filter(x=>x!==this);this.parentNode=null;}}
  addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
  async fire(k){for(const fn of this.events[k]||[])await fn({target:this,currentTarget:this});}
  click(){return this.disabled?Promise.resolve():this.fire('click');}
  focus(){}
}
function all(e,p){return (p(e)?[e]:[]).concat(e.children.flatMap(x=>all(x,p)));}
function find(e,p){const r=all(e,p)[0];assert.ok(r,'element missing');return r;}
const today=new Date(2026,11,27,12).getTime(), local=new Map(), calls=[], notes=[];
class TestDate extends Date { constructor(...args){super(...(args.length?args:[today]));} static now(){return today;} }
const root=new El('document'), body=new El('body'), head=new El('head');root.append(head,body);
const legacyPanel=new El('div',{id:'hmEVp'}), legacyBox=new El('div',{id:'hmEV'});legacyPanel.append(legacyBox);body.append(legacyPanel);
const S={settings:new Map(),clients:new Map([['a',{id:'a',name:'לקוח א',visits:[{id:'old',at:today-10000,st:'inv',note:'ישן'}],payments:[{id:'p',amount:75}]}],['b',{id:'b',name:'לקוח ב'}]])};
const oldClient=JSON.stringify(S.clients.get('a'));
let position={coords:{latitude:32.08,longitude:34.8,accuracy:15}}, deny=false;
const geo={getCurrentPosition(ok,fail){deny?fail({code:1}):ok(position);}};
const localStorage={getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,String(v))};
const ctx={console,Date:TestDate,S,repo:null,LS:'field-board-v1',localStorage,window:{},navigator:{geolocation:geo},
 document:{head,body,createElement:tag=>new El(tag),getElementById:id=>all(root,x=>x.id===id)[0]||null,querySelectorAll:q=>q==='[data-fd-start]'?all(root,x=>x.dataset.fdStart):[],addEventListener(){}},
 h:(tag,attrs,...children)=>{let e=new El(tag,attrs);e.append(...children);return e;},
 toast:t=>notes.push(t),newId:(()=>{let c=0;return ()=>String(++c)})(),
 money:n=>'₪'+n,toDay:d=>d.toLocaleDateString('sv-SE'),toInput:d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),
 openClient:id=>calls.push(['openClient',id]),setInterval:()=>1,setTimeout,clearTimeout,dwRender(){},
 save:async(k,obj)=>{calls.push([k,obj.id]);S[k].set(obj.id,obj);localStorage.setItem(ctx.LS,JSON.stringify({settings:Array.from(S.settings.values())}));ctx.evRender();},
 remove:async(k,id)=>{calls.push(['remove',k,id]);S[k].delete(id);localStorage.setItem(ctx.LS,JSON.stringify({settings:Array.from(S.settings.values())}));ctx.evRender();},
 confirmBtn:(label,fn)=>ctx.h('button',{type:'button',text:label,on:{click:fn}}),
 renderAll:()=>ctx.evRender()
};
vm.createContext(ctx);vm.runInContext(ev+'\n'+sales+'\n'+code,ctx,{filename:'ev.js + field.js'});
const btn=(scope,txt)=>find(scope,x=>x.tagName==='button'&&x.textContent===txt);
const input=(scope,label)=>find(scope,x=>x.attrs['aria-label']===label);
const modal=()=>find(body,x=>x.id==='fdDialog');
const state=()=>Array.from(S.settings.values());
(async()=>{
  assert.equal(ctx.fieldClock(3661999),'01:01:01');
  assert.equal(ctx.fieldPosition({latitude:32,longitude:34,accuracy:121}),null);
  assert.equal(ctx.fieldPosition({latitude:NaN,longitude:34,accuracy:10}),null);
  assert.equal(ctx.fieldPosition({latitude:32.123456,longitude:34.987654,accuracy:9}).latitude,32.1235);
  const p=ctx.fieldPosition(position), site={...p,id:'site',kind:ctx.FVIS.site,clientId:'a'};
  assert.equal(ctx.fieldNearby(p,[site,{...site,clientId:'missing'}],S.clients).length,1);
  assert.equal(ctx.fieldNearby(p,[{...site,latitude:34}],S.clients).length,0);
  assert.equal(ctx.fieldNearby(p,[site,{...site,clientId:'b'}],S.clients).length,2);
  const r=ctx.fieldNewRecord('v','a',today-3600000);
  assert.equal(ctx.fieldElapsed(r,today),3600000);
  assert.throws(()=>ctx.fieldFinish(r,today,today-1,'abc','paid',12,today),/שעות/);
  assert.throws(()=>ctx.fieldFinish(r,today-100,today+1,'abc','paid',12,today),/שעות/);
  assert.throws(()=>ctx.fieldFinish(r,today-100,today,'','paid',12,today),/לתעד/);
  assert.throws(()=>ctx.fieldFinish(r,today-100,today,'עבודה','',12,today),/מצב/);
  assert.throws(()=>ctx.fieldFinish(r,today-100,today,'עבודה','paid','',today),/סכום/);
  assert.throws(()=>ctx.fieldFinish(r,today-100,today,'עבודה','paid','-1',today),/סכום/);
  assert.equal(ctx.fieldFinish(r,today-100,today,'עבודה','inv','',today).amt,null);
  assert.equal(ctx.fieldFinish(r,today-100,today,'עבודה','warranty',400,today).amt,null);
  const cross={...r,startAt:new Date(2026,11,26,23).getTime(),endAt:new Date(2026,11,27,1).getTime(),st:'none'};
  assert.equal(ctx.fieldDayTotal([cross],today),3600000);
  assert.equal(ctx.fieldDayTotal([r],today),0);
  // Integration: existing legacy record is still rendered; no data writes on render.
  ctx.evRender();
  assert.match(legacyBox.textContent,/תועד ידנית/);assert.equal(S.clients.get('a').visits[0].note,'ישן');assert.equal(calls.length,0);
  await btn(legacyBox,'כניסה ללקוח').click();
  assert.equal(calls.length,0);
  let m=modal();
  assert.equal(btn(m,'התחל ביקור').disabled,true);
  // denied microphone is usable via typing.
  await btn(m,'הכתב').click();assert.match(m.textContent,/להקליד/);
  let q=input(m,'שם לקוח');q.value='לקוח א';await q.fire('input');
  await btn(m,'לקוח א').click();input(m,'מטרת הביקור').value='sales';await btn(m,'התחל ביקור').click();
  assert.equal(state().length,1);assert.equal(state()[0].visitPurpose,'sales');
  assert.ok(all(legacyBox,x=>x.tagName==='a'&&x.attrs.href?.includes('mode=start')).length);assert.equal(state()[0].endAt,null);
  assert.equal(state()[0].clientId,'a');assert.equal(state().some(v=>v.kind===ctx.FVIS.site),false);
  assert.equal(btn(legacyBox,'כניסה ללקוח').disabled,true);
  assert.ok(all(legacyBox,x=>x.dataset.fdStart).length);
  // close visit requires both work and payment state, amount compulsory for paid.
  await btn(legacyBox,'יציאה מלקוח').click();m=modal();
  assert.ok(all(m,x=>x.tagName==='a'&&x.attrs.href?.includes('mode=stop')).length);
  await btn(m,'שמור וסגור ביקור').click();assert.match(m.textContent,/יש לתעד/);
  assert.equal(state()[0].endAt,null);
  let work=input(m,'מה בוצע אצל הלקוח');work.value='התקנתי מצלמות <img src=x onerror=alert(1)>';
  await btn(m,'שמור וסגור ביקור').click();assert.match(m.textContent,/בחר מצב/);
  input(m,'מצב תשלום').value='paid';await btn(m,'שמור וסגור ביקור').click();assert.match(m.textContent,/סכום ששולם/);
  input(m,'סכום בשקלים').value='650';await btn(m,'שמור וסגור ביקור').click();
  assert.equal(state().length,1);assert.ok(Number.isFinite(state()[0].endAt));assert.equal(state()[0].st,'paid');assert.equal(state()[0].amt,650);assert.equal(state()[0].visitPurpose,'sales');
  assert.equal(JSON.stringify(S.clients.get('a')),oldClient);
  const savedRow=ctx.fieldVisitRow(state()[0]);
  assert.match(savedRow.textContent,/<img src=x onerror=alert\(1\)>/);
  assert.equal(all(savedRow,x=>x.tagName==='img').length,0);
  assert.match(ctx.fieldEveningInfo().textContent,/כבר רשומים/);
  // Explicit permission for site saving; check-in and subsequent site suggestion.
  await btn(legacyBox,'כניסה ללקוח').click();m=modal();
  await btn(m,'לקוח ב').click();find(m,x=>x.attrs.type==='checkbox').checked=true;await btn(m,'התחל ביקור').click();
  assert.equal(state().filter(x=>x.kind===ctx.FVIS.site).length,1);
  await btn(legacyBox,'יציאה מלקוח').click();m=modal();
  input(m,'מה בוצע אצל הלקוח').value='טיפול באחריות';input(m,'מצב תשלום').value='warranty';await btn(m,'שמור וסגור ביקור').click();
  await btn(legacyBox,'כניסה ללקוח').click();m=modal();
  assert.ok(all(m,x=>x.tagName==='button'&&x.textContent.includes('לקוח ב · קרוב למיקום')).length);
  await btn(m,'ביטול').click();
  // Denied GPS: manual selection still works; no new coordinates stored.
  deny=true;await btn(legacyBox,'כניסה ללקוח').click();m=modal();
  assert.match(m.textContent,/אין גישה למיקום/);assert.equal(find(m,x=>x.attrs.type==='checkbox').disabled,true);
  await btn(m,'לקוח א').click();await btn(m,'התחל ביקור').click();
  assert.equal(ctx.fieldActive().length,1);
  // Simulated reload: timestamps remain durable; one active visit shown.
  S.settings=new Map(JSON.parse(localStorage.getItem(ctx.LS)).settings.map(x=>[x.id,x]));
  assert.equal(ctx.fieldActive().length,1);ctx.evRender();assert.equal(btn(legacyBox,'כניסה ללקוח').disabled,true);
  assert.match(ctx.fieldEveningInfo().textContent,/עדיין פתוחים/);
  // Real sync error must not claim success.
  ctx.repo={settings:{doc:()=>({set:()=>Promise.reject(new Error('denied'))})}};
  await assert.rejects(ctx.fieldStore({...r,id:'err'}),/השמירה נכשלה/);
  assert.equal(S.settings.has('err'),false);ctx.repo=null;
  // Client-card history associates records by stable ID, not a duplicate name.
  let logList=new El('ul',{id:'logList'});body.append(logList);
  ctx.fieldClientHistory(S.clients.get('a'));
  assert.match(logList.textContent,/יומן שטח: 2 ביקורים/);
  await btn(logList,'היסטוריית ביקורים').click();
  assert.match(modal().textContent,/לקוח א/);
  assert.doesNotMatch(modal().textContent,/לקוח ב/);
  await btn(modal(),'ביטול').click();
  // Simulate the local Firestore snapshot and delayed server acknowledgement.
  ctx.setTimeout=(fn,ms)=>setTimeout(fn,ms===2500?5:ms);
  let resolves=[];
  ctx.repo={settings:{doc:id=>({set:obj=>{S.settings.set(id,obj);return new Promise(resolve=>resolves.push(resolve));}})}};
  const off=ctx.fieldNewRecord('offline','b',today-60000);
  assert.equal(await ctx.fieldStore(off),'pending');
  const offClosed=ctx.fieldFinish(off,off.startAt,today,'תוקן','inv','',today);
  assert.equal(await ctx.fieldStore(offClosed),'pending');
  resolves[0]();await new Promise(r=>setTimeout(r,0));
  assert.equal(S.settings.get('offline').endAt,today);
  assert.equal(ctx.FVIS.pending.has('offline'),true);
  resolves[1]();await new Promise(r=>setTimeout(r,0));
  assert.equal(ctx.FVIS.pending.has('offline'),false);ctx.repo=null;
  assert.ok(calls.every(x=>x[0]==='settings'));
  assert.equal(JSON.stringify(S.clients.get('a')),oldClient);
  console.log('C.I.P Field: validation, GPS/denial, optional location, timed entry/exit, report enforcement, local reload, legacy visits, escaping, payment isolation and cloud rejection passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
