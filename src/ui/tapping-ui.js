import {syncThreadTPI} from './thread-tool.js';
import {tapFeed} from '../tools/tap-tool.js';
import {setMeasureReadout} from './unit-display.js';

const el=id=>document.getElementById(id);
const tapFields={tapKind:'tapKind',threadPitch:'tapPitch',threadHand:'tapHand',tapLeadLength:'tapLeadLength',pilotDiameter:'tapPilotDiameter',drillPilotDepth:'tapPilotDepth',drillRetract:'tapRetract'};

export function fillTapping(p){
 for(const [key,id] of Object.entries(tapFields))el(id).value=p[key]??(key==='drillRetract'?3:'');
 el('tapConfirmed').checked=p.blankConfirmed===true;
}
export function readTapping(){
 const data={blankConfirmed:el('tapConfirmed').checked};
 for(const [key,id] of Object.entries(tapFields)){
  const field=el(id);
  data[key]=field.type==='number'||field.dataset?.unitField?field.valueAsNumber:field.value;
 }
 try{data.feed=data.plunge=tapFeed({...data,rpm:el('rpm').valueAsNumber});}
 catch{data.feed=data.plunge=NaN;}
 return data;
}
export function updateTappingUI(active,limits,machine,post){
 document.body.dataset.tapping=String(active);
 el('tap-controls').hidden=el('tap-tool-fields').hidden=el('tap-retract-field').hidden=!active;
 el('feed').readOnly=active;
 if(!active)return;
 syncThreadTPI(el('tapPitch'));
 const values=readTapping(),full=el('top').valueAsNumber-limits()?.bottom-values.tapLeadLength;
 const format=value=>Number.isFinite(value)&&value>0?value.toLocaleString(document.documentElement.lang||'en',{maximumFractionDigits:6}):'—';
 for(const [id,value] of [['tapFullDepth',full],['tapOverrun',machine?.tapping?.overrun],['tapFeed',values.feed]]){
  setMeasureReadout(el(id),format(value),value>0&&Number.isFinite(value)?[value]:[]);
 }
 el('feed').value=el('plunge').value=Number.isFinite(values.feed)?String(values.feed):'';
 el('tap-use-linuxcnc').hidden=post==='linuxcnc';
 el('tap-machine-warning').hidden=!!machine?.tapping&&post==='linuxcnc';
}
export function initTappingUI({active,invalidate,useLinuxCNC}){
 for(const id of [...Object.values(tapFields),'tapConfirmed']){
  el(id).oninput=()=>{
   if(id==='tapPitch')el('tapPilotDiameter').value=el('tapLeadLength').value='';
   if(id==='tapKind'){el('tapPilotDiameter').value=el('tapLeadLength').value=el('rpm').value='';}
   if(id!=='tapConfirmed')el('tapConfirmed').checked=false;
   invalidate();
  };
 }
 for(const id of ['diameter','rpm','flute','shankDiameter','reach','top','limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset']){
  el(id).addEventListener('input',()=>{
   if(!active())return;
   el('tapConfirmed').checked=false;
   if(id==='diameter')el('tapPilotDiameter').value=el('tapLeadLength').value='';
  },true);
 }
 el('tap-use-linuxcnc').onclick=useLinuxCNC;
}
