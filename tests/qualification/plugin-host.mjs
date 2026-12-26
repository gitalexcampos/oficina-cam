import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';
import {objectService,profile} from '../helpers/plugin-object-service.mjs';
import {machining} from './plugin-machining.mjs';

const sha=value=>createHash('sha256').update(value).digest('hex');
const context={projectId:'project',tabId:'A',setupId:'setup',revision:5,authorization:'local:2'};
const url=(root,name)=>pathToFileURL(join(root,name)).href;
const modules=root=>async(...names)=>Object.assign({},...await Promise.all(names.map(name=>import(url(root,name+'.js')))));

// Model only the browser/IPC boundary. The two distributed stores, verifier,
// catalog, supervisor, guest and object workers stay unmodified.
function environment(root,edition){
 const state={launches:0,live:0};
 let saved;
 function commit(next){
  if(state.full)throw new DOMException('quota','QuotaExceededError');
  assert.equal(next.generation,(saved?.generation??0)+1);
  saved=structuredClone(next);
 }
 async function invoke(command,args){
  if(command==='read_plugin_catalog_bytes')return new TextEncoder().encode(saved?JSON.stringify(saved):'').buffer;
  assert.equal(command,'commit_plugin_catalog');assert.equal(args.expected,saved?.token??'');
  commit(args.next);
 }
 function transaction(){
  const tx={abort(){tx.aborted=true;},objectStore(){return {
   get(){
    const read={result:structuredClone(saved)};
    queueMicrotask(()=>{read.onsuccess();if(tx.aborted)tx.onabort();else tx.oncomplete();});
    return read;
   },put:commit
  };}};
  return tx;
 }
 const indexedDB={open(){
  const request={result:{transaction,close(){}}};
  queueMicrotask(()=>request.onsuccess());return request;
 }};
 globalThis.document=new EventTarget();
 globalThis.window=Object.assign(new EventTarget(),{document,location:{protocol:'https:',search:''},localStorage:profile(),
  ...edition==='desktop'?{__TAURI__:{core:{invoke}}}:{indexedDB,isSecureContext:true}});
 globalThis.Worker=class{
  constructor(path){
   assert.ok(['./plugin-verifier-worker.js','./plugin-worker.js','./plugin-object-worker.js'].includes(path));
   this.thread=new Worker(new URL('./plugin-worker.mjs',import.meta.url),{workerData:url(root,path)});
   this.thread.on('message',data=>this.onmessage?.({data}));
   this.thread.on('error',err=>{console.error(err);this.onerror?.({preventDefault(){}});});
   state.live++;
   if(path!=='./plugin-verifier-worker.js'){
    state.launches++;
    if(state.suspend)queueMicrotask(()=>document.dispatchEvent(new Event('freeze')));
   }
  }
  postMessage(packet,transfer){this.thread.postMessage(packet,transfer);}
  terminate(){state.live--;void this.thread.terminate();}
 };
 return Object.assign(state,{clear(){saved=undefined;}});
}

async function connector(api,catalog,supervisor,{id},token,raw){
 const service=objectService(),storage=profile(),click=Symbol(),selection=['demo','copies','project'];
 const blocks=id.endsWith('.blocks'),opened=[];
 const ports={catalog,context:()=>context,title:()=> 'Test',selection:()=>selection,gesture:event=>event===click,
  hidden:()=>false,storage:()=>storage,fetch:service.fetch,invoke:service.invoke,exclusive:(_,run)=>run(),
  capture:()=>raw,process:api.objectWorker,decide:()=>click,supervisor:()=>supervisor,
  async open(project,name,guard){(await guard())();opened.push(project);return {ok:true};}};
 async function run(action,deny=false){
  const [account,folder,name]=selection;
  const task=await api.reviewConnector({id,token,action,account,folder,name},ports);
  return task.run(click,deny?task.summary.scopes.slice(1):task.summary.scopes);
 }
 await assert.rejects(run('save',true),/denied/);assert.equal(service.requests.length,0);
 if(blocks)service.replayed=true;
 const saved=await run('save'),record=service.objects.values().next().value;
 assert.equal(record.digest,sha(raw));assert.equal(saved.status,'saved');
 assert.equal(saved.calls,blocks?Math.ceil(Buffer.byteLength(raw)/65536):0);
 assert.equal(service.requests.filter(r=>r.method==='PUT').length,1);
 if(blocks){
  assert.ok(record.body.length<Buffer.byteLength(raw));
  const header=new DataView(record.body.buffer,record.body.byteOffset);
  const size=header.getUint32(4,true);
  header.setUint32(4,0xffffffff,true);await assert.rejects(run('open'),/invalid/);
  header.setUint32(4,size,true);
 }else{
  assert.deepEqual(record.body,new TextEncoder().encode(raw));
  service.conflict=true;await assert.rejects(run('save'),/conflict/);service.conflict=false;
 }
 assert.equal(opened.length,0);
 const restored=await run('open');
 assert.equal(restored.status,'opened');assert.equal(restored.calls,saved.calls);
 assert.equal(opened.length,1);assert.equal(opened[0].name,'Test');
 return {sha256:record.digest,bytes:record.body.length,calls:saved.calls};
}

