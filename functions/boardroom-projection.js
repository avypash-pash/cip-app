// The only fields that leave the read-only server. No passwords, IPs, addresses,
// phone numbers, documents/links, portal keys, raw notes, or notification tokens.
const str=x=>typeof x==='string'?x.slice(0,240):'';
const arr=x=>Array.isArray(x)?x:[];
const n=x=>x!==null&&x!==''&&x!==undefined&&Number.isFinite(Number(x))?Number(x):null;
const date=x=>{if(x===null||x===undefined||x==='')return null;if(typeof x?.toDate==='function')x=x.toDate();if(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x))return x;const d=new Date(x);return Number.isFinite(d.getTime())?d.toISOString():null};
const item=x=>({name:str(x.name||x.desc),productId:str(x.productId||x.pid),qty:n(x.qty),price:n(x.price),cost:n(x.cost)});
const FIELDS={
 clients:['name','status','hasSvc','installDate','lastService','serviceEvery','warMonths','recorder','icBrand'],
 tasks:['title','clientId','done','status','due','equipment','sourceVisitId'],
 products:['name','stock','minStock'],
 projects:['name','clientId','status','lines','extra'],
 settings:['kind','clientId','startAt','endAt','st','visitPurpose','salesOutcome']
};
// Daily sales summary: structured, owner-reported outcomes only. No raw meeting notes or audio.
function salesDay(value){
 const d=date(value);if(!d)return null;
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(d));
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
function projectSalesToday(input,now){
 const today=salesDay(now), counts={completed:0,open:0,agreed:0,followup:0,undecided:0,declined:0,unclassified:0}, opportunities=[];
 const follow=new Map();
 for(const t of arr(input.tasks)){if(t.sourceVisitId&&t.id==='one-follow-'+t.sourceVisitId&&!t.done)follow.set(t.sourceVisitId,t);}
 for(const v of arr(input.settings)){
  if(v.kind!=='cip-field-visit-v1'||v.visitPurpose!=='sales')continue;
  if(v.endAt==null){if(salesDay(v.startAt)===today)counts.open++;continue;}
  if(salesDay(v.endAt)!==today)continue;
  counts.completed++;
  const outcome=['agreed','followup','undecided','declined'].includes(v.salesOutcome)?v.salesOutcome:'unclassified';
  counts[outcome]++;
  const task=follow.get(v.id);
  if(['followup','undecided','agreed'].includes(outcome)||task){
   opportunities.push({visitId:str(v.id),clientId:str(v.clientId),outcome,followupTaskId:task&&task.clientId===v.clientId?str(task.id):null});
  }
 }
 return {date:today,counts,opportunities,meaning:'Owner-reported meeting outcome; agreed is not a verified quote approval or payment.'};
}
function projectSnapshot(input,now=new Date()){
 return {schemaVersion:1,generatedAt:now.toISOString(),sources:{cip:true,whatsapp:false,calls:false},
 clients:arr(input.clients).map(x=>({id:str(x.id),name:str(x.name),status:str(x.status),hasSvc:x.hasSvc!==false,installDate:date(x.installDate),lastService:date(x.lastService),serviceEvery:n(x.serviceEvery),warMonths:n(x.warMonths),systems:[str(x.recorder),str(x.icBrand)].filter(Boolean)})),
 tasks:arr(input.tasks).map(x=>({id:str(x.id),clientId:str(x.clientId),title:str(x.title),done:x.done===true,status:str(x.status),due:date(x.due),equipment:arr(x.equipment).map(item)})),
 products:arr(input.products).map(x=>({id:str(x.id),name:str(x.name),stock:n(x.stock),minStock:n(x.minStock)})),
 projects:arr(input.projects).map(x=>({id:str(x.id),clientId:str(x.clientId),name:str(x.name),status:str(x.status),lines:arr(x.lines).map(item),extra:n(x.extra)})),
 visits:arr(input.settings).filter(x=>x.kind==='cip-field-visit-v1').map(x=>({id:str(x.id),clientId:str(x.clientId),startAt:date(x.startAt),endAt:date(x.endAt),st:str(x.st)})),
 salesToday:projectSalesToday(input,now),conversations:[],calls:[]};
}

module.exports={FIELDS,projectSnapshot,projectSalesToday};

