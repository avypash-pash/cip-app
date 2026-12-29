'use strict';
// Separate endpoint for the private boardroom; never issue documents or write any business record.
// The dedicated runtime identity must have datastore.viewer, not the CRM writer role.
const {createHash,timingSafeEqual}=require('node:crypto');
const {FIELDS,projectSnapshot}=require('./boardroom-projection');
const {makeQuoteSnapshot}=require('./boardroom-quotes');
const {makeCommitmentsSnapshot}=require('./boardroom-commitments');
const {adviceRequest,validateAdvice}=require('./boardroom-advice');
const ORIGINS=new Set(['https://agents.cip-pc.com','https://cip-boardroom.newgrove1024.chatgpt.site']);
const MAX_ROWS=2500, CACHE_MS=5*60*1000;
const hash=x=>createHash('sha256').update(x).digest();
function authValid(auth,secret){
 return typeof secret==='string'&&/^[a-f0-9]{64}$/.test(secret)&&typeof auth==='string'&&timingSafeEqual(hash(auth),hash('Bearer '+secret));
}
function makeReadHandler({db,owner,token,claudeKey,model,fetcher=fetch,clock=Date.now}){
 if(!db||typeof owner!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(owner))throw Error('Invalid boardroom configuration');
 let cached=null,inflight=null,adviceInFlight=false,lastAdvice=-Infinity;
 const quoteSnapshot=makeQuoteSnapshot({db,owner,clock,maxRows:MAX_ROWS,cacheMs:CACHE_MS});
 const commitmentsSnapshot=makeCommitmentsSnapshot({db,owner,clock,maxRows:MAX_ROWS,cacheMs:CACHE_MS});
 async function snapshot(){
  if(cached&&clock()-cached.at<CACHE_MS)return cached.payload;
  if(inflight)return inflight;
  inflight=(async()=>{
   const data={};
   await Promise.all(Object.entries(FIELDS).map(async([col,fields])=>{
    let q=db.collection('owners').doc(owner).collection(col);
    if(col==='settings')q=q.where('kind','==','cip-field-visit-v1');
    const rows=await q.select(...fields).limit(MAX_ROWS+1).get();
    // Never label incomplete data as connected or silently omit rows.
    if(rows.size>MAX_ROWS)throw Error('Read limit exceeded');
    data[col]=rows.docs.map(d=>({...d.data(),id:d.id}));
   }));
   const payload={...projectSnapshot(data,new Date(clock())),capabilities:{claude:Boolean(claudeKey()&&model)}};
   cached={at:clock(),payload};return payload;
  })();
  try{return await inflight;}finally{inflight=null;}
 }
 return async function handler(req,res){
  res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');res.set('Vary','Origin');
  const origin=req.get('Origin');
  if(!ORIGINS.has(origin))return res.status(403).end();
  res.set('Access-Control-Allow-Origin',origin);
  const path=req.path, method=(path==='/snapshot'||path==='/quotes'||path==='/commitments')?'GET':path==='/advice'?'POST':null;
  if(!method)return res.status(404).end();
  if(req.method==='OPTIONS'){
   res.set('Access-Control-Allow-Methods',method+', OPTIONS');
   res.set('Access-Control-Allow-Headers','Authorization, Accept, Content-Type');
   return res.status(204).end();
  }
  if(req.method!==method)return res.status(405).end();
  if(!authValid(req.get('Authorization'),token()))return res.status(401).end();
  if(path==='/snapshot'||path==='/quotes'||path==='/commitments'){
   try{return res.status(200).json(await (path==='/quotes'?quoteSnapshot():path==='/commitments'?commitmentsSnapshot():snapshot()));}catch{return res.status(503).json({error:'Snapshot unavailable'});}
  }
  if(!claudeKey()||!model)return res.status(503).json({error:'Adviser unavailable'});
  if(!req.is('application/json'))return res.status(415).end();
  let summary;try{
   if((req.rawBody?.length||0)>4096||JSON.stringify(req.body).length>4096)throw Error('Oversized');
   summary=validateAdvice(req.body);
  }catch{return res.status(400).end();}
  if(adviceInFlight||clock()-lastAdvice<15000)return res.status(429).end();
  lastAdvice=clock();adviceInFlight=true;
  try{
   const r=await fetcher('https://api.anthropic.com/v1/messages',{
    method:'POST',headers:{'Content-Type':'application/json','x-api-key':claudeKey(),'anthropic-version':'2023-06-01'},
    body:JSON.stringify(adviceRequest(summary,model)),signal:AbortSignal.timeout(30000),redirect:'error'
   });
   if(!r.ok)throw Error('AI unavailable');
   const data=await r.json();
   const advice=(Array.isArray(data.content)?data.content:[]).filter(x=>x.type==='text'&&typeof x.text==='string').map(x=>x.text).join('\n').slice(0,8000);
   if(!advice)throw Error('Empty answer');
   return res.status(200).json({advice});
  }catch{return res.status(502).json({error:'Adviser unavailable'});}finally{adviceInFlight=false;}
 };
}
function registerBoardRead({admin,owner,region,claudeSecret,model}){
 const {onRequest}=require('firebase-functions/v2/https');
 const {defineSecret}=require('firebase-functions/params');
 const readSecret=defineSecret('BOARD_READ_TOKEN');
 const val=s=>{try{const v=String(s.value()||'').trim();return v==='none'||v==='-'?'':v;}catch{return '';}};
 const handler=makeReadHandler({db:admin.firestore(),owner,token:()=>val(readSecret),claudeKey:()=>val(claudeSecret),model});
 return onRequest({region,cors:false,serviceAccount:'cip-boardroom-reader@cip-pc.iam.gserviceaccount.com',secrets:[readSecret,claudeSecret],maxInstances:1,minInstances:0,concurrency:20,timeoutSeconds:45,memory:'256MiB'},handler);
}
module.exports={registerBoardRead,makeReadHandler,authValid};
