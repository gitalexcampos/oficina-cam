import {copyCuts,exact,requirePlugin as guard} from './plugin-protocol.js';

import {compareVersion} from './plugin-package.js';
import {validatedExternalOperation} from '../projects/plugin-recipe.js';

// A signed, versioned family with one complete batch. Only the host has a
// drawing handle, mounted machine, fixture query, simulation or output port.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const gap=.1;
const um=n=>{
 guard(Number.isFinite(n)&&Math.abs(n)<=2000&&Math.abs(n*1000-Math.round(n*1000))<1e-8,'grid');
 return Math.round(n*1000);
};
const equal=(a,b)=>a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<1e-9);
export const cutterFields={
 diameter:[4,.1,25],shankDiameter:[4,.1,50],flute:[8,.1,100],reach:[20,.1,200],
 safe:[5,1,100],feed:[500,1,50000],plunge:[100,1,50000],rpm:[12000,1,100000]
};
export function operationContract(command,lease,context){
 const {operation,id,action,identity,generation,version}=command;
 const ops=lease.contributions.operations.filter(op=>op.action===action);
 guard(ops.length===1&&same(ops[0],operation)&&lease.entry.id===action&&lease.identity===identity&&
  lease.generation===generation&&lease.version===version&&context&&!lease.signal.aborted,'stale');
 return structuredClone({packageId:id,identity,generation,version,operation,entry:lease.entry,
  fingerprint:lease.fingerprint,files:lease.files,
  modules:lease.contributions.modules,context});
}
// Extract only public, signed calculation metadata. A fresh lease must still
// authorize every calculation. No generation, local path or credential travels.
export function calculationIdentity(contract){
 const {packageId,identity,fingerprint,version,operation:o,entry,modules,files}=contract;
 const digest=path=>files.find(file=>file.path===path).sha256;
 const planner=modules.find(mod=>mod.path===entry.entry);
 const helpers=(entry.helpers??[]).map(h=>{
  const mod=modules.find(m=>m.id===h.module);
  return {id:mod.id,version:mod.version,abi:mod.abi,function:h.function,required:h.required,hash:digest(mod.path)};
 });
 return {packageId,identity,fingerprint,version,action:entry.id,operation:o.id,family:o.family,strategy:o.strategy.kind,
  unit:o.unit,schema:o.schema,algorithm:o.algorithm,sdk:entry.version,abi:planner?.abi??'js/1',entryHash:digest(entry.entry),
  planner:planner?{id:planner.id,version:planner.version}:null,helpers};
}
function equivalent(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equivalent(a[k],b[k]));
}
export function matchesCalculation(contract,calculation){
 return equivalent(calculationIdentity(contract),calculation);
}
export function reviewRecipe(contract,values,view,axis,previous){
 const reference=axis?{mount:axis.mount,letter:axis.letter}:
  {thickness:view.size[2],edges:view.drawing.segments.map(({a,b})=>[...a,...b])};
 const calculation=calculationIdentity(contract);
 const recipe=validatedExternalOperation({schema:1,position:0,calculation,values,reference,dependencies:[],opaque:previous?.opaque??[]});
 if(!previous)return {recipe,update:false};
 const prior=validatedExternalOperation(previous),old=prior.calculation;
 guard(!prior.dependencies.length&&equivalent(prior.reference,reference),'selection');
 if(equivalent(old,calculation))return {recipe,update:false};
 guard(['packageId','fingerprint','action','operation','family','strategy','unit','schema','sdk'].every(k=>old[k]===calculation[k])&&
  calculation.identity!==old.identity&&compareVersion(calculation.version,old.version)>0&&
  compareVersion(calculation.algorithm,old.algorithm)>=0,'compatibility');
 if(old.planner&&old.planner.id===calculation.planner?.id)
  guard(compareVersion(calculation.planner.version,old.planner.version)>=0,'compatibility');
 for(const helper of calculation.helpers){
  const prior=old.helpers.find(h=>h.id===helper.id&&h.function===helper.function);
  if(prior)guard(compareVersion(helper.version,prior.version)>=0,'compatibility');
 }
 return {recipe,update:true};
}
// Only a fully revalidated recipe can enter a prepared job. A new
// algorithm may be previewed after consent, never released until kept.
export function prepareRecipe(contract,values,state,view,axis,approved){
 const previous=state.setups?.find(row=>row.id===state.setupId)?.externalOperation;
 const change=reviewRecipe(contract,values,view,axis,previous);
 guard(!change.update||approved===true,'compatibility');
 return change;
}
export function independentSetup(state){
 const rows=state.setups;
 if(!rows)return true;
 const matches=rows.filter(row=>row.id===state.setupId);
 return matches.length===1&&!matches[0].stockFrom;
}
export function cutContract(command,lease,context){
 const {operation}=command;
 guard(operation.family==='xyz'&&operation.strategy.kind==='orthogonal-raster/1'&&
  operation.strategy.compensation==='tool-center/1','stale');
 return operationContract(command,lease,context);
}

