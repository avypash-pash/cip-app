// Run: node source/src/oneclick.test.js
// No live Firebase, real customers, or external accounting calls.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const files=x=>fs.readFileSync(path.join(__dirname,x),'utf8');
const sales=files('sales-visit.js'),field=files('field.js'),one=files('oneclick.js'),fb=files('fb.js');
const bridge=fb.slice(fb.indexOf('function oneDocId('),fb.indexOf('window.FBX = {'));
const now=new Date(2026,11,27,12).getTime(), visitId='cip-field-visit-test1', cid='client1';
const root='owners/demo/';
const clone=x=>JSON.parse(JSON.stringify(x));
const day=d=>d.toLocaleDateString('sv-SE');
const init=()=>{
 const v={id:visitId,kind:'cip-field-visit-v1',clientId:cid,startAt:now-7200000,endAt:null,st:'',note:'',updatedAt:now-7200000};
 const c={id:cid,name:'לקוח דוגמה',status:'תואם התקנה',cpToken:'portal-token',gear:[{t:'מצלמה',d:false},{t:'מקליט',d:false}],payments:[{id:'existing',amount:200}],work:[],documents:[{id:'preserve'}],sensitive:'unchanged'};
 const tasks={t1:{id:'t1',clientId:cid,title:'התקנה',done:false,repeat:''},'sr-s1':{id:'sr-s1',clientId:cid,title:'קריאת שירות',done:false,repeat:''},unrelated:{id:'unrelated',clientId:'other',title:'אחר',done:false}};
 const service={id:'s1',token:'portal-token',desc:'תקלה',status:'handling'}, project={id:'p1',clientId:cid,name:'פרויקט',status:'פעיל',lines:[{cost:950}]};
 return new Map([[root+'settings/'+visitId,v],[root+'clients/'+cid,c],...Object.values(tasks).map(t=>[root+'tasks/'+t.id,t]),['clientReqs/s1',service],[root+'projects/p1',project]]);
};
function req(pay=true){return {visitId,clientId:cid,expectedAt:now-7200000,now,workDay:day(new Date(now)),report:{startAt:now-7200000,endAt:now,note:'התקנתי מצלמה וטיפלתי בתקלה',st:'paid',amt:650},work:true,install:true,warranty:true,clientStatus:'תואם התקנה',payment:pay,taskIds:['t1','sr-s1'],taskTitles:{t1:'התקנה','sr-s1':'קריאת שירות'},serviceNotes:{s1:'תקלה'},gear:[{index:0,text:'מצלמה'}],projectId:'p1',projectName:'פרויקט',follow:{title:'המשך טיפול',due:'2026-12-28T10:00'},draft:{type:'305',net:null}};}
function fixture(){
 const db=init(), calls=[], pending={rejectCommit:false,replay:false};let txCount=0;
 const snapshot=ref=>{const item=db.get(ref);return {id:ref.split('/').pop(),exists:()=>!!item,data:()=>clone(item)}};
 const ctx={console,Date,Map,Set,Number,Array,Object,JSON,Promise,Error,Math,String,toDay:day,cur:{uid:'demo'},fs:{},doc:(_,ref)=>ref,runTransaction:async(_,fn)=>{
    txCount++;
    async function attempt(){
      const writes=[];
      const tx={get:async ref=>{assert.equal(writes.length,0,'must read before writes');return snapshot(ref);},update:(ref,value)=>{assert.ok(db.has(ref),'cannot update missing doc');writes.push(['update',ref,clone(value)]);},set:(ref,value)=>writes.push(['set',ref,clone(value)])};
      const result=await fn(tx);return {writes,result};
    }
    if(pending.replay)await attempt(); // Firestore may re-run the pure transaction callback.
    let {writes,result}=await attempt();
    if(pending.rejectCommit)throw new Error('simulated commit failure');
    for(const [op,ref,value] of writes){calls.push({op,ref,value});db.set(ref,op==='set'?value:{...db.get(ref),...value});}
    return result;
 }, setTimeout,clearTimeout};
 vm.createContext(ctx);vm.runInContext(sales+'\n'+field+'\n'+one+'\n'+bridge,ctx);
 const run=(r=req(),derive=state=>ctx.onePlan(state,r))=>ctx.oneCommit(r,derive);
 const get=(s)=>db.get(s);
 return {ctx,db,calls,pending,run,get,txCount:()=>txCount};
}
(async()=>{
 // Reproduce the old bug conditions, now with one atomic transaction.
 let a=fixture(), original=JSON.stringify([...a.db]);a.pending.rejectCommit=true;
 await assert.rejects(a.run(),/simulated commit failure/);assert.equal(JSON.stringify([...a.db]),original);assert.equal(a.calls.length,0);
 a.pending.rejectCommit=false;a.pending.replay=true;
 let r=await a.run();assert.equal(r.already,false);
 let v=a.get(root+'settings/'+visitId), c=a.get(root+'clients/'+cid);
 assert.equal(v.pay,true);assert.equal(v.oneApplied.payment,true);assert.equal(c.payments.length,2);assert.equal(c.payments[1].sourceVisitId,visitId);assert.equal(c.payments[1].amount,650);
 assert.equal(c.work.length,1);assert.equal(c.work[0].h,2);assert.equal(c.work[0].sourceVisitId,visitId);
 assert.equal(c.gear[0].d,true);assert.equal(c.gear[1].d,false);
 assert.equal(c.status,'התקנה הושלמה');assert.equal(c.warMonths,24);assert.equal(c.installDate,day(new Date(now)));
 assert.equal(c.sensitive,'unchanged');assert.equal(c.documents[0].id,'preserve');
 assert.equal(a.get(root+'tasks/t1').done,true);assert.equal(a.get(root+'tasks/sr-s1').status,'קריאת שירות נסגרה');assert.equal(a.get('clientReqs/s1').status,'done');assert.equal(a.get(root+'tasks/unrelated').done,false);
 assert.equal(a.get(root+'projects/p1').status,'הסתיים');assert.equal(a.get(root+'projects/p1').lines[0].cost,950);assert.equal(a.get(root+'tasks/one-follow-'+visitId).sourceVisitId,visitId);
 assert.equal(v.oneApplied.draft.net,null);assert.equal(v.oneApplied.draft.type,'305');
 const beforeRetry=JSON.stringify([...a.db]), count=a.calls.length;
 assert.equal((await a.run()).already,true);assert.equal(JSON.stringify([...a.db]),beforeRetry);assert.equal(a.calls.length,count);
 // A second click with a modified amount must not run again.
 let changed=req();changed.report.amt=999;assert.equal((await a.run(changed)).already,true);assert.equal(a.get(root+'clients/'+cid).payments.length,2);
 // If the ledger marker already exists, reuse exactly that payment, never append.
 let b=fixture();b.get(root+'clients/'+cid).payments.push({id:'one-pay-'+visitId,sourceVisitId:visitId,amount:650});
 await b.run();assert.equal(b.get(root+'clients/'+cid).payments.length,2);
 let mismatch=fixture();mismatch.get(root+'clients/'+cid).payments.push({id:'one-pay-'+visitId,sourceVisitId:visitId,amount:700});
 await assert.rejects(mismatch.run(),/תשלום אחר/);assert.equal(mismatch.calls.length,0);
 // No payment without the explicit checkbox.
 let nopay=fixture();await nopay.run(req(false));assert.equal(nopay.get(root+'clients/'+cid).payments.length,1);assert.equal(nopay.get(root+'settings/'+visitId).pay,undefined);
 // Sales outcome is owner-reported and never creates a task or payment by itself.
 let sv=fixture();sv.get(root+'settings/'+visitId).visitPurpose='sales';let sr=req(false);sr.report.st='none';sr.report.amt=null;sr.report.salesOutcome='followup';sr.work=false;sr.install=false;sr.warranty=false;sr.taskIds=[];sr.gear=[];sr.projectId='';sr.follow=null;sr.draft=null;
 await sv.run(sr);assert.equal(sv.get(root+'settings/'+visitId).salesOutcome,'followup');assert.equal(sv.get(root+'tasks/one-follow-'+visitId),undefined);assert.equal(sv.get(root+'clients/'+cid).payments.length,1);
 let invalid=fixture();await assert.rejects(invalid.run(sr),/תוצאת פגישה/);assert.equal(invalid.calls.length,0);
 // Existing warranty, terms and date are preserved.
 let warranty=fixture(), w=warranty.get(root+'clients/'+cid);w.installDate='2025-01-01';w.warMonths=36;w.hasSvc=false;
 await warranty.run(req(false));assert.equal(warranty.get(root+'clients/'+cid).installDate,'2025-01-01');assert.equal(warranty.get(root+'clients/'+cid).warMonths,36);assert.equal(warranty.get(root+'clients/'+cid).hasSvc,false);
 // Stale visit/status/amount, wrong client, cancelled service, gear changes, repeat task.
 for(const [change,rx] of [
   [f=>{f.get(root+'settings/'+visitId).updatedAt=now;},/הביקור השתנה/],
   [f=>{f.get(root+'clients/'+cid).status='שונה';},/סטטוס הלקוח/],
   [f=>{f.get(root+'tasks/t1').clientId='other';},/משימה אינה משויכת/],
   [f=>{f.get(root+'tasks/t1').repeat='w';},/משימה חוזרת/],
   [f=>{f.get('clientReqs/s1').status='withdrawn';},/בוטלה/],
   [f=>{f.get('clientReqs/s1').token='other';},/אינה זמינה/],
   [f=>{f.get(root+'clients/'+cid).gear[0].t='שונה';},/רשימת הציוד/],
   [f=>{f.get(root+'projects/p1').clientId='other';},/הפרויקט אינו משויך/]
 ]){let f=fixture();change(f);let before=JSON.stringify([...f.db]);await assert.rejects(f.run(),rx);assert.equal(JSON.stringify([...f.db]),before);assert.equal(f.calls.length,0);}
 let stale=fixture(), q=req();q.report.st='inv';await assert.rejects(stale.run(q),/מצב התשלום/);assert.equal(stale.calls.length,0);
 // Can't retrofit financial posting to older closed visits with unknown historical state.
 let legacy=fixture();Object.assign(legacy.get(root+'settings/'+visitId),{endAt:now,st:'paid',amt:650,note:'ישן'});await assert.rejects(legacy.run(),/ביקור ישן/);assert.equal(legacy.calls.length,0);
 let prev=fixture();prev.get(root+'settings/'+visitId).pay=true;await assert.rejects(prev.run(),/כבר נרשם|כבר מסומן/);assert.equal(prev.calls.length,0);
 // Report-only is a transaction, cannot overwrite an already committed payment.
 let report=fixture(), rr=report.ctx.oneReportRequest(report.get(root+'settings/'+visitId),req().report,'report');
 rr.now=now;let rv=await report.run(rr,state=>report.ctx.oneReportPlan(state,rr));
 assert.equal(rv.already,false);assert.equal(report.get(root+'settings/'+visitId).oneEligible,true);assert.equal(report.get(root+'clients/'+cid).payments.length,1);
 let later=req(false);later.expectedAt=report.get(root+'settings/'+visitId).updatedAt;await report.run(later);
 let after=JSON.stringify([...report.db]);assert.equal((await report.run(rr,state=>report.ctx.oneReportPlan(state,rr))).already,true);assert.equal(JSON.stringify([...report.db]),after);
 // Editing after posting cannot modify paid amount even via the normal report path.
 let edit=a.ctx.oneReportRequest(a.get(root+'settings/'+visitId),{...req().report,amt:999},'edit');edit.now=now+100;
 await assert.rejects(a.run(edit,state=>a.ctx.oneReportPlan(state,edit)),/תשלום שכבר נרשם/);assert.equal(a.get(root+'clients/'+cid).payments.length,2);
 // No invoice emission or network calls in core. Draft is data only.
 assert.ok(!one.includes('ezCall('));assert.ok(!one.includes('ezStart('));assert.ok(!field.includes('fieldPayAsk('));
 console.log('PASS: atomic transaction and rollback, retry/double submit, deterministic payment ID, stale updates, explicit payment approval, legacy protection, unrelated data preserved, warranty, task/service/project/gear, follow-up, draft only, report-only and post-payment edit guard.');
})().catch(e=>{console.error(e);process.exitCode=1;});

