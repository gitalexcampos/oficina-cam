// @ts-check
// Decisions from the frozen controller. Only the renderer and asynchronous calculation are doubles.
import vm from 'node:vm';
import {appFunction} from '../helpers/app-source.mjs';
import {operationState} from '../../src/ui/operation-state.js';
import {createChatUndo} from '../../src/desktop/agent-chat-undo.js';
import {restrictedMode} from '../../src/desktop/ai-agents.js';
import {externalDependency} from '../../src/projects/plugin-recipe.js';
import {invalidateMachiningDependencies,operationNames} from '../../src/postprocessors/program.js';
import {contactCases} from './f1-contact.mjs';
import {afterAdd} from './f1-tree.mjs';
import {compareProject} from './f1-compare.mjs';

const cases=[];
const modes=['read','ask','edits','full','edit','bad',null];
for(const global of modes)for(const agent of modes)for(const request of modes){
 cases.push({kind:'access',global,agent,request});
}
const familySource=appFunction('startNewOperation');
for(const family of Object.keys(operationNames)){
 for(const [dxf,assembly,indexed] of [[false,false,false],[true,false,false],[false,true,false],[false,false,true]]){
  cases.push({kind:'family',family,dxf,assembly,indexed});
 }
}
const operation=(id,operation,other={})=>({id,name:'A',toolNumber:1,selected:true,needsAreaReview:false,
 parameters:{operation,diameter:6.5,pathControl:'continuous',meshMode:'adaptive',...other}});
for(const turns of [1,2,8,9]){
 for(const edits of [1,3]){
  for(const probe of ['restore','busy','tab','outside','oldest']){
   cases.push({kind:'undo',turns,edits,probe});
  }
 }
}
cases.push(...await contactCases());
const tree=await afterAdd();
for(const {variant} of tree){
 for(const ready of [true,false])cases.push({kind:'tree',variant,ready});
}
const programs=[
 [operation(1,'face'),operation(2,'parallel'),operation(3,'adaptive3d',{restMachining:true}),
  operation(4,'contours2d'),operation(5,'adaptive3d',{restMachining:true})],
 [operation(1,'face'),operation(2,'parallel',{rotaryFinish:{useRest:true}})],
 [operation(1,'adaptive3d',{areaMode:'faces',areaFaces:[1]}),operation(2,'face'),
  operation(3,'drill',{tool:'drill',drillCycle:'simple',drillHoles:[{xy:[1,2]}]})]
];
for(const rows of programs){
 for(const {id} of rows){
  for(const change of ['remove','up','down','recalculate','exclude','name','diameter']){
   if(change==='up'&&id===1 || change==='down'&&id===rows.length)continue;
   cases.push({kind:'dependency',rows,id,change});
  }
 }
}
for(let n=0;n<32;n++){
 const rows=[operation(1,'face'),operation(2,'parallel',{rotaryFinish:{useRest:true}})];
 const [first,last,sources,holder,fixture]=[1,2,4,8,16].map(mask=>!!(n&mask));
 cases.push({kind:'rotary',rows,first,last,sources,holder,fixture});
}
for(const state of ['success','error','collision','review','cancel']){
 for(const count of [1,3,9])for(const at of new Set([1,count])){
  const rows=Array.from({length:count},(_,i)=>operation(i+1,'face'));
  rows[at-1].needsAreaReview=state==='review';
  cases.push({kind:'batch',state,rows,at});
 }
}
for(const source of [0,1,2,3,4,5]){
 for(const id of [1,2,3,4,5]){
  const rows=Array.from({length:5},(_,i)=>({id:i+1,stockFrom:i,externalOperation:i+1===source?{id:'p'}:null}));
  cases.push({kind:'external',rows,id});
 }
}

const code=['programReady','operationParameters','recalculateProgram','cancelProgramRecalculation',
 'setOperationSelected','selectedEntries'].map(appFunction).join('\n');