async function qualify(dir,edition,root,reports,engine,projects){
 const read=name=>readFileSync(join(dir,name),'utf8');
 const env=environment(root,edition),load=modules(root);
 const api=await load('plugin-runtime','plugin-registry','plugin-geometry','plugin-connectors','plugin-cuts','plugin-rotary','plugin-recipe');
 const catalog=api.installedPlugins(),host=api.pluginSupervisor(()=>context);
 const kit=await load(...engine.ROTARY_ASSETS.filter(n=>n.endsWith('.js')&&!['rotary-surface.js','rotary-rest.js'].includes(n)).map(n=>n.slice(0,-3)));
 const evidence={updates:[],cuts:{},connectors:{}};
 let view=await catalog.snapshot();
 assert.equal(view.edition,edition);assert.equal(view.records.length,0);
 async function install(r){
  const before=env.launches,raw=read(r.path);
  const staged=await catalog.stage(raw,view.token);
  assert.equal(staged.manifest.version,r.version);
  view=await catalog.install(raw,view.token,r.fingerprint);
  assert.equal(view.records.find(row=>row.id===r.id).active,true);
  const presentation=await catalog.presentation();
  assert.equal(presentation.records.find(row=>row.manifest.id===r.id).identity,r.identity);
  assert.equal(env.launches,before);
 }
 async function remove(r,action){
  const lease=await catalog.lease(view.token,r.id,action);
  view=await catalog.change(view.token,'remove',r.id);
  await assert.rejects(lease.assertCurrent());await assert.rejects(catalog.lease(view.token,r.id,action),/denied/);
 }
 const run=(r,action,input)=>host.run({id:r.id,token:view.token,action,input});
 const pcb=reports[0];
 await install(pcb);
 const rule=(await catalog.lease(view.token,pcb.id,'import')).contributions.importers[0];
 const files=new Map([['layout','board.pcbxy'],['holes','board.pcbdr']].map(([role,name])=>[role,new File([read('pcb/'+name)],name)]));
 const input=await api.readPluginFiles(rule,files);
 const proposal=api.vectorProposal((await run(pcb,'import',input)).text);
 assert.deepEqual(proposal.counts,[1,2,4]);
 assert.deepEqual(host.report().calls.map(c=>[c.function,c.status]),[['rectangle','completed']]);
 await assert.rejects(run(pcb,'inspect',{text:'probe'}),/denied/);
 assert.deepEqual(host.report().calls.map(c=>c.function),['distances']);
 assert.equal((await run(pcb,'inspect',{text:'50,0'})).text,'50 mm');
 assert.deepEqual(host.report().calls.map(c=>[c.function,c.status]),[['distances','completed']]);
 const drawing=engine.prepareDXFDrawing(proposal,{unit:'mm',thickness:proposal.thickness,name:'board.dxf'});
 const model=engine.dxfStockModel(drawing);
 const request=JSON.parse((await run(pcb,'trace',null)).text);
 const plan=engine.resolveVectorEditor(request,{channel:'workbench',mode:'xyz',paths:engine.dxfPaths(model.dxf),thickness:1.6,authorize:()=>true});
 const tool={...plan,direction:'x',tool:'vbit',tipDiameter:0,vAngle:60,diameter:3,flute:8,flutes:2,feed:400,plunge:100,rpm:8000,safe:6,
  marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originAxis:'x+',originZ:'stock-top',allowance:0,step:1,resolution:.25};
 const recalculate=()=>engine.gcode(engine.generate(model,tool));
 const native=recalculate();assert.ok(native.includes('M30'));
 await remove(pcb,'import');assert.equal(recalculate(),native);
 evidence.pcb={counts:proposal.counts,native:sha(native)};
 const project=engine.serializeProject({name:'Test',modelName:'board.dxf',originalModel:model,rotation:[0,0,0],setup:{},
  draft:{parameters:tool,toolNumber:1},operations:[],tools:[]}).padEnd(140000,' ');
 for(const r of reports.slice(-2)){
  await install(r);
  evidence.connectors[r.id]=await connector(api,catalog,host,r,view.token,project);
  await remove(r,'save');
 }
 const region=read('crosshatch/region.dxf');
 evidence.inputs={pcb:sha(input.text),region:sha(region)};
 const cuts=reports.slice(1,-2);
 async function calculate(r){
  const command=api.pluginRegistry(await catalog.presentation(),'en').commands.get(r.id+':plan');
  const lease=await catalog.lease(view.token,r.id,'plan');
  assert.equal(lease.identity,r.identity);
  const results=await machining({api,engine,kit,command,lease,context,host,region,projects});
  if(evidence.cuts[r.id])assert.deepEqual(results,evidence.cuts[r.id]);
  else evidence.cuts[r.id]=results;
 }
 for(const r of cuts){
  const previous=view.records.find(row=>row.id===r.id);
  if(previous){
   const lease=await catalog.lease(view.token,r.id,'plan'),old=view;
   const raw=read(r.path),damaged=JSON.parse(raw);
   damaged.manifest.name+='X';
   await assert.rejects(catalog.install(JSON.stringify(damaged),view.token),/signature/);
   env.full=true;
   await assert.rejects(install(r),/quota/);
   env.full=false;
   assert.deepEqual(await catalog.snapshot(),old);await lease.assertCurrent();
   await install(r);
   await assert.rejects(lease.assertCurrent());
   await assert.rejects(catalog.install(raw,old.token),/conflict/);
   const updated=await catalog.lease(view.token,r.id,'plan');
   view=await catalog.change(view.token,'rollback',r.id);
   await assert.rejects(updated.assertCurrent());
   assert.equal((await catalog.lease(view.token,r.id,'plan')).identity,lease.identity);
   await assert.rejects(catalog.install(lease.raw,view.token),/downgrade/);
   await calculate(cuts.find(c=>c.identity===lease.identity));
   evidence.updates.push({id:r.id,from:lease.version,to:r.version,rollback:lease.identity});
  }
  await install(r);await calculate(r);
  if(r.version==='1.2.0')await remove(r,'plan');
 }
 assert.equal(view.records.length,0);
 assert.equal(projects.size,5);
 const before=env.launches;
 for(const raw of projects.values()){
  const recipe=engine.parseProject(raw).configurations[0].externalOperation;
  assert.deepEqual(api.validatedExternalOperation(recipe),recipe);
  assert.doesNotMatch(JSON.stringify(recipe),/\.wasm|\.js|"raw"|generation|token|secret|paths|result|approval/);
 }
 assert.equal(env.launches,before);
 for(const r of reports.filter(r=>!cuts.includes(r)||r.version==='1.2.0'))await install(r);
 assert.equal(view.records.length,6);
 env.suspend=true;
 await assert.rejects(run(pcb,'import',input),/stale/);assert.equal(env.live,0);
 env.suspend=false;
 assert.deepEqual(api.vectorProposal((await run(pcb,'import',input)).text),proposal);
 for(const r of cuts.filter(r=>r.version==='1.2.0'))await calculate(r);
 for(const r of reports.slice(-2))assert.deepEqual(await connector(api,catalog,host,r,view.token,project),evidence.connectors[r.id]);
 const lease=await catalog.lease(view.token,pcb.id,'import');
 env.clear();await assert.rejects(lease.assertCurrent());
 assert.equal((await catalog.snapshot()).records.length,0);
 await assert.rejects(catalog.install(read(pcb.path),''),/fingerprint/);
 assert.equal(env.live,0);
 return evidence;
}

export async function exercise(dir,builds,reports){
 // The web app inlines its engine. Use the frozen desktop engine as a common
 // comparison fixture, with each edition's own rotary kit and plugin adapters.
 const engine=await modules(builds[0].root)('engine','simulation','machine-motion','fixtures','machine-profile',
  'local-output','program','post-processors','cutter','rotary-loader','dxf','selection-service','project','project-configurations','photo-vcarve');
 const results={},projects=new Map();
 for(const [index,edition] of ['desktop','web'].entries()){
  results[edition]=await qualify(dir,edition,builds[index].root,reports,engine,projects);
  console.log(edition,'verified isolated and mixed packages, updates and rollback');
 }
 assert.deepEqual(results.web,results.desktop);
 return results;
}
