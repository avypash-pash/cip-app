'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {FIELDS,projectSnapshot}=require('./boardroom-projection');
test('sales day in Israel, explicit outcome, only minimal fields',()=>{
 const now=new Date('2027-01-01T18:00:00Z');
 const visit=(id,dt,outcome,purpose='sales')=>({id,kind:'cip-field-visit-v1',clientId:'test',startAt:Date.parse('2026-12-31T22:01:00Z'),endAt:dt?Date.parse(dt):null,visitPurpose:purpose,salesOutcome:outcome,note:'PRIVATE TRANSCRIPT',audio:'PRIVATE AUDIO'});
 const input={settings:[visit('a','2026-12-31T22:01:00Z','agreed'),visit('b','2027-01-01T17:00:00Z','followup'),visit('c','2026-12-31T21:59:00Z','declined'),visit('d',null),visit('e','2027-01-01T17:00:00Z','paid'),visit('f','2027-01-01T17:00:00Z','agreed','service')],tasks:[{id:'one-follow-b',sourceVisitId:'b',clientId:'test',done:false,title:'Call back'}]};
 const s=projectSnapshot(input,now);
 assert.deepEqual(s.salesToday.counts,{completed:3,open:1,agreed:1,followup:1,undecided:0,declined:0,unclassified:1});
 assert.equal(s.salesToday.opportunities[1].followupTaskId,'one-follow-b');
 assert.doesNotMatch(JSON.stringify(s),/PRIVATE TRANSCRIPT|PRIVATE AUDIO/);
 assert.ok(!FIELDS.settings.includes('note'));
});
test('mock snapshot readback includes self-reported sales counts without audio or notes',async()=>{
 const {makeReadHandler}=require('./boardroom-read'),at=Date.parse('2027-01-01T18:00:00Z'),key='a'.repeat(64);
 const rows={settings:[{id:'demo',kind:'cip-field-visit-v1',clientId:'test',startAt:at-3600000,endAt:at-1800000,visitPurpose:'sales',salesOutcome:'agreed',audio:'PRIVATE AUDIO',note:'PRIVATE NOTE'}],tasks:[]};
 let reads=0;const collection=col=>({where(){return this},select(...fields){this.fields=fields;return this},limit(){return this},async get(){
   reads++;const selected=this.fields,docs=(rows[col]||[]).map(r=>({id:r.id,data:()=>Object.fromEntries(selected.filter(k=>k in r).map(k=>[k,r[k]]))}));
   return {size:docs.length,docs};}});
 const db={collection:()=>({doc:()=>({collection})})};
 const handler=makeReadHandler({db,owner:'demo',token:()=>key,claudeKey:()=>'',model:'',clock:()=>at,fetcher:async()=>{throw Error('no network');}});
 const res={headers:{},set(k,v){this.headers[k]=v;return this},status(n){this.code=n;return this},json(d){this.data=d;return this},end(){return this}};
 await handler({path:'/snapshot',method:'GET',get:k=>k==='Origin'?'https://agents.cip-pc.com':k==='Authorization'?'Bearer '+key:undefined},res);
 assert.equal(res.code,200);assert.equal(reads,5);assert.equal(res.headers['Cache-Control'],'no-store');
 assert.equal(res.data.salesToday.counts.agreed,1);assert.match(res.data.salesToday.meaning,/not a verified quote approval or payment/);
 assert.doesNotMatch(JSON.stringify(res.data),/PRIVATE AUDIO|PRIVATE NOTE/);
});