// Minimal DOM fixture; exercise checkout -> review -> approval using the actual UI code.
class TestEl {
 constructor(tag,props={}){this.tag=tag;this.children=[];this.props={};this.events={};this.dataset={};this.style={};this._text='';this.value='';this.disabled=false;this.checked=false;this.hidden=false;
  for(const [k,v] of Object.entries(props)){if(k==='on')for(const [name,fn] of Object.entries(v))this.addEventListener(name,fn);else if(k==='text')this.textContent=v;else if(k==='class')this.className=v;else this.setAttribute(k,v);}}
 setAttribute(k,v){this.props[k]=String(v);if(k==='id')this.id=String(v);if(k==='value')this.value=String(v);if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v);}
 set textContent(v){this.children=[];this._text=String(v);}get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...xs){for(const x of xs.flat()){if(x==null||x===false)continue;let ch=x instanceof TestEl?x:new TestEl('text',{text:x});ch.parentNode=this;this.children.push(ch);}}
 remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null;}}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
 async click(){if(!this.disabled)for(const fn of this.events.click||[])await fn({target:this});}
}
const all=(e,p)=>(p(e)?[e]:[]).concat(e.children.flatMap(x=>all(x,p)));
const find=(e,p)=>{const v=all(e,p)[0];assert.ok(v,'UI element missing');return v;};
const clickText=(e,text)=>find(e,x=>x.tag==='button'&&x.textContent===text);
(async()=>{
 const f=fixture(), actual=Date.now(), v=f.get(root+'settings/'+visitId);
 v.startAt=actual-60000;v.updatedAt=actual-60000;
 const dom=new TestEl('document'), head=new TestEl('head'), body=new TestEl('body');dom.append(head,body);
 const S={clients:new Map([[cid,clone(f.get(root+'clients/'+cid))]]),settings:new Map([[visitId,clone(v)]]),tasks:new Map([['t1',clone(f.get(root+'tasks/t1'))],['sr-s1',clone(f.get(root+'tasks/sr-s1'))]]),projects:new Map([['p1',clone(f.get(root+'projects/p1'))]])};
 Object.assign(f.ctx,{S,repo:{},window:{FBX:{oneCommit:f.ctx.oneCommit}},FBX:{oneCommit:f.ctx.oneCommit},SR:{list:new Map([['s1',clone(f.get('clientReqs/s1'))]])},document:{head,body,getElementById:id=>all(dom,x=>x.id===id)[0]||null},h:(tag,props,...xs)=>{let e=new TestEl(tag,props);e.append(...xs);return e;},toast(){},evRender(){},money:n=>'₪'+n,toInput:d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')});
 f.ctx.fieldCheckout(visitId);
 let checkout=find(body,x=>x.id==='fdDialog');
 find(checkout,x=>x.props['aria-label']==='מה בוצע אצל הלקוח').value='תיקון מצלמה';
 find(checkout,x=>x.props['aria-label']==='מצב תשלום').value='paid';
 find(checkout,x=>x.props['aria-label']==='סכום בשקלים').value='650';
 await clickText(checkout,'המשך לסגירת עבודה').click();
 assert.equal(f.calls.length,0);let review=find(body,x=>x.id==='oneDialog');
 assert.equal(checkout.hidden,true);
 const paymentLabel=find(review,x=>x.tag==='label'&&x.textContent.includes('אני מאשר שהוא טרם נרשם'));
 assert.equal(paymentLabel.children[0].checked,false);
 const taskLabel=find(review,x=>x.tag==='label'&&x.textContent==='התקנה');taskLabel.children[0].checked=true;
 paymentLabel.children[0].checked=true;
 find(review,x=>x.props['aria-label']==='סוג טיוטה').value='305';
 await clickText(review,'אשר ועדכן הכל').click();
 assert.equal(f.get(root+'settings/'+visitId).pay,true);assert.equal(f.get(root+'clients/'+cid).payments.length,2);assert.equal(f.get(root+'tasks/t1').done,true);
 assert.equal(f.get(root+'tasks/sr-s1').done,false);assert.ok(!all(body,x=>x.id==='oneDialog').length);assert.ok(!all(body,x=>x.id==='fdDialog').length);
 assert.ok(all(body,x=>x.id==='oneDraft').length);
 console.log('PASS: UI checkout opens review without writing; payment unchecked by default; only selected task and approved payment committed; draft confirmation opens without issuing.');
})().catch(e=>{console.error(e);process.exitCode=1;});