// Check the source edges too. The drawing reader can join endpoints within
// a tolerance for display, which does not certify a closed protected solid.
export function rectangleSelection(view){
 guard(view?.paths.length===2&&view.drawing.segments.length===8&&!view.drawing.vectorPaths,'selection');
 const edges=new Set();
 const boxes=view.paths.map(path=>{
  guard(path.kind==='closed'&&path.segmentIds.length===4&&path.chains.length===1&&path.chains[0].length===5,'selection');
  const corners=path.chains[0].slice(0,4);
  const axes=[0,1].map(d=>[...new Set(corners.map(p=>um(p[d])))].sort((a,b)=>a-b));
  guard(axes.every(a=>a.length===2)&&new Set(corners.map(p=>p.join(','))).size===4,'selection');
  for(const [i,a] of corners.entries()){
   const b=corners[(i+1)%4];
   guard(a[0]===b[0]||a[1]===b[1],'selection');
   const id=path.segmentIds.find(id=>{
    const e=view.drawing.segments[id];
    return e&&!e.c&&(same(e.a,a)&&same(e.b,b)||same(e.a,b)&&same(e.b,a));
   });
   guard(id!==undefined&&!edges.has(id),'selection');edges.add(id);
  }
  return {id:path.id,lo:axes.map(a=>a[0]),hi:axes.map(a=>a[1])};
 }).sort((a,b)=>a.lo[0]-b.lo[0]);
 const [outer,island]=boxes;
 guard(outer.lo.every((v,i)=>v===0&&island.lo[i]>v&&island.hi[i]<outer.hi[i]&&
  outer.hi[i]===um(view.size[i]))&&um(view.size[2])>0,'selection');
 return boxes;
}
export function candidateSetup(state,view){
 const {setup,model,options:o,machine}=state;
 guard(!state.assisted&&!state.busy&&!state.pendingEdits&&!state.entries.length&&!state.result&&
  !state.rotary&&!state.assembly&&model?.dxf===view.drawing&&same(model.size,view.size)&&
  [model.orientation,state.rotation].every(v=>!v||same(v,[0,0,0]))&&
  independentSetup(state)&&
  state.workOffset==='G54'&&state.setupId===state.activeSetupId,'setup');
 guard(state.postProcessor==='mach3'&&o.postProcessor==='mach3'&&
  [undefined,'clearanceHeight'].includes(o.retractMethod)&&[undefined,'off'].includes(o.coolant)&&
  ['separateTools','manualPause','controllerTools','massoCycles','ddcsArcs'].every(k=>!o[k])&&
  Object.keys(o).every(k=>['postProcessor','language','outputUnit','uiLanguage','separateTools','manualPause',
   'controllerTools','massoCycles','ddcsArcs','retractMethod','coolant'].includes(k)),'post');
 guard(['marginX','marginY','top','bottomMargin'].every(k=>[0,'0'].includes(setup[k]))&&
  ['model','stock'].includes(setup.originRef)&&['model-top','stock-top'].includes(setup.originZ)&&
  String(setup.originPoint)===String(Number(setup.originPoint))&&Number.isInteger(Number(setup.originPoint))&&
  Number(setup.originPoint)>=0&&Number(setup.originPoint)<=8&&['x+','x-','y+','y-'].includes(setup.originAxis),'setup');
 guard(machine.holderDiameter>0&&machine.holderLength>0,'holder');
 return {originPoint:Number(setup.originPoint),originRef:setup.originRef,originZ:setup.originZ,originAxis:setup.originAxis,
  top:0,marginX:0,marginY:0,bottomMargin:0};
}

