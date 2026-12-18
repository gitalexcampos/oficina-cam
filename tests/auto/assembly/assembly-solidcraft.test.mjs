import assert from 'node:assert/strict';
import {installSolidCraftUI} from '../../../src/desktop/solidcraft-desktop.js';
import {createAssemblyLinks,linkedSolidCraftSource} from '../../../src/assembly/assembly-solidcraft.js';

import {findLinkedSource} from '../../../src/assembly/assembly-links.js';

// Another adapter can address a shared source by its own object identifiers.
const provider={read:source=>source?.testCAD,sameBody:(a,b)=>a.file===b.file&&a.object===b.object};
const metadata={file:3,object:7};
const shared={id:'s1',source:{testCAD:metadata}},unrelated={id:'s2',source:{solidcraft:metadata}};
assert.equal(findLinkedSource({sources:[shared,unrelated]},provider,{...metadata}),shared);
assert.equal(findLinkedSource({sources:[shared,unrelated]},provider,{file:4,object:7}),null);
assert.throws(()=>findLinkedSource({sources:[shared,{...shared,id:'s3'}]},provider,metadata),/assembly.invalid/);

// Real desktop controllers, deterministic timers and an in-memory CAD adapter.
const element=()=>({dataset:{},append(){},replaceChildren(){},setAttribute(){},remove(){}});
const timers=new Set(),requests=[],applied=[];
const tick=async()=>{const pending=[...timers];timers.clear();await Promise.all(pending.map(fn=>fn()));};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const document={id:'runtime1',name:'Fixture',active:true,revision:1,bodies:[{id:'a',name:'A'},{id:'b',name:'B'}]};
let documents=[document],factory,reads=0,exportOverride=null,offline=false;
const desktop=installSolidCraftUI({
 setSolidCraftController:value=>{factory=value;},
 getSolidCraftHandlers:()=>({getContext:()=>({key:'global',busy:false,link:null})}),
 solidcraftStatus:async()=>{
  reads++;
  if(offline)throw Object.assign(Error('offline'),{name:'NotFoundError'});
  return {documents:structuredClone(documents)};
 },
 solidcraftExport:async request=>{
  requests.push(request);
  const output={...request,bytesBase64:'c3Rs',format:request.meshOnly?'stl':'step'};
  return exportOverride?exportOverride(output):output;
 }
},{doc:{createElement:element,getElementById:element},schedule:fn=>{timers.add(fn);return fn;},cancelSchedule:fn=>timers.delete(fn)});
assert.equal(typeof factory.createChild,'function');

let assembly={sources:[{id:'unlinked',source:null}]},busy=false,mutating=false,changes=0;
const find=id=>assembly.sources.find(s=>s.id===id);
const links=createAssemblyLinks({
 getController:()=>factory,getAssembly:()=>assembly,busy:()=>busy,onChange:()=>{changes++;},
 setLink:(id,link)=>{
  if(link)find(id).source.solidcraft=link;
  else delete find(id).source.solidcraft;
  links.sync();
 },
 applyModel:async(id,output,{isCurrent,link,exportMesh})=>{
  assert.equal(mutating,false,'only one update may change the assembly at a time');
  mutating=true;
  try{
   if(output.bodyId==='b')output=await exportMesh();
   await settle();
   if(!isCurrent())return false;
   const sourceId=id??'source-'+output.bodyId;
   if(!find(sourceId))assembly.sources.push({id:sourceId,source:{}});
   find(sourceId).source.solidcraft={...link};
   applied.push([id,output.bodyId,output.format]);
   links.sync(); // a redraw can occur before applyModel returns
   return {sourceId,unchanged:false,reviewCount:0,format:output.format};
  }finally{mutating=false;}
 }
});
links.sync();
assert.equal(timers.size,1,'no watcher for an unlinked model');
assert.deepEqual((await links.list())[0].bodies,document.bodies);
assert.equal(await links.connect(document.id,'a',true),true);
assert.equal(await links.connect(document.id,'b',true),true);
assert.deepEqual(applied,[[null,'a','step'],[null,'b','stl']]);
assert.equal(links.state('source-a').link.bodyId,'a');
assert.equal(links.state('source-b').link.bodyId,'b');
assert.equal(factory.getState().link,null,'the single-model UI never acquired either binding');
assert.equal(links.isBusy(),false);
assert.equal(linkedSolidCraftSource(assembly,links.state('source-a').link).id,'source-a');
assert.equal(linkedSolidCraftSource(assembly,{...links.state('source-a').link,bodyId:'other'}),null);
const before=reads;
document.revision++;
await tick();
assert.equal(reads-before,1,'overlapping polls share status only');
assert.deepEqual(applied.slice(2),[['source-a','a','step'],['source-b','b','stl']]);
assert.equal(links.setAutomatic('source-b',false),true);
document.revision++;
await tick();
assert.equal(applied.length,5);
assert.equal(find('source-b').source.solidcraft.automatic,false);
assert.equal(await links.updateNow('source-b'),true);
assert.deepEqual(applied[5],['source-b','b','stl']);
busy=true;
assert.equal(await links.updateNow('source-a'),false);
busy=false;

