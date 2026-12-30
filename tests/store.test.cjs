'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {Store,LEASE}=require('../store.cjs');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const base={id:'slides',title:'Revise slides and script',project:{name:'Seminar',kind:'course'},activity:'Revise',unit:'slide',range:{start:3,end:5}};
function setup(t,file=':memory:'){let now=Date.UTC(2026,9,13,12);const s=new Store(file,()=>now);t.after(()=>s.close());const task=s.configure(base);return {s,id:task.id,advance:n=>{now+=n;},act:(type,itemId,extra={})=>s.action({type,itemId,taskId:task.id,revision:s.read().tasks[0].revision,owner:'test',...extra}),read:()=>s.read().tasks[0]};}
test('inclusive range, pause excludes breaks, average and completion dates',t=>{
  const {s,advance,act,read}=setup(t);
  assert.equal(read().items.length,3);assert.equal(read().stats.remainingMs,null);
  act('start','item-3');advance(10000);act('pause');advance(600000);assert.equal(read().stats.elapsedMs,10000);
  act('start','item-3');advance(5000);act('finish','item-3');
  assert.equal(read().stats.averageMs,15000);assert.equal(read().stats.remainingMs,30000);
  advance(5000);assert.equal(read().stats.remainingMs,25000);
  act('finish','item-4');advance(5000);act('finish','item-5');
  assert.equal(read().stats.done,3);assert.ok(read().completedAt);assert.equal(s.read().running,null);
  assert.equal(read().stats.elapsedMs,25000);assert.equal(read().sessions.reduce((n,i)=>n+i.activeMs,0),25000);
});
test('undo reopens completion, preserves time and retains completion history',t=>{
  const {advance,act,read}=setup(t);
  for(const id of ['item-3','item-4','item-5']){act('start',id);advance(1000);act('finish',id);}
  const completed=read().completedAt;act('undo','item-5');
  assert.equal(read().completedAt,null);assert.equal(read().stats.elapsedMs,3000);
  assert.ok(read().events.some(e=>e.type==='completed'&&e.at===completed));
  assert.equal(read().items[2].elapsedMs,1000);
});
test('server lease caps sleep or stopped servers; repeated start does not double count',t=>{
  const {s,advance,act,read}=setup(t);act('start','item-3');advance(5000);act('start','item-3');
  assert.equal(read().sessions.length,1);advance(LEASE+100000);
  assert.equal(read().stats.elapsedMs,LEASE);
  assert.equal(s.read().running,null);
  assert.equal(read().sessions[0].endedAt,new Date(Date.UTC(2026,9,13,12)+LEASE).toISOString());
});
test('heartbeat extends only the owning timer and cannot revive expired leases',t=>{
  const {s,advance,act,read}=setup(t);act('start','item-3');advance(20000);act('heartbeat',null);
  advance(20000);act('heartbeat',null,{owner:'other'});advance(20000);
  assert.equal(read().stats.elapsedMs,50000);assert.equal(s.read().running,null);
  act('heartbeat');assert.equal(s.read().running,null);
});
test('only one task can be timed and progress is isolated',t=>{
  const {s,advance,act,read}=setup(t);s.configure({...base,id:'other'});act('start','item-3');advance(7000);
  s.action({type:'start',taskId:'other',revision:1,owner:'test'});
  advance(3000);assert.equal(read().stats.elapsedMs,7000);assert.equal(s.read().tasks[1].stats.elapsedMs,3000);
});
test('configuration preserves work, records prior metadata and rejects stale revisions',t=>{
  const {s,act,advance,read}=setup(t);act('start','item-3');advance(1000);act('finish','item-3');
  const current=read();
  s.configure({id:current.id,title:'New title',items:[...current.items,{id:'extra',label:'Rehearse'}]},current.revision);
  assert.equal(read().stats.done,1);assert.equal(read().items[0].elapsedMs,1000);
  assert.equal(read().events.at(-1).detail.previous.title,base.title);
  assert.throws(()=>s.configure({id:current.id,title:'Stale'},current.revision),/another chat/);
  assert.throws(()=>s.configure({id:current.id,items:[{id:'extra',label:'Only item'}]},read().revision),/recorded progress/);
  assert.equal(read().items.length,4);
});
test('invalid edits are atomic; stale action cannot finish twice',t=>{
  const {s,read}=setup(t);const revision=read().revision;
  assert.throws(()=>s.configure({...base,range:{start:5,end:3}},revision),/inclusive range/);
  assert.equal(read().items.length,3);
  s.action({taskId:'slides',revision,type:'finish',itemId:'item-3'});
  assert.throws(()=>s.action({taskId:'slides',revision,type:'finish',itemId:'item-4'}),/changed/);
  assert.equal(read().stats.done,1);
});
test('archiving stops time, restore keeps history, untimed work does not bias pace',t=>{
  const {s,act,advance,read}=setup(t);act('finish','item-3');assert.equal(read().stats.averageMs,null);
  act('start','item-4');advance(5000);act('archive');assert.equal(s.read().running,null);
  assert.throws(()=>act('start','item-4'),/Restore/);act('restore');assert.equal(read().stats.elapsedMs,5000);
});
test('disk persistence and two independent connections preserve changes',t=>{
  const directory=mkdtempSync(join(tmpdir(),'waypoint-test-'));
  const file=join(directory,'test.sqlite');const a=new Store(file),b=new Store(file);
  t.after(()=>{a.close();b.close();assert.equal(require('node:path').dirname(directory),tmpdir());assert.ok(require('node:path').basename(directory).startsWith('waypoint-test-'));rmSync(directory,{recursive:true,force:true});});
  a.configure(base);b.configure({...base,id:'second'});
  assert.equal(a.read().tasks.length,2);
  a.action({type:'finish',taskId:'slides',itemId:'item-3',revision:1});
  assert.equal(b.read().tasks[0].stats.done,1);
  assert.throws(()=>b.configure({id:'slides',title:'old'},1),/another chat/);
});
test('old tracker import preserves durations, identifies unknown dates, deduplicates',t=>{
  const s=new Store(':memory:');t.after(()=>s.close());
  const snapshot={version:1,start:40,end:42,durations:[12000,15000],currentMs:2000};
  const task=s.importLegacy(snapshot);
  assert.equal(task.items[0].label,'Page 40');assert.equal(s.read().tasks[0].stats.elapsedMs,29000);
  assert.equal(s.read().tasks[0].stats.done,2);assert.equal(s.read().running,null);
  assert.match(task.events[0].detail,/unknown/);
  assert.throws(()=>s.importLegacy(snapshot),/already/);
  assert.throws(()=>s.importLegacy({...snapshot,durations:[-1]}),/valid/);
});
test('date, links, duplicate IDs and oversized ranges are validated',t=>{
  const s=new Store(':memory:');t.after(()=>s.close());
  for(const input of [{...base,dueDate:'2026-02-30'},{...base,chatUrl:'javascript:alert(1)'},{...base,range:{start:1,end:2001}},{...base,range:undefined,items:[{id:'same',label:'a'},{id:'same',label:'b'}]}])assert.throws(()=>s.configure(input));
  assert.equal(s.read().tasks.length,0);
});



test('removing untouched pending items completes the retained checklist consistently',t=>{
  const {s,act,read}=setup(t);act('finish','item-3');
  s.configure({id:'slides',items:[read().items[0]]},read().revision);
  assert.equal(read().stats.status,'completed');assert.ok(read().completedAt);
  assert.equal(read().stats.done,read().stats.total);
});

test('server ticks sustain ten minutes without any browser requests',t=>{
  const {s,advance,act,read}=setup(t);act('start','item-3');
  for(let i=0;i<120;i++){advance(5000);s.tick();}
  assert.equal(read().stats.elapsedMs,600000);assert.ok(s.read().running);
  act('pause');advance(60000);s.tick();
  assert.equal(read().stats.elapsedMs,600000);assert.equal(s.read().running,null);
});
test('a delayed server tick caps sleep time and does not revive the session',t=>{
  const {s,advance,act,read}=setup(t);act('start','item-3');
  advance(5000);s.tick();advance(3600000);s.tick();
  assert.equal(read().stats.elapsedMs,5000+LEASE);assert.equal(s.read().running,null);
  assert.match(read().events.at(-1).detail,/computer slept/);
});
