import {drillKindForCycle,needsDrillPilot} from '../cam/2d/drilling.js';
import {drillCuttingProfile} from '../tools/drill-profile.js';

const field=id=>document.getElementById(id);
const number=id=>field(id).valueAsNumber;
const subtype=()=>drillKindForCycle(field('drillCycle').value);
const geometry=['drillTipDiameter','drillPilotLength','drillPilotAngle'];
const setNumber=(id,value)=>field(id).value=Number.isFinite(value)?String(value):'';

export function readDrillTool(){
 const drillKind=subtype(),drillAngle=number('drillAngle');
 if(drillKind==='twist')return {drillAngle};
 const drillTipDiameter=number('drillTipDiameter');
 const tool={drillKind,drillAngle,drillTipDiameter};
 if(drillKind==='center'&&drillTipDiameter>0){
  tool.drillPilotLength=number('drillPilotLength');
  tool.drillPilotAngle=number('drillPilotAngle');
 }
 return tool;
}

export function readDrillCycle(p){
 Object.assign(p,readDrillTool());
 if(p.drillCycle==='chipBreak')p.drillChipLift=number('drillChipLift');
 if(p.drillCycle==='dwell'){
  p.drillDwell=number('drillDwell');
  p.drillDwellUnit=field('drillDwellUnit').value;
 }
 if(needsDrillPilot(p)){
  p.pilotDiameter=number('drillPilotDiameter');
  p.drillPilotDepth=number('drillPilotDepth');
  p.blankConfirmed=field('drillPrepared').checked;
 }
}

export function fillDrillTool(tool){
 for(const id of geometry)setNumber(id,tool[id]);
 field('drillPrepared').checked=false;
}

export function fillDrillCycle(p={}){
 field('drillCycle').value=p.drillCycle??'simple';
 field('drillCycle').dataset.kind=subtype();
 fillDrillTool(p);
 setNumber('drillChipLift',p.drillChipLift===undefined ? .5 : p.drillChipLift);
 setNumber('drillDwell',p.drillDwell===undefined ? .5 : p.drillDwell);
 field('drillDwellUnit').value=p.drillDwellUnit??'seconds';
 setNumber('drillPilotDiameter',p.pilotDiameter);
 setNumber('drillPilotDepth',p.drillPilotDepth);
 field('drillPrepared').checked=p.blankConfirmed===true;
}

export function updateDrillCyclesUI(active,limits){
 const cycle=field('drillCycle').value,kind=subtype(),center=active&&kind==='center';
 const pilot=center&&number('drillTipDiameter')>0,cone=center||cycle==='countersink';
 field('drill-short-lift').hidden=field('drill-break-note').hidden=cycle!=='chipBreak';
 field('drill-pause').hidden=cycle!=='dwell';
 field('drill-pilot').hidden=!['ream','countersink'].includes(cycle);
 field('drill-ream-note').hidden=cycle!=='ream';
 field('drill-cone-note').hidden=!cone;
 field('drill-tip-field').hidden=!active||kind==='twist';
 field('drill-length-field').hidden=field('drill-pilot-angle-field').hidden=!pilot;
 field('drill-tip-label').textContent=center?'Ø piloto · mm':'Diâmetro da ponta · mm';
 field('drill-dimensions').hidden=!active||kind==='twist';
 if(!active||kind==='twist')return;
 field('drill-dim-label').textContent=cone?'Diâmetro na abertura':'Profundidade com diâmetro completo';
 const value=field('drill-dim-value');
 value.textContent='—';
 try{
  const profile=drillCuttingProfile({...readDrillTool(),diameter:number('diameter')});
  const depth=number('top')-limits()?.bottom;
  if(depth>0){
   const mm=cone?2*profile.radiusAtHeight(depth):Math.max(0,depth-profile.pointLength);
   value.textContent=mm.toLocaleString(document.documentElement.lang||'en',{maximumFractionDigits:3})+' mm';
  }
 }catch{/* Incomplete tool dimensions are diagnosed next to the point length. */}
}

export function initDrillCyclesUI({changeTool,invalidate,isDrilling,refreshPicker}){
 const cycle=field('drillCycle');
 cycle.oninput=()=>{
  const previous=cycle.dataset.kind??'twist',kind=subtype();
  field('drillPrepared').checked=false;
  if(previous===kind&&(field('tool').value!=='flat'||['simple','peck'].includes(cycle.value))){
   refreshPicker();invalidate();return;
  }
  cycle.dataset.kind=kind;
  setNumber('drillPilotDiameter');setNumber('drillPilotDepth');
  changeTool(kind);
 };
 for(const id of [...geometry,'drillPilotDiameter','drillPilotDepth','drillPrepared','drillDwell','drillDwellUnit','drillChipLift']){
  field(id).oninput=()=>{
   if(id!=='drillPrepared')field('drillPrepared').checked=false;
   invalidate();
  };
 }
 for(const id of ['diameter','drillAngle','limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset']){
  field(id).addEventListener('input',()=>{if(isDrilling())field('drillPrepared').checked=false;},true);
 }
}
