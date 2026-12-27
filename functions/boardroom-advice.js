// API receives ONLY allowlisted topic codes and integer aggregate counts.
// No user text, secrets, conversation content, names or individual records.
const ids=['connect','calls','dispatch','technical','finance','retention'];
const topics=['meeting','efficiency','development',...ids];
function validateAdvice(x){
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='counts,topic'||!topics.includes(x.topic)||!x.counts||typeof x.counts!=='object'||Array.isArray(x.counts)||Object.keys(x.counts).sort().join(',')!==ids.slice().sort().join(','))throw Error('Invalid summary');
 const counts={};
 for(const id of ids){const v=x.counts[id];if(v===null){counts[id]=null;continue}
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(',')!=='open,urgent'||!Number.isSafeInteger(v.open)||!Number.isSafeInteger(v.urgent)||v.open<0||v.open>1000000||v.urgent<0||v.urgent>v.open)throw Error('Invalid aggregate');
 counts[id]={open:v.open,urgent:v.urgent};
 }
 return {topic:x.topic,counts};
}
function adviceRequest(x,model){
 const clean=validateAdvice(x);
 return {model,max_tokens:700,system:'You are a business workflow adviser to a small low-voltage installation company. Respond in Hebrew. The input contains only anonymized counts of rule-based recommendations per agent: connect (WhatsApp), calls, dispatch, technical, finance, retention. Null means missing data; do not interpret missing as zero. Give three practical, prioritized actions and one development idea. Do not assume individual cases, claim you accessed records, fabricate results, ask for personal details, or suggest autonomous writes or invoice issuance. All business actions require CEO approval.',messages:[{role:'user',content:JSON.stringify(clean)}]};
}

module.exports={adviceRequest,validateAdvice};
