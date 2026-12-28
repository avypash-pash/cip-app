/* Read-only recurring service hints; no inference from notes or external data. */
function rfFaultKey(title){
  if(typeof title!=='string')return null;
  var value=title.normalize('NFC').trim().replace(/\s+/g,' ');
  var match=/^(?:קריאת (?:שירות|שרות)|תקלה|תקלת)(?:\s*[:–—-]\s*|\s+)(.+)$/.exec(value);
  if(!match)return null;
  var detail=match[1].trim();
  // The portal truncates descriptions at 90 UTF-16 units. Never equate
  // potentially truncated descriptions, or non-specific placeholders.
  if(detail.length>=90||detail.length<3||!/[\p{L}\p{N}]/u.test(detail)||
     /^(?:תקלה|בעיה|שירות|שרות|קריאה|כללי|כללית|לא ידוע|לא ידועה|לא צוין|ללא פירוט|דחוף)$/u.test(detail))return null;
  return detail;
}
function rfCollect(tasks,clientId){
  var groups=new Map(), seen=new Set(), incomplete=0, eligible=0, missingDates=0;
  if(!Array.isArray(tasks)||typeof clientId!=='string'||!clientId)return {groups:[],eligible:0,incomplete:0,missingDates:0};
  tasks.forEach(function(t){
    if(!t||t.clientId!==clientId||t.repeat)return;
    var title=typeof t.title==='string'?t.title:'', status=typeof t.status==='string'?t.status:'';
    if(/בוטל|בוטלה|withdrawn/i.test(status+' '+title))return;
    if(!/^(?:קריאת\s+(?:שירות|שרות)|תקלה|תקלת)(?:\s|[:–—-]|$)/u.test(title.trim())){
      // A portal service id with missing or unrecognizable title cannot establish similarity.
      if(typeof t.id==='string'&&t.id.indexOf('sr-')===0)incomplete++;
      return;
    }
    var key=rfFaultKey(title);
    if(!key||typeof t.id!=='string'||!t.id){incomplete++;return;}
    if(seen.has(t.id)){incomplete++;return;}
    seen.add(t.id); eligible++;
    var at=typeof t.createdAt==='number'&&Number.isFinite(t.createdAt)&&t.createdAt>0&&
      t.createdAt<=8640000000000000?t.createdAt:null;
    if(at===null)missingDates++;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({id:t.id,at:at,done:t.done===true});
  });
  var matches=[];
  groups.forEach(function(entries,key){
    if(entries.length<2)return;
    entries.sort(function(a,b){return (b.at||0)-(a.at||0)||a.id.localeCompare(b.id);});
    matches.push({title:key,entries:entries});
  });
  matches.sort(function(a,b){return b.entries.length-a.entries.length||a.title.localeCompare(b.title,'he');});
  return {groups:matches,eligible:eligible,incomplete:incomplete,missingDates:missingDates};
}
function rfRender(list,tasks,clientId){
  var found=rfCollect(tasks,clientId);
  var box=h('li',{class:'logrow'},h('b',{text:'חשד לתקלות חוזרות'}));
  box.append(h('div',{class:'muted',text:'לפי תיאורים זהים במשימות שירות של הלקוח בלבד; לא אבחנה ודאית.'}));
  if(!found.groups.length)box.append(h('div',{class:'muted',text:found.eligible?'לא נמצאה כותרת תקלה שחזרה לפחות פעמיים.':'אין מספיק משימות תקלה עם תיאור מזוהה.'}));
  found.groups.forEach(function(group){
    var details=h('details',{},h('summary',{text:group.title+' · '+group.entries.length+' משימות'}));
    group.entries.forEach(function(entry){
      var label=(entry.at===null?'תאריך יצירה לא ידוע':new Date(entry.at).toLocaleDateString('he-IL'))+
        ' · '+(entry.done?'בוצעה':'פתוחה');
      var go=h('button',{class:'btn sm ghost',type:'button',text:'למשימת המקור',on:{click:function(){
        // Find the existing row by exact data attribute; never interpolate a record id into a selector.
        var row=Array.from(list.children).find(function(el){return el.dataset&&el.dataset.tid===entry.id;});
        if(!row){toast('משימת המקור אינה מוצגת כרגע');return;}
        row.scrollIntoView({behavior:'smooth',block:'center'});
        row.setAttribute('tabindex','-1');
        row.focus({preventScroll:true});
      }}});
      details.append(h('div',{class:'row',style:'gap:8px;flex-wrap:wrap;margin:6px 0'},
        h('span',{text:label}),go));
    });
    box.append(details);
  });
  if(found.incomplete||found.missingDates)box.append(h('div',{class:'muted',text:
    'מידע חסר: '+found.incomplete+' משימות ללא זיהוי חד-משמעי; '+found.missingDates+' ללא תאריך יצירה.'}));
  list.prepend(box);
}
if(typeof module!=='undefined'&&module.exports)module.exports={rfFaultKey:rfFaultKey,rfCollect:rfCollect,rfRender:rfRender};
