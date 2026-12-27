import {test,before,after} from 'node:test';
import fs from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,deleteDoc,collection,getDocs,serverTimestamp} from 'firebase/firestore';
const DEVICE='rSNM6gC7LGgNUU3hHjcT3XFVYvm2',BOARD='9jX6Ppig5UhZpK5ZKE47zJJbtx22';
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-cip-connect',firestore:{rules:fs.readFileSync('firestore.rules','utf8')}})});
after(async()=>{await env?.cleanup()});
const sample=()=>({version:1,observedAt:Date.now(),updatedAt:serverTimestamp(),status:{access:true,listener:true,storage:true,enabled:true},counts:{incoming:1,outgoing:0,unknownChats:1,outgoingChats:0,received:2,groups:0,uncertain:1,allowed:1,errors:0}});
test('only device writes strict aggregate and only Board reads exact doc',async()=>{
 const writer=env.authenticatedContext(DEVICE).firestore(),reader=env.authenticatedContext(BOARD).firestore(),outsider=env.authenticatedContext('outsider').firestore(),anon=env.unauthenticatedContext().firestore();
 const d=db=>doc(db,'connectAggregate/latest');
 const s=sample();await assertSucceeds(setDoc(d(writer),s));
 await assertSucceeds(getDoc(d(reader)));await assertFails(getDoc(d(writer)));await assertFails(getDoc(d(outsider)));await assertFails(getDoc(d(anon)));
 await assertFails(getDocs(collection(reader,'connectAggregate')));
 await assertFails(setDoc(d(reader),sample()));await assertFails(setDoc(d(outsider),sample()));await assertFails(deleteDoc(d(writer)));await assertFails(setDoc(doc(writer,'connectAggregate/other'),sample()));
 await assertFails(setDoc(d(writer),{...sample(),name:'not permitted'}));
 await assertFails(setDoc(d(writer),{...sample(),counts:{...s.counts,body:'not permitted'}}));
 await assertFails(setDoc(d(writer),{...sample(),counts:{...s.counts,incoming:-1}}));
 await assertFails(setDoc(d(writer),{...sample(),observedAt:Date.now()-3600000}));
 await assertFails(setDoc(d(writer),s)); // replay
 await assertFails(setDoc(d(writer),{...sample(),status:{...s.status,enabled:false}}));
 const paused=sample();paused.status.enabled=false;paused.counts=null;await assertSucceeds(setDoc(d(writer),paused));
});
