  /* ---------- C.I.P OneClick: confirm linked customer changes together ---------- */
  function oneAssert(ok, message){if(!ok)throw new Error(message||'הנתונים השתנו. פתח מחדש.');}
  function oneArr(a){return Array.isArray(a)?a:[];}
  function oneId(v){return typeof v==='string' && /^[A-Za-z0-9_-]{1,180}$/.test(v) && !['__proto__','constructor','prototype'].includes(v);}
  function oneDoneStatus(s){return ['התקנה הושלמה','ההתקנה הסתיימה','הושלם'].indexOf(s)>=0;}
  function onePlan(state,req){
    var v=state.visit,c=state.client;
    oneAssert(v&&v.kind==='cip-field-visit-v1'&&v.id===req.visitId&&v.clientId===req.clientId,'הביקור אינו זמין.');
    oneAssert(c&&c.id===req.clientId,'כרטיס הלקוח אינו זמין.');
    if(v.oneApplied)return {already:true,result:v.oneApplied};
    oneAssert(v.updatedAt===req.expectedAt,'הביקור השתנה. פתח מחדש ובדוק את הדיווח.');
    oneAssert(v.endAt==null||v.oneEligible===true,'ביקור ישן: אין לבצע עדכונים חוזרים באופן אוטומטי.');
    var u=svSalesOutcome(fieldFinish(v,req.report.startAt,req.report.endAt,req.report.note,req.report.st,req.report.amt,req.now),req.report.salesOutcome);
    oneAssert(req.workDay===toDay(new Date(u.endAt)),'תאריך העבודה אינו תקין.');
    var visit={startAt:u.startAt,endAt:u.endAt,note:u.note,st:u.st,amt:u.amt,updatedAt:u.updatedAt,oneEligible:true},
      client={}, tasks=Object.create(null), services=Object.create(null), project=null,followup=null,actions=['הביקור נשמר'],payment=false;
    if(u.visitPurpose==='sales'&&typeof u.salesOutcome==='string')visit.salesOutcome=u.salesOutcome;
    oneAssert(!v.pay,'בדיווח זה כבר מסומן תשלום שנרשם; פתח את כרטיס הלקוח לבדיקה.');
    var taskIds=oneArr(req.taskIds);oneAssert(taskIds.length<=20&&new Set(taskIds).size===taskIds.length,'בחר עד 20 משימות שונות.');
    taskIds.forEach(function(id){
      var t=state.tasks[id];
      oneAssert(oneId(id)&&t&&t.id===id&&t.clientId===c.id,'משימה אינה משויכת ללקוח.');
      oneAssert(!t.repeat,'יש לסגור משימה חוזרת באמצעות מנגנון המשימות הקיים.');
      oneAssert(String(t.title||'')===req.taskTitles[id],'משימה השתנתה מאז התצוגה המקדימה.');
      if(id.indexOf('sr-')===0){
        var sid=id.slice(3), r=state.services[sid];
        oneAssert(r&&c.cpToken&&r.token===c.cpToken&&r.status!=='withdrawn','קריאת השירות אינה זמינה או בוטלה.');
        oneAssert(String(r.desc||'')===req.serviceNotes[sid],'קריאת השירות השתנתה מאז התצוגה המקדימה.');
        if(r.status!=='done')services[sid]={status:'done',doneAt:req.now,seenAt:r.seenAt||req.now};
        if(!t.done||t.status!=='קריאת שירות נסגרה')tasks[id]={done:true,doneAt:req.now,status:'קריאת שירות נסגרה'};
      }else if(!t.done)tasks[id]={done:true,doneAt:req.now,status:'ההתקנה הסתיימה'};
      actions.push('משימה: '+String(t.title||'ללא כותרת'));
    });
    var gear=oneArr(req.gear);
    oneAssert(gear.length<=100&&new Set(gear.map(function(x){return x.index;})).size===gear.length,'בחירת ציוד לא תקינה.');
    if(gear.length){
      var g=oneArr(c.gear).slice();
      gear.forEach(function(x){oneAssert(Number.isInteger(x.index)&&x.index>=0&&g[x.index]&&g[x.index].t===x.text,'רשימת הציוד השתנתה. בחר מחדש.');g[x.index]=Object.assign({},g[x.index],{d:true});});
      client.gear=g;actions.push('ציוד שהושלם: '+gear.length+' פריטים');
    }
    if(req.work===true){
      var wid='one-work-'+v.id, work=oneArr(c.work).slice(), w=work.find(function(x){return x.id===wid;});
      oneAssert(!w,'נמצא כבר רישום עבודה מקושר; בדוק את כרטיס הלקוח.');
      work.push({id:wid,sourceVisitId:v.id,at:new Date(u.endAt).toISOString(),day:req.workDay,h:Math.round((u.endAt-u.startAt)/36000)/100,text:u.note});
      client.work=work;actions.push('תיעוד העבודה ושעות הביקור בכרטיס הלקוח');
    }
    if(req.install===true){
      oneAssert(String(c.status||'')===req.clientStatus,'סטטוס הלקוח השתנה.');
      if(!oneDoneStatus(c.status))client.status='התקנה הושלמה';
      actions.push('סיום התקנה');
      if(!oneDoneStatus(c.status)){
        oneAssert(req.warranty===true,'השלמת התקנה דורשת אישור האחריות הנהוגה במערכת.');
        // Preserve any existing dates, warranty terms and service preference.
        if(!c.installDate)client.installDate=req.workDay;
        if(c.warMonths==null){client.warMonths=24;if(c.hasSvc==null)client.hasSvc=true;}
        actions.push('אחריות: שמירת הקיים או ברירת מחדל 24 חודשים');
      }
    }else oneAssert(!req.warranty,'אחריות חדשה מחייבת אישור סיום התקנה.');
    if(req.projectId){
      oneAssert(state.project&&state.project.id===req.projectId&&state.project.clientId===c.id,'הפרויקט אינו משויך ללקוח.');
      oneAssert(String(state.project.name||'')===req.projectName,'הפרויקט השתנה.');
      if(state.project.status!=='הסתיים')project={status:'הסתיים'};
      actions.push('סגירת פרויקט: '+String(state.project.name||''));
    }
    if(req.follow){
      var f=req.follow;oneAssert(typeof f.title==='string'&&f.title.trim().length>=3&&f.title.length<=160,'הזן כותרת משימת המשך.');
      oneAssert(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(f.due)&&Number.isFinite(new Date(f.due).getTime()),'הזן תאריך ושעה למשימת ההמשך.');
      oneAssert(!state.followup,'משימת ההמשך של ביקור זה כבר קיימת.');
      followup={id:'one-follow-'+v.id,sourceVisitId:v.id,title:f.title.trim(),clientId:c.id,note:'מיומן שטח',due:f.due,repeat:'',done:false,doneAt:null,status:'',createdAt:req.now};
      actions.push('משימת המשך: '+followup.title);
    }
    if(req.payment===true){
      oneAssert(u.st==='paid'&&Number.isFinite(u.amt)&&u.amt>0,'מצב התשלום או הסכום אינם תקינים.');
      oneAssert(v.endAt==null||v.oneEligible===true,'אין לרשום תשלום לביקור ישן ללא בדיקה ידנית.');
      var pid='one-pay-'+v.id,pays=oneArr(c.payments).slice(),prior=pays.find(function(p){return p.id===pid||p.sourceVisitId===v.id;});
      oneAssert(!prior||prior.id===pid&&prior.sourceVisitId===v.id&&Number(prior.amount)===u.amt,'נמצא תשלום אחר באותו ביקור. בדוק ידנית.');
      if(!prior){pays.push({id:pid,sourceVisitId:v.id,amount:u.amt,stage:'',at:new Date(u.endAt).toISOString(),note:'מיומן שטח – OneClick'});client.payments=pays;}
      visit.pay=true;payment=true;actions.push('תשלום מדווח: '+u.amt+' ₪');
    }
    var draft=null;
    if(req.draft){
      oneAssert(['305','quote'].indexOf(req.draft.type)>=0,'סוג הטיוטה אינו נתמך.');
      var n=req.draft.net;
      oneAssert(n===null||Number.isFinite(n)&&n>0&&n<=100000000,'הזן מחיר תקין לפני מע״מ או השאר ריק.');
      draft={type:req.draft.type,desc:u.note.slice(0,2000),net:n};
      actions.push(req.draft.type==='305'?'הכנת טיוטת חשבונית (ללא הפקה)':'הכנת טיוטת הצעה (ללא הפקה)');
    }
    var result={at:req.now,actions:actions,payment:payment,draft:draft,taskIds:taskIds.slice()};
    visit.oneApplied=result;
    return {already:false,visit:visit,client:client,tasks:tasks,services:services,project:project,followup:followup,result:result};
  }
  function oneReportPlan(state,req){
    var v=state.visit,c=state.client;
    oneAssert(v&&v.kind==='cip-field-visit-v1'&&v.id===req.visitId&&v.clientId===req.clientId&&c&&c.id===req.clientId,'הביקור או הלקוח אינם זמינים.');
    if(req.mode==='report'&&v.oneApplied)return {already:true,result:v.oneApplied};
    oneAssert(v.updatedAt===req.expectedAt,'הביקור השתנה. פתח אותו מחדש.');
    if(req.mode==='report'&&v.endAt!=null)return {already:true,result:{actions:['הדיווח כבר נשמר']}};
    var u=svSalesOutcome(fieldFinish(v,req.report.startAt,req.report.endAt,req.report.note,req.report.st,req.report.amt,req.now),req.report.salesOutcome);
    var patch={startAt:u.startAt,endAt:u.endAt,note:u.note,st:u.st,amt:u.amt,updatedAt:u.updatedAt};
    if(u.visitPurpose==='sales'&&typeof u.salesOutcome==='string')patch.salesOutcome=u.salesOutcome;
    if(v.endAt==null)patch.oneEligible=true;
    return {already:false,visit:patch,client:{},tasks:{},services:{},result:{actions:['הדיווח נשמר בלבד']}};
  }
  function oneReportRequest(original,updated,mode){
    return {visitId:original.id,clientId:original.clientId,expectedAt:original.updatedAt,report:{startAt:updated.startAt,endAt:updated.endAt,note:updated.note,st:updated.st,amt:updated.amt,...(updated.visitPurpose==='sales'&&typeof updated.salesOutcome==='string'?{salesOutcome:updated.salesOutcome}:{})},now:Date.now(),taskIds:[],mode:mode};
  }
  async function oneSaveReport(original,updated,mode){
    if(!repo)return fieldStore(Object.assign({},updated,{oneEligible:original.endAt==null||original.oneEligible===true}));
    if(!window.FBX||typeof FBX.oneCommit!=='function')throw new Error('נדרשת גרסת החיבור החדשה. לא בוצע עדכון.');
    var req=oneReportRequest(original,updated,mode);
    await FBX.oneCommit(req,function(state){return oneReportPlan(state,req);});
    return 'saved';
  }
  function oneDraftKey(id){return 'cip-one-draft-'+id;}
  function oneLocalDraft(v){var d=S.settings.get(oneDraftKey(v.id));if(!d||d.kind!=='cip-one-draft-v1'||d.clientId!==v.clientId||d.expectedAt!==v.updatedAt)return null;return d.report;}
  async function oneSaveOfflineDraft(original,updated){
    // A separate doc never replaces the visit or its committed payment marker.
    var r=oneReportRequest(original,updated,'report');
    var d={id:oneDraftKey(original.id),kind:'cip-one-draft-v1',clientId:original.clientId,visitId:original.id,expectedAt:original.updatedAt,report:r.report,updatedAt:Date.now()};
    return fieldStore(d);
  }
  function oneReview(original,updated,parent,salesDraft){
    if(document.getElementById('oneDialog'))return;
    var c=S.clients.get(original.clientId);
    if(!c){toast('כרטיס הלקוח אינו זמין');return;}
    fieldCss();
    var dlg=h('div',{id:'oneDialog',class:'askov',role:'dialog','aria-modal':'true','aria-label':'סגירת עבודה חכמה'}), box=h('div',{class:'askbox invbox fd-dialog',dir:'rtl'}), error=h('div',{class:'fd-error',role:'alert'}), busy=false, originalHidden=parent&&parent.modal;
    if(originalHidden)originalHidden.hidden=true;
    dlg.append(box);document.body.append(dlg);
    function close(){if(busy)return;dlg.remove();if(originalHidden)originalHidden.hidden=false;}
    function done(){busy=false;dlg.remove();if(parent){parent.busy=false;parent.close();}try{evRender();}catch(e){}}
    function check(label,def){var i=h('input',{type:'checkbox'});i.checked=!!def;var node=h('label',{class:'fd-check'},i,h('span',{text:label}));return {input:i,node:node};}
    function section(title,children){return h('div',{class:'fd-card'},h('b',{text:title}),children);}
    var work=check('הוסף את התיאור ומשך הביקור ליומן העבודה (בטל אם כבר רשמת ידנית)',true), install=check('סמן שההתקנה הושלמה',false),
      warranty=check('הפעל אחריות ברירת מחדל ל־24 חודשים, ללא דריסת אחריות קיימת',false), pay=check('רשום גם את התשלום המדווח: '+(updated.st==='paid'?money(updated.amt):'')+' – אני מאשר שהוא טרם נרשם',false),
      next=check('צור משימת המשך',false), title=h('input',{type:'text',maxlength:160,placeholder:'כותרת המשימה','aria-label':'כותרת משימת המשך'}), due=h('input',{type:'datetime-local','aria-label':'מועד משימת המשך'}),
      project=h('select',{'aria-label':'פרויקט לסגירה'}), draft=h('select',{'aria-label':'סוג טיוטה'}), net=h('input',{type:'number',min:'0.01',step:'any',max:'100000000',placeholder:'מחיר לפני מע״מ (רשות)','aria-label':'סכום טיוטה לפני מע״מ'}),
      tasks=[],gear=[],taskBox=h('div',{class:'fd-picker'}),gearBox=h('div',{class:'fd-picker'});
    if(original.visitPurpose==='sales'&&salesDraft&&typeof salesDraft.title==='string')title.value=salesDraft.title.trim().slice(0,160);
    var norm=function(t){return String(t||'').replace(/\s+/g,' ').trim().toLocaleLowerCase('he-IL');};
    var reportText=norm(updated.note);
    Array.from(S.tasks.values()).filter(function(t){return t.clientId===c.id&&!t.done;}).forEach(function(t){
      if(t.repeat){taskBox.append(h('span',{class:'fd-sub',text:(t.title||'משימה')+' · חוזרת (יש לסגור במסך משימות)'}));return;}
      var ref=t.id.indexOf('sr-')===0&&typeof SR!=='undefined'&&SR.list?SR.list.get(t.id.slice(3)):null;
      if(t.id.indexOf('sr-')===0&&(!ref||ref.token!==c.cpToken||ref.status==='withdrawn')){taskBox.append(h('span',{class:'fd-sub',text:(t.title||'קריאת שירות')+' · לא ניתן לאמת את הקריאה'}));return;}
      var label=(t.title||'משימה')+(ref?' · סגירה תעדכן גם את הלקוח':'');
      if(norm(t.title).length>3&&reportText.indexOf(norm(t.title))>=0)label+=' · מוזכר בדיווח';
      var x=check(label,false);tasks.push({id:t.id,title:String(t.title||''),serviceNote:ref?String(ref.desc||''):null,input:x.input});taskBox.append(x.node);
    });
    oneArr(c.gear).forEach(function(g,i){if(!g||g.d||typeof g.t!=='string')return;var x=check(g.t,false);gear.push({index:i,text:g.t,input:x.input});gearBox.append(x.node);});
    project.append(h('option',{value:'',text:'ללא שינוי בפרויקט'}));
    Array.from(S.projects.values()).filter(function(p){return p.clientId===c.id&&p.status!=='הסתיים';}).forEach(function(p){project.append(h('option',{value:p.id,text:'סיים: '+(p.name||'פרויקט')}));});
    draft.append(h('option',{value:'',text:'ללא טיוטה'}),h('option',{value:'305',text:'טיוטת חשבונית מס'}),h('option',{value:'quote',text:'טיוטת הצעת מחיר'}));
    draft.value=original.visitPurpose==='sales'?'':updated.st==='inv'?'305':updated.st==='quote'?'quote':'';
    var submit=fieldButton('אשר ועדכן הכל',commit,'fd-primary'), only=fieldButton(original.endAt==null?'שמור דיווח בלבד':'סגור ללא עדכון',reportOnly,'ghost'), offline=fieldButton('שמור טיוטת דיווח ללא חיבור',saveOffline,'ghost'), back=fieldButton('חזרה לדיווח',close,'ghost');offline.hidden=original.endAt!=null;
    var canPay=updated.st==='paid'&&!original.pay&&(original.endAt==null||original.oneEligible===true);
    function paint(){warranty.input.disabled=true;warranty.input.checked=install.input.checked&&!oneDoneStatus(c.status);title.disabled=due.disabled=!next.input.checked;net.disabled=!draft.value;}
    install.input.disabled=oneDoneStatus(c.status);install.input.addEventListener('change',paint);next.input.addEventListener('change',paint);draft.addEventListener('change',paint);paint();
    box.append(h('div',{class:'fd-row'},h('h3',{text:'C.I.P OneClick'}),back),
      h('b',{text:fieldName(c.id)}),h('div',{class:'fd-sub',text:'משך '+fieldClock(updated.endAt-updated.startAt)+' · '+fieldStatus(updated.st)}),h('div',{class:'fd-card fd-note',text:updated.note}),
      section('כרטיס לקוח',[work.node,install.node,warranty.node]),section('סגור רק משימות שבוצעו',taskBox.children.length?taskBox:h('div',{class:'fd-sub',text:'אין משימות פתוחות משויכות'})),
      section('ציוד שהותקן',gear.length?gearBox:h('div',{class:'fd-sub',text:'אין ציוד פתוח ברשימת הלקוח'})),section('פרויקט',project),
      section('המשך טיפול',[next.node,title,due,salesDraft&&title.value?h('div',{class:'fd-sub',text:'טיוטת AI בלבד. סמן יצירת משימה ובחר מועד כדי לאשר.'}):h('span',{hidden:true})]),
      section('תשלום ומסמך',[canPay?pay.node:h('div',{class:'fd-sub',text:'לא יירשם תשלום אוטומטית. ניתן לטפל בתשלומים בכרטיס הלקוח.'}),draft,net,h('div',{class:'fd-sub',text:'המחיר לפני מע״מ אינו נגזר מהתשלום. טיוטה בלבד, ללא הפקה. בדוק חשבוניות קיימות.'})]),
      h('div',{class:'fd-sub',text:'העדכונים העסקיים נשמרים יחד רק בחיבור לשרת. פורטל הלקוח ממשיך להסתנכרן במנגנון הקיים; לא נשלחת הודעה אוטומטית.'}),error,submit,only,offline);
    function locked(v){busy=v;submit.disabled=only.disabled=offline.disabled=back.disabled=v;}
    async function reportOnly(){
      if(busy)return;if(original.endAt!=null){close();return;}locked(true);error.textContent='';
      try{
        await oneSaveReport(original,updated,'report');
        done();toast('הדיווח נשמר. ניתן להשלים OneClick בהמשך.');
      }catch(e){locked(false);error.textContent=String(e.message||'השמירה לא אושרה. אפשר לשמור טיוטה ללא חיבור.');}
    }
    async function saveOffline(){
      if(busy)return;locked(true);error.textContent='';
      try{var status=await oneSaveOfflineDraft(original,updated);done();toast((status==='pending'?'טיוטת הדיווח נשמרה מקומית וממתינה לסנכרון. ':'טיוטת הדיווח נשמרה. ')+'הביקור עדיין פתוח; השלם אותו בחיבור לשרת.');}
      catch(e){locked(false);error.textContent=String(e.message||'לא ניתן לשמור את הטיוטה');}
    }
    async function commit(){
      if(busy)return;error.textContent='';
      if(!repo||!window.FBX||typeof FBX.oneCommit!=='function'){error.textContent='נדרש חיבור לשרת ולגרסת OneClick. אפשר לשמור דיווח בלבד ולהשלים בהמשך.';return;}
      var chosen=tasks.filter(function(t){return t.input.checked;}), pr=project.value&&S.projects.get(project.value), req={visitId:original.id,clientId:c.id,expectedAt:original.updatedAt,report:{startAt:updated.startAt,endAt:updated.endAt,note:updated.note,st:updated.st,amt:updated.amt,...(updated.visitPurpose==='sales'&&typeof updated.salesOutcome==='string'?{salesOutcome:updated.salesOutcome}:{})},now:Date.now(),workDay:toDay(new Date(updated.endAt)),
        work:work.input.checked,install:install.input.checked,warranty:warranty.input.checked,clientStatus:String(c.status||''),payment:canPay&&pay.input.checked,taskIds:chosen.map(function(t){return t.id;}),taskTitles:Object.create(null),serviceNotes:Object.create(null),gear:gear.filter(function(g){return g.input.checked;}).map(function(g){return {index:g.index,text:g.text};}),projectId:pr?pr.id:'',projectName:pr?String(pr.name||''):'',
        follow:next.input.checked?{title:title.value,due:due.value}:null,draft:draft.value?{type:draft.value,net:String(net.value).trim()===''?null:Number(net.value)}:null};
      if(project.value&&!pr){error.textContent='הפרויקט אינו זמין';return;}
      chosen.forEach(function(t){req.taskTitles[t.id]=t.title;if(t.serviceNote!==null)req.serviceNotes[t.id.slice(3)]=t.serviceNote;});
      locked(true);
      try{
        var res=await FBX.oneCommit(req,function(state){return onePlan(state,req);});
        done();toast(res.already?'הביקור כבר עודכן בעבר. לא בוצע עדכון חוזר.':'כל העדכונים שאושרו נשמרו יחד');
        if(res.result&&res.result.draft)oneDraftPrompt(original.id,c.id,res.result.draft);
        if(res.result&&res.result.payment&&typeof incDialog==='function')setTimeout(function(){incDialog(c.id,updated.amt,original.id);},300);
      }catch(e){locked(false);error.textContent='לא התקבל אישור עדכון מהשרת. '+String(e&&e.message||'בדוק את החיבור ונסה שוב.').slice(0,180)+' אם התוצאה אינה ברורה, ניסיון חוזר יבדוק את מזהה הביקור לפני עדכון נוסף.';}
    }
  }
  function oneContinue(id){
    var v=S.settings.get(id);
    if(!v||v.kind!=='cip-field-visit-v1'||v.endAt==null||v.oneEligible!==true||v.oneApplied||v.pay)return;
    oneReview(v,v,null);
  }
  function oneDraftPrompt(id,cid,d){
    if(document.getElementById('oneDraft'))return;
    var dlg=h('div',{id:'oneDraft',class:'askov',role:'dialog','aria-modal':'true','aria-label':'טיוטת מסמך'}), box=h('div',{class:'askbox invbox fd-dialog'});
    function dismiss(){dlg.remove();}
    box.append(h('h3',{text:'הטיוטה הוכנה'}),h('div',{class:'fd-sub',text:'טרם הופק מסמך. בדוק פריטים, מחירים ומסמכים קיימים לפני הפקה.'}),fieldButton('פתח טיוטה לעריכה',function(){dismiss();oneOpenDraft(cid,d);},'fd-primary'),fieldButton('לא עכשיו',dismiss,'ghost'));dlg.append(box);document.body.append(dlg);
  }
  function oneOpenDraft(cid,d){
    var c=S.clients.get(cid);if(!c||!d||['305','quote'].indexOf(d.type)<0){toast('הטיוטה אינה זמינה');return;}
    if(d.type==='quote'){
      setView('quote',false,function(){acSet('quote');openQuote(c);setRows([{desc:d.desc,qty:1,price:d.net==null?'':d.net,cost:''}]);qTotals();QS.dirty=true;});
    }else{
      setView('quote',false,function(){acSet('305');acFillClient(c.id);AC.rows=[{desc:d.desc,qty:1,price:d.net==null?0:d.net}];acRender();});
    }
    toast('טיוטה בלבד; בדוק לפני הפקה');
  }