// Keep identities in process. A bounded eight-edge drawing may be compared
// by value too. Mesh and project history are never serialized or cloned.
const prepared=new WeakMap();
function captureSetup(s){
 const {id,projectId,tabId,setupId,activeSetupId,revision,documentGeneration,modelRevision,geometryRevision,
  stockStamp,appVersion,model,setup,machine,fixtures,rotation,postProcessor,options,workOffset,units,uiLanguage}=s;
 guard(model?.dxf?.segments?.length===8&&!model.dxf.vectorPaths,'selection');
 const setups=s.setups?.map(({id,workOffset,stockFrom,externalOperation})=>({id,workOffset,stockFrom,externalOperation}));
 return JSON.stringify({id,projectId,tabId,setupId,activeSetupId,revision,documentGeneration,modelRevision,geometryRevision,
  stockStamp,appVersion,setup,machine,fixtures,rotation,postProcessor,options,workOffset,units,uiLanguage,setups,
  source:s.source?.key,orientation:model.orientation,size:model.size,drawing:model.dxf});
}
function binding(s){
 return [s.identity,s.model,s.model?.dxf,s.model?.triangles,s.originalModel,s.originalModel?.triangles,s.book,captureSetup(s)];
}
function jobStamp({query,...job}){return JSON.stringify(job);}
export function currentJob(job,state){
 const pin=prepared.get(job);
 guard(pin&&pin.query===job.query&&pin.job===jobStamp(job),'stale');
 if(state){
  candidateSetup(state,pin.view);
  guard(binding(state).every((value,i)=>value===pin.binding[i]),'stale');
 }
}
export function prepareCuts(engine,contract,state,view,values,approved=false){
 exact(values,['outer','island','depth','pitch',...Object.keys(cutterFields)]);
 const setup=candidateSetup(state,view),[outer,island]=rectangleSelection(view);
 guard(values.outer===outer.id&&values.island===island.id,'selection');
 const {operation}=contract,{machine}=state;
 const {diameter,pitch,depth,flute,reach,feed,plunge,rpm,safe}=values;
 for(const [key,{min,max}] of Object.entries(operation.strategy.parameters))
  guard(Number.isFinite(values[key])&&values[key]>=min&&values[key]<=max&&um(values[key])>0,'parameters');
 for(const [key,[,lo,hi]] of Object.entries(cutterFields)){
  const n=values[key];
  guard(Number.isFinite(n)&&n>=lo&&n<=hi&&(key==='rpm'||key==='feed'||key==='plunge'?Number.isInteger(n):um(n)>0),'tool');
 }
 guard(um(diameter)%2===0&&pitch<=diameter*.8&&depth+gap<=flute&&reach>=flute+gap&&
  depth+gap<=view.size[2]&&feed<=machine.maxFeed&&plunge<=feed&&Number.isInteger(rpm),'tool');
 const fixtures=engine.validateFixtures(state.fixtures);
 guard(fixtures.every(f=>f.z+f.height+f.clearance+gap<=safe),'fixtures');
 const margin=um(diameter)/2+um(gap),step=um(pitch);
 guard(outer.lo.every((v,d)=>island.lo[d]-v>2*margin&&outer.hi[d]-island.hi[d]>2*margin),'clearance');
 // Count lanes independently of the planner. This bounds both the helper's
 // untrimmed batch and the final transfer before any worker is started.
 const lanes=outer.hi.map(n=>1+Math.floor((n-2*margin)/step));
 guard(2*(lanes[0]+lanes[1])+6<=Math.min(operation.maxPoints,84),'limit');
 let count=0;
 for(const d of [1,0]){
  const first=Math.ceil((island.lo[d]-2*margin)/step),last=Math.floor(island.hi[d]/step);
  guard(first<=last,'selection');
  count+=lanes[d]+last-first+1;
 }
 guard(count*2<=operation.maxPoints,'limit');
 const p={...setup,operation:'external',tool:'flat',diameter,shankDiameter:values.shankDiameter,
  flute,reach,holderDiameter:machine.holderDiameter,holderLength:machine.holderLength,feed,plunge,rpm,
  safe,depth,step:pitch,pathControl:'exact',allowance:0,resolution:.1};
 const modelSize=view.size.slice(),origin=engine.resolveOrigin(modelSize,p);
 origin.position.forEach(um);
 const corners=[outer.lo,outer.hi,island.lo,island.hi].map(([x,y])=>[x/1000,y/1000,0]);
 const input={unit:'mm',points:[...corners,[diameter,pitch,-depth],[gap,modelSize[2],safe]]};
 const query=engine.createFixtureCollisionQuery(p,fixtures,.001);
 guard(!query.missing.length&&query.components.length===3,'holder');
 const change=prepareRecipe(contract,values,state,view,null,approved);
 const job={input,contract,change,values:{...values},outer,island,margin,step,lanes,count,p,modelSize,origin,fixtures,query};
 prepared.set(job,{binding:binding(state),view:{drawing:view.drawing,size:modelSize},query,job:jobStamp(job)});
 return job;
}

