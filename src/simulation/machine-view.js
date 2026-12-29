// @ts-check
import {inspectionPanel} from './machine-inspection-ui.js';
import {setupTable} from './table-ui.js';
import {tableLabel} from './table-labels.js';
import {readLocalModel} from '../machines/machine-model-store.js';
import {readMachineGLB} from '../machines/machine-glb.js';
import {modelCaption} from '../machines/machine-model-labels.js';
import {machineViewLabel} from './machine-view-labels.js';

export function machineIssue(sim) {
 if(!sim) return 'idle';
 const rotary=sim.indexed&&sim.config&&sim.machinePoint&&sim.machineAttachment;
 if(!rotary&&(sim.indexed||sim.cylindrical||sim.machinePoint||sim.result.rotaryNC))return 'xyz';
 if(rotary&&sim.plan.groups.some(g=>g.program.operations.some(e=>!(e.result.p.reach>0))))return 'reach';
 const list=sim.result.operations?.map(op=>op.result.p)??[sim.result.p];
 const positive=n=>Number.isFinite(n)&&n>0;
 for(const p of list) {
  if(!rotary&&(p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace)) return 'xyz';
  if(!positive(p.reach)) return 'reach';
 }
 const holder=sim.safety?.tool(list[0]).mounted;
 if(!positive(holder?.holderLength)) return 'holder';
 if(!positive(holder.holderDiameter)) return 'diameter';
 return '';
}

export function initMachineView({get,language,getMachineId=()=>null,redraw,getCamera,setCamera,getFixtures,toWork,
 simulationAlertStyle,seek=null,getPins=null,moveTable=null,getStock=null,changed=()=>{}}) {
 const table=getStock?setupTable({get,getMachineId,getStock,getFixtures,getPins,toWork,language,changed,moveTable}):null;
 const box=get('sim-machine');
 const info=get('sim-machine-info');
 const label=get('sim-machine-label');
 /** @type {{result:object}|null} */
 let active=null;
 /** @type {{yaw:number,pitch:number,roll:number,zoom:number,panX:number,panY:number}|null} */
 let prior=null;
 /** @type {ReturnType<typeof import('./machine-scene.js').createRouterScene>|null} */
 let scene=null;
 let reason='idle',failed='',generation=0,modelName='',fallback=false;
 const set=(element,text)=>{ if(element.textContent!==text) element.textContent=text; };
 const checks=inspectionPanel({get,language,getMachineId,getFixtures,toWork,current:()=>active,saved:()=>table?.saved(),seek});
 function refresh() {
  checks?.render();
  const tr=key=>machineViewLabel(key,language());
  set(label,tr('show'));
  box.disabled=!!reason;
  const note=failed||reason;
  const model=scene?.noPivot?modelCaption('noPivot',language()):fallback?modelCaption('fallback',language()):modelName;
  const issue=scene?.placementIssue;
  const placement=issue?tableLabel(issue,language())+' ':'';
  set(info,note&&note!=='idle'?tr(note):(model?model+' · ':'')+placement+tr('notice'));
  info.hidden=!box.checked&&(!note||note==='idle');
 }
 function stop() {
  ++generation;
  modelName='';fallback=false;
  box.checked=false;
  scene?.dispose();
  scene=null;
  if(prior) setCamera(prior);
  prior=null;
 }
 function fail(code) {
  failed=['reach','holder','machineGeometry'].includes(code)?code:'graphics';
  stop();
  refresh();
  requestAnimationFrame(()=>redraw());
 }
 async function start() {
  const token=++generation;
  try {
   const {createRouterScene}=await import('./machine-scene.js');
   if(token!==generation||!active||!box.checked) return;
   const id=getMachineId(),current=()=>token===generation&&box.checked;
   /** @type {{model:Awaited<ReturnType<typeof readMachineGLB>>,mapping:object,machineId:string,revision:string}|null} */
   let custom=null;
   if(id){
    try{
     const saved=await readLocalModel(id);
     if(!current())return;
     if(saved){
      const model=await readMachineGLB(saved.bytes,current,saved.mapping.nodes);
      if(!current())return;
      custom={model,mapping:saved.mapping,machineId:id,revision:saved.revision};
      modelName=saved.name;
     }else if(table?.saved())fallback=true;
    }catch{
     if(!current())return;
     fallback=true;
    }
   }
   if(!id&&table?.saved())fallback=true;
   const options={sim:active,toWork,fixtures:getFixtures(),fail,placement:table?.saved()};
   try{scene=createRouterScene({...options,custom});}
   catch(error){
    if(!custom)throw error;
    scene=createRouterScene(options);
    modelName='';fallback=true;
   }
   refresh();
   const camera=getCamera();
   prior=camera;
   setCamera({...camera,zoom:1,panX:0,panY:0});
  } catch(error) {
   if(token===generation) fail(error instanceof Error?error.message:'graphics');
   return;
  }
  redraw();
 }
 box.onchange=()=>{
  failed='';
  if(box.checked&&!reason) void start();
  else {
   stop();
   redraw();
  }
  refresh();
 };
 function bind(sim) {
  if(active===sim) return;
  const resume=box.checked&&sim&&sim.result===active?.result;
  stop();
  active=sim;
  checks?.reset();
  reason=machineIssue(sim);
  failed='';
  if(resume&&!reason) {
   box.checked=true;
   void start();
  }
  refresh();
 }
 function frame(sim) {
  if(!scene||!sim||sim!==active) return null;
  try {
   const style={...simulationAlertStyle(sim),transparent:get('sim-transparent').checked};
   return scene.update(get('sim-show-tool').checked,style);
  } catch(error) {
   fail(error instanceof Error?error.message:'graphics');
   return null;
  }
 }
 refresh();
 function saved(){
  const tablePlacement=table?.saved();
  return tablePlacement?{...prior,tablePlacement}:prior;
 }
 function restore(value){
  bind(null);
  table?.restore(value);
 }
 return {bind,refresh:()=>{refresh();table?.render();},frame,fail,reset:()=>bind(null),saved,restore,table};
}
