'use strict';
const {readFileSync,writeFileSync}=require('node:fs');
const {Store}=require('./store.cjs');
const [command,arg,extra]=process.argv.slice(2);
const usage='Waypoint\n  node waypoint.cjs list\n  node waypoint.cjs show TASK_ID\n  node waypoint.cjs configure FILE.json\n  node waypoint.cjs note TASK_ID "What changed"\n  node waypoint.cjs export OUTPUT.json\n  node waypoint.cjs backup OUTPUT.sqlite\n  node waypoint.cjs import-legacy SNAPSHOT.json\n  node server.cjs';
if(!command || command==='help'){console.log(usage);process.exit(0);}
let store;
try {
  store=new Store();
  let result;
  if(command==='list') result=store.read().tasks.map(t=>({id:t.id,title:t.title,project:t.project,status:t.stats.status,archivedAt:t.archivedAt,completedAt:t.completedAt,progress:t.stats.done+'/'+t.stats.total,activeMs:t.stats.elapsedMs}));
  else if(command==='show') {result=store.read().tasks.find(t=>t.id===arg);if(!result)throw Error('Task not found.');}
  else if(command==='configure') {
    const input=JSON.parse(readFileSync(arg,'utf8').replace(/^\uFEFF/,''));
    const revision=input.expectedRevision;delete input.expectedRevision;
    const existing=store.read().tasks.find(t=>t.id===input.id);
    if(existing && revision===undefined)throw Error('Updating an existing task requires expectedRevision from the show command. This protects changes from other chats.');
    result=store.configure(input,revision);
  } else if(command==='note') {
    const task=store.read().tasks.find(t=>t.id===arg); if(!task)throw Error('Task not found.');
    result=store.action({type:'note',taskId:arg,revision:task.revision,text:extra});
  } else if(command==='export') {
    if(!arg)throw Error('Choose an output JSON file.');
    writeFileSync(arg,JSON.stringify(store.read(),null,2)+'\n',{flag:'wx'});result={saved:arg};
  } else if(command==='backup') { if(!arg)throw Error('Choose a new backup SQLite file.'); store.read();store.db.prepare('VACUUM INTO ?').run(arg);result={saved:arg}; } else if(command==='import-legacy') result=store.importLegacy(JSON.parse(readFileSync(arg,'utf8').replace(/^\uFEFF/,'')));
  else throw Error(usage);
  console.log(JSON.stringify(result,null,2));
} catch(error){console.error(error.message);process.exitCode=1;} finally{store?.close();}
