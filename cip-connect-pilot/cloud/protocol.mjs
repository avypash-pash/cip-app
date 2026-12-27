// Strict aggregate-only schema. Reject extra keys, including all personal information.
const COUNTS=['incoming','outgoing','unknownChats','outgoingChats','received','groups','uncertain','allowed','errors'];
const STATES=['access','listener','storage','enabled'];
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const count=v=>Number.isInteger(v)&&v>=0&&v<=2147483647;
export function validateSummary(v,now=Date.now()){
 if(!exact(v,['version','observedAt','status','counts'])||v.version!==1||!Number.isSafeInteger(v.observedAt)||Math.abs(now-v.observedAt)>5*60*1000)throw Error('invalid summary');
 if(!exact(v.status,STATES)||!STATES.every(k=>typeof v.status[k]==='boolean'))throw Error('invalid status');
 const usable=STATES.every(k=>v.status[k]);
 if(usable?(!exact(v.counts,COUNTS)||!COUNTS.every(k=>count(v.counts[k]))):v.counts!==null)throw Error('invalid counts');
 return {version:1,observedAt:v.observedAt,status:{...v.status},counts:usable?{...v.counts}:null};
}
export function toSnapshot(row,now=Date.now()){
 const fresh=row&&Number.isSafeInteger(row.receivedAt)&&now-row.receivedAt>=0&&now-row.receivedAt<=45*60*1000;
 const summary=fresh?{...row.summary,receivedAt:row.receivedAt}:null;
 const connected=Boolean(summary?.counts);
 return {schemaVersion:1,generatedAt:new Date(now).toISOString(),sources:{cip:false,calls:false,whatsapp:connected},whatsappSummary:summary,conversations:[]};
}
