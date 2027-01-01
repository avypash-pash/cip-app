  /* C.I.P Sales: explicit visit purpose and optional local Android recorder. No audio, names,
     phone numbers, credentials or quote amounts cross the browser-to-app link. */
  var SV_PURPOSES = [['','לא סווג'],['sales','פגישת הצעת מחיר'],['service','קריאת שירות'],['install','התקנה'],['collection','גבייה'],['other','ביקור אחר']];
  function svPurposeValid(p){return SV_PURPOSES.some(function(x){return x[0]===p;});}
  function svPurposeLabel(p){return (SV_PURPOSES.find(function(x){return x[0]===p;})||SV_PURPOSES[0])[1];}
  function svApplyPurpose(v,p){if(!svPurposeValid(p))throw new Error('מטרת ביקור לא תקינה');return p?Object.assign({},v,{visitPurpose:p}):v;}
  function svVisitId(id){return typeof id==='string' && /^cip-field-visit-[A-Za-z0-9_-]{1,140}$/.test(id);}
  function svOpenQuotes(cid,quotes){
    return cid?Array.from(quotes||[]).filter(function(q){return q&&q.clientId===cid&&q.sentAt&&!q.status&&!q.approvedAt&&!(q.qaAnswer&&q.qaAnswer.status);}).sort(function(a,b){
      function date(q){var t=typeof q.sentAt==='number'?q.sentAt:Date.parse(q.sentAt);return Number.isFinite(t)?t:0;}
      return date(b)-date(a);
    }):[];
  }
  function svHasOpenQuote(cid,quotes){return svOpenQuotes(cid,quotes).length>0;}
  function svBriefing(cid,quotes){
    return svOpenQuotes(cid,quotes).slice(0,3).map(function(q){
      var rows=Array.isArray(q.rows)?q.rows:[], vat=Number(q.vat);
      var valid=rows.length>0&&q.vat!=null&&Number.isFinite(vat)&&vat>=0&&rows.every(function(r){return r&&r.qty!=null&&r.price!=null&&Number.isFinite(Number(r.qty))&&Number.isFinite(Number(r.price));});
      return {number:String(q.number||'ללא מספר'),total:valid?Math.round(rows.reduce(function(sum,r){return sum+Number(r.qty)*Number(r.price);},0)*(1+vat/100)*100)/100:null};
    });
  }
  function svRecorderUri(v,mode){
    if(!v||v.visitPurpose!=='sales'||!svVisitId(v.id)||!['start','stop','review'].includes(mode))return '';
    if(mode==='start'&&v.endAt!=null)return '';
    return 'intent://meeting/'+encodeURIComponent(v.id)+'?mode='+mode+'#Intent;scheme=cipsales;package=com.cip.sales.recorder;end';
  }
  function svPicker(){
    var select=h('select',{'aria-label':'מטרת הביקור'});
    SV_PURPOSES.forEach(function(pair){select.append(h('option',{value:pair[0],text:pair[1]}));});
    var hint=h('p',{class:'fd-sub',text:'רק פגישת הצעת מחיר מציגה אפשרות הקלטה; אין הקלטה אוטומטית.'}), brief=h('div',{class:'fd-card',hidden:true}), customer='';
    function paint(){
      var rows=typeof S!=='undefined'&&S.quotes?Array.from(S.quotes.values()):[], open=svBriefing(customer,rows);
      hint.textContent=open.length?'נמצאה הצעת מחיר שנשלחה ואין בה תשובה מתועדת. אפשר לבחור פגישת הצעת מחיר.':'רק פגישת הצעת מחיר מציגה אפשרות הקלטה; אין הקלטה אוטומטית.';
      brief.hidden=select.value!=='sales'||!customer;brief.textContent='';
      if(brief.hidden)return;
      brief.append(h('b',{text:'תדריך לפני פגישה'}));
      if(!open.length)brief.append(h('p',{text:'אין הצעה פתוחה שנשלחה ומתועדת ללקוח זה.'}));
      open.forEach(function(q){brief.append(h('p',{text:'הצעה '+q.number+(q.total===null?' · סכום לא זמין':' · '+q.total.toLocaleString('he-IL')+' ₪ כולל מע״מ')}));});
      brief.append(h('p',{class:'fd-sub',text:'כדאי לברר מה נדרש לאישור, מי מקבל החלטה ומהו מועד ההמשך. אין להבטיח הנחה או לשנות מחיר ללא אישורך.'}));
    }
    select.addEventListener('change',paint);
    return {select:select,node:h('div',{},h('label',{text:'מטרת הביקור'},select),hint,brief),suggest:function(cid){customer=cid;paint();}};
  }
  function svRecorderControl(v,mode){
    var uri=svRecorderUri(v,mode);
    if(!uri)return h('span',{hidden:true});
    var label=mode==='stop'?'עבור למקליט וסיים הקלטה':mode==='review'?'פתח הקלטות פגישה':'פתח מקליט פגישת מכירה';
    return h('div',{class:'fd-card'},
      h('b',{text:'פגישת מכירה'}),
      h('a',{class:'btn',href:uri,text:label}),
      h('p',{class:'fd-sub',text:mode==='stop'?'לפני סגירת הביקור עצור את ההקלטה באפליקציה או בהתראה. המערכת אינה יכולה לאמת את מצב המיקרופון.':mode==='review'?'הקטעים נשמרים במכשיר שבו הוקלטו.':'נדרשת אפליקציית C.I.P Sales והסכמת כל משתתפי הפגישה. פתיחת הקישור לבדה אינה מפעילה הקלטה.'}));
  }
