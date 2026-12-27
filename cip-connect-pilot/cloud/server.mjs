import {Firestore} from '@google-cloud/firestore';
import {createServer} from './http.mjs';
// Dedicated project only; never give this identity write access to the existing CRM.
const projectId=process.env.CONNECT_ISOLATED_PROJECT_ID;
if(!projectId||projectId===process.env.CIP_PROJECT_ID||!/^[a-z][a-z0-9-]{4,29}$/.test(projectId))throw Error('dedicated data project required');
const fs=new Firestore({projectId});
const ref=fs.collection('connectAggregate').doc('latest');
const server=createServer({
 readToken:process.env.CONNECT_READ_TOKEN||'',writeToken:process.env.CONNECT_WRITE_TOKEN||'',
 origins:(process.env.BOARD_ALLOWED_ORIGINS||'').split(',').filter(Boolean),
 // Only one latest aggregate. Older or replayed snapshots cannot overwrite newer ones.
 save:row=>fs.runTransaction(async t=>{const prev=await t.get(ref);if((prev.data()?.summary?.observedAt||0)<row.summary.observedAt)t.set(ref,row);}),
 load:async()=> (await ref.get()).data()||null
});
server.listen(Number(process.env.PORT)||8080);