// A cut is confined to one component of the safe interval on its lane.
// The guest chooses its cutting direction and the order of the two sides.
// Check the whole sweep independently of the lane/coverage certificate.
function sweep(job,a,b,kind){
 const {p,island,outer,query}=job;
 guard([...a,...b].every(Number.isFinite),'motion');
 const low=Math.min(a[2],b[2]),high=Math.max(a[2],b[2]);
 guard(low>=-p.depth-.000001&&high<=p.safe+.000001&&low+p.flute>0&&low+p.reach>0,'height');
 if(low<gap){
  const r=p.diameter/2+.001;
  guard([0,1].every(d=>Math.min(a[d],b[d])>=r&&Math.max(a[d],b[d])<=outer.hi[d]/1000-r),'boundary');
  guard([0,1].some(d=>Math.max(a[d],b[d])<=island.lo[d]/1000-r||
   Math.min(a[d],b[d])>=island.hi[d]/1000+r),'island');
 }
 guard(query.segmentClear(a,b,0,kind),'fixtures');
}
function completeBatch(job,paths){
 const {count,lanes,step,margin,outer,island,p}=job;
 guard(paths.length===count,'truncated');
 let index=0;
 for(const d of [0,1]){
  const k=1-d;
  for(let i=0;i<lanes[k];i++){
   const lane=margin+i*step;
   const split=lane>=island.lo[k]-margin&&lane<=island.hi[k]+margin;
   const ends=new Set(split?[margin+','+(island.lo[d]-margin),(island.hi[d]+margin)+','+(outer.hi[d]-margin)]:
    [margin+','+(outer.hi[d]-margin)]);
   while(ends.size){
    const row=paths[index++];
    guard(row?.length===2,'order');
    const [a,b]=row;
    sweep(job,a,b,'cut');
    guard(a[2]===-p.depth&&b[2]===-p.depth&&a[k]===lane/1000&&b[k]===lane/1000&&
     ends.delete([um(a[d]),um(b[d])].sort((x,y)=>x-y).join(',')),'order');
   }
  }
 }
 guard(index===paths.length,'truncated');
}
function motionAudit(engine,job,result){
 const cursor=engine.simulationMotionSegments(result);
 let last;
 const {safe}=result.p;
 function move(kind,a,b){
  const s=cursor.next().value;
  guard(s&&s.kind===kind&&equal(s.a,a)&&equal(s.b,b)&&!s.arc,'motion');
  sweep(job,s.a,s.b,kind);
 }
 for(const [a,b] of result.paths){
  const approach=[a[0],a[1],safe],retract=[b[0],b[1],safe];
  if(last)move('rapid',last,approach);
  move('plunge',approach,a);move('cut',a,b);move('rapid',b,retract);
  last=retract;
 }
 guard(cursor.next().done,'motion');
}
const accepted=new WeakMap();
export function acceptCuts(engine,job,batch){
 currentJob(job);
 const {paths}=copyCuts(batch,job.contract.operation.maxPoints);
 completeBatch(job,paths);
 const {p,modelSize,origin,contract,values,fixtures}=job;
 const result={paths,p,modelSize,origin,external:{contract,values,input:job.input},
  fixtureFingerprint:JSON.stringify(fixtures)};
 motionAudit(engine,job,result);
 if(fixtures.length)result.fixtureAvoidance={version:1,safeZ:p.safe};
 accepted.set(result,{job,stamp:JSON.stringify(result)});
 return result;
}


