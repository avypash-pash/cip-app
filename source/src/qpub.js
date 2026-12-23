import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc } from 'firebase/firestore';
var app = initializeApp(window.CIP_FIREBASE);
var db = getFirestore(app);
function ref(t){ return doc(db, 'publicQuotes/' + t); }
function refc(t){ return doc(db, 'publicClients/' + t); }
window.QPUBX = {
  get: function(t){ return getDoc(ref(t)).then(function(s){ return s.exists() ? s.data() : null; }); },
  update: function(t, o){ return updateDoc(ref(t), o); },
  getc: function(t){ return getDoc(refc(t)).then(function(s){ return s.exists() ? s.data() : null; }); }
};
