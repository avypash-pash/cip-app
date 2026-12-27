import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateSummary,toSnapshot} from './protocol.mjs';
import {createServer} from './http.mjs';
const origin='https://agents.cip-pc.com',read='a'.repeat(64),write='b'.repeat(64);
const summary=()=>({version:1,observedAt:Date.now(),status:{access:true,listener:true,storage:true,enabled:true},counts:{incoming:2,outgoing:1,unknownChats:1,outgoingChats:1,received:4,groups:1,uncertain:1,allowed:2,errors:0}});
test('strict fields; missing evidence is not zero; expired source is unavailable',()=>{
 const s=summary(); assert.deepEqual(validateSummary(s),s);
 assert.throws(()=>validateSummary({...s,name:'not allowed'}));assert.throws(()=>validateSummary({...s,counts:{...s.counts,body:'not allowed'}}));
 assert.throws(()=>validateSummary({...s,status:{...s.status,enabled:false}}));
 assert.throws(()=>validateSummary({...s,observedAt:Date.now()-600000}));
 assert.equal(toSnapshot(null).sources.whatsapp,false);
 assert.equal(toSnapshot({summary:s,receivedAt:Date.now()-46*60000}).whatsappSummary,null);
 assert.equal(toSnapshot({summary:s,receivedAt:Date.now()}).sources.whatsapp,true);
});
test('HTTP auth separation, CORS, schema rejection, last summary',async t=>{
 let row;const server=createServer({readToken:read,writeToken:write,origins:[origin],save:async x=>{row=x},load:async()=>row});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const post=(token,body)=>fetch(base+'/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const get=(token,o=origin)=>fetch(base+'/snapshot',{headers:{Authorization:'Bearer '+token,Origin:o}});
 assert.equal((await post(read,summary())).status,401);
 assert.equal((await get(write)).status,401);
 assert.equal((await get(read,'https://other.invalid')).status,403);
 assert.equal((await post(write,{...summary(),name:'not allowed'})).status,400);
 assert.equal((await post(write,summary())).status,200);
 const r=await get(read);assert.equal(r.status,200);assert.equal((await r.json()).whatsappSummary.counts.incoming,2);
});
