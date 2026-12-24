import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
var app = initializeApp(window.CIP_FIREBASE);
var db = getFirestore(app);
var fns = getFunctions(app, 'europe-west1');
function ref(t){ return doc(db, 'publicQuotes/' + t); }
function refc(t){ return doc(db, 'publicClients/' + t); }
window.QPUBX = {
  portal: function(n, o){ return httpsCallable(fns, n)(o).then(function(r){ return r.data; }); },
  get: function(t){ return getDoc(ref(t)).then(function(s){ return s.exists() ? s.data() : null; }); },
  update: function(t, o){ return updateDoc(ref(t), o); },
  req: function(o){ var a = new Uint8Array(10); crypto.getRandomValues(a); var id = Date.now().toString(36) + Array.from(a).map(function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); return setDoc(doc(db, 'clientReqs/' + id), o).then(function(){ return id; }); },
  reqCancel: function(id){ return updateDoc(doc(db, 'clientReqs/' + id), { status: 'withdrawn' }); },
  getc: function(t){ return getDoc(refc(t)).then(function(s){ return s.exists() ? s.data() : null; }); }
};
