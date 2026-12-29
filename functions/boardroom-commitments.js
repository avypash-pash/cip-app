'use strict';
// Commitments-only read projection. Never expose phones, notes, ids, documents or source rows.
// A promised date is NOT a payment: only entries in debts[].payments and non-duplicate client-card payments count as collected.
const DEBT_FIELDS=Object.freeze(['name','clientId','amount','due','promiseAt','payments']);
const CLIENT_FIELDS=Object.freeze(['name','payments']);
const text=(x,max)=>typeof x==='string'?x.trim().slice(0,max):'';
const money=x=>{const n=(typeof x==='number'||(typeof x==='string'&&x.trim()!==''))?Number(x):NaN;return Number.isFinite(n)&&n>=0&&n<1e9?Math.round(n*100)/100:null;};
const dayStr=x=>{
 if(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)){const d=new Date(x+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===x?x:null;}
 return null;
};
const localDay=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
function payDay(at){
 if(typeof at!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(at))return null;
 const d=new Date(at);return Number.isFinite(d.getTime())?localDay(d):null;
}
function cleanPayments(list){
 const out=[];
 if(!Array.isArray(list))return out;
 for(const p of list){
  if(!p||typeof p!=='object')continue;
  const amount=money(p.amount),day=payDay(p.at);
  if(amount===null||amount<=0||!day)continue;
  out.push({amount,day});
 }
 return out;
}
const daysBetween=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000);
function projectCommitments(debtRows,clientRows,now=new Date()){
 const today=localDay(now);
 const names=new Map();
 for(const c of clientRows)if(c&&c.id)names.set(c.id,text(c.name,160));
 const commitments=[],collected=[];
 const seen=new Set();            // clientId|amount|day of every debt-ledger payment, to drop duplicates in the client card
 let openBalance=0,openCount=0,skipped=0;
 for(const d of debtRows){
  const amount=money(d.amount);
  if(amount===null||amount<=0){skipped++;continue;}
  const pays=cleanPayments(d.payments);
  const paid=Math.round(pays.reduce((s,p)=>s+p.amount,0)*100)/100;
  const left=Math.max(0,Math.round((amount-paid)*100)/100);
  const promised=dayStr(d.promiseAt),due=dayStr(d.due);
  const target=promised||due;
  const overdue=left>0&&!!target&&target<today;
  const status=left<=0?'paid':overdue?'late':paid>0?'partial':'pending';
  const client=typeof d.clientId==='string'?d.clientId:'';
  const name=text(d.name,160)||names.get(client)||'';
  const last=pays.map(p=>p.day).sort().pop()||null;
  for(const p of pays){
   seen.add(client+'|'+p.amount+'|'+p.day);
   collected.push({clientName:name,amount:p.amount,paymentDate:p.day,source:'debtLedger'});
  }
  if(left>0){openBalance+=left;openCount++;}
  commitments.push({clientName:name,commitmentAmount:amount,promisedDate:promised,dueDate:due,paidAmount:paid,lastPaymentDate:last,
   openBalance:left,status,isPartial:left>0&&paid>0,daysOverdue:overdue?daysBetween(target,today):0});
 }
 for(const c of clientRows){
  if(!c)continue;
  const id=typeof c.id==='string'?c.id:'';
  for(const p of cleanPayments(c.payments)){
   if(seen.has(id+'|'+p.amount+'|'+p.day))continue;   // same client, amount and Israel day as a debt payment
   collected.push({clientName:text(c.name,160),amount:p.amount,paymentDate:p.day,source:'clientCard'});
  }
 }
 commitments.sort((a,b)=>b.daysOverdue-a.daysOverdue||b.openBalance-a.openBalance||a.clientName.localeCompare(b.clientName));
 collected.sort((a,b)=>b.paymentDate.localeCompare(a.paymentDate)||b.amount-a.amount);
 const recent=collected.filter(p=>daysBetween(p.paymentDate,today)<=14&&p.paymentDate<=today);
 const dueToday=commitments.filter(c=>c.openBalance>0&&(c.promisedDate===today||(!c.promisedDate&&c.dueDate===today)))
  .map(c=>({clientName:c.clientName,openBalance:c.openBalance,reason:c.promisedDate===today?'promise':'due'}));
 const alerts=commitments.filter(c=>c.openBalance>0&&(c.status==='late'))
  .map(c=>({clientName:c.clientName,openBalance:c.openBalance,type:c.promisedDate?'promiseOverdue':'dueOverdue',daysOverdue:c.daysOverdue}));
 const sum=a=>Math.round(a.reduce((s,x)=>s+x.amount,0)*100)/100;
 return {schemaVersion:1,generatedAt:now.toISOString(),today,coverage:'complete',
  counts:{open:openCount,late:commitments.filter(c=>c.status==='late').length,partial:commitments.filter(c=>c.status==='partial').length,paid:commitments.filter(c=>c.status==='paid').length,skippedInvalid:skipped},
  openBalanceTotal:Math.round(openBalance*100)/100,
  collectedToday:sum(recent.filter(p=>p.paymentDate===today)),collectedLast14Days:sum(recent),
  commitments:commitments.filter(c=>c.status!=='paid'||c.lastPaymentDate&&daysBetween(c.lastPaymentDate,today)<=14),
  dueToday,alerts,recentPayments:recent,
  notes:['A promised date is not a payment.','Balances come from the debt ledger only; client-card payments are listed as collected but not applied to a balance.','Invoices/receipts are not a payment source and are not read.'],deliveryVerified:false};
}
function makeCommitmentsSnapshot({db,owner,clock=Date.now,maxRows=2500,cacheMs=300000}){
 let cached=null,inflight=null;
 return async function snapshot(){
  if(cached&&clock()-cached.at<cacheMs)return cached.payload;
  if(inflight)return inflight;
  inflight=(async()=>{
   const base=db.collection('owners').doc(owner);
   const [debts,clients]=await Promise.all([
    base.collection('debts').select(...DEBT_FIELDS).limit(maxRows+1).get(),
    base.collection('clients').select(...CLIENT_FIELDS).limit(maxRows+1).get()]);
   if(debts.size>maxRows||clients.size>maxRows)throw Error('Read limit exceeded');
   const payload=projectCommitments(debts.docs.map(d=>d.data()),clients.docs.map(d=>({id:d.id,...d.data()})),new Date(clock()));
   cached={at:clock(),payload};return payload;
  })();
  try{return await inflight;}finally{inflight=null;}
 };
}
module.exports={DEBT_FIELDS,CLIENT_FIELDS,projectCommitments,makeCommitmentsSnapshot};
