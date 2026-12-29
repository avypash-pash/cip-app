'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {projectQuotes,QUOTE_FIELDS}=require('./boardroom-quotes');
const {makeReadHandler}=require('./boardroom-read');
const now=new Date('2026-12-29T09:00:00Z');
const quote={number:'1001',name:'Test client',date:'2026-12-20',sentAt:Date.parse('2026-12-20T21:00:00Z'),rows:[{qty:2,price:100,cost:77,desc:'PRIVATE'}],vat:18,phone:'PRIVATE',notes:'PRIVATE',pdf:'PRIVATE'};
test('only pending proposals are listed, amounts including VAT, age by Israel local day',()=>{
 const r=projectQuotes([quote,{...quote,status:'approved'},{...quote,status:'lost'},{...quote,sentAt:null},{...quote,sentAt:'bad'},{...quote,status:'unexpected'}],now);
 assert.deepEqual(r.counts,{approved:1,lost:1,pending:1,draft:1,unknown:2});
 assert.equal(r.pending.length,1);
 assert.equal(r.pending[0].daysSinceMarked,9);
 assert.equal(r.pending[0].amountIncludingVat,236);
 assert.equal(r.pendingAmountIncludingVat,236);
 assert.equal(r.deliveryVerified,false);
 assert.ok(!JSON.stringify(r).includes('PRIVATE'));
 assert.ok(!JSON.stringify(r).includes('cost'));
});
test('unknown amount stays null; future sent marker is unknown; empty coverage distinct',()=>{
 const r=projectQuotes([{...quote,rows:[{qty:1}]},{...quote,sentAt:now.getTime()+1000}],now);
 assert.equal(r.counts.unknown,1);assert.equal(r.counts.pending,1);assert.equal(r.missingAmounts,1);
 assert.equal(r.pendingAmountIncludingVat,null);assert.equal(r.pending[0].amountIncludingVat,null);
 assert.equal(projectQuotes([],now).pendingAmountIncludingVat,0);
});
function fixture({overflow=false,unavailable=false}={}){
 const reads=[];const key='a'.repeat(64);
 const db={collection(col){assert.equal(col,'owners');return {doc(owner){assert.equal(owner,'owner');return {collection(col){assert.equal(col,'quotes');return {select(...f){assert.deepEqual(f,QUOTE_FIELDS);return this},limit(n){assert.equal(n,2501);return this},async get(){reads.push(col);if(unavailable)throw Error('PRIVATE');return {size:overflow?2501:1,docs:[{data:()=>quote}]}}}}}}}}};
 const handler=makeReadHandler({db,owner:'owner',token:()=>key,claudeKey:()=>'',model:'',clock:()=>now.getTime()});
 async function run({method='GET',path='/quotes',origin='https://agents.cip-pc.com',auth='Bearer '+key}={}){
  const res={set(){return this},status(code){this.code=code;return this},end(){return this},json(data){this.data=data;return this}};
  await handler({method,path,get(k){return k==='Origin'?origin:k==='Authorization'?auth:undefined}},res);
  return res;
 }
 return {run,reads};
}
test('quote route uses existing origin, auth and method guards before isolated reads, caches',async()=>{
 const f=fixture();
 assert.equal((await f.run({origin:'https://bad.invalid'})).code,403);
 assert.equal((await f.run({auth:'Bearer wrong'})).code,401);
 assert.equal((await f.run({method:'POST'})).code,405);
 assert.equal((await f.run({method:'OPTIONS',auth:null})).code,204);
 assert.deepEqual(f.reads,[]);
 const [r,r2]=await Promise.all([f.run(),f.run()]);
 assert.equal(r.code,200);assert.equal(r2.code,200);
 assert.equal(r.data.counts.pending,1);
 await f.run();assert.deepEqual(f.reads,['quotes']);
});
test('read failure or overflow is unavailable, never fabricated totals',async()=>{
 for(const opts of [{overflow:true},{unavailable:true}]){
  const f=fixture(opts);const r=await f.run();
  assert.equal(r.code,503);assert.deepEqual(r.data,{error:'Snapshot unavailable'});
 }
});
