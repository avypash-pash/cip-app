'use strict';
// Quote-only projection. Never expose source line items, costs, contacts or documents.
const QUOTE_FIELDS=Object.freeze(['number','name','date','sentAt','status','rows','vat']);
const text=(x,max)=>typeof x==='string'?x.trim().slice(0,max):'';
const numeric=x=>(typeof x==='number'||(typeof x==='string'&&x.trim()!==''))&&Number.isFinite(Number(x))?Number(x):null;
const day=x=>{
 if(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)){
  const d=new Date(x+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===x?x:null;
 }
 return null;
};
function instant(x){
 if(x==null||x===''||x===false||x===0)return null;
 if(typeof x?.toDate==='function')x=x.toDate();
 if(!(x instanceof Date)&&typeof x!=='number'&&(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(x)))return null;
 const d=new Date(x);
 return Number.isFinite(d.getTime())?d:null;
}
function total(q){
 if(!Array.isArray(q.rows)||q.rows.length===0)return null;
 const pct=numeric(q.vat);
 if(pct===null||pct<0||pct>100)return null;
 let sub=0;
 for(const row of q.rows){
  if(!row||typeof row!=='object')return null;
  const qty=numeric(row.qty),price=numeric(row.price);
  if(qty===null||qty<=0||price===null||price<0)return null;
  sub+=qty*price;
 }
 const cents=Math.round((sub+sub*pct/100)*100);
 return Number.isSafeInteger(cents)&&cents>=0?cents/100:null;
}
const localDay=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
function projectQuotes(rows,now=new Date()){
 const counts={approved:0,lost:0,pending:0,draft:0,unknown:0};
 const pending=[];let pendingCents=0,missingAmounts=0;
 for(const q of rows){
  const sent=instant(q.sentAt);
  const flag=q.sentAt!==null&&q.sentAt!==undefined&&q.sentAt!==''&&q.sentAt!==0&&q.sentAt!==false;
  const status=q.status==='approved'?'approved':q.status==='lost'?'lost':
   (q.status==null||q.status==='')?(sent&&sent<=now?'pending':flag?'unknown':'draft'):'unknown';
  counts[status]++;
  if(status!=='pending')continue;
  const amount=total(q);
  if(amount===null)missingAmounts++;else pendingCents+=Math.round(amount*100);
  const age=Math.round((Date.parse(localDay(now)+'T12:00:00Z')-Date.parse(localDay(sent)+'T12:00:00Z'))/86400000);
  pending.push({number:typeof q.number==='number'&&Number.isSafeInteger(q.number)?String(q.number):text(q.number,60),clientName:text(q.name,160),
   quoteDate:day(q.date),markedSentAt:sent.toISOString(),daysSinceMarked:age,amountIncludingVat:amount,currency:'ILS'});
 }
 pending.sort((a,b)=>b.daysSinceMarked-a.daysSinceMarked||a.number.localeCompare(b.number));
 return {schemaVersion:1,generatedAt:now.toISOString(),coverage:'complete',counts,pending,
  pendingAmountIncludingVat:missingAmounts||!Number.isSafeInteger(pendingCents)?null:pendingCents/100,
  missingAmounts,deliveryVerified:false};
}
function makeQuoteSnapshot({db,owner,clock=Date.now,maxRows=2500,cacheMs=300000}){
 let cached=null,inflight=null;
 return async function snapshot(){
  if(cached&&clock()-cached.at<cacheMs)return cached.payload;
  if(inflight)return inflight;
  inflight=(async()=>{
   const rows=await db.collection('owners').doc(owner).collection('quotes').select(...QUOTE_FIELDS).limit(maxRows+1).get();
   if(rows.size>maxRows)throw Error('Read limit exceeded');
   const payload=projectQuotes(rows.docs.map(d=>d.data()),new Date(clock()));
   cached={at:clock(),payload};return payload;
  })();
  try{return await inflight;}finally{inflight=null;}
 };
}
module.exports={QUOTE_FIELDS,projectQuotes,makeQuoteSnapshot};