const noop=()=>{};
function controller(rows){
 const ctx={entries:structuredClone(rows),rotationPending:false,$:()=>({}),structuredClone,
  machineHolderResultMatches:r=>r.holder!==false,selectedMachine:{},fixtureManager:{isResultCurrent:r=>r.fixture!==false},
  projectIOBusy:false,recalculationRun:null,worker:null,cavityWorker:null,editingDirty:false,editingId:null,version:0,
  simulationPanelOpen:false,clearSimulation:noop,markProjectChanged:noop,renderProgram:noop,draw:noop,projectMessage:noop,
  updateRecalculationProgress:noop,status:noop,captureSharedSetup:()=>({}),leaveGeometrySelection:noop,setZeroPicking:noop,
  readParameters:()=>({}),machiningPreviewInvalidated:()=>false,invalidateMachiningDependencies,updateSetupParameters:p=>p,
  calculationJobs:{plungeReview:()=>false,manualBatch:()=>({clear:noop})},withPreviousPlanarHeight:p=>p};
 vm.runInNewContext(code,ctx);
 return ctx;
}
function snapshot(ctx){
 return [Array.from(ctx.entries,e=>e.id),Array.from(ctx.selectedEntries(),e=>e.id),ctx.programReady(),
  Array.from(ctx.entries,(e,i)=>operationState(e,{running:ctx.recalculationRun?.currentId===e.id,
   approved:()=>ctx.programReady(e.result.p.rotaryFinish?.useRest?
    ctx.entries.slice(0,i+1).filter(x=>x.selected!==false||x===e):[e])}))];
}
function result(id,p){
 return {paths:[[[0,0,0],[1,1,0]]],p,rotaryId:'radial-'+id,rotarySources:['radial-1']};
}
function undo(c){
 const tab={id:'A'};
 let id='A',revision=0,paused=false;
 let entry=operation(1,'face');
 const manager=createChatUndo({
  activeProjectId:()=>id,state:()=>({revision,active:true}),busy:()=>false,
  commitSelection:()=>{
   entry.selected=!entry.selected;
   revision++;
  }
 },{
  activeProjectTab:()=>tab,captureProjectTabState:()=>({document:{operations:[structuredClone(entry)]}}),
  restoreProjectTabState:s=>{
   revision=s.projectRevision;
   paused=!s.projectAutosaveEnabled;
   [entry]=s.entries;
  }
 });
 const keys=[];
 for(let i=0;i<c.turns;i++){
  const key=manager.local.begin('a','A',noop);
  const command=manager.forRequest({chatId:'a'});
  for(let j=0;j<c.edits;j++)command.commitSelection();
  keys.push(key);
  if(i!==c.turns-1||c.probe!=='busy')key.finish();
 }
 if(c.probe==='outside'){
  revision++;
  entry.selected=!entry.selected;
 }
 if(c.probe==='tab')id='B';
 const traces=[];
 const restore=key=>traces.push([key.restore(),entry.selected,revision,paused]);
 restore(c.probe==='oldest'?keys[0]:keys.at(-1));
 keys.at(-1).finish();
 id='A';
 for(const key of keys.reverse())restore(key);
 return traces;
}
async function reference(c){
 if(c.kind==='undo')return undo(c);
 if(c.kind==='tree'){
  const traces=tree.find(t=>t.variant===c.variant);
  return c.ready?traces.readyRows:traces.pendingRows;
 }
 if(c.kind==='access')return restrictedMode(c.global,c.agent,c.request);
 if(c.kind==='external')return !!externalDependency(c.rows,c.id);
 if(c.kind==='family'){
  let opened=false;
  const context={document:{querySelector:()=>c.family==='photo'?null:{}},model:{dxf:c.dxf,assemblyParts:c.assembly},
   status:noop,projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,rotary:c.indexed,rotaryUI:{applyStock:()=>true},
   editingId:null,draftPending:false,entries:[],editingDirty:false,$:{operationDraft:{open:noop},shelf:{count:0}},
   applyNewOperationTool:noop,renderProgram:noop};
  vm.runInNewContext('('+familySource+')',context)(c.family,()=>{opened=true;});
  return opened;
 }
 const ctx=controller(c.rows);
 if(c.kind==='batch'||c.kind==='contact'){
  const states=[];
  ctx.fixtureManager.inspection={label:()=> 'collision',blocked:()=>({collisionBlocked:true})};
  ctx.calculateProjectOperation=async p=>{
   states.push(snapshot(ctx));
   const id=ctx.recalculationRun.currentId;
   if(id===c.at){
    if(c.state==='error')throw Error('test');
    if(c.state==='collision')throw Object.assign(Error('fixture'),{inspection:true});
    if(c.state==='cancel')ctx.cancelProgramRecalculation();
   }
   return result(id,p);
  };
  await ctx.recalculateProgram();
  states.push(snapshot(ctx));
  return states;
 }
 for(const e of ctx.entries)e.result=result(e.id,e.parameters);
 if(c.kind==='rotary'){
  const [a,b]=ctx.entries;
  a.selected=c.first;
  b.selected=c.last;
  b.result.holder=c.holder;
  b.result.fixture=c.fixture;
  if(!c.sources)b.result.rotarySources=['radial-old'];
 }else{
  const i=c.id-1;
  const next=ctx.entries.slice();
  const changed=[];
  if(c.change==='exclude')ctx.setOperationSelected(c.id,false);
  else{
   if(c.change==='remove')next.splice(i,1);
   if(['up','down'].includes(c.change)){
    const j=i+(c.change==='up'?-1:1);
    [next[i],next[j]]=[next[j],next[i]];
   }
   if(c.change==='name')next[i]={...next[i],name:'B'};
   if(c.change==='diameter'){
    next[i]={...next[i],parameters:{...next[i].parameters,diameter:7},result:null};
    changed.push(c.id);
   }
   if(c.change==='recalculate'){
    next[i]={...next[i],result:null,staleReason:'Recálculo pendente'};
    changed.push(c.id);
   }
   ctx.entries=invalidateMachiningDependencies(next,ctx.entries,changed);
  }
 }
 return snapshot(ctx);
}
const expected=[];
for(const c of cases)expected.push(await reference(c));
await compareProject('program',cases,(_,i)=>expected[i]);
