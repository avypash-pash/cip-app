// The only fields that leave the read-only server. No passwords, IPs, addresses,
// phone numbers, documents/links, portal keys, raw notes, or notification tokens.
const str=x=>typeof x==='string'?x.slice(0,240):'';
const arr=x=>Array.isArray(x)?x:[];
const n=x=>x!==null&&x!==''&&x!==undefined&&Number.isFinite(Number(x))?Number(x):null;
const date=x=>{if(x===null||x===undefined||x==='')return null;if(typeof x?.toDate==='function')x=x.toDate();if(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x))return x;const d=new Date(x);return Number.isFinite(d.getTime())?d.toISOString():null};
const item=x=>({name:str(x.name||x.desc),productId:str(x.productId||x.pid),qty:n(x.qty),price:n(x.price),cost:n(x.cost)});
const FIELDS={
 clients:['name','status','hasSvc','installDate','lastService','serviceEvery','warMonths','recorder','icBrand'],
 tasks:['title','clientId','done','status','due','equipment'],
 products:['name','stock','minStock'],
 projects:['name','clientId','status','lines','extra'],
 settings:['kind','clientId','startAt','endAt','st']
};
function projectSnapshot(input,now=new Date()){
 return {schemaVersion:1,generatedAt:now.toISOString(),sources:{cip:true,whatsapp:false,calls:false},
 clients:arr(input.clients).map(x=>({id:str(x.id),name:str(x.name),status:str(x.status),hasSvc:x.hasSvc!==false,installDate:date(x.installDate),lastService:date(x.lastService),serviceEvery:n(x.serviceEvery),warMonths:n(x.warMonths),systems:[str(x.recorder),str(x.icBrand)].filter(Boolean)})),
 tasks:arr(input.tasks).map(x=>({id:str(x.id),clientId:str(x.clientId),title:str(x.title),done:x.done===true,status:str(x.status),due:date(x.due),equipment:arr(x.equipment).map(item)})),
 products:arr(input.products).map(x=>({id:str(x.id),name:str(x.name),stock:n(x.stock),minStock:n(x.minStock)})),
 projects:arr(input.projects).map(x=>({id:str(x.id),clientId:str(x.clientId),name:str(x.name),status:str(x.status),lines:arr(x.lines).map(item),extra:n(x.extra)})),
 visits:arr(input.settings).filter(x=>x.kind==='cip-field-visit-v1').map(x=>({id:str(x.id),clientId:str(x.clientId),startAt:date(x.startAt),endAt:date(x.endAt),st:str(x.st)})),
 conversations:[],calls:[]};
}

module.exports={FIELDS,projectSnapshot};
