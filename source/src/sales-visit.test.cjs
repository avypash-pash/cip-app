const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'sales-visit.js'),'utf8'),ctx);
const id='cip-field-visit-abc-123', record={id,clientId:'private-client-name',endAt:null};
assert.equal(ctx.svPurposeValid('sales'),true);
assert.equal(ctx.svPurposeValid('invalid'),false);
assert.throws(()=>ctx.svApplyPurpose(record,'invalid'));
assert.equal(ctx.svApplyPurpose(record,'').visitPurpose,undefined);
const meeting=ctx.svApplyPurpose(record,'sales');assert.equal(meeting.visitPurpose,'sales'); assert.equal(record.visitPurpose,undefined);
assert.match(ctx.svRecorderUri(meeting,'start'),/^intent:\/\/meeting\/cip-field-visit-abc-123\?mode=start#Intent;scheme=cipsales;package=com\.cip\.sales\.recorder;end$/);
assert.doesNotMatch(ctx.svRecorderUri(meeting,'start'),/private-client-name/);
assert.equal(ctx.svRecorderUri(record,'start'),'');
assert.equal(ctx.svRecorderUri({...meeting,endAt:1},'start'),'');
assert.equal(ctx.svRecorderUri({...meeting,id:'cip-field-visit-../hack'},'start'),'');
assert.equal(ctx.svRecorderUri(meeting,'auto'),'');
assert.match(ctx.svRecorderUri(meeting,'stop'),/mode=stop/);
assert.match(ctx.svRecorderUri({...meeting,endAt:1},'review'),/mode=review/);
assert.equal(ctx.svHasOpenQuote('x',[{clientId:'x',sentAt:'2026-12-29'}]),true);
assert.equal(ctx.svHasOpenQuote('x',[{clientId:'x',sentAt:'2026-12-29',status:'closed'}]),false);
assert.equal(ctx.svHasOpenQuote('x',[{clientId:'y',sentAt:'2026-12-29'}]),false);
const brief=ctx.svBriefing('x',[{clientId:'x',number:'1',sentAt:'2026-12-28',rows:[{qty:2,price:100}],vat:18},{clientId:'x',number:'2',sentAt:'2026-12-29',rows:[],vat:18},{clientId:'y',number:'3',sentAt:'2026-12-30',rows:[{qty:1,price:50}],vat:18}]);
assert.equal(brief.length,2);assert.equal(brief[0].number,'2');assert.equal(brief[0].total,null);assert.equal(brief[1].total,236);
console.log('Sales visit: purpose, links, quote privacy and briefing checks passed');

assert.throws(()=>ctx.svAnalysisMessages('short'));
assert.throws(()=>ctx.svAnalysisMessages('a'.repeat(120001)));
assert.equal(ctx.svAnalysisMessages('  סיכום פגישה ארוך מספיק לבדיקה.  ')[0].role,'user');
assert.match(ctx.svAnalysisMessages('  סיכום פגישה ארוך מספיק לבדיקה.  ')[0].content,/סיכום פגישה ארוך מספיק לבדיקה/);
console.log('Sales analysis: input bounds and explicit transcript-only message passed');

const clip=(n,size=20)=>({name:'CIP-Sales-'+id+'--segment-'+n+'.m4a',size});
assert.equal(ctx.svSelectedClips(id,[clip('002'),clip('001')])[0].name,clip('001').name);
assert.throws(()=>ctx.svSelectedClips(id,[clip('001'),clip('001')]));
assert.throws(()=>ctx.svSelectedClips(id,[{name:'CIP-Sales-wrong--segment-001.m4a',size:20}]));
assert.throws(()=>ctx.svSelectedClips(id,[clip('001',7*1024*1024)]));
assert.equal(ctx.svParseAdvice(JSON.stringify({summary:'יש תקציב',objections:'לא ברור',closing:'לקבוע המשך',followup:'חזור ללקוח'})).followup,'חזור ללקוח');
assert.throws(()=>ctx.svParseAdvice('plain answer'));
assert.equal(ctx.svSalesOutcome(meeting,'followup').salesOutcome,'followup');
assert.throws(()=>ctx.svSalesOutcome(record,'agreed'));
assert.throws(()=>ctx.svSalesOutcome(meeting,'approved'));
console.log('Sales clips, structured advice and explicit outcome tests passed');
(async()=>{
 const nodes=[],calls=[];
 class E{constructor(tag,props={},children=[]){Object.assign(this,props);this.tag=tag;this.children=children;this.events={};this.value='';this.checked=false;this.isConnected=true;nodes.push(this);}addEventListener(k,fn){this.events[k]=fn;}}
 ctx.h=(tag,props,...children)=>new E(tag,props,children);
 ctx.window={FBX:{},location:{href:''}};
 ctx.FBX={fn:async(name,data)=>{calls.push([name,Object.keys(data)]);assert.equal(data.consent,true);
 if(name==='salesAnalyze'){assert.match(data.text,/לקוח מבקש/);return {text:JSON.stringify({summary:'לקוח ביקש פרטים',objections:'לא ברור',closing:'חזור עם פרטים',followup:'שלח מידע נוסף'})};}
 return {text:'לקוח מבקש לקבל פרטים נוספים ומועד לשיחת המשך.'};}};
 
 ctx.FileReader=class{readAsDataURL(){this.result='data:audio/mp4;base64,aaaa';this.onload();}};
 const note={value:'דיווח'},control=ctx.svAnalysisControl(meeting,note);
 const send=nodes.find(n=>n.tag==='button'&&n.text==='תמלל ונתח את הפגישה'),consent=nodes.find(n=>n.tag==='input'&&n.type==='checkbox'),files=nodes.find(n=>n.tag==='input'&&n.type==='file');
 files.files=[clip('001')];await send.events.click();assert.equal(calls.length,0);
 consent.checked=true;await send.events.click();assert.equal(calls.length,2);assert.deepEqual(calls[0],['salesTranscribe',['consent','mime','audio']]);assert.deepEqual(calls[1],['salesAnalyze',['consent','text']]);assert.equal(control.getSaleDraft().title,'שלח מידע נוסף');assert.equal(note.value,'דיווח');
 nodes.find(n=>n.tag==='button'&&n.text==='הוסף המלצה לדיווח').events.click();assert.match(note.value,/חזור עם פרטים/);
 ctx.svCheckoutLaunch(meeting);assert.match(ctx.window.location.href,/mode=stop/);
 ctx.window.location.href='';ctx.svCheckoutLaunch({...meeting,endAt:1});assert.equal(ctx.window.location.href,'');
 const token='a'.repeat(64);
 assert.equal(ctx.svReceiptUri(id,'bad'),'');assert.match(ctx.svReceiptUri(id,token),/mode=purge/);
 assert.throws(()=>ctx.svAcceptShared({ok:true,visit:id,receipt:token,clips:[{...clip('001'),name:'wrong'}]},Date.now()));
 ctx.SV_SHARED=ctx.svAcceptShared({ok:true,visit:id,receipt:token,clips:[clip('001'),clip('002')]},Date.now());
 nodes.length=0;calls.length=0;ctx.window.location.href='';
 ctx.svAnalysisControl(meeting,{value:''});
 const shareSend=nodes.find(n=>n.tag==='button'&&n.text==='תמלל ונתח את הפגישה'),shareConsent=nodes.find(n=>n.tag==='input'&&n.type==='checkbox');
 await shareSend.events.click();assert.equal(calls.length,0);assert.equal(ctx.window.location.href,'');
 shareConsent.checked=true;await shareSend.events.click();assert.equal(calls.length,3);assert.match(ctx.window.location.href,/mode=purge/);
 // A failed second clip never creates a deletion receipt.
 ctx.SV_SHARED=ctx.svAcceptShared({ok:true,visit:id,receipt:token,clips:[clip('001'),clip('002')]},Date.now());
 nodes.length=0;calls.length=0;ctx.window.location.href='';let tried=0;
 ctx.FBX.fn=async()=>{if(++tried===2)throw Error('unavailable');return {text:'לקוח מבקש לקבל פרטים נוספים ומועד לשיחת המשך.'};};
 ctx.svAnalysisControl(meeting,{value:''});nodes.find(n=>n.tag==='input'&&n.type==='checkbox').checked=true;
 await nodes.find(n=>n.tag==='button'&&n.text==='תמלל ונתח את הפגישה').events.click();assert.equal(ctx.window.location.href,'');
 console.log('Sales UI consent, transcription, shared multi-clip success/failure, no auto-save and checkout intent passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
