import { initializeApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getMessaging, getToken, deleteToken, isSupported } from 'firebase/messaging';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, sendEmailVerification, EmailAuthProvider, reauthenticateWithCredential, setPersistence, browserLocalPersistence, getMultiFactorResolver, multiFactor, TotpMultiFactorGenerator } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, getDocFromServer, runTransaction } from 'firebase/firestore';

var CFG = window.CIP_FIREBASE;
var app = initializeApp(CFG);
var auth = getAuth(app);
var fns = getFunctions(app, 'europe-west1');
var fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
var cur = null;
var first = new Promise(function(res){
  setPersistence(auth, browserLocalPersistence).catch(function(){}).then(function(){
    onAuthStateChanged(auth, function(u){ cur = u; res(u); });
  });
});

function wrapCol(ref){
  return {
    doc: function(id){ var r = doc(ref, id); return { set: function(o){ return setDoc(r, o); }, delete: function(){ return deleteDoc(r); } }; },
    onSnapshot: function(ok, err){ return onSnapshot(ref, { includeMetadataChanges: true }, ok, err); }
  };
}
async function tokId(t){ var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(b)).slice(0, 16).map(function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); }
var PUSH = {
  supported: function(){ return Promise.resolve(('Notification' in window) && ('serviceWorker' in navigator) && ('PushManager' in window)).then(function(ok){ return ok ? isSupported() : false; }).catch(function(){ return false; }); },
  state: function(){ return { perm: ('Notification' in window) ? Notification.permission : 'unsupported', on: !!localStorage.getItem('cip-push') }; },
  enable: async function(vapid){
    var perm = await Notification.requestPermission(); if (perm !== 'granted') { var e = new Error('denied'); e.code = 'denied'; throw e; }
    var reg = await navigator.serviceWorker.ready;
    var tok = await getToken(getMessaging(app), { vapidKey: vapid, serviceWorkerRegistration: reg });
    if (!tok) throw new Error('no token');
    await setDoc(doc(fs, 'owners/' + cur.uid + '/push/' + await tokId(tok)), { token: tok, ua: String(navigator.userAgent).slice(0, 140), at: Date.now() });
    localStorage.setItem('cip-push', tok); return tok;
  },
  disable: async function(){
    var tok = localStorage.getItem('cip-push');
    try { await deleteToken(getMessaging(app)); } catch (e) {}
    if (tok && cur) { try { await deleteDoc(doc(fs, 'owners/' + cur.uid + '/push/' + await tokId(tok))); } catch (e) {} }
    localStorage.removeItem('cip-push');
  }
};
function pubRef(t){ return doc(fs, 'publicQuotes/' + t); }
function pubcRef(t){ return doc(fs, 'publicClients/' + t); }
/* OneClick: all approved business updates commit together or none does.
   The caller supplies a pure plan function; all document refs are scoped here. */
