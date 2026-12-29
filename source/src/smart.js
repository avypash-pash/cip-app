  /* C.I.P Smart: recommendations only. No storage writes, API calls or external services. */
  function smartAssess(data, now) {
    var clock = now || new Date();
    var num = function(x){ var n=Number(x); return Number.isFinite(n)?n:0; };
    var round = function(x){ return Math.round(x*100)/100; };
    var arr = function(x){ return Array.isArray(x)?x:[]; };
    var sum = function(a,fn){ return arr(a).reduce(function(n,x){return n+num(fn(x));},0); };
    var day = function(d){ if (d==null || d==='') return ''; if(typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d; var v=new Date(d); return isNaN(v.getTime())?'':new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(v); };
    var today=day(clock), days=function(a,b){return Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000);};
    var cash=function(n){return new Intl.NumberFormat('he-IL',{style:'currency',currency:'ILS',maximumFractionDigits:2}).format(n);};
    var date=function(v){return v?v.split('-').slice(1).reverse().join('.'):'ללא מועד';};
    var items=[], unscheduledTasks=[], stats={lateDebt:0,balance:0,invoice:0,quotes:0,unscheduled:0};
    var name=function(x){return String(x||'לקוח ללא שם');};
    var add=function(a){items.push(a);};
    var clients=new Map(arr(data.clients).map(function(c){return [c.id,c];}));
    var closed=function(s){return ['ההתקנה הסתיימה','התקנה הושלמה','הושלם','קריאת שירות נסגרה'].indexOf(s)>=0;};
    var left=function(total,p){return Math.max(0,round(num(total)-sum(p,function(x){return x.amount;})));};
    var copy=function(n,msg){return 'שלום '+n+', '+msg+'\nתודה, C.I.P';};
    arr(data.debts).forEach(function(d){
      var amt=left(d.amount,d.payments), due=day(d.due), n=name(d.name);if(amt<=0)return;
      var late=due && due<today, todayDue=due===today;
      if(late)stats.lateDebt+=amt;
      if(late||todayDue||!due)add({group:'finance',priority:late?1:todayDue?2:3,score:late?100+Math.min(40,days(today,due)):80,kind:'debt',id:d.id,clientId:d.clientId,title:(late?'לגבות חוב מ־':todayDue?'לבדוק גבייה מ־':'לקבוע מועד גבייה – ')+n,why:'יתרה ביומן החובות: '+cash(amt)+(late?' · באיחור '+days(today,due)+' ימים':todayDue?' · מועד היום':' · ללא מועד תשלום'),next:'אמת שלא התקבל תשלום; במידת הצורך תאם מועד עם הלקוח.',amount:amt,source:'יומן חובות',draft:copy(n,'אשמח לעדכון לגבי יתרת התשלום המתועדת בסך '+cash(amt)+'.')});
    });
    arr(data.clients).forEach(function(c){
      var n=name(c.name), bal=left(c.dealTotal,c.payments);
      if(bal>0){
        stats.balance+=bal;var done=closed(c.status);
        add({group:'finance',priority:done?2:3,score:done?74:48,kind:'client',id:c.id,clientId:c.id,title:'לבדוק יתרת עסקה – '+n,why:'יתרה בכרטיס הלקוח '+cash(bal)+(done?' · העבודה מסומנת כהושלמה':' · לא בהכרח באיחור'),next:'בדוק מה כבר שולם ומה מועד הגבייה שסוכם. אין לחבר אוטומטית את היתרה לחשבוניות או ליומן חובות.',amount:bal,source:'כרטיס לקוח'});
      }
      var docs=arr(c.docs).filter(function(d){return d.mode!=='demo';});
      docs.filter(function(d){return String(d.type)==='305';}).forEach(function(d){
        var rem=Math.max(0,round(num(d.total)-sum(docs.filter(function(r){return r.forDoc===d.id;}),function(r){return r.total;})));
        if(rem<.01)return;stats.invoice+=rem;
        add({group:'finance',priority:2,score:69,kind:'invoice',id:d.id,clientId:c.id,title:'לבדוק חשבונית פתוחה – '+n,why:'חשבונית '+(d.number||'')+' · יתרה מתועדת '+cash(rem)+' · ללא אימות פירעון מול EasyCount',next:'בדוק קבלה או זיכוי באיזיקאונט לפני פנייה ללקוח.',source:'מסמכי הנהלת חשבונות ב־C.I.P',amount:rem});
      });
      arr(c.visits).forEach(function(v){
        var labels={inv:'לבדוק אם הופק מסמך עבור ',unpaid:'לבדוק תשלום מול ',quote:'להכין הצעת מחיר ל־'};
        if(!labels[v.st])return;add({group:v.st==='unpaid'?'finance':v.st==='quote'?'quotes':'service',priority:2,score:78,kind:'client',id:c.id,clientId:c.id,title:labels[v.st]+n,why:'ביקור פתוח ביומן שטח · '+date(day(v.day||v.at)),next:'בדוק את רישום הביקור והשלם את הטיפול במערכת הקיימת.',source:'יומן שטח'});
      });
      if(c.hasSvc===false)return;
      function nextMonth(base,m){var k=day(base);if(!k||!Number.isInteger(num(m))||num(m)<=0)return '';var v=new Date(k+'T12:00:00Z'),d=v.getUTCDate();v.setUTCDate(1);v.setUTCMonth(v.getUTCMonth()+num(m));var mx=new Date(Date.UTC(v.getUTCFullYear(),v.getUTCMonth()+1,0)).getUTCDate();v.setUTCDate(Math.min(d,mx));return v.toISOString().slice(0,10);}
      var service=nextMonth(c.lastService||c.installDate,c.serviceEvery), war=nextMonth(c.installDate,c.warMonths);
      if(service&&days(service,today)<=7)add({group:'service',priority:service<=today?2:3,score:73,kind:'client',id:c.id,clientId:c.id,title:'לתאם תחזוקה ל־'+n,why:'מועד תחזוקה '+date(service)+(service<today?' · המועד עבר':''),next:'תאם ביקור תחזוקה עם הלקוח.',source:'אחריות ותחזוקה'});
      if(war&&days(war,today)>=0&&days(war,today)<=30)add({group:'service',priority:3,score:40,kind:'client',id:c.id,clientId:c.id,title:'להציע שירות המשך ל־'+n,why:'סיום אחריות מתקרב · '+date(war),next:'בדוק אם הלקוח מעוניין בשירות המשך.',source:'אחריות ותחזוקה'});
    });
    arr(data.tasks).forEach(function(t){
      if(t.done||closed(t.status))return;var due=day(t.due),c=clients.get(t.clientId), n=c?name(c.name):String(t.clientName||''), svc=/קריאת שירות|קריאת שרות|תקל[הת]/.test(String(t.title||'')+' '+String(t.status||''));
      if(!due){stats.unscheduled++;if(svc){add({group:'service',priority:2,score:70,kind:'task',id:t.id,clientId:t.clientId,title:'לקבוע מועד לקריאת שירות: '+(t.title||'משימה פתוחה'),why:(n?n+' · ':'')+'אין לקריאת השירות תאריך יעד תקין.',next:'תאם טיפול עם הלקוח.',source:'משימות ללא מועד'});}else{unscheduledTasks.push(t);}return;}
      if(days(due,today)>3)return;
      var timed=typeof t.due==='string' && /^\d{4}-\d{2}-\d{2}T\d\d:\d\d/.test(t.due), local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(clock).replace(' ','T'), late=due<today||(due===today&&timed&&(/[Zz]$|[+-]\d\d:\d\d$/.test(t.due)?new Date(t.due)<clock:t.due.slice(0,16)<local));
      var p=late?1:due===today?2:3;add({group:svc?'service':'tasks',priority:p,score:late?110:due===today?90:43,kind:'task',id:t.id,clientId:t.clientId,title:t.title||'משימה פתוחה',why:(n?n+' · ':'')+(late?'מועד המשימה חלף':due===today?'מתוכננת להיום':'מתוכננת לימים הקרובים')+' · '+date(due),next:svc?'צור קשר וקבע את המשך הטיפול.':'בצע את המשימה או תאם מחדש.',source:'משימות'});
    });
    if(unscheduledTasks.length)add({group:'tasks',priority:2,score:64,kind:'tasks',title:'לסדר '+unscheduledTasks.length+' משימות ללא מועד',why:'משימות פתוחות ללא תאריך לא מופיעות בלוח היום.',next:'קבע מועד למשימות המתאימות בימים הקרובים; אין צורך לסיים את כולן היום.',source:'משימות ללא מועד',tasks:unscheduledTasks.map(function(t){return {id:t.id,title:String(t.title||'משימה פתוחה')};})});
    arr(data.quotes).forEach(function(q){
      if(q.status||q.approvedAt||(q.qaAnswer&&q.qaAnswer.status))return;
      var n=name(q.name), sent=day(q.sentAt), age=sent?days(today,sent):0, total=round(sum(q.rows,function(x){return num(x.qty)*num(x.price);})*(1+num(q.vat)/100));
      if(sent&&age<3)return;if(sent)stats.quotes++;
      add({group:'quotes',priority:sent&&age>=7?2:3,score:sent?60+Math.min(age,25):37,kind:'quote',id:q.id,clientId:q.clientId,title:sent?'לחזור ל־'+n:'לבדוק טיוטת הצעה – '+n,why:'הצעה '+(q.number||'')+(sent?' מסומנת כנשלחה לפני '+age+' ימים וללא תשובה מתועדת.':' לא מסומנת כנשלחה.'),next:sent?'ברר אם ההצעה התקבלה והאם דרוש תיאום.':'בדוק את ההצעה לפני שליחה.',amount:total,source:'הצעות מחיר',draft:sent?copy(n,'רציתי לוודא שקיבלת את הצעת המחיר '+(q.number||'')+' ולבדוק אם יש שאלות.'):''});
    });
    arr(data.projects).forEach(function(p){
      var lines=arr(p.lines),rev=sum(lines,function(x){return num(x.qty)*num(x.price);}), known=lines.length&&lines.every(function(x){return x.cost!=null&&x.cost!==''&&Number.isFinite(Number(x.cost));}),profit=round(rev-sum(lines,function(x){return num(x.qty)*num(x.cost);})-num(p.extra));
      if(rev<=0)return;var n=name(p.name||p.title),loss=known&&profit<0;
      if(!known||profit/rev<.15)add({group:'profit',priority:loss?2:3,score:loss?82:46,kind:'project',id:p.id,title:(known?'לבדוק רווחיות – ':'להשלים עלויות – ')+n,why:known?'רווח גולמי מתועד '+Math.round(profit/rev*100)+'% · סף בדיקה 15%':'לא לכל הפריטים נרשמה עלות.',next:'בדוק עלויות ותמחור. זה אינו רווח נקי לאחר עובדים ומסים.',source:'פרויקטים'});
    });
    arr(data.products).forEach(function(p){if(p.stock==null||p.stock===''||p.minStock==null||p.minStock===''||!Number.isFinite(Number(p.stock))||!Number.isFinite(Number(p.minStock))||num(p.stock)>num(p.minStock))return;add({group:'profit',priority:3,score:45,kind:'stock',id:p.id,title:'לבדוק מלאי – '+name(p.name),why:'כמות '+num(p.stock)+' · סף '+num(p.minStock),next:'אמת את הכמות בפועל לפני הזמנה.',source:'קטלוג ומלאי'});});
    items.sort(function(a,b){return a.priority-b.priority||b.score-a.score||(b.amount||0)-(a.amount||0)||a.title.localeCompare(b.title,'he');});
    stats.lateDebt=round(stats.lateDebt);stats.balance=round(stats.balance);stats.invoice=round(stats.invoice);
    return {items:items,stats:stats,today:today,urgent:items.filter(function(a){return a.priority===1;}).length,dayCount:items.filter(function(a){return a.priority<=2;}).length};
  }
  var SMART={filter:'all',limit:30,unscheduledExpanded:false};
  function smartClear(){ var root=$('#v-smart'); if(root)root.textContent=''; SMART.filter='all'; SMART.limit=30; SMART.unscheduledExpanded=false; }
  function smartReady(){ return AU.unlocked && !!repo && ['clients','tasks','debts','quotes','projects','products'].every(function(k){return ready[k];}); }
  function smartInput(){var out={};['clients','tasks','debts','quotes','projects','products'].forEach(function(k){out[k]=Array.from(S[k].values());});return out;}
  function smartOpen(a){
    if(!AU.unlocked)return;
    if(a.kind==='tasks'){SMART.unscheduledExpanded=!SMART.unscheduledExpanded;smartRender();return;}
    if(a.kind==='task'&&S.tasks.has(a.id)){jumpToTask(a.id);return;}
    if(a.kind==='quote'&&S.quotes.has(a.id)){setView('quote',false,function(){var q=S.quotes.get(a.id);if(q){acSet('quote');loadQuote(q);}window.scrollTo(0,0);});return;}
    if(a.kind==='invoice'&&S.clients.has(a.clientId)){acOpenHub(S.clients.get(a.clientId));return;}
    if(a.kind==='client'&&S.clients.has(a.id)){setView('clients',false,function(){if(S.clients.has(a.id))openClient(a.id);});return;}
    if(a.kind==='debt'){setView('debts',false,function(){var d=S.debts.get(a.id);if(d){DB.q=d.name||'';$('#dbQ').value=DB.q;renderDebts();}window.scrollTo(0,0);});return;}
    setView(a.kind==='stock'?'pricelist':'projects',false,function(){window.scrollTo(0,0);});
  }
  function smartTaskIdValid(id){return (typeof id==='string'||typeof id==='number')&&/^[A-Za-z0-9_-]+$/.test(String(id));}
  function smartOpenUnscheduled(id){
    if(!AU.unlocked)return;
    if(!smartReady()){smartRender();return;}
    var group=smartAssess(smartInput(),new Date()).items.find(function(x){return x.kind==='tasks';});
    if(!smartTaskIdValid(id)||!S.tasks.has(id)||!group||!group.tasks.some(function(t){return t.id===id;})){toast('המשימה אינה זמינה ברשימה המעודכנת');smartRender();return;}
    jumpToTask(id);
  }
  function smartCopy(s){if(!AU.unlocked)return;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(s).then(function(){toast('הנוסח הועתק');},function(){toast('לא ניתן להעתיק במכשיר הזה');});else toast('העתקה אינה זמינה במכשיר הזה');}
  function smartRender(){
    var root=$('#v-smart'); if(!root||UI.view!=='smart')return;
    root.textContent='';if(!AU.unlocked)return;
    var nav=h('div',{class:'smart-top'},h('div',{},h('div',{class:'smart-over',text:'C.I.P Smart'}),h('h2',{text:'תוכנית פעולה להיום'})),h('button',{class:'btn sm',type:'button',text:'חזרה לראשי',on:{click:function(){setView('home');}}}));
    root.append(nav);
    if(!smartReady()){root.append(h('div',{class:'panel',role:'status',text:repo?'ממתין לסנכרון הנתונים מהחשבון. ההמלצות יופיעו אוטומטית.':'החיבור לנתוני החשבון לא זמין. אין להציג המלצות על סמך נתונים חלקיים.'}));return;}
    var a=smartAssess(smartInput(),new Date()), stats=a.stats, labels={finance:'גבייה',quotes:'הצעות מחיר',tasks:'משימות',service:'שירות',profit:'רווחיות ומלאי'};
    var moneyFmt=function(n){return money(n);};
    root.append(h('div',{class:'smart-hero'},h('div',{},h('div',{class:'smart-over',text:'תמונת מצב לפי הנתונים המסונכרנים בחשבון'}),h('h3',{text:a.urgent?'יש '+a.urgent+' נושאים דחופים לטיפול':'אין כרגע נושאים דחופים לפי הנתונים'}),h('p',{text:a.dayCount+' לטיפול היום · '+a.items.length+' המלצות בסך הכול'})),h('button',{class:'btn',type:'button',text:'העתק תוכנית',on:{click:function(){smartCopy(['C.I.P Smart — '+a.today].concat(a.items.slice(0,12).map(function(x,i){return (i+1)+'. '+x.title+' — '+x.next;})).join('\n'));}}})));
    var metrics=[['חובות באיחור',moneyFmt(stats.lateDebt)],['יתרות לקוחות',moneyFmt(stats.balance)],['הצעות למעקב',String(stats.quotes)],['משימות ללא מועד',String(stats.unscheduled)]];
    root.append(h('div',{class:'smart-metrics'},metrics.map(function(m){return h('div',{class:'smart-metric'},h('span',{text:m[0]}),h('strong',{text:m[1]}));})));
    var filters=[['all','הכל'],['today','דחוף והיום'],['finance','גבייה'],['quotes','הצעות'],['tasks','משימות'],['service','שירות'],['profit','רווחיות ומלאי']];
    root.append(h('div',{class:'smart-filters','aria-label':'סינון המלצות'},filters.map(function(f){return h('button',{class:'btn sm'+(SMART.filter===f[0]?' primary':''),type:'button','aria-pressed':String(SMART.filter===f[0]),text:f[1],on:{click:function(){SMART.filter=f[0];SMART.limit=30;smartRender();}}});})));
    var list=a.items.filter(function(x){return SMART.filter==='all'||(SMART.filter==='today'?x.priority<=2:x.group===SMART.filter);});
    root.append(h('h3',{class:'smart-listtitle',text:SMART.filter==='all'?'במה להתחיל':(list.length===1?'המלצה אחת':list.length+' המלצות')}));
    if(!list.length)root.append(h('div',{class:'panel smart-empty',text:'אין המלצות בקטגוריה זו לפי הנתונים המסונכרנים.'}));
    function card(x){
      var props={class:'btn sm primary',type:'button',text:x.kind==='tasks'?(SMART.unscheduledExpanded?'הסתר משימות':'הצג משימות'):'פתח במערכת',on:{click:function(){smartOpen(x);}}};if(x.kind==='tasks')props['aria-expanded']=String(SMART.unscheduledExpanded);var b=[h('button',props)];if(x.draft)b.push(h('button',{class:'btn sm',type:'button',text:'העתק נוסח',on:{click:function(){smartCopy(x.draft);}}}));
      return h('article',{class:'smart-card smart-p'+x.priority},h('div',{class:'smart-cardtop'},h('span',{class:'smart-pill',text:x.priority===1?'דחוף':x.priority===2?'לטיפול היום':'למעקב'}),h('span',{class:'muted',text:labels[x.group]})),h('h3',{text:x.title}),h('p',{text:x.why}),h('div',{class:'smart-next'},h('b',{text:'הפעולה המומלצת'}),h('p',{text:x.next})),h('small',{class:'muted',text:'מקור: '+x.source}),h('div',{class:'smart-actions'},b),x.kind==='tasks'&&SMART.unscheduledExpanded?h('ul',{class:'list'},(x.tasks||[]).map(function(t){return h('li',{},h('span',{text:t.title}),smartTaskIdValid(t.id)?h('button',{class:'btn sm',type:'button',text:'פתח משימה',on:{click:function(){smartOpenUnscheduled(t.id);}}}):h('small',{class:'muted',text:'מזהה חסר או לא תקין'}));})):h('span',{}));
    }
    root.append(h('div',{class:'smart-cards'},list.slice(0,SMART.limit).map(card)));
    if(list.length>SMART.limit)root.append(h('button',{class:'btn',type:'button',text:'הצג המלצות נוספות ('+(list.length-SMART.limit)+')',on:{click:function(){SMART.limit+=30;smartRender();}}}));
    try{smartIdeas(root);}catch(e){}
    root.append(h('div',{class:'smart-disclaimer',text:'היועץ מבוסס כללים ומציג מידע מהחשבון בלבד; אינו מבצע גבייה, שליחה או עדכונים. ייתכנו רשומות קשורות בין יתרות, חשבוניות וחובות — אין לסכום אותן יחד. מעקב הצעות אחרי 3 ימים וסף רווח גולמי 15%. וואטסאפ והתראות ברקע עדיין לא מחוברים.'}));
  }
  function smartSafeRender(){try{smartRender();}catch(e){var root=$('#v-smart');if(root&&UI.view==='smart'){root.textContent='';root.append(h('div',{class:'panel',text:'לא ניתן לחשב המלצות כרגע. נסה לחזור למסך הראשי ולפתוח מחדש.'}));}}}
  function smartEnter(){ if(!AU.unlocked)return; $('#menu').open=false;setView('smart',false,function(){window.scrollTo(0,0);}); }
  $('#bSmart').addEventListener('click',smartEnter);
  $('#hmSmart').addEventListener('click',smartEnter);
