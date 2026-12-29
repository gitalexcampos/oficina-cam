// @ts-check
import {readMachineGLB} from '../machines/machine-glb.js';
import {readLocalModel} from '../machines/machine-model-store.js';
import {modelCaption} from '../machines/machine-model-labels.js';
import {machineViewLabel} from './machine-view-labels.js';
import {tableLabel} from './table-labels.js';

export function inspectionPanel({get,language,getMachineId,getFixtures,toWork,current,saved,seek}){
 const run=get('sim-machine-run'),out=get('sim-machine-result'),go=get('sim-machine-go');
 if(!run||!out||!go)return null;
 const tr=k=>modelCaption(k,language());
 let generation=0,busy=false,reason='',report;
 function render(){
  const id=getMachineId();
  run.hidden=!id;
  run.disabled=!current();
  run.textContent=tr(busy?'cancel':'inspect');
  go.hidden=!report?.hit;
  go.textContent=tr('locate');
  const hit=report?.hit;
  out.hidden=!reason&&!busy&&!report;
  if(!report){
   const tool=['reach','holder','diameter'].includes(reason);
   const issue=['overhang','oversize','outside','stale','missing'].includes(reason);
   out.textContent=busy?'…':!reason?'':tool?machineViewLabel(reason,language()):
    issue?tableLabel(reason,language()):tr(reason);
   return;
  }
  const names=k=>['travel','blank','plate','chuck','jaws','tailstock','tip','cutter','shank','holder'].includes(k)?tr(k):k;
  const when=hit?hit.seconds.toFixed(3)+' s · '+hit.operation:'';
  const location=hit?(report.travel?'M':'Δ')+' XYZ '+hit.at.map(n=>n.toFixed(3)).join(' / ')+' mm':'';
  const info=hit?['⚠ '+tr(hit.pair[0]==='travel'?'beyond':'overlap'),when,hit.pair.map(names).join(' × '),location]:
   [tr('scanClear')+' · '+report.count];
  if(!hit&&(report.contacts||report.missing||!report.travel))info.unshift(tr('partial'));
  if(!report.travel)info.push(tr('unknownTravel'));
  if(report.missing)info.push(tr('unknownTool'));
  if(report.contacts)info.push(tr('mates')+' '+report.contacts);
  info.push(tr('scope'));
  out.textContent=info.join('\n');
  out.dataset.error=String(!!hit);
 }
 function reset(){
  generation++;
  report=null;
  busy=false;
  reason='';
  render();
 }
 run.onclick=async()=>{
  if(busy)return reset();
  const sim=current(),id=getMachineId();
  if(!sim||!id)return;
  busy=true;
  report=null;
  reason='';
  render();
  const token=++generation;
  const active=()=>token===generation&&current()===sim&&getMachineId()===id;
  try{
   const {inspectMachine}=await import('./machine-interference.js');
   const entry=await readLocalModel(id);
   if(!entry)throw Error('missing');
   const model=await readMachineGLB(entry.bytes,active);
   const result=await inspectMachine({sim,model,mapping:entry.mapping,placement:{value:saved(),machineId:id,revision:entry.revision},
    fixtures:getFixtures(),toWork,active});
   if(active())report=result;
  }catch(e){if(active())reason=e instanceof Error?e.message:'invalid';}
  finally{
   if(token===generation){
    busy=false;
    render();
   }
  }
 };
 go.onclick=()=>{if(report?.hit)seek?.(report.hit.seconds);};
 return {reset,render};
}