function oneDocId(x){ return typeof x === 'string' && /^[A-Za-z0-9_-]{1,180}$/.test(x) && !['__proto__','constructor','prototype'].includes(x); }
async function oneCommit(req, derive){
  if(!cur||!req||typeof derive!=='function')throw new Error('אין חיבור לחשבון');
  var uid=cur.uid;
  if(!oneDocId(req.visitId)||!req.visitId.startsWith('cip-field-visit-')||!oneDocId(req.clientId))throw new Error('מזהי הביקור אינם תקינים');
  var ids=req.taskIds||[];
  if(!Array.isArray(ids)||ids.length>20||new Set(ids).size!==ids.length||ids.some(x=>!oneDocId(x)))throw new Error('רשימת משימות אינה תקינה');
  if(req.projectId&&!oneDocId(req.projectId))throw new Error('מזהה הפרויקט אינו תקין');
  var owner='owners/'+uid+'/', refs={visit:doc(fs,owner+'settings/'+req.visitId),client:doc(fs,owner+'clients/'+req.clientId),tasks:Object.create(null),services:Object.create(null),project:null,followup:null};
  ids.forEach(function(id){ refs.tasks[id]=doc(fs,owner+'tasks/'+id);if(id.startsWith('sr-')){var sid=id.slice(3);if(!oneDocId(sid))throw new Error('מזהה קריאת שירות אינו תקין');refs.services[sid]=doc(fs,'clientReqs/'+sid);} });
  if(req.projectId)refs.project=doc(fs,owner+'projects/'+req.projectId);
  if(req.follow)refs.followup=doc(fs,owner+'tasks/one-follow-'+req.visitId);
  return runTransaction(fs,async function(tx){
    function read(ref){return tx.get(ref).then(function(s){return s.exists()?Object.assign({},s.data(),{id:s.id}):null;});}
    var state={visit:null,client:null,tasks:Object.create(null),services:Object.create(null),project:null,followup:null};
    var jobs=[read(refs.visit).then(v=>{state.visit=v;}),read(refs.client).then(v=>{state.client=v;})];
    Object.keys(refs.tasks).forEach(id=>jobs.push(read(refs.tasks[id]).then(v=>{state.tasks[id]=v;})));
    Object.keys(refs.services).forEach(id=>jobs.push(read(refs.services[id]).then(v=>{state.services[id]=v;})));
    if(refs.project)jobs.push(read(refs.project).then(v=>{state.project=v;}));
    if(refs.followup)jobs.push(read(refs.followup).then(v=>{state.followup=v;}));
    await Promise.all(jobs);
    if(!cur||cur.uid!==uid)throw new Error('החשבון השתנה');
    var plan=derive(state);
    if(plan.already)return {already:true,result:plan.result};
    if(!plan.visit||!plan.result)throw new Error('תוכנית העדכון אינה תקינה');
    tx.update(refs.visit,plan.visit);
    if(plan.client&&Object.keys(plan.client).length)tx.update(refs.client,plan.client);
    Object.keys(plan.tasks||{}).forEach(function(id){if(!refs.tasks[id])throw new Error('משימה אינה מאושרת');tx.update(refs.tasks[id],plan.tasks[id]);});
    Object.keys(plan.services||{}).forEach(function(id){if(!refs.services[id])throw new Error('קריאה אינה מאושרת');tx.update(refs.services[id],plan.services[id]);});
    if(plan.project){if(!refs.project)throw new Error('פרויקט אינו מאושר');tx.update(refs.project,plan.project);}
    if(plan.followup){if(!refs.followup||state.followup)throw new Error('משימת ההמשך כבר קיימת');tx.set(refs.followup,plan.followup);}
    return {already:false,result:plan.result};
  });
}
window.FBX = {
  oneCommit: oneCommit,
  fn: function(name, data){ return httpsCallable(fns, name, { timeout: 120000 })(data || {}).then(function(r){ return r.data; }); },
  push: PUSH,
  pub: {
    set: function(t, o, merge){ return setDoc(pubRef(t), Object.assign({ owner: cur.uid }, o), merge ? { merge: true } : undefined); },
    get: function(t){ return getDocFromServer(pubRef(t)); },
    del: function(t){ return deleteDoc(pubRef(t)); },
    onSnapshot: function(t, ok, err){ return onSnapshot(pubRef(t), ok, err); }
  },
  pubc: {
    set: function(t, o, merge){ return setDoc(pubcRef(t), Object.assign({ owner: cur.uid }, o), merge ? { merge: true } : undefined); },
    get: function(t){ return getDocFromServer(pubcRef(t)); },
    del: function(t){ return deleteDoc(pubcRef(t)); }
  },
  reqs: {
    onSnapshot: function(ok, err){ return onSnapshot(collection(fs, 'clientReqs'), ok, err); },
    update: function(id, o){ return updateDoc(doc(fs, 'clientReqs/' + id), o); },
    del: function(id){ return deleteDoc(doc(fs, 'clientReqs/' + id)); }
  },
  ready: function(){ return first; },
  user: function(){ return cur; },
  signIn: function(email, pw){
    return signInWithEmailAndPassword(auth, email, pw).catch(function(e){
      if (e && e.code === 'auth/multi-factor-auth-required') { var r = getMultiFactorResolver(auth, e); var err = new Error('mfa'); err.mfa = { resolver: r }; throw err; }
      throw e;
    });
  },
  // second step of a sign-in that asked for a TOTP code
  mfaResolve: function(mfa, code){
    var hint = mfa.resolver.hints.filter(function(h){ return h.factorId === TotpMultiFactorGenerator.FACTOR_ID; })[0] || mfa.resolver.hints[0];
    return mfa.resolver.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(hint.uid, String(code).replace(/\s/g, '')));
  },
  // re-check the password for the lock screen; true/false (a correct password that asks for a code still counts as correct)
  verify: function(email, pw){
    return signInWithEmailAndPassword(auth, email, pw).then(function(){ return true; }, function(e){ return !!(e && e.code === 'auth/multi-factor-auth-required'); });
  },
  reauth: function(pw){ return reauthenticateWithCredential(cur, EmailAuthProvider.credential(cur.email, pw)); },
  mfaCount: function(){ return cur ? multiFactor(cur).enrolledFactors.length : 0; },
  mfaStart: function(){
    return multiFactor(cur).getSession().then(function(s){ return TotpMultiFactorGenerator.generateSecret(s); }).then(function(sec){
      return { secret: sec, key: sec.secretKey, uri: sec.generateQrCodeUrl(cur.email, 'C.I.P') };
    });
  },
  mfaEnroll: function(secret, code){
    return multiFactor(cur).enroll(TotpMultiFactorGenerator.assertionForEnrollment(secret, String(code).replace(/\s/g, '')), 'C.I.P');
  },
  mfaRemove: function(){ var f = multiFactor(cur).enrolledFactors; return f.length ? multiFactor(cur).unenroll(f[0]) : Promise.resolve(); },
  verifyEmail: function(){ return sendEmailVerification(cur); },
  emailVerified: function(){ return !!(cur && cur.emailVerified); },
  reset: function(email){ return sendPasswordResetEmail(auth, email); },
  signOut: function(){ return signOut(auth); },
  db: { doc: function(){ return { collection: function(name){ return wrapCol(collection(fs, 'owners/' + cur.uid + '/' + name)); } }; } }
};
