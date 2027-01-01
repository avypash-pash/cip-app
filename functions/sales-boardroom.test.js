'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {FIELDS,projectSnapshot}=require('./boardroom-projection');
test('sales day in Israel, explicit outcome, only minimal fields',()=>{
 const now=new Date('2027-01-01T18:00:00Z');
 const visit=(id,dt,outcome,purpose='sales')=>({id,kind:'cip-field-visit-v1',clientId:'test',startAt:Date.parse('2026-12-31T22:01:00Z'),endAt:dt?Date.parse(dt):null,visitPurpose:purpose,salesOutcome:outcome,note:'PRIVATE TRANSCRIPT',audio:'PRIVATE AUDIO'});
 const input={settings:[visit('a','2026-12-31T22:01:00Z','agreed'),visit('b','2027-01-01T17:00:00Z','followup'),visit('c','2026-12-31T21:59:00Z','declined'),visit('d',null),visit('e','2027-01-01T17:00:00Z','paid'),visit('f','2027-01-01T17:00:00Z','agreed','service')],tasks:[{id:'one-follow-b',sourceVisitId:'b',clientId:'test',done:false,title:'Call back'}]};
 const s=projectSnapshot(input,now);
 assert.deepEqual(s.salesToday.counts,{completed:3,open:1,agreed:1,followup:1,undecided:0,declined:0,unclassified:1});
 assert.equal(s.salesToday.opportunities[1].followupTaskId,'one-follow-b');
 assert.doesNotMatch(JSON.stringify(s),/PRIVATE TRANSCRIPT|PRIVATE AUDIO/);
 assert.ok(!FIELDS.settings.includes('note'));
});
