'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {makeReadHandler,authValid}=require('./boardroom-read');
const key='a'.repeat(64),origin='https://agents.cip-pc.com';
const counts=Object.fromEntries(['connect','calls','dispatch','technical','finance','retention'].map(k=>[k,null]));
function fixture({overflow=false}={}){
 const reads=[],ai=[];
 const collection=col=>({where(k,o,v){assert.equal(col,'settings');assert.equal(k,'kind');assert.equal(v,'cip-field-visit-v1');return this},select(...fields){assert.ok(!fields.includes('password'));return this},limit(n){assert.equal(n,2501);return this},async get(){reads.push(col);return {size:overflow?2501:1,docs:[{id:'1',data:()=>({name:'test',password:'SENSITIVE',note:'SENSITIVE',kind:col==='settings'?'cip-field-visit-v1':'normal'})}]};}});
 const db={collection(c){assert.equal(c,'owners');return {doc(uid){assert.equal(uid,'owner');return {collection}}};}};
 const handler=makeReadHandler({db,owner:'owner',token:()=>key,claudeKey:()=> 'mock',model:'configured-model',fetcher:async(url,init)=>{ai.push(JSON.parse(init.body));return {ok:true,json:async()=>({content:[{type:'text',text:'ok'}]})}}});
 async function run({method='GET',path='/snapshot',from=origin,auth='Bearer '+key,body}={}){
  const res={headers:{},set(k,v){this.headers[k]=v;return this},status(s){this.code=s;return this},end(){return this},json(x){this.data=x;return this}};
  await handler({method,path,body,get(k){return k==='Origin'?from:k==='Authorization'?auth:undefined},is(){return true}},res);return res;
 }
 return {run,reads,ai};
}
test('verify 256-bit hex key and deny all other origins, methods, and invalid paths before Firestore',async()=>{
 const f=fixture();
 assert.ok(authValid('Bearer '+key,key));assert.ok(!authValid('Bearer short','short'));
 assert.equal((await f.run({from:'https://unapproved.invalid'})).code,403);
 assert.equal((await f.run({auth:'wrong'})).code,401);
 assert.equal((await f.run({method:'PUT'})).code,405);
 assert.equal((await f.run({path:'/delete'})).code,404);
 assert.equal((await f.run({method:'OPTIONS',auth:null})).code,204);
 assert.equal(f.reads.length,0);
});
test('read only field projection, never expose credentials or fabricated WhatsApp connection, cache',async()=>{
 const f=fixture();const r=await f.run();assert.equal(r.code,200);
 assert.equal(r.data.sources.cip,true);assert.equal(r.data.sources.whatsapp,false);assert.equal(r.data.sources.calls,false);
 assert.ok(!JSON.stringify(r.data).includes('SENSITIVE'));assert.equal(f.reads.length,5);
 await f.run();assert.equal(f.reads.length,5);
});
test('reject partial results and prevent unrestricted Claude input',async()=>{
 const f=fixture({overflow:true});assert.equal((await f.run()).code,503);
 const base={method:'POST',path:'/advice'};
 assert.equal((await f.run({...base,body:{topic:'development',counts,secret:'PRIVATE'}})).code,400);
 assert.equal((await f.run({...base,body:{topic:'development',counts}})).code,200);
 assert.equal(f.ai.length,1);assert.deepEqual(JSON.parse(f.ai[0].messages[0].content),{topic:'development',counts});
 assert.equal((await f.run({...base,body:{topic:'development',counts}})).code,429);
});
