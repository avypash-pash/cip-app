const {test}=require('node:test');
const assert=require('node:assert/strict');
const {rfFaultKey,rfCollect,rfRender}=require('../src/recurring-faults.js');
const day=Date.UTC(2026,11,27);
const t=(id,title,extra={})=>({id,title,clientId:'c1',createdAt:day,...extra});
test('exact normalized service titles for one client, date order, done and open',()=>{
  const rows=[t('a','קריאת שירות: מצלמה לא מקליטה'),t('b','תקלה - מצלמה  לא מקליטה',{createdAt:day+1,done:true}),
    t('c','קריאת שירות: מצלמה לא מקליטה',{clientId:'c2'}),
    t('d','קריאת שירות: מצלמה לא נדלקת'),t('e','התקנת מצלמה לא מקליטה')];
  const before=JSON.stringify(rows), r=rfCollect(rows,'c1');
  assert.equal(r.groups.length,1);
  assert.equal(r.groups[0].title,'מצלמה לא מקליטה');
  assert.deepEqual(r.groups[0].entries,[{id:'b',at:day+1,done:true},{id:'a',at:day,done:false}]);
  assert.equal(JSON.stringify(rows),before);
});
test('scheduled repeats, withdrawn requests and duplicates do not create extra evidence',()=>{
  const rows=[t('a','תקלה: אין תמונה'),t('a','תקלה: אין תמונה'),t('b','תקלה: אין תמונה',{repeat:'w'}),
   t('c','תקלה: אין תמונה (בוטלה על ידי הלקוח)'),t('d','תקלה: אין תמונה',{status:'withdrawn'})];
  const r=rfCollect(rows,'c1');assert.equal(r.groups.length,0);assert.equal(r.eligible,1);
  assert.equal(r.incomplete,1);
});
test('generic, missing and potentially truncated descriptions marked incomplete, unknown dates preserved',()=>{
  const rows=[t('sr-a','קריאת שירות'),t('sr-b','קריאת שירות: לא ידוע'),t('sr-c','קריאת שירות: '+ 'א'.repeat(90)),
    t('d','תקלה: אין קליטה',{createdAt:null}),t('e','קריאת שירות: אין קליטה',{createdAt:'2026-12-26'}),
    t('sr-x',''),t('f','תקלה: ???'),t('g','תקלה: אין קליטה',{createdAt:day})];
  const r=rfCollect(rows,'c1');assert.equal(r.incomplete,5);assert.equal(r.missingDates,2);
  assert.equal(r.groups[0].entries.length,3);assert.equal(r.groups[0].entries[2].at,null);
});
test('strict exact grouping and access to no notes, credentials or network',()=>{
  const rows=[t('a','תקלה: אין וידאו',{note:'SECRET-ONLY-NOTE',password:'SECRET-PASSWORD'}),
    t('b','קריאת שרות: אין וידאו',{note:'SECRET-ONLY-NOTE'}),t('c','תקלה: אין וידאו 2')];
  assert.equal(rfFaultKey('התקנה: אין וידאו'),null);
  assert.equal(rfFaultKey('תקלה: אין וידאו'),'אין וידאו');
  assert.equal(rfFaultKey('תקלה: אין וידאו 2'),'אין וידאו 2');
  const r=rfCollect(rows,'c1');assert.equal(r.groups.length,1);
  assert.doesNotMatch(JSON.stringify(r),/SECRET/);
  assert.deepEqual(rfCollect(rows,''),{groups:[],eligible:0,incomplete:0,missingDates:0});
});
test('uses text nodes and exact original row lookup, including special id characters',()=>{
  let focused=0,scrolled=0,misses=0;
  const fake=(tag,props={},...children)=>({tag,props,children,append(...v){this.children.push(...v)}});
  global.h=fake;global.toast=()=>misses++;
  const id='x"] <unsafe>', original={dataset:{tid:id},scrollIntoView(){scrolled++},setAttribute(key,value){assert.equal(key,'tabindex');assert.equal(value,'-1')},focus(){focused++}};
  const list={children:[original],prepend(x){this.children.unshift(x)}};
  try{
    rfRender(list,[t(id,'תקלה: <img src=x> אין תמונה'),t('second','קריאת שירות: <img src=x> אין תמונה')],'c1');
    const walk=n=>n&&typeof n==='object'?[n,...(n.children||[]).flatMap(walk)]:[];
    const nodes=walk(list.children[0]);
    assert.equal(nodes.some(x=>x.tag==='img'),false);
    assert.ok(nodes.some(x=>String(x.props?.text||'').includes('<img src=x>')));
    const buttons=nodes.filter(x=>x.tag==='button');
    assert.equal(buttons.length,2);
    buttons.forEach(x=>x.props.on.click());
    assert.equal(scrolled,1);assert.equal(focused,1);assert.equal(misses,1);
  }finally{delete global.h;delete global.toast;}
});

test('malformed imported titles/status do not crash the client view',()=>{
  assert.doesNotThrow(()=>rfCollect([t('sr-1',{toString:'not a function'},{status:{toString:'not a function'}}),null], 'c1'));
  assert.equal(rfCollect([t('sr-1',{toString:'not a function'})],'c1').incomplete,1);
});
