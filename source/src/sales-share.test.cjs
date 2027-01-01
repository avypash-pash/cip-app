'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../../sw.js'),'utf8');
function init(){
 const handlers={},messages=[],ctx={URL,Response,Date,Set,Number,crypto:{randomUUID:()=> '11111111-2222-4333-8444-555555555555'},setTimeout:()=>1,
 self:{location:{origin:'https://crm.test'},addEventListener:(k,f)=>(handlers[k]??=[]).push(f)}};
 vm.createContext(ctx);vm.runInContext(code,ctx);return {ctx,handlers,messages};
}
const visit='cip-field-visit-demo',receipt='a'.repeat(64),clip=(n=1,v=visit)=>({name:'CIP-Sales-'+v+'--segment-'+String(n).padStart(3,'0')+'.m4a',size:100});
const form=(clips,text='CIP-SALES-RECEIPT:'+receipt+':'+clips.map(c=>c.name.slice(-7,-4)+'.'+c.size).join(','))=>({getAll:()=>clips,get:k=>k==='text'?text:''});
const req=f=>({headers:{get:()=>null},formData:async()=>f});
test('valid local share, wrong-origin and replay rejected; no file cache',async()=>{
 const {ctx,handlers,messages}=init(),res=await ctx.cipHandleShare(req(form([clip(1),clip(2)])));
 assert.equal(res.status,303);const url=res.headers.get('location'),id=new URL(url).searchParams.get('saleShare');
 assert.ok(id);assert.doesNotMatch(url,new RegExp(receipt));
 function msg(source){handlers.message[0]({data:{type:'cip-sales-claim',id},source:{url:source},ports:[{postMessage:x=>messages.push(x)}]});}
 msg('https://other.test/?saleShare='+id);assert.equal(messages.at(-1).ok,false);
 msg(url);assert.equal(messages.at(-1).ok,true);assert.equal(messages.at(-1).clips.length,2);
 msg(url);assert.equal(messages.at(-1).ok,false);
});
test('reject duplicates, wrong visit, expired receipt marker without audio, oversize; preserve text share',async()=>{
 const {ctx}=init();
 for(const f of [form([clip(),clip()]),form([clip(),clip(2,'cip-field-visit-other')]),form([]),form([{...clip(),size:7*1024*1024}]),form([clip()],''),form([clip(1)],'CIP-SALES-RECEIPT:'+receipt+':001.100,002.100')]){
   const r=await ctx.cipHandleShare(req(f));assert.match(r.headers.get('location'),/saleShare=invalid/);
 }
 const cross=await ctx.cipHandleShare({headers:{get:k=>k==='origin'?'https://other.test':null},formData:async()=>form([clip()])});assert.match(cross.headers.get('location'),/saleShare=invalid/);
 const r=await ctx.cipHandleShare(req(form([],'service request')));
 assert.match(r.headers.get('location'),/share=1/);assert.match(r.headers.get('location'),/service\+request/);
});