// Parse the exact B7 payload. Only the native single-tool, exact-stop,
// linear Mach3 grammar is accepted. Reconstruct in model mm from the
// emitted words, including directed rounding of G20 feeds and heights.
export function replayCuts(engine,job,result,text,options){
 currentJob(job);
 const {origin,p}=job,inch=options.outputUnit==='in';
 const proof=accepted.get(result);
 guard(proof?.job===job&&proof.stamp===JSON.stringify(result),'stale');
 // Comments carry work-offset and mounting instructions. Reject even
 // command-preserving edits to the complete native rendering.
 guard(text===Array.from(engine.gcodeLines(result,options)).join('\n'),'post');
 guard(options.postProcessor==='mach3'&&options.workOffset==='G54'&&['in','mm'].includes(options.outputUnit)&&
  text.length<=65536&&!/[^\x20-\x7e\r\n]/.test(text),'post');
 const blocks=text.split(/\r?\n/).filter(line=>!/^\([^()]*\)$/.test(line));
 let i=0;
 function block(value){guard(blocks[i++]===value,'post');}
 const scale=inch?25.4:1;
 function read(regex){
  const match=regex.exec(blocks[i++]);
  guard(match,'post');
  return match.slice(1).map(s=>{
   guard((inch?/^-?\d+\.\d{8}$/:/^-?\d+\.\d{3}$/).test(s),'post');
   return Number(s)*scale;
  });
 }
 function number(n,target,up=0){
  const delta=n-target;
  guard(Number.isFinite(n)&&Math.abs(delta)<(inch?(up?2.55e-7:1.28e-7):1e-9)&&delta*up>=-1e-10,'post');
  return n;
 }
 function lift(){return number(read(/^G0 Z(\S+)$/)[0],p.safe,1);}
 block((inch?'G20':'G21')+' G17 G90 G94 G40 G49 G80');block('G54 G61');
 const initial=lift();
 block('S'+p.rpm+' M3');block('G4 P3');
 let safe=lift(),last;
 guard(safe===initial,'post');
 for(const [a,b] of result.paths){
  const u=engine.toWork(a,origin),v=engine.toWork(b,origin);
  const [x,y]=read(/^G0 X(\S+) Y(\S+)$/);
  number(x,u[0]);number(y,u[1]);
  const [z,f]=read(/^G1 Z(\S+) F(\S+)$/);
  number(z,u[2],1);number(f,p.plunge,-1);
  const [endX,endY,endZ,feed]=read(/^X(\S+) Y(\S+) Z(\S+) F(\S+)$/);
  number(endX,v[0]);number(endY,v[1]);number(endZ,v[2],1);number(feed,p.feed,-1);
  const model=(...xyz)=>engine.fromWork(xyz,origin);
  const approach=model(x,y,safe),start=model(x,y,z),end=model(endX,endY,endZ);
  if(last)sweep(job,last,approach,'rapid');
  sweep(job,approach,start,'plunge');sweep(job,start,end,'cut');
  safe=lift();last=model(endX,endY,safe);sweep(job,end,last,'rapid');
 }
 block('M5');block('M30');guard(i===blocks.length,'post');
}

// Bind the staged text to the exact accepted result. Re-read the active
// setup and package before showing text and again after any save picker.
export async function stageCuts(engine,{job,result,read,authorize,preview}){
 const proof=accepted.get(result);
 guard(proof?.job===job&&(preview||proof.preview!==undefined&&!job.change.update),'stale');
 function current(){
  const s=read();
  currentJob(job,s);
  guard(!s.result&&!s.entries.length&&proof.stamp===JSON.stringify(result),'stale');
  return {...s,result};
 }
 current();await authorize();current();
 return engine.stageLocalOutput(current,{preview,candidate:{result,async verify(text,options){
  await authorize();
  current();
  completeBatch(job,result.paths);
  motionAudit(engine,job,result);
  replayCuts(engine,job,result,text,options);
  if(proof.preview!==undefined)guard(proof.preview===text,'stale');
  else proof.preview=text;
 }}});
}
