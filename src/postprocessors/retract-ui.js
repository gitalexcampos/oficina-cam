import {getProjectUnit,formatMeasure} from '../ui/units.js';
import {retractText} from '../i18n/retract-text.js';
import {cpsSafeRetractMethods} from './cps-profile.js';
import {showCpsReport} from './cps-editor.js';
import {nativeRetractMethods,retractEligible} from './safe-retract.js';
import {requiresToolChange} from './program.js';
import {resolveOrigin} from '../cam/engine.js';

// These controls belong to the current export, never to a saved WCS,
// tool table, machine reference, or library revision.
export function bindRetractPanel(doc,read,subscribe){
 const el=id=>doc.getElementById('post-retract-'+id);
 const method=el('method'),end=el('end'),measure=el('measure'),zero=el('zero'),confirmed=el('confirmed');
 let session,locale,displayUnit;
 function resetConfirmation(){
  measure.checked=false;
  zero.value='';
  confirmed.checked=false;
 }
 function choices(select,items,current){
  select.replaceChildren();
  for(const [value,label,disabled] of items){
   const item=doc.createElement('option');
   item.value=value;item.textContent=label;item.disabled=!!disabled;
   select.append(item);
  }
  const allowed=items.filter(i=>!i[2]);
  select.value=allowed.some(i=>i[0]===current)?current:allowed[0][0];
  // Show unavailable native choices in the list so the user can see
  // which machine references can be registered for this controller.
  select.disabled=items.length===1;
 }
 function update(reset=false){
  const {post,machine,wcs,language,rotary,entries,identity,controllerTools,cycles,fixtures}=read();
  const ref=machine?.retractReference,cps=post.profile?.cps;
  const first=entries[0]?.result,complete=!!first&&entries.every(e=>e.result?.p);
  const change=entries.some((e,i)=>i&&requiresToolChange(entries[i-1],e));
  const xyz=!rotary&&complete&&entries.every(e=>retractEligible(e.result)&&!e.result.operations);
  const cpsXYZ=!!cps?.dialect,needsParkXY=cps?.dialect==='mach3mill'&&!ref?.parkXY;
  const extra=(!post.custom||cpsXYZ)&&xyz&&!change&&!controllerTools&&!cycles&&wcs==='G54'&&post.id!=='estlcam';
  const unit=getProjectUnit(),length=value=>unit==='mm'?value:formatMeasure(value);
  const signature=JSON.stringify([post.id,identity,machine?.id,machine?.name,ref,fixtures,wcs,extra,controllerTools,cycles,rotary,change,cps?.values?.safePositionMethod]);
  if(!reset&&session===signature&&locale===language&&displayUnit===unit)return;
  const clear=reset||session!==signature;
  session=signature;locale=language;displayUnit=unit;
  showCpsReport(doc,null,language);
  const t=key=>{
   const text=retractText(key,language);
   if(unit==='in'&&key==='zero')return text.replace(/\((?:mm|мм)\)/,'(in)');
   if(unit==='in'&&key==='zeroHint')return text.replaceAll('−80','−3.15');
   return text;
  };
  if(clear)resetConfirmation();
  for(const item of el('panel').querySelectorAll('[data-retract-text]'))item.textContent=t(item.dataset.retractText);
  const available=cps?cpsSafeRetractMethods(post.profile):post.custom?['clearanceHeight']:nativeRetractMethods(post.id);
  const methods=[];
  if(available.includes('clearanceHeight'))methods.push(['clearanceHeight',t('clearance')]);
  if(cps&&(!methods.length||cps.values.safePositionMethod!=='clearanceHeight'))methods.push(['original',t('original')]);
  if(!post.custom||cpsXYZ){
   for(const [key,coord,text] of [['G53',ref?.parkZ,'machineZ'],['G28',ref?.storedZ,'storedZ']]){
    if(available.includes(key))methods.push([key,t(text)+(coord!=null?' · '+length(coord)+' '+unit:''),!extra||key==='G53'&&(coord==null||needsParkXY)]);
   }
  }
  choices(method,methods,clear?'':method.value);
  el('reference').hidden=!extra||!available.includes('G53')||ref?.parkZ!=null&&!needsParkXY||method.value==='G28';
  el('reference').textContent=t(needsParkXY?'cpsPark':'notice');
  el('restriction').hidden=post.custom&&(!cpsXYZ||available.length===1)||!complete||extra;
  el('restriction').textContent=t(post.id==='estlcam'?'only':'limited');
  el('custom').hidden=!post.custom;
  el('custom').textContent=t(cps?'originalNote':'custom');
  el('end-field').hidden=post.custom||post.id==='estlcam';
  el('safe').textContent=t('pending');
  if(complete&&!rotary){
   const oz=(first.origin??resolveOrigin(first.modelSize,first.p)).position[2];
   const z=Math.max(...entries.map(e=>e.result.p.safe))-oz;
   if(Number.isFinite(z))el('safe').textContent=wcs+' · Z'+(unit==='mm'?z.toFixed(3):length(z))+' '+unit;
  }else if(rotary)el('safe').textContent=t('only');
  const ending=[['none',t('none')]];
  if(extra&&!post.custom)ending.push(['first',t('first')]);
  if(extra&&!post.custom&&method.value==='G53'&&ref?.parkXY)ending.push(['park',t('park')+' · X'+length(ref.parkXY.x)+' Y'+length(ref.parkXY.y)]);
  choices(end,ending,clear?'':end.value);
  const advanced=method.value==='G53'||method.value==='G28';
  el('machine').hidden=!advanced;
  confirmed.parentElement.hidden=!!cps;
  el('controller').hidden=method.value!=='G28';
  const canMeasure=advanced&&Number.isFinite(method.value==='G53'?ref?.parkZ:ref?.storedZ);
  el('measure-field').hidden=measure.disabled=!canMeasure;
  const measuring=canMeasure&&measure.checked;
  el('zero-field').hidden=el('zero-hint').hidden=zero.disabled=!measuring;
  el('unmeasured').hidden=measuring;
  el('override').hidden=!(cps&&method.value==='clearanceHeight'&&cps.values.safePositionMethod!=='clearanceHeight');
  el('start-note').hidden=end.value!=='first'||advanced;
  method.title=method.selectedOptions[0].textContent;
  end.title=end.selectedOptions[0].textContent;
 }
 function redraw(){locale=null;update();}
 method.onchange=()=>{resetConfirmation();end.value='none';redraw();};
 end.onchange=()=>{confirmed.checked=false;redraw();};
 measure.onchange=()=>{confirmed.checked=false;zero.value='';redraw();};
 zero.oninput=()=>{confirmed.checked=false;showCpsReport(doc,null,locale);};
 doc.getElementById('post-coolant')?.addEventListener('change',()=>showCpsReport(doc,null,locale));
 for(const id of ['post-controller-tools','post-masso-cycles','post-manual-pause']){
  doc.getElementById(id)?.addEventListener('change',()=>update(true));
 }
 subscribe(redraw);
 update(true);
 function options(){
  const retractMethod=method.value;
  if(retractMethod==='original')return {};
  if(retractMethod==='clearanceHeight'&&end.value==='none')return {retractMethod};
  const current=read(),machineReturn={end:end.value};
  if(retractMethod!=='clearanceHeight'){
   if(measure.checked&&!measure.disabled)machineReturn.zeroZ=zero.valueAsNumber;
   if(!current.post.profile?.cps)machineReturn.confirmed=confirmed.checked;
  }
  return {retractMethod,machineReturn,machine:current.machine,workOffset:current.wcs,fixtures:current.fixtures,uiLanguage:current.language};
 }
 return {update,options};
}
