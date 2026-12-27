import http from 'node:http';
import {createHash,timingSafeEqual} from 'node:crypto';
import {validateSummary,toSnapshot} from './protocol.mjs';
const digest=s=>createHash('sha256').update(s).digest();
export function createServer({readToken,writeToken,origins,save,load}){
 if(!/^[a-f0-9]{64}$/.test(readToken)||! /^[a-f0-9]{64}$/.test(writeToken)||readToken===writeToken)throw Error('two separate 256-bit tokens required');
 if(!origins.length||origins.some(o=>{try{const u=new URL(o);return u.protocol!=='https:'||u.origin!==o}catch{return true}}))throw Error('invalid allowed origins');
 const verify=(req,token)=>timingSafeEqual(digest(String(req.headers.authorization||'')),digest('Bearer '+token));
 return http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Vary','Origin');
  const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
  const upload=req.url==='/upload',read=req.url==='/snapshot';
  if(!upload&&!read)return send(404,{error:'not found'});
  if(read){
   if(!origins.includes(req.headers.origin))return send(403,{error:'origin denied'});
   res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
   if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization, Accept');res.writeHead(204);return res.end();}
  }
  if(req.method!==(upload?'POST':'GET'))return send(405,{error:'method denied'});
  if(!verify(req,upload?writeToken:readToken))return send(401,{error:'unauthorized'});
  try{
   if(read)return send(200,toSnapshot(await load()));
   if(!/^application\/json(?:;|$)/i.test(String(req.headers['content-type'])))return send(415,{error:'content type'});
   let parts=[],size=0;
   for await(const chunk of req){size+=chunk.length;if(size>4096){req.destroy();return}parts.push(chunk);}
   let summary;try{summary=validateSummary(JSON.parse(Buffer.concat(parts).toString('utf8')))}catch{return send(400,{error:'invalid aggregate format'})}
   await save({summary,receivedAt:Date.now()});
   return send(200,{ok:true});
  }catch{return send(503,{error:'temporarily unavailable'})}
 });
}
