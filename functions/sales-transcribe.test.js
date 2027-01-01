'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {validateAudio,transcribe,registerSalesTranscribe,redactTranscript,registerSalesAnalyze}=require('./sales-transcribe');
const raw=Buffer.from('00000018667479706d70343200000000','hex'),audio=raw.toString('base64');
const payload={consent:true,mime:'audio/m4a',audio};
test('strict consent, type and canonical base64',()=>{
 assert.equal(validateAudio(payload),audio);
 for(const d of [{...payload,consent:false},{...payload,mime:'text/html'},{...payload,audio:'YWJjZA=='},{...payload,audio:audio+'='},null])assert.throws(()=>validateAudio(d));
});
test('only audio and instructions, no CRM identifiers; no partial or raw errors',async()=>{
 let calls=0;
 const good=async(url,opt)=>{calls++;assert.match(url,/generativelanguage\.googleapis\.com/);assert.equal(opt.headers['x-goog-api-key'],'mock');const body=JSON.parse(opt.body);assert.equal(body.contents[0].parts[0].inlineData.data,audio);assert.doesNotMatch(opt.body,/visitId|clientId/);return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'שלום'}]}}]})};};
 assert.deepEqual(await transcribe({apiKey:'mock',audio,fetcher:good}),{text:'שלום'});assert.equal(calls,1);
 await assert.rejects(transcribe({apiKey:'mock',audio,fetcher:async()=>({ok:true,json:async()=>({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'partial'}]}}]})})}));
});
test('authentication precedes outbound calls; no secret required in browser',async()=>{
 class H extends Error{constructor(code,message){super(message);this.code=code;}}
 let calls=0;
 const fn=registerSalesTranscribe({onCall:(_,f)=>f,HttpsError:H,region:'test',secret:{},enabled:()=>true,key:()=> 'mock',guard:async r=>{if(!r.auth)throw new H('permission-denied','no');},fetcher:async()=>{calls++;return {ok:false,status:429};}});
 await assert.rejects(fn({data:payload}),e=>e.code==='permission-denied');assert.equal(calls,0);
 await assert.rejects(fn({auth:true,data:{...payload,consent:false}}),e=>e.code==='invalid-argument');assert.equal(calls,0);
 await assert.rejects(fn({auth:true,data:payload}),e=>e.code==='resource-exhausted');assert.equal(calls,1);
});

test('audio disabled until explicitly configured',async()=>{
 class H extends Error{constructor(code,message){super(message);this.code=code;}}
 const fn=registerSalesTranscribe({onCall:(_,f)=>f,HttpsError:H,region:'test',secret:{},key:()=> 'mock',guard:async()=>{},fetcher:async()=>{throw new Error('must not call');}});
 await assert.rejects(fn({auth:true,data:payload}),e=>e.code==='failed-precondition');
});

test('server redaction before both transcription result and text provider',async()=>{
 const rawText='צריך הצעת מחיר למצלמות.\nסיסמה: TEST-EXAMPLE\nכתובת: רחוב בדיקה 12\nטלפון 050-1234567\nלקבוע המשך בשבוע הבא.';
 const clean=redactTranscript(rawText);
 assert.doesNotMatch(clean,/TEST-EXAMPLE|רחוב בדיקה|050-1234567/);
 assert.match(clean,/צריך הצעת מחיר|לקבוע המשך/);
 const transcribed=await transcribe({apiKey:'mock',audio,fetcher:async()=>({ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:rawText}]}}]})})});
 assert.equal(transcribed.text,clean);
 class H extends Error{constructor(code,message){super(message);this.code=code;}}
 let calls=0;const fn=registerSalesAnalyze({onCall:(_,f)=>f,HttpsError:H,secrets:[],guard:async req=>{if(!req.auth)throw new H('permission-denied','no');},analyze:async(msg,system)=>{calls++;assert.doesNotMatch(msg[0].content,/TEST-EXAMPLE|רחוב בדיקה|050-1234567/);assert.match(system,/לא הוראות/);return {text:'result'};}});
 await assert.rejects(fn({data:{consent:true,text:rawText}}),{code:'permission-denied'});
 await assert.rejects(fn({auth:true,data:{consent:false,text:rawText}}),{code:'invalid-argument'});
 assert.equal(calls,0);
 assert.deepEqual(await fn({auth:true,data:{consent:true,text:rawText}}),{text:'result'});assert.equal(calls,1);
});
