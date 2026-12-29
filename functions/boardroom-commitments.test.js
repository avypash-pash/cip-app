'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {projectCommitments,DEBT_FIELDS,CLIENT_FIELDS}=require('./boardroom-commitments');
const {makeReadHandler}=require('./boardroom-read');
const now=new Date('2026-12-30T16:30:00Z'); // 18:30 Israel, 2026-12-30
const debts=[
 {name:'Paid Co',clientId:'c1',amount:450,payments:[{id:'x',amount:450,at:'2026-12-29T09:00:00.000Z'}],phone:'PRIVATE',note:'PRIVATE'},
 {name:'Partial Co',clientId:'c2',amount:1000,promiseAt:'2027-01-10',payments:[{amount:300,at:'2026-12-20T08:00:00Z'}]},
 {name:'Late Co',clientId:'c3',amount:200,promiseAt:'2026-12-25',payments:[]},
 {name:'Due Today',clientId:'c4',amount:500,promiseAt:'2026-12-30'},
 {name:'Pending Co',clientId:'c5',amount:100,due:'2027-02-01'},
 {name:'Bad',amount:'abc'}
];
const clients=[
 {id:'c1',name:'Paid Co',payments:[{amount:450,at:'2026-12-29T09:05:00Z'}]},            // same client/amount/day as ledger payment: duplicate
 {id:'c9',name:'Card Only',payments:[{amount:80,at:'2026-12-30T07:00:00Z'},{amount:-5,at:'2026-12-30T07:00:00Z'},{amount:10,at:'bad'}]}
];
test('statuses: promise is never a payment; partial, late, pending, paid',()=>{
 const r=projectCommitments(debts,clients,now);
 const by=n=>r.commitments.find(c=>c.clientName===n);
 assert.equal(by('Paid Co').status,'paid');
 assert.equal(by('Partial Co').status,'partial');assert.equal(by('Partial Co').openBalance,700);assert.equal(by('Partial Co').paidAmount,300);
 assert.equal(by('Late Co').status,'late');assert.equal(by('Late Co').paidAmount,0);assert.equal(by('Late Co').daysOverdue,5);
 assert.equal(by('Due Today').status,'pending');assert.equal(by('Due Today').paidAmount,0);
 assert.equal(by('Pending Co').status,'pending');
 assert.equal(r.counts.skippedInvalid,1);
 assert.equal(r.openBalanceTotal,700+200+500+100);
});
test('due today and alerts',()=>{
 const r=projectCommitments(debts,clients,now);
 assert.deepEqual(r.dueToday,[{clientName:'Due Today',openBalance:500,reason:'promise'}]);
 assert.deepEqual(r.alerts.map(a=>a.clientName),['Late Co']);
});
test('no double counting between debt ledger and client card; invalid card payments ignored',()=>{
 const r=projectCommitments(debts,clients,now);
 const paid=r.recentPayments.filter(p=>p.clientName==='Paid Co');
 assert.equal(paid.length,1);assert.equal(paid[0].source,'debtLedger');
 assert.equal(r.recentPayments.filter(p=>p.source==='clientCard').length,1);
 assert.equal(r.collectedToday,80);
 assert.equal(r.collectedLast14Days,450+300+80);
});
test('no private fields leak',()=>{
 const s=JSON.stringify(projectCommitments(debts,clients,now));
 assert.ok(!s.includes('PRIVATE'));assert.ok(!s.includes('phone'));assert.ok(!s.includes('"note"'));
});
function fixture({overflow=false,unavailable=false}={}){
 const reads=[];const key='a'.repeat(64);
 const cols={debts:{fields:DEBT_FIELDS,docs:debts.map((d,i)=>({id:'d'+i,data:()=>d}))},clients:{fields:CLIENT_FIELDS,docs:clients.map(c=>({id:c.id,data:()=>({name:c.name,payments:c.payments})}))}};
 const db={collection(col){assert.equal(col,'owners');return {doc(owner){assert.equal(owner,'owner');return {collection(name){const c=cols[name];if(!c)throw Error('forbidden collection '+name);let f;return {select(...x){f=x;assert.deepEqual(x,c.fields);return this},limit(n){assert.equal(n,2501);return this},async get(){reads.push(name);if(unavailable)throw Error('PRIVATE');return {size:overflow?2501:c.docs.length,docs:c.docs}}}}}}}}};
 const handler=makeReadHandler({db,owner:'owner',token:()=>key,claudeKey:()=>'',model:'',clock:()=>now.getTime()});
 async function run({method='GET',path='/commitments',origin='https://agents.cip-pc.com',auth='Bearer '+key}={}){
  const res={set(){return this},status(code){this.code=code;return this},end(){return this},json(data){this.data=data;return this}};
  await handler({method,path,get(k){return k==='Origin'?origin:k==='Authorization'?auth:undefined}},res);
  return res;
 }
 return {run,reads};
}
test('route: guards first, only debts+clients selected fields read, cached, read-only',async()=>{
 const f=fixture();
 assert.equal((await f.run({origin:'https://bad.invalid'})).code,403);
 assert.equal((await f.run({auth:'Bearer wrong'})).code,401);
 assert.equal((await f.run({method:'POST'})).code,405);
 assert.deepEqual(f.reads,[]);
 const r=await f.run();assert.equal(r.code,200);assert.equal(r.data.counts.late,1);
 await f.run();assert.deepEqual(f.reads.sort(),['clients','debts']);
});
test('overflow or failure is unavailable, never partial totals',async()=>{
 for(const o of [{overflow:true},{unavailable:true}]){const r=await fixture(o).run();assert.equal(r.code,503);assert.deepEqual(r.data,{error:'Snapshot unavailable'});}
});