const bindings=links.capture();
links.reset();
assert.equal(timers.size,1);
links.sync();
assert.equal(links.state('source-a').mode,'reconnect');
assert.equal(await links.updateNow('source-a'),false,'portable keyless metadata grants no live binding');
links.restore(bindings);
assert.equal(links.state('source-a').mode,'linked');
assert.equal(links.state('source-b').mode,'notAutomatic');
assert.equal(await links.connect(document.id,'missing'),false);
assert.equal(links.getState().mode,'missing');
assert.equal(links.state('source-a').link.bodyId,'a');
offline=true;
await assert.rejects(()=>links.list(),err=>err.mode==='offline');
offline=false;
exportOverride=output=>({...output,bodyId:'wrong'});
assert.equal(await links.updateNow('source-a'),false);
assert.equal(applied.length,6);
let release;
exportOverride=output=>new Promise(resolve=>{release=()=>resolve(output);});
const inFlight=links.updateNow('source-a');
await settle();
assert.equal(links.isBusy(),true);
links.reset();
links.restore(bindings);
release();
assert.equal(await inFlight,false,'a response from a previous tab cannot update this tab');
assert.equal(applied.length,6);
exportOverride=null;
links.reset();links.sync();
assert.equal(await links.reconnect('source-a','wrong','a'),false);
assert.equal(await links.reconnect('source-a',document.id,'b'),false);
assert.equal(await links.reconnect('source-a',document.id,'a'),true);
assert.equal(links.state('source-a').link.bodyId,'a');
assert.equal(links.disconnect('source-b'),true);
assert.equal(find('source-b').source.solidcraft,undefined);
assert.equal(links.state('source-a').link.bodyId,'a');

links.reset();
const key='file-sha256:'+'a'.repeat(64);
find('source-a').source.solidcraft.documentKey=key;
document.documentKey=key;
document.id='runtime2';
links.sync();
assert.equal(links.state('source-a').mode,'reconnecting');
documents.push({...document,id:'ambiguous'});
const n=requests.length;
await tick();
assert.equal(requests.length,n);
assert.equal(links.state('source-a').mode,'missing');
documents.pop();
await tick();
assert.equal(find('source-a').source.solidcraft.documentId,'runtime2');
assert.equal(requests.at(-1).bodyId,'a');
assert.equal(changes>0,true);
assembly=null;
links.sync();
assert.equal(timers.size,1);
links.reset();
desktop.destroy();
assert.equal(timers.size,0);
const web=createAssemblyLinks({getController:()=>null,getAssembly:()=>null,busy:()=>false});
web.sync();
await assert.rejects(()=>web.list(),/assembly.unsupported/);
assert.equal(web.isBusy(),false);
console.log('PASS: assembly SolidCraft links, shared polling, keyless bindings, independent controls, stale transfers, STEP/STL and exact reconnect.');
