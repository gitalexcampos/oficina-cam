import {isSlotTool} from '../tools/cutter.js';
import {dovetailChannel} from '../cam/2d/dovetail-trace.js';

export function initSlotToolUI(onChange){
 const $=id=>document.getElementById(id);
 const panel=document.createElement('div');
 panel.hidden=true;panel.id='slot-settings';
 panel.innerHTML=`<div class="material-presets-compact">
  <div class="field-grid">
   <label id="slot-mode-field">Uso da Keyhole<select id="slotMode"><option value="side">Canal com entrada lateral</option><option value="hanger">Rasgo para pendurar</option></select></label>
   <label id="slot-direction">Entrada do rasgo<select id="slotReverse"><option value="start">Início da linha</option><option value="end">Fim da linha</option></select></label>
   <label id="slot-width-field">Largura do pré-rasgo · mm<input type="number" id="slotWidth" min="0.001" step="any"></label>
  </div>
  <div id="slot-hanging"><p class="hint">A fresa entra pelo círculo, segue a seta e volta ao mesmo furo antes de subir.</p><p class="hint">Para pendurar, use uma Keyhole com corte no pescoço e mergulho axial autorizados pelo fabricante.</p></div>
  <p id="slot-side" class="hint">Entrada e saída pela lateral do bloco, com retorno pela entrada nos canais cegos.</p>
  <p id="slot-foot" class="hint">A largura do pré-rasgo determina a largura do pé do macho.</p>
  <p id="slot-cap" class="hint">O topo do macho terá a espessura da cabeça da fresa.</p>
  <p id="slot-route" class="hint">O pré-rasgo deve seguir a linha compensada em toda a extensão do corte.</p>
  <p id="slot-depth" class="hint">O pré-rasgo deve estar aberto até a profundidade final.</p>
  <label id="slot-prepare"><input type="checkbox" id="slotPrepared"> <span id="slot-confirm"></span></label>
 </div>`;
 $('dovetail-strategy-hint').before(panel);
 let signature='';
 function restore(p={}){
  for(const id of ['neckCutting','keyholePlunge','slotPrepared'])$(id).checked=p[id]===true;
  $('slotMode').value=p.slotMode??'side';
  $('slotReverse').value=p.slotReverse?'end':'start';
  $('slotWidth').value=p.slotWidth??'';
  signature='';
 }
 function read(p){
  const slotMode=p.tool==='keyhole'?$('slotMode').value:'side';
  const neckCutting=$('neckCutting').checked;
  return {slotMode,neckCutting,...(p.tool==='keyhole'?{keyholePlunge:$('keyholePlunge').checked}:{}),
   ...(slotMode==='hanger'?{slotReverse:$('slotReverse').value==='end'}:
     {slotPrepared:$('slotPrepared').checked,...(!neckCutting?{slotWidth:$('slotWidth').valueAsNumber}:{})})};
 }
 function sync(p){
  const active=isSlotTool(p),keyhole=p.tool==='keyhole';
  $('neckCutting-field').hidden=panel.hidden=!active;
  $('keyholePlunge-field').hidden=!keyhole;
  $('keyholePlunge').disabled=!p.neckCutting;
  if(!active)return;
  const hanger=p.slotMode==='hanger',male=p.jointType==='male',preSlot=!p.neckCutting&&!hanger;
  $('slot-mode-field').hidden=!keyhole;
  $('slot-hanging').hidden=$('slot-direction').hidden=!hanger;
  $('slot-side').hidden=hanger||male;
  $('slot-foot').hidden=!male||!preSlot;
  $('slot-cap').hidden=!male;
  $('slot-width-field').hidden=!preSlot;
  $('slot-route').hidden=!preSlot||p.operation!=='profile2d';
  $('slot-depth').hidden=!preSlot||male;
  $('slot-prepare').hidden=male?p.jointRoughing!=='none':!preSlot;
  $('slot-confirm').textContent=male?'Confirmei que os dois ombros já estão preparados.':'Confirmei o pré-rasgo e a folga do pescoço.';
  // Confirmation refers to a specific opening, not to the library tool.
  const key=JSON.stringify([p.operation,p.tool,p.slotMode,p.neckCutting,p.slotWidth,p.diameter,p.flute,
   p.neckDiameter,p.neckLength,p.top,p.depth,p.limitBottomRef,p.limitBottomOffset,p.jointType,p.jointRoughing,
   p.jointClearance,p.dxfProfileIds,p.profileLines,p.profileLineSide,p.profileOffset,p.allowance]);
  if(signature&&signature!==key)$('slotPrepared').checked=false;
  signature=key;
 }
 for(const control of [panel,$('neckCutting'),$('keyholePlunge')])control.addEventListener('input',()=>{
  if(!$('neckCutting').checked)$('keyholePlunge').checked=false;
  onChange();
 });
 return {restore,read,sync};
}

// Show the same endpoints as the planner. No entry symbol for invalid chains.
export function drawHangerEntries(ctx,project,lines,drawing,ids,byId,p,z){
 if(p.slotMode!=='hanger'||!(p.diameter>0))return;
 for(const id of ids){
  let ends;
  try{ends=dovetailChannel(drawing,byId.get(id));}catch{continue;}
  drawHangerEntry(ctx,project,lines,ends,p,z);
 }
}

export function drawHangerEntry(ctx,project,lines,ends,p,z){
  const [a,b]=p.slotReverse?[ends[1],ends[0]]:ends;
  const ring=Array.from({length:49},(_,i)=>[a[0]+p.diameter/2*Math.cos(i*Math.PI/24),a[1]+p.diameter/2*Math.sin(i*Math.PI/24)]);
  lines(ring,z,'#71f3cd',2);
  const start=project([...a,z]),end=project([...b,z]),dx=end[0]-start[0],dy=end[1]-start[1];
  if(Math.hypot(dx,dy)<12)return;
  ctx.save();ctx.translate(end[0],end[1]);ctx.rotate(Math.atan2(dy,dx));
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-12,-6);ctx.lineTo(-12,6);ctx.closePath();
  ctx.fillStyle='#71f3cd';ctx.fill();ctx.restore();
}
