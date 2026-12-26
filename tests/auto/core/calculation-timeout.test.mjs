import {createPathPreparation} from '../../../src/ui/path-preparation.js';
import {preparePathPreview} from '../../../src/ui/path-preview.js';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {operationNames,withPreviousPlanarHeight,prepareMachiningContext} from '../../../src/postprocessors/program.js';
import {Z_CONTOUR_PRECLEAR_MESSAGE} from '../../../src/cam/3d/z-contour.js';

// Run the real single-operation and batch worker boundaries with a fake clock.
// Expensive geometry is covered elsewhere; these tests protect a valid result
// from being discarded solely because a slower computer needs over two minutes.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);
 assert.ok(match,'app function exists: '+name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
const generateStart=source.indexOf("$('generate').onclick=()=>{"),generateEnd=source.indexOf('\nfunction exportTarget()',generateStart);
assert.ok(generateStart>=0&&generateEnd>generateStart);
const generateHandler=source.slice(generateStart,generateEnd);
const cancelHandler=source.match(/^\$\('cancel-calc'\)\.onclick=.*$/m)?.[0];
assert.ok(cancelHandler);
function harness(meshMode='adaptive'){
 let now=0,nextTimer=0;
 const timers=new Map(),nodes=new Map(),workers=[],messages=[];
 const context={calculationJobs:createCalculationJobs(),fixtureManager:null,
  operationNames,operation:'parallel',withPreviousPlanarHeight,prepareMachiningContext,entries:[],
  version:0,calculationTimer:0,worker:null,cavityWorker:null,result:null,recalculationRun:null,recalculationProgress:null,
  projectRestoring:false,projectDirty:false,projectIOBusy:false,draftNeedsAreaReview:false,projectDefaultParameters:{},draftPending:false,
  rotationPending:false,editingId:null,editingDirty:false,selectedOperationId:null,pickingZero:false,
  model:{size:[20,20,4],triangles:[]},
  p:{operation:'parallel',tool:'ball',diameter:4,meshMode,areaMode:'stock'},
  $(id){if(!nodes.has(id))nodes.set(id,{id,hidden:false,disabled:false,textContent:'',dataset:{},scrollIntoView(){}});return nodes.get(id);},
  readParameters(){return {...context.p};},validate(){},
  setTimeout(fn,delay){const id=++nextTimer;timers.set(id,{at:now+delay,fn});return id;},clearTimeout(id){timers.delete(id);},
  status(message,kind='info'){messages.push({message,kind});},projectMessage(message,kind='info'){messages.push({message,kind});},
  markProjectChanged(){if(!context.projectRestoring)context.projectDirty=true;},
  Worker:class{
   constructor(){this.terminated=false;this.sent=[];workers.push(this);}
   postMessage(data){this.sent.push(data);}
   terminate(){this.terminated=true;}
  },
  Promise,Error,Math,Number,Array,Object,
 };
 for(const name of ['cancelCavityDetection','updateMeshUI','updateToolUI','clearSimulation','updateOriginPreview','updateLimitsPreview','updateFacePreview','updateAreaUI','updateRecalculationProgress','renderProgram','draw','setAreaPicking','prepareSimulation'])context[name]=()=>{};
 Object.assign(context,{defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null});vm.createContext(context);
 vm.runInContext([appFunction('cancelProgramRecalculation'),appFunction('invalidate'),appFunction('calculateProjectOperation'),generateHandler,cancelHandler].join('\n'),context);
 function tick(ms){const until=now+ms;for(;;){const due=[...timers].filter(([,timer])=>timer.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;timers.delete(due[0]);now=due[1].at;due[1].fn();}now=until;}
 return {context,workers,messages,tick,timers};
}
const result={paths:[[[0,0,-1],[10,0,-1]]],p:{operation:'parallel'},origin:{position:[0,0,0]}};
{
 const h=harness(),c=h.context;
 vm.runInContext(appFunction('status'),c);
 const bar=c.$('calculation-progress'),footer=c.$('status'),note=c.$('calculation-status');
 Object.assign(bar,{hidden:true,value:0,removeAttribute(key){assert.equal(key,'value');this.value=0;}});
 c.$('generate').onclick();
 assert.ok(!bar.hidden&&footer.hidden&&!footer.textContent);
 const worker=h.workers[0],message='Verificando o contato da fresa no Adaptativo 3D…';
 const update=fraction=>worker.onmessage({data:{progress:{message,fraction}}});
 update(.23);assert.equal(note.textContent,message);assert.equal(bar.value,.23);
 update(.4);update(.2);h.tick(121000);
 assert.equal(bar.value,.4);assert.ok(footer.hidden&&!footer.textContent);
 c.$('cancel-calc').onclick();update(.88);
 assert.ok(bar.hidden&&!footer.hidden);assert.equal(bar.value,0);
 c.$('generate').onclick();assert.equal(bar.value,0);
 h.workers[1].onmessage({data:{error:'Falha de teste'}});
 assert.ok(bar.hidden&&!footer.hidden);assert.match(footer.textContent,/Falha de teste/);
 c.$('generate').onclick();
 h.workers[2].onmessage({data:{result}});
 assert.ok(bar.hidden&&!footer.hidden);assert.equal(note.dataset.kind,'success');
}
{
 // Replacing a visible draft first invalidates it. Each calculation must
 // still request its own preview and bind it to the newly returned result.
 const h=harness(),c=h.context,cache=new WeakMap();
 Object.assign(c,{W:500,assembly:null,rotary:null,projectSource:null,simActive:false,simulationPanelOpen:false,
  activeProjectTabId:'a',activeProjectTab:()=>null,projectSessionVersion:1,projectRevision:2,camWorkspace:null,
  document:{body:{classList:{contains:()=>false}}}});
 c.$('showpath').checked=true;
 vm.runInContext(appFunction('visibleToolpathResults')+'\n'+appFunction('pathPreviewView'),c);
 c.asyncPaths=createPathPreparation({cache,view:c.pathPreviewView});
 for(let generation=1;generation<=2;generation++){
  c.$('generate').onclick();
  const active=h.workers.at(-1),ticket=active.sent[0].preview;
  assert.equal(ticket.generation,generation);
  const next={...result,modelSize:c.model.size,p:{...c.p,flute:10,feed:600,plunge:150,safe:5}};
  active.onmessage({data:{result:next,preview:preparePathPreview(next,ticket)}});
  assert.equal(c.result,next);assert.equal(cache.get(next).source,'calculation');
 }
 c.$('showpath').checked=false;c.$('generate').onclick();
 assert.ok(!('preview' in h.workers.at(-1).sent[0]));
}
{
 const h=harness(),c=h.context,tabs=[];let focused=false;
 c.operation=c.p.operation='zContour';
 c.camWorkspace={open(panel,tab){tabs.push([panel,tab]);}};
 c.Z_CONTOUR_PRECLEAR_MESSAGE=Z_CONTOUR_PRECLEAR_MESSAGE;
 c.$('zPrecleared').focus=()=>{focused=true;};
 c.$('generate').onclick();
 assert.deepEqual(tabs,[['operation','area']]);
 assert.equal(focused,true);
 assert.equal(h.workers.length,0);
 assert.ok(h.messages.at(-1).message.endsWith(Z_CONTOUR_PRECLEAR_MESSAGE));
 c.p.zPrecleared=true;
 c.$('generate').onclick();
 assert.equal(h.workers[0].sent[0].p.zPrecleared,true);
}
for(const operation of ['adaptive3d','adaptive2d']){
 const h=harness(),c=h.context;c.operation=c.p.operation=operation;c.$('generate').onclick();
 const worker=h.workers[0];assert.equal(worker.sent[0].p.operation,operation);
 worker.onmessage({data:{error:'Comprimento livre insuficiente.'}});
 assert.equal(h.messages.at(-1).message,'Não foi possível calcular: '+operationNames[operation]+' · Comprimento livre insuficiente.');
}
{
 const h=harness(),c=h.context;c.operation=c.p.operation='adaptive2d';c.$('generate').onclick();
 h.workers[0].onmessage({data:{result:{...result,adaptive2d:{planningTolerance:.45}}}});
 assert.match(h.messages.at(-1).message,/Tolerância de cálculo ajustada para preservar a carga ótima · 0\.45 mm/);
}
for(const mode of ['adaptive','fixed']){
 const h=harness(mode),c=h.context;c.$('generate').onclick();const worker=h.workers[0];
 h.tick(119000);worker.onmessage({data:{progress:{message:'Faixa 20/100'}}});h.tick(2000);
 assert.equal(worker.terminated,false,mode+': elapsed time must not terminate a working calculation');
 assert.equal(c.worker,worker);assert.equal(c.result,null);assert.equal(c.$('cancel-calc').hidden,false);
 assert.equal(c.$('generate').disabled,true);assert.equal(c.$('export').disabled,true);
 assert.equal(h.messages.some(message=>message.kind==='error'),false,'time reminder must not report a failed toolpath');
 worker.onmessage({data:{progress:{message:'Faixa 80/100'}}});h.tick(180000);
 worker.onmessage({data:{result}});
 assert.equal(c.result,result,'late valid single-operation result is accepted');assert.equal(worker.terminated,true);
 assert.equal(c.worker,null);assert.equal(c.$('cancel-calc').hidden,true);assert.equal(c.$('export').disabled,false);
 assert.equal(h.messages.at(-1).kind,'success');assert.equal(h.timers.size,0);
}
{
 const h=harness(),c=h.context;c.$('generate').onclick();const worker=h.workers[0];h.tick(121000);
 c.$('cancel-calc').onclick();assert.equal(worker.terminated,true);assert.equal(c.result,null);
 worker.onmessage({data:{result}});
 assert.equal(c.result,null,'a cancelled worker cannot restore a result');assert.equal(c.$('export').disabled,true);assert.equal(h.timers.size,0);
}
{
 const h=harness(),c=h.context,run={cancelled:false,reject:null,label:'Recalculando 1/1'};c.recalculationRun=run;
 let settled=false;
 const promise=c.calculateProjectOperation(c.p,run).then(value=>{settled=true;return value;});const worker=h.workers[0];
 worker.onmessage({data:{progress:{message:'Faixa 3/100'}}});h.tick(121000);await Promise.resolve();
 assert.equal(worker.terminated,false,'batch calculation remains live after two minutes');assert.equal(settled,false);
 worker.onmessage({data:{progress:{message:'Faixa 90/100'}}});h.tick(180000);worker.onmessage({data:{result}});
 assert.equal(await promise,result,'late valid batch result is accepted');assert.equal(worker.terminated,true);assert.equal(c.worker,null);assert.equal(h.timers.size,0);
}
{
 const h=harness(),c=h.context,run={cancelled:false,reject:null,label:'Recalculando 1/1'};c.recalculationRun=run;
 const promise=c.calculateProjectOperation(c.p,run).then(value=>({value}),error=>({error}));const worker=h.workers[0];h.tick(121000);
 c.invalidate();worker.onmessage({data:{result}});const outcome=await promise;
 assert.ok(outcome.error);assert.match(outcome.error.message,/cancelado/i);assert.equal(outcome.value,undefined);
 assert.equal(worker.terminated,true);assert.equal(c.recalculationRun,null);assert.equal(c.result,null);assert.equal(h.timers.size,0);
}
console.log('PASS: single and batch calculations survive two minutes, accept later progress/results, remain cancellable and reject late cancelled replies.');
