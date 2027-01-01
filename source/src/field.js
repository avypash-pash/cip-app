  /* ---------- C.I.P Field: יומן ביקורים מתוזמן, ללא מעקב מיקום ברקע ---------- */
  var FVIS = { kind:'cip-field-visit-v1', site:'cip-field-site-v1', pending:new Map(), tick:null };
  var FST = [
    ['paid','שולם'], ['unpaid','טרם שולם'], ['inv','נדרש להפיק חשבונית'],
    ['quote','נדרשת הצעת מחיר'], ['warranty','במסגרת אחריות'], ['none','ללא חיוב']
  ];
  function fieldStatus(st){ var found=FST.find(function(x){return x[0]===st;}); return found ? found[1] : ''; }
  function fieldTime(t){ return new Date(t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}); }
  function fieldClock(ms){ var n=Math.max(0,Math.floor(ms/1000)); return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(function(x){return String(x).padStart(2,'0');}).join(':'); }
  function fieldElapsed(v, now){ return Math.max(0,(v.endAt == null ? now : v.endAt)-v.startAt); }
  function fieldName(id){ var c=S.clients.get(id); return c ? (c.name || 'לקוח ללא שם') : 'לקוח אינו זמין'; }
  function fieldRecords(){ return Array.from(S.settings.values()).filter(function(v){return v && v.kind===FVIS.kind && typeof v.clientId==='string' && Number.isFinite(v.startAt) && (v.endAt==null || Number.isFinite(v.endAt));}).sort(function(a,b){return b.startAt-a.startAt;}); }
  function fieldActive(){ return fieldRecords().filter(function(v){return v.endAt==null;}); }
  function fieldDayBounds(now){ var a=new Date(now); a.setHours(0,0,0,0);var b=new Date(a);b.setDate(b.getDate()+1);return [a.getTime(),b.getTime()]; }
  function fieldToday(records, now){
    var b=fieldDayBounds(now);
    return records.filter(function(v){return v.startAt < b[1] && ((v.endAt==null ? now : v.endAt)>b[0] || v.startAt>=b[0]);});
  }
  function fieldDayTotal(records, now){
    var b=fieldDayBounds(now);
    return records.filter(function(v){return v.endAt!=null;}).reduce(function(n,v){return n+Math.max(0,Math.min(v.endAt,b[1])-Math.max(v.startAt,b[0]));},0);
  }
  function fieldOpenBalance(v){ return v.endAt!=null && ['unpaid','inv','quote'].indexOf(v.st)>=0; }
  function fieldNormalize(s){ return String(s||'').trim().toLocaleLowerCase('he-IL').replace(/[\s׳״'".-]+/g,''); }
  function fieldSiteId(cid){return 'cip-field-site-'+cid;}
  function fieldPosition(p){
    var c=p && p.coords ? p.coords : p;
    if(!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude) || !Number.isFinite(c.accuracy) || Math.abs(c.latitude)>90 || Math.abs(c.longitude)>180 || c.accuracy<0 || c.accuracy>120) return null;
    return {latitude:Math.round(c.latitude*1e4)/1e4,longitude:Math.round(c.longitude*1e4)/1e4,accuracy:Math.ceil(c.accuracy)};
  }
  function fieldDistance(a,b){
    var rad=Math.PI/180, dlat=(b.latitude-a.latitude)*rad, dlon=(b.longitude-a.longitude)*rad;
    var x=Math.sin(dlat/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(dlon/2)**2;
    return 12742000*Math.asin(Math.sqrt(Math.max(0,Math.min(1,x))));
  }
  function fieldNearby(pos,sites,clients){
    if(!pos)return [];
    return sites.filter(function(s){return s && s.kind===FVIS.site && clients.has(s.clientId) && fieldPosition(s);}).map(function(s){return {clientId:s.clientId, distance:fieldDistance(pos,s),radius:Math.min(240,Math.max(100,pos.accuracy+s.accuracy+20))};}).filter(function(s){return s.distance<=s.radius;}).sort(function(a,b){return a.distance-b.distance;});
  }
  function fieldNewRecord(id,cid,now){
    if(!id || !cid || !Number.isFinite(now))throw new Error('בחר לקוח');
    return {id:id,kind:FVIS.kind,clientId:cid,startAt:now,endAt:null,st:'',note:'',updatedAt:now};
  }
  function fieldFinish(v,start,end,note,st,amount,now){
    note=String(note||'').trim();
    if(!v || v.kind!==FVIS.kind || !Number.isFinite(start) || !Number.isFinite(end) || start<0 || end<start || end>now)throw new Error('בדוק את שעות הכניסה והיציאה');
    if(note.length<3 || note.length>2000)throw new Error('יש לתעד מה בוצע (3–2000 תווים)');
    if(!fieldStatus(st))throw new Error('בחר מצב תשלום');
    var raw=String(amount==null?'':amount).trim(), amt=raw===''?null:Number(raw);
    if(['paid','unpaid','inv'].indexOf(st)<0)amt=null;
    if(amt!==null && (!Number.isFinite(amt) || amt<=0 || amt>100000000))throw new Error('סכום לא תקין');
    if(st==='paid' && amt===null)throw new Error('יש להזין את הסכום ששולם');
    if(v.pay && (st!==v.st || amt!==v.amt))throw new Error('תשלום שכבר נרשם ניתן לתקן רק בכרטיס הלקוח.');
    return Object.assign({},v,{startAt:start,endAt:end,note:note,st:st,amt:amt,updatedAt:Math.max(now,Number(v.updatedAt||0)+1)});
  }
  /* Separate settings documents per visit/site: no full client document replacement.
     Cloud saves use the existing owner-only collection, check the actual result, and
     recognize Firestore's optimistic local snapshot while offline. */
  async function fieldStore(obj){
    var previousPending=FVIS.pending.get(obj.id), localPending=S.settings.get(obj.id);
    if(previousPending && (!localPending || localPending.updatedAt!==previousPending.updatedAt))throw new Error('שמירה קודמת עדיין ממתינה לקליטה');
    if(!repo){
      var prev=S.settings.get(obj.id);
      try{
        await save('settings',obj);
        var saved=JSON.parse(localStorage.getItem(LS)||'{}').settings||[];
        if(!saved.some(function(x){return x.id===obj.id && x.updatedAt===obj.updatedAt && x.kind===obj.kind;}))throw new Error('local');
      }catch(e){
        if(prev)S.settings.set(obj.id,prev);else S.settings.delete(obj.id);
        renderAll();throw new Error('השמירה המקומית נכשלה. נסה שוב.');
      }
      return 'saved';
    }
    var result, delay;
    var write=Promise.resolve().then(function(){return repo.settings.doc(obj.id).set(obj);});
    FVIS.pending.set(obj.id,obj);
    var done=write.then(function(){
      if(FVIS.pending.get(obj.id)===obj)FVIS.pending.delete(obj.id);
      if(!S.settings.has(obj.id) || Number(S.settings.get(obj.id).updatedAt||0)<=obj.updatedAt)S.settings.set(obj.id,obj);
      try{evRender();}catch(e){}
      return 'saved';
    },function(){
      if(FVIS.pending.get(obj.id)===obj)FVIS.pending.delete(obj.id);
      toast('שמירת הביקור נכשלה. בדוק את החיבור ונסה שוב.');
      try{evRender();}catch(e){}
      return 'failed';
    });
    result=await Promise.race([done,new Promise(function(r){delay=setTimeout(function(){r('pending');},2500);})]);
    clearTimeout(delay);
    if(result==='failed')throw new Error('השמירה נכשלה. הנתונים בטופס לא נמחקו.');
    if(result==='pending'){
      var x=S.settings.get(obj.id);
      if(!x || x.updatedAt!==obj.updatedAt)throw new Error('השמירה ממתינה לחיבור; בדוק לפני ניסיון נוסף.');
    }
    return result;
  }
  function fieldCss(){
    if(document.getElementById('cipFieldCss'))return;
    var style=h('style',{id:'cipFieldCss'});
    style.textContent='.fd-del{display:grid;gap:6px;margin-top:4px}.fd-del .btn{width:100%}'
      +'#cipField{--fd-navy:#002e3c;--fd-blue:#006b8b;--fd-rust:#923a25;display:grid;gap:8px;margin:8px 0 16px;color:inherit}'
      +'#cipField .fd-card,.fd-dialog .fd-card,#evAsk .fd-card{border:1px solid var(--line,#d9e4e8);border-radius:14px;padding:13px;display:grid;gap:10px;min-width:0}'
      +'.fd-active{border-color:#006b8b!important}.fd-clock{font-size:2rem;letter-spacing:.03em;font-variant-numeric:tabular-nums;color:#006b8b;font-weight:800;direction:ltr;text-align:center}'
      +'.fd-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.fd-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}.fd-sub{font-size:.85rem;color:var(--muted,#64747c);line-height:1.5}.fd-note{white-space:pre-wrap;overflow-wrap:anywhere}'
      +'.fd-dialog{display:grid!important;gap:12px;max-height:88vh;max-height:88dvh;overflow:auto;width:min(96vw,530px)!important;box-sizing:border-box;direction:rtl}'
      +'.fd-dialog input,.fd-dialog textarea,.fd-dialog select{width:100%;max-width:100%;box-sizing:border-box}.fd-dialog textarea{resize:vertical}.fd-picker{display:grid;gap:7px;max-height:210px;overflow:auto}.fd-picker .btn{text-align:right;white-space:normal}'
      +'.fd-choice{border:2px solid #006b8b!important;background:#e6f2f8!important;color:#002e3c!important}.fd-primary{background:#002e3c!important;color:white!important;border-color:#002e3c!important}.fd-exit{background:#923a25!important;color:white!important;border-color:#923a25!important}.fd-secondary{color:#006b8b!important}.fd-error{color:#923a25;font-weight:700;line-height:1.45}.fd-check{display:flex;gap:8px;align-items:flex-start}.fd-check input{width:auto!important}.fd-dialog .btn,#cipField .btn{min-height:44px}.fd-dialog label{font-weight:600}.fd-dialog [disabled],#cipField [disabled]{opacity:.55;cursor:not-allowed}'
      +'.fd-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px;padding:10px 14px;border-radius:14px;border:1.5px solid var(--line,#d9e4e8);background:var(--surface,#fff)}'
      +'.fd-bar.on{border-color:#006b8b;background:#e6f2f8;color:#002e3c}.fd-bar.warn{border-color:#c98a12;background:#fff3d6;color:#5a3a00}'
      +'.fd-barinfo{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.fd-bar .fd-clock{font-size:1.25rem;text-align:start}.fd-bar .fd-sub{flex-basis:100%;margin:0}.fd-bar .btn{min-height:44px}'
      +'.fd-mini{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:46px;padding:8px 12px;border:1px solid var(--line,#d9e4e8);border-radius:12px;background:transparent;color:inherit;font:inherit;text-align:start;cursor:pointer;box-sizing:border-box}.fd-mini b{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fd-mini .fd-sub{flex:0 0 auto;direction:ltr;unicode-bidi:plaintext}.fd-tag{flex:0 0 auto;font-size:.78rem;padding:3px 9px;border-radius:999px;background:#e6f2f8;color:#002e3c;white-space:nowrap}'
      +'.fd-hist{max-height:none!important;overflow:visible!important}.fd-day{font-weight:700;font-size:.9rem;color:#002e3c;margin:8px 2px 0;padding-top:2px}'
      +'.fd-detail{display:grid;gap:12px}.fd-hero{display:flex;align-items:center;justify-content:space-between;gap:10px}.fd-hname{font-size:1.2rem;overflow-wrap:anywhere}'
      +'.fd-kv{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;padding:12px;border:1px solid var(--line,#d9e4e8);border-radius:12px}.fd-k{font-size:.82rem;color:var(--muted,#64747c)}.fd-v{font-weight:700;text-align:end;font-variant-numeric:tabular-nums}'
      +'.fd-notebox{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;padding:12px;border-radius:12px;background:var(--bg,#f3f7f9);border:1px solid var(--line,#d9e4e8);max-height:34vh;overflow:auto}'
      +'.fd-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.fd-actions .btn{width:100%}'
      +'@media(max-width:350px){.fd-grid,.fd-actions{grid-template-columns:1fr}}';
    document.head.append(style);
  }
  function fieldTick(){
    document.querySelectorAll('[data-fd-start]').forEach(function(el){el.textContent=fieldClock(Date.now()-Number(el.dataset.fdStart));});
  }
  function fieldButton(txt,fn,cls){return h('button',{class:'btn '+(cls||''),type:'button',text:txt,on:{click:fn}});}
  function fieldDialog(title,nested){
    var did='fdDialog';
    if(nested){
      var ex=document.querySelectorAll('.askov');for(var xi=0;xi<ex.length;xi++){if(ex[xi].getAttribute('aria-label')===title)return null;}
      did=['fdDialog','fdDialog2','fdDialog3'].filter(function(i){return !document.getElementById(i);})[0];if(!did)return null;
    }else if(document.getElementById(did))return null;
    fieldCss();
    var box=h('div',{class:'askbox invbox fd-dialog'}), dlg=h('div',{id:did,class:'askov',role:'dialog','aria-modal':'true','aria-label':title},box);
    var parent=null, menuOrigin=null;
    if(!nested){var mn=document.getElementById('menu');if(mn&&mn.tagName==='DETAILS'&&mn.open){menuOrigin=mn;mn.open=false;}}
    if(nested){var pv=[].slice.call(document.querySelectorAll('.askov')).filter(function(x){return x.style.display!=='none';});parent=pv[pv.length-1]||null;}
    var state={box:box,modal:dlg,stop:null,busy:false,close:function(){
      if(state.busy)return;
      if(state.stop)state.stop();
      dlg.remove();
      if(parent&&document.body.contains(parent))parent.style.display='';
      if(menuOrigin){setTimeout(function(){menuOrigin.open=true;},30);}
    }};
    box.append(h('div',{class:'fd-row'},h('h3',{text:title}),fieldButton((parent||menuOrigin)?'חזרה':'ביטול',function(){state.close();},'ghost')));
    if(parent){box.append(h('div',{class:'fd-sub',text:'נפתח מתוך: '+(parent.getAttribute('aria-label')||'')}));parent.style.display='none';}
    if(menuOrigin)box.append(h('div',{class:'fd-sub',text:'נפתח מתוך: הגדרות'}));
    document.body.append(dlg);
    return state;
  }
  function fieldSpeech(input,btn,msg,dlg,onInput){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition, rec=null, base='', stopped=false;
    function stop(){ if(rec){var r=rec;rec=null;stopped=true;try{r.abort();}catch(e){}} btn.textContent='הכתב'; }
    dlg.stop=stop;
    btn.addEventListener('click',function(){
      if(rec){try{rec.stop();}catch(e){stop();}return;}
      if(!SR){msg.textContent='הכתבה אינה זמינה במכשיר. אפשר להקליד.';return;}
      try{
        base=input.value.trim();stopped=false;var r=new SR();rec=r;r.lang='he-IL';r.interimResults=false;r.continuous=false;
        r.onresult=function(e){if(stopped||rec!==r)return;var t='';for(var i=0;i<e.results.length;i++)if(e.results[i].isFinal!==false)t+=' '+e.results[i][0].transcript;input.value=(base+' '+t).trim().slice(0,input.maxLength>0?input.maxLength:2000);if(onInput)onInput();};
        r.onend=function(){if(rec===r){rec=null;btn.textContent='הכתב';}};
        r.onerror=function(){if(rec===r){rec=null;btn.textContent='הכתב';msg.textContent='לא ניתן להכתיב. אפשר להקליד.';}};
        r.start();btn.textContent='עצור';msg.textContent='';
      }catch(e){rec=null;btn.textContent='הכתב';msg.textContent='לא ניתן להפעיל מיקרופון. אפשר להקליד.';}
    });
  }
  function fieldDelete(id,after){
    var v=S.settings.get(id);if(!v||v.kind!==FVIS.kind)return;
    if(FVIS.pending.has(id)){toast('הביקור ממתין לסנכרון. נסה שוב בעוד רגע.');return;}
    var dk=typeof oneDraftKey==='function'?oneDraftKey(id):'';
    remove('settings',id);
    if(dk&&S.settings.has(dk))remove('settings',dk);
    toast(v.pay||v.oneApplied?'הדיווח נמחק. תשלום ועדכונים שנרשמו קודם לא בוטלו.':'הדיווח נמחק');
    evRender();if(typeof after==='function')after();
  }
  /* מחיקה בשני לחיצות (כמו מחיקת לקוח). מוחק רק את רישום הביקור, לא תשלום או עדכון שכבר נרשמו */
  function fieldDeleteNode(v,after){
    var wrap=h('div',{class:'fd-del'});
    if(v.pay||v.oneApplied)wrap.append(h('div',{class:'fd-sub',text:'המחיקה מסירה רק את רישום הביקור. תשלום ועדכונים שכבר נרשמו נשארים.'}));
    wrap.append(confirmBtn(v.endAt==null?'בטל כניסה':'מחק דיווח',function(){fieldDelete(v.id,after);},'ghost'));
    return wrap;
  }
  function fieldVisitRow(v){
    var active=v.endAt==null, pending=FVIS.pending.has(v.id), name=fieldName(v.clientId), row=h('div',{class:'fd-card'+(active?' fd-active':'')});
    var link=fieldButton(name,function(){if(S.clients.has(v.clientId))openClient(v.clientId);else toast('כרטיס הלקוח אינו זמין');},'ghost');
    row.append(h('div',{class:'fd-row'},link,h('span',{class:'fd-sub',text:active?'ביקור פתוח':fieldStatus(v.st)||'ללא מצב'})));
    row.append(h('div',{class:'fd-sub',text:'כניסה: '+fieldTime(v.startAt)+(active?'':' · יציאה: '+fieldTime(v.endAt))}));
    if(active){var cc=S.clients.get(v.clientId);if(cc){var info=[cc.status,cc.phone].filter(Boolean).join(' · ');if(info)row.append(h('div',{class:'fd-sub',text:info}));}}
    if(active&&typeof oneLocalDraft==='function'&&oneLocalDraft(v))row.append(h('div',{class:'fd-sub',text:'טיוטת יציאה שמורה; הביקור ממתין לסיום בחיבור לשרת.'}));
    if(active)row.append(h('div',{class:'fd-clock','data-fd-start':String(v.startAt),text:fieldClock(Date.now()-v.startAt)}));
    else{
      row.append(h('div',{class:'fd-row'}, h('b',{text:'משך: '+fieldClock(fieldElapsed(v,Date.now()))}),h('span',{class:'fd-sub',text:v.amt!=null?money(v.amt):''})));
      row.append(h('div',{class:'fd-note',text:v.note||''}));
    }
    if(v.visitPurpose)row.append(h('div',{class:'fd-sub',text:svPurposeLabel(v.visitPurpose)}));
    if(v.visitPurpose==='sales')row.append(svRecorderControl(v,active?'start':'review'));
    if(pending)row.append(h('div',{class:'fd-sub',text:'ממתין לסנכרון'}));
    var btn=fieldButton(active?'יציאה מלקוח':'ערוך דיווח',function(){fieldCheckout(v.id,true);},active?'fd-exit':'ghost');
    row.append(btn);
    if(!active&&v.oneEligible===true&&!v.oneApplied&&!v.pay&&typeof oneContinue==='function')row.append(fieldButton('השלם OneClick',function(){oneContinue(v.id);},'fd-primary'));
    if(!active&&v.oneApplied){row.append(h('div',{class:'fd-sub',text:'עדכון OneClick נשמר · '+(Array.isArray(v.oneApplied.actions)?v.oneApplied.actions.length:0)+' פעולות'}));
      if(v.oneApplied.draft&&typeof oneOpenDraft==='function')row.append(fieldButton('פתח טיוטה',function(){oneOpenDraft(v.clientId,v.oneApplied.draft);},'ghost'));}
    row.append(fieldDeleteNode(v));
    return row;
  }
  /* פס כניסה/יציאה אחד לכל המסכים: בית, כרטיס לקוח, ניהול משימות. הכול מאותו מצב ביקור. */
  function fieldBarPaint(el){
    var cid=el.dataset.fdBar||'', act=fieldActive()[0]||null, pend=Array.from(FVIS.pending.values()).filter(function(v){return v.kind===FVIS.kind&&v.endAt==null;})[0]||null, vis=act||pend;
    el.textContent='';el.className='fd-bar';
    if(vis){
      var same=!cid||vis.clientId===cid;
      el.classList.add('on');
      el.append(h('div',{class:'fd-barinfo'},h('b',{text:same&&cid?'בביקור אצל הלקוח הזה':'בביקור אצל '+fieldName(vis.clientId)}),h('span',{class:'fd-clock','data-fd-start':String(vis.startAt),text:fieldClock(Date.now()-vis.startAt)})),
        fieldButton('יציאה מלקוח',function(){fieldCheckout(vis.id,true);},'fd-exit'));
      if(same&&vis.visitPurpose==='sales')el.append(svRecorderControl(vis,'start'));
      if(!same)el.append(h('div',{class:'fd-sub',text:'את הלקוח הזה לא רשמת. אם הגעת אליו, צא קודם מהביקור הפתוח.'}));
    }else{
      el.classList.add(cid?'warn':'idle');
      el.append(h('div',{class:'fd-barinfo'},h('b',{text:cid?'לא רשום ביקור אצל '+fieldName(cid):'לא בביקור'})),
        fieldButton(cid?'כניסה ללקוח הזה':'כניסה ללקוח',function(){fieldCheckin(cid||undefined);},'fd-primary'));
    }
  }
  function fieldBarNode(cid){var el=h('div',{class:'fd-bar','data-fd-bar':cid||'',dir:'rtl'});fieldBarPaint(el);return el;}
  function fieldBarsRefresh(){
    try{fieldCss();if(!FVIS.tick)FVIS.tick=setInterval(fieldTick,1000);
      var t=document.getElementById('v-tasks');
      if(t&&!t.querySelector('[data-fd-bar=""]'))t.prepend(fieldBarNode(''));
      document.querySelectorAll('[data-fd-bar]').forEach(fieldBarPaint);
    }catch(e){}
  }
  function fieldClientBar(c){
    var v=document.getElementById('dView');if(!v||!c)return;fieldCss();
    v.querySelectorAll('[data-fd-bar]').forEach(function(x){x.remove();});
    var head=v.querySelector('.dhead');if(head)head.before(fieldBarNode(c.id));
  }
  function fieldDiary(sinceMs,clientId){
    var out=[];S.clients.forEach(function(c){if(clientId&&c.id!==clientId)return;(c.visits||[]).forEach(function(v){if(v&&(v.at||0)>=sinceMs)out.push({c:c,v:v});});});
    return out.sort(function(a,b){return (b.v.at||0)-(a.v.at||0);});
  }
  function fieldDiaryRow(x){
    var v=x.v, st=typeof evName==='function'?evName(v.st):'', t=new Date(v.at||Date.now()).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'});
    return h('button',{class:'fd-mini',type:'button','aria-label':'פתח כרטיס לקוח: '+(x.c.name||''),on:{click:function(){var d=document.getElementById('fdDialog');if(d)d.remove();openClient(x.c.id);}}},
      h('b',{text:x.c.name||'לקוח'}),h('span',{class:'fd-sub',text:t+' · תועד ידנית'+(v.amt?' · '+money(v.amt):'')}),h('span',{class:'fd-tag',text:st||'ללא מצב'}));
  }
  function fieldRender(container){
    fieldCss();
    if(!FVIS.tick)FVIS.tick=setInterval(fieldTick,1000);
    var records=fieldRecords(), active=records.filter(function(v){return v.endAt==null;}), now=Date.now(), today=fieldToday(records,now), closed=today.filter(function(v){return v.endAt!=null;}), older=records.filter(function(v){return fieldOpenBalance(v)&&today.indexOf(v)<0;});
    var panel=h('div',{id:'cipField',dir:'rtl'});
    var start=fieldButton('כניסה ללקוח',fieldCheckin,'fd-primary');start.disabled=active.length>0||Array.from(FVIS.pending.values()).some(function(v){return v.kind===FVIS.kind&&v.endAt==null;});
    panel.append(h('div',{class:'fd-grid'},start,fieldButton('סיכומי ביקורים',function(){fieldHistory();},'ghost')));
    if(window.quickFill)panel.append(fieldButton('מילוי מהיר',function(){window.quickFill();},'ghost'));
    if(active.length>1)panel.append(h('div',{class:'fd-error',text:'נמצאו מספר ביקורים פתוחים. סגור כל ביקור לפי השעות בפועל.'}));
    active.forEach(function(v){panel.append(fieldVisitRow(v));});
    panel.append(h('div',{class:'fd-sub',text:'היום: '+closed.length+' ביקורים סגורים · '+active.length+' פתוחים · זמן מדווח '+fieldClock(fieldDayTotal(closed,now))}));
    closed.slice(0,2).forEach(function(v){panel.append(fieldMini(v));});
    var d0=new Date();d0.setHours(0,0,0,0);var diary=fieldDiary(d0.getTime());
    if(diary.length){diary.slice(0,3).forEach(function(x){panel.append(fieldDiaryRow(x));});if(diary.length>3)panel.append(fieldButton('עוד '+(diary.length-3)+' תיעודים ידניים',function(){fieldHistory();},'ghost'));}
    if(closed.length>2)panel.append(fieldButton('עוד '+(closed.length-2)+' ביקורים היום',function(){fieldHistory();},'ghost'));
    if(older.length){
      var od=h('details',{class:'fd-older'},h('summary',{class:'fd-sub',text:'ביקורים קודמים הדורשים המשך טיפול ('+older.length+')',style:'cursor:pointer'}));
      older.slice(0,2).forEach(function(v){od.append(fieldMini(v));});
      if(older.length>2)od.append(fieldButton('עוד '+(older.length-2)+' ביקורים',function(){fieldHistory();},'ghost'));
      panel.append(od);
    }
    container.append(panel);
  }
  function fieldCheckin(pre){
    if(fieldActive().length || Array.from(FVIS.pending.values()).some(function(v){return v.kind===FVIS.kind&&v.endAt==null;})){toast('יש ביקור פתוח. סגור אותו תחילה.');return;}
    var dlg=fieldDialog('כניסה ללקוח');if(!dlg)return;
    var box=dlg.box, q=h('input',{type:'search',placeholder:'חפש או הכתב שם לקוח',autocomplete:'off','aria-label':'שם לקוח',maxlength:160}), msg=h('div',{class:'fd-sub',role:'status',text:'אפשר להציע לקוח לפי המיקום הנוכחי. לא יופעל מעקב ברקע.'}), err=h('div',{class:'fd-error',role:'alert'}),
      picker=h('div',{class:'fd-picker'}), selected=h('div',{class:'fd-sub',text:'בחר לקוח מהרשימה'}), mic=fieldButton('הכתב',function(){},'ghost'), pos=null, cid='', id='cip-field-visit-'+newId(), keep=h('input',{type:'checkbox'}), locating=false;
    var purpose=svPicker(), geo=fieldButton('זיהוי מיקום',locate,'ghost'), submit=fieldButton('התחל ביקור',commit,'fd-primary');
    function locate(){
      if(locating)return;
      if(!navigator.geolocation){msg.textContent='המכשיר אינו מאפשר זיהוי מיקום. בחר לקוח ידנית.';return;}
      locating=true;geo.disabled=true;msg.textContent='בודק מיקום…';
      navigator.geolocation.getCurrentPosition(function(p){
        locating=false;geo.disabled=false;if(!dlg.modal.isConnected)return;
        pos=fieldPosition(p);
        msg.textContent=pos?'המיקום נקלט. בחר את הלקוח המתאים.':'המיקום אינו מספיק מדויק. בחר לקוח ידנית.';
        keep.disabled=!pos;if(!pos)keep.checked=false;paint();
      },function(){locating=false;geo.disabled=false;if(!dlg.modal.isConnected)return;pos=null;keep.checked=false;keep.disabled=true;msg.textContent='אין גישה למיקום או שהוא לא זמין. אפשר לבחור לקוח ידנית.';paint();},{enableHighAccuracy:true,timeout:10000,maximumAge:0});
    }
    function choose(c){cid=c.id;selected.textContent='נבחר: '+fieldName(cid);purpose.suggest(cid);paint();}
    function paint(){
      var near=fieldNearby(pos,Array.from(S.settings.values()),S.clients), dist=new Map(near.map(function(x){return [x.clientId,x.distance];})), n=fieldNormalize(q.value), list=Array.from(S.clients.values()).filter(function(c){return !n||fieldNormalize(c.name).indexOf(n)>=0;});
      list.sort(function(a,b){return (dist.has(a.id)?dist.get(a.id):1e9)-(dist.has(b.id)?dist.get(b.id):1e9)||String(a.name||'').localeCompare(String(b.name||''),'he');});
      picker.textContent='';
      list.slice(0,50).forEach(function(c){var label=(c.name||'לקוח')+(dist.has(c.id)?' · קרוב למיקום ('+Math.round(dist.get(c.id)/10)*10+' מ׳ בקירוב)':'');var b=fieldButton(label,function(){choose(c);},cid===c.id?'fd-choice':'ghost');b.setAttribute('aria-pressed',String(cid===c.id));picker.append(b);});
      if(!list.length)picker.append(h('div',{class:'fd-sub',text:'לא נמצא לקוח. אפשר להוסיף אותו כאן.'}));
      picker.append(fieldButton('＋ לקוח חדש',function(){clientQuickAdd(q.value,function(c){q.value='';choose(c);});},'ghost'));
      submit.disabled=!cid||dlg.busy;keep.disabled=!pos;
    }
    async function commit(){
      if(dlg.busy||!cid||!S.clients.has(cid))return;
      if(fieldActive().length||Array.from(FVIS.pending.values()).some(function(v){return v.kind===FVIS.kind&&v.endAt==null;})){err.textContent='יש כבר ביקור פתוח. סגור אותו תחילה.';return;}
      if(dlg.stop)dlg.stop();
      dlg.busy=true;submit.disabled=true;err.textContent='';
      var now=Date.now(), v=svApplyPurpose(fieldNewRecord(id,cid,now),purpose.select.value), keepSite=keep.checked&&pos, result;
      try{result=await fieldStore(v);}
      catch(e){err.textContent=e.message;dlg.busy=false;paint();return;}
      var note=result==='pending'?'הביקור נקלט מקומית, ממתין לסנכרון':'הביקור התחיל';
      if(keepSite){try{var sr=await fieldStore(Object.assign({id:fieldSiteId(cid),kind:FVIS.site,clientId:cid,updatedAt:Date.now()},pos));if(sr==='pending')note+=' · המיקום ממתין לסנכרון';}catch(e){note+=' · לא ניתן היה לשמור את מיקום הלקוח';}}
      dlg.busy=false;dlg.close();toast(note+(v.visitPurpose==='sales'?' · פתח מקליט בכרטיס הביקור':''));evRender();
    }
    q.addEventListener('input',function(){cid='';selected.textContent='בחר לקוח מהרשימה';purpose.suggest('');paint();});
    fieldSpeech(q,mic,msg,dlg,function(){cid='';selected.textContent='בחר לקוח מהרשימה';paint();});
    box.append(h('div',{class:'fd-grid'},geo,mic),msg,q,picker,selected,purpose.node,h('label',{class:'fd-check'},keep,h('span',{text:'שמור או עדכן את מיקום הלקוח שבחרתי לצורך הצעה בביקור הבא (רשות).'})),h('div',{class:'fd-sub',text:'שם הלקוח יישמר באמצעות בחירה מפורשת. גם אם המיקום זוהה, לעולם לא נבחר לקוח אוטומטית.'}),err,submit);
    if(typeof pre==='string'&&S.clients.has(pre)){cid=pre;selected.textContent='נבחר: '+fieldName(cid);purpose.suggest(cid);}
    paint();locate();
  }
  function fieldCheckout(id,launchRecorder){
    var v=S.settings.get(id);if(!v||v.kind!==FVIS.kind)return;
    var dlg=fieldDialog(v.endAt==null?'יציאה מלקוח':'עריכת דיווח ביקור');if(!dlg)return;
    var localReport=v.endAt==null&&typeof oneLocalDraft==='function'?oneLocalDraft(v):null, box=dlg.box, initialEnd=localReport?localReport.endAt:v.endAt==null?Date.now():v.endAt, initialStart=localReport?localReport.startAt:v.startAt, start=h('input',{type:'datetime-local','aria-label':'שעת כניסה',value:toInput(new Date(initialStart))}), end=h('input',{type:'datetime-local','aria-label':'שעת יציאה',value:toInput(new Date(initialEnd))}),
      note=h('textarea',{rows:4,placeholder:'מה בוצע אצל הלקוח?',maxlength:2000,'aria-label':'מה בוצע אצל הלקוח'}), st=h('select',{'aria-label':'מצב תשלום'}),
      amount=h('input',{type:'number',min:'0.01',max:'100000000',step:'any',inputmode:'decimal','aria-label':'סכום בשקלים',placeholder:'סכום בש״ח'}), amountWrap=h('div',{}), msg=h('div',{class:'fd-sub',role:'status',text:'הכתב בעברית או הקלד. נדרש תיאור העבודה כדי לסגור ביקור.'}), err=h('div',{class:'fd-error',role:'alert'}),
      clock=h('b',{text:fieldClock(initialEnd-initialStart)}), mic=fieldButton('הכתב',function(){},'ghost'), submit=fieldButton('שמור וסגור ביקור',commit,'fd-primary');
    var pre=localReport||v, saleOutcome=svOutcomePicker(v,pre);note.value=pre.note||'';amount.value=pre.amt!=null?String(pre.amt):'';
    st.append(h('option',{value:'',text:'בחר מצב תשלום'}));FST.forEach(function(s){st.append(h('option',{value:s[0],text:s[1]}));});st.value=pre.st||'';
    if(v.endAt!=null)submit.textContent='שמור תיקון';
    if(v.pay){st.disabled=true;amount.disabled=true;}
    if(v.endAt==null&&typeof oneReview==='function')submit.textContent='המשך לסגירת עבודה';
    amountWrap.append(h('label',{text:'סכום בש״ח (שולם: חובה; חיוב שטרם ידוע: אפשר להשאיר ריק)'}),amount);
    function readTime(input,original){return input.value===toInput(new Date(original))?original:new Date(input.value).getTime();}
    function paint(){amountWrap.hidden=['paid','unpaid','inv'].indexOf(st.value)<0;var a=readTime(start,initialStart),b=readTime(end,initialEnd);clock.textContent=Number.isFinite(a)&&Number.isFinite(b)&&b>=a?fieldClock(b-a):'שעות לא תקינות';}
    function checked(){var latest=S.settings.get(id);if(!latest||latest.kind!==FVIS.kind||latest.updatedAt!==v.updatedAt)throw new Error('הביקור השתנה ממכשיר אחר. סגור ופתח מחדש.');return latest;}
    async function commit(){
      if(dlg.busy)return;err.textContent='';if(salesAnalysis.isSaleBusy&&salesAnalysis.isSaleBusy()){err.textContent='הניתוח עדיין פועל. המתן או בטל את ההסכמה כדי לעצור קריאות נוספות.';return;}if(dlg.stop)dlg.stop();
      if(v.visitPurpose!=='sales'&&v.endAt==null&&window.handoverCheck&&!commit.ok&&String(note.value||'').trim().length>=3){window.handoverCheck(v.clientId,note.value,function(extra){commit.ok=true;dlg.stop=null;if(extra)note.value=(note.value.trim()+'\n'+extra).slice(0,2000);commit();});return;}
      var updated;
      try{updated=svSalesOutcome(fieldFinish(checked(),readTime(start,initialStart),readTime(end,initialEnd),note.value,st.value,amount.value,Date.now()),saleOutcome.value());}
      catch(e){err.textContent=e.message;return;}
      if(v.endAt==null&&typeof oneReview==='function'){oneReview(v,updated,dlg,salesAnalysis.getSaleDraft?salesAnalysis.getSaleDraft():null);return;}
      dlg.busy=true;submit.disabled=true;
      try{var status=typeof oneSaveReport==='function'?await oneSaveReport(v,updated,'edit'):await fieldStore(updated);dlg.busy=false;dlg.close();toast(status==='pending'?'הדיווח נקלט מקומית, ממתין לסנכרון':'הדיווח נשמר ביומן השטח');evRender();}
      catch(e){err.textContent=e.message;dlg.busy=false;submit.disabled=false;}
    }
    start.addEventListener('change',paint);end.addEventListener('change',paint);st.addEventListener('change',paint);
    fieldSpeech(note,mic,msg,dlg);
    var salesAnalysis=svAnalysisControl(v,note);
    box.append(h('h4',{text:fieldName(v.clientId)}),svRecorderControl(v,v.endAt==null?'stop':'review'),salesAnalysis,saleOutcome.node,(window.ideaVisitHints?window.ideaVisitHints(v.clientId):h('span')),h('div',{class:'fd-grid'},h('label',{text:'שעת כניסה'},start),h('label',{text:'שעת יציאה'},end)),h('div',{class:'fd-row'},h('span',{text:'משך הביקור'}),clock),h('div',{class:'fd-grid'},mic,h('div',{class:'fd-sub',text:'אפשר לערוך את ההכתבה'})),note,msg,h('label',{text:'מצב התשלום'},st),amountWrap,h('p',{class:'fd-sub',text:'הדיווח לבדו אינו רושם תשלום ואינו מפיק מסמך. בסגירת עבודה ניתן לאשר עדכונים נוספים. תיקון ביקור קיים אינו משנה תשלום שכבר נרשם.'}),err,submit);
    paint();
    if(window.ideaSortBtn)note.after(window.ideaSortBtn(note,msg));
    if(launchRecorder===true)svCheckoutLaunch(v);
  }
  /* מסך סיכום ביקור אחד: כותרת, נתונים, סיכום הטכנאי ופעולות. נפתח בלחיצה על שורה ברשימה */
  function fieldDetailBody(v,dlg,after,back){
    var active=v.endAt==null, wrap=h('div',{class:'fd-detail'});
    wrap.append(h('div',{class:'fd-hero'},h('b',{class:'fd-hname',text:fieldName(v.clientId)}),h('span',{class:'fd-tag',text:active?'פתוח':(fieldStatus(v.st)||'ללא מצב')})));
    var kv=h('div',{class:'fd-kv'});
    function put(k,val){kv.append(h('div',{class:'fd-k',text:k}),h('div',{class:'fd-v',text:val}));}
    if(v.visitPurpose)put('מטרת הביקור',svPurposeLabel(v.visitPurpose));
    put('כניסה',fieldTime(v.startAt));
    if(!active){put('יציאה',fieldTime(v.endAt));put('משך',fieldClock(fieldElapsed(v,Date.now())));}
    if(v.amt!=null&&v.amt!=='')put('סכום',money(v.amt));
    wrap.append(kv);
    wrap.append(h('div',{class:'fd-k',text:'סיכום הביקור'}),h('div',{class:'fd-notebox',text:v.note||'לא נכתב סיכום'}));
    if(v.oneApplied)wrap.append(h('div',{class:'fd-sub',text:'עדכון OneClick נשמר · '+(Array.isArray(v.oneApplied.actions)?v.oneApplied.actions.length:0)+' פעולות'}));
    if(v.pay)wrap.append(h('div',{class:'fd-sub',text:'תשלום נרשם לביקור זה'}));
    var acts=h('div',{class:'fd-actions'});
    acts.append(fieldButton(active?'יציאה מלקוח':'ערוך דיווח',function(){dlg.close();fieldCheckout(v.id,true);},active?'fd-exit':'fd-primary'));
    if(!active&&v.oneEligible===true&&!v.oneApplied&&!v.pay&&typeof oneContinue==='function')acts.append(fieldButton('השלם OneClick',function(){dlg.close();oneContinue(v.id);},'fd-primary'));
    if(v.oneApplied&&v.oneApplied.draft&&typeof oneOpenDraft==='function')acts.append(fieldButton('פתח טיוטה',function(){dlg.close();oneOpenDraft(v.clientId,v.oneApplied.draft);},'ghost'));
    if(S.clients.has(v.clientId))acts.append(fieldButton('כרטיס לקוח',function(){dlg.close();openClient(v.clientId);},'ghost'));
    if(typeof back==='function')acts.append(fieldButton('חזרה לרשימה',function(){dlg.close();back();},'ghost'));
    if(v.visitPurpose==='sales')wrap.append(svRecorderControl(v,active?'start':'review'));
    wrap.append(acts,fieldDeleteNode(v,after));
    return wrap;
  }
  function fieldDetail(v,back){
    var dlg=fieldDialog('סיכום ביקור');if(!dlg)return;
    dlg.box.append(fieldDetailBody(v,dlg,function(){dlg.close();if(typeof back==='function')back();},back));
  }
  /* שורה אחת לביקור: שם, שעה, משך וסטטוס. withDate מוסיף תאריך (ברשימת הסיכומים) */
  function fieldMini(v,withDate,back){
    var active=v.endAt==null, when=withDate?fieldTime(v.startAt):fieldTime(v.startAt).replace(/^.*,\s*/,'');
    return h('button',{class:'fd-mini',type:'button','aria-label':'פתח סיכום ביקור: '+fieldName(v.clientId),on:{click:function(){
      var d=document.getElementById('fdDialog');if(d&&back){d.remove();}
      fieldDetail(v,back);}}},
      h('b',{text:fieldName(v.clientId)}),
      h('span',{class:'fd-sub',text:when+(active?'':' · '+fieldClock(fieldElapsed(v,Date.now())))}),
      h('span',{class:'fd-tag',text:active?'פתוח':(fieldStatus(v.st)||'ללא מצב')}));
  }
  function fieldDayLabel(ms){
    var d=new Date(ms), t=new Date(), y=new Date(t.getFullYear(),t.getMonth(),t.getDate()-1);
    if(d.toDateString()===t.toDateString())return 'היום';
    if(d.toDateString()===y.toDateString())return 'אתמול';
    return d.toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'numeric'});
  }
  function fieldHistory(clientId){
    clientId=typeof clientId==='string'?clientId:'';
    var dlg=fieldDialog('סיכומי ביקורים');if(!dlg)return;
    var q=h('input',{type:'search',placeholder:'סנן לפי שם לקוח',autocomplete:'off','aria-label':'סינון לקוח'}), stats=h('div',{class:'fd-sub'}), list=h('div',{class:'fd-picker fd-hist'}), more=fieldButton('הצג עוד',function(){limit+=30;paint();},'ghost'), limit=30;
    function paint(){var n=fieldNormalize(q.value), records=fieldRecords().filter(function(v){return (!clientId||v.clientId===clientId)&&(!n||fieldNormalize(fieldName(v.clientId)).indexOf(n)>=0);});stats.textContent=records.length+' ביקורים · זמן סגור מצטבר '+fieldClock(records.filter(function(v){return v.endAt!=null;}).reduce(function(s,v){return s+fieldElapsed(v,Date.now());},0));list.textContent='';var lastDay='';records.slice(0,limit).forEach(function(v){var lb=fieldDayLabel(v.startAt);if(lb!==lastDay){lastDay=lb;list.append(h('div',{class:'fd-day',text:lb}));}list.append(fieldMini(v,false,function(){fieldHistory(clientId);}));});if(!records.length)list.append(h('div',{class:'fd-sub',text:'אין ביקורים להצגה'}));more.hidden=records.length<=limit;}
    q.addEventListener('input',function(){limit=30;paint();});
    var dy=fieldDiary(Date.now()-30*86400000,clientId),dBox=h('div',{class:'fd-picker fd-hist'});
    if(dy.length){dBox.append(h('div',{class:'fd-day',text:'תועדו ידנית (30 ימים אחרונים)'}));dy.slice(0,40).forEach(function(x){var r=fieldDiaryRow(x);dBox.append(h('div',{class:'fd-sub',text:fieldDayLabel(x.v.at||Date.now())}),r);});}
    dlg.box.append(clientId?h('b',{text:fieldName(clientId)}):q,stats,list,more,dBox);paint();
  }
  function fieldClientHistory(c){
    var list=document.getElementById('logList');if(!list||!c)return;fieldCss();
    var rows=fieldRecords().filter(function(v){return v.clientId===c.id;});
    if(!rows.length)return;
    var total=rows.filter(function(v){return v.endAt!=null;}).reduce(function(n,v){return n+fieldElapsed(v,Date.now());},0);
    list.append(h('li',{class:'logrow'},h('div',{class:'fd-row'},h('b',{text:'יומן שטח: '+rows.length+' ביקורים'}),fieldButton('היסטוריית ביקורים',function(){fieldHistory(c.id);},'ghost')),h('span',{class:'fd-sub',text:'זמן ביקורים מתוזמנים: '+fieldClock(total)+' (בנפרד מיומן השעות הידני)'})));
  }
  function fieldEveningInfo(){
    var records=fieldToday(fieldRecords(),Date.now()), active=fieldActive();
    if(!records.length&&!active.length)return null;
    var wrap=h('div',{class:'fd-card'},h('b',{text:'יומן השטח המתוזמן'}),h('p',{class:'fd-sub',text:'הביקורים המתוזמנים כבר רשומים. אין צורך להזין אותם שוב; הוסף כאן רק ביקורים שלא נרשמו.'}));
    records.filter(function(v){return v.endAt!=null;}).forEach(function(v){wrap.append(h('div',{text:fieldName(v.clientId)+' · '+fieldClock(fieldElapsed(v,Date.now()))+' · '+fieldStatus(v.st)}));});
    if(active.length)wrap.append(h('div',{class:'fd-error',text:active.length+' ביקורים עדיין פתוחים. חזור ליומן השטח ודווח יציאה.'}));
    else wrap.append(fieldButton('סיימתי את הסיכום',function(){try{localStorage.setItem(evDoneKey(),'1');}catch(e){}var d=document.getElementById('evAsk');if(d)d.remove();evRender();toast('סיכום היום אושר');},'ghost'));
    return wrap;
  }
