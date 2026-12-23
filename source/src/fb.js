import { initializeApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getMessaging, getToken, deleteToken, isSupported } from 'firebase/messaging';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, getDocFromServer } from 'firebase/firestore';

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
window.FBX = {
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
  signIn: function(email, pw){ return signInWithEmailAndPassword(auth, email, pw); },
  // re-check the password for the lock screen; true/false
  verify: function(email, pw){
    return signInWithEmailAndPassword(auth, email, pw).then(function(){ return true; }, function(){ return false; });
  },
  reset: function(email){ return sendPasswordResetEmail(auth, email); },
  signOut: function(){ return signOut(auth); },
  db: { doc: function(){ return { collection: function(name){ return wrapCol(collection(fs, 'owners/' + cur.uid + '/' + name)); } }; } }
};
