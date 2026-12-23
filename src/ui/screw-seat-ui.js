import {SCREW_SIZES,screwSeatSuggestion} from '../cam/2d/screw-standards.js';
import {screwSeatDimensions} from '../cam/2d/screw-seat.js';
import {drawingLength} from './unit-display.js';

const field=id=>document.getElementById(id);
const labels={countersink:'Parafuso escareado',counterbore:'Parafuso Allen',spotface:'Arruela plana'};
const customKeys=['pilotDiameter','seatDiameter','seatDepth','seatAngle'];
const numericKeys=[...customKeys,'seatPilotDepth','seatTipOffset'];
const read=id=>field(id).valueAsNumber;
function format(value,places=3){return value.toLocaleString(document.documentElement.lang||'en',{maximumFractionDigits:places,useGrouping:false});}
const conical=()=>field('seatType').value==='countersink';

function setSuggestion(){
 const data=screwSeatSuggestion(field('seatType').value,field('seatSize').value);
 if(data)for(const key of customKeys)field(key).value=data[key];
}
function coneDepth(){
 const offset=(read('seatDiameter')-read('pilotDiameter'))/2;
 const angle=read('seatAngle');
 return offset>0&&angle>0&&angle<180?offset/Math.tan(angle*Math.PI/360):NaN;
}
export function initScrewSeatUI(onChange,onTool){
 const panel=field('screw-seat-controls');
 panel.innerHTML=`<div class="field-grid">
 <label>Tipo de alojamento<select id="seatType"><option value="counterbore">Rebaixo cilíndrico</option><option value="countersink">Escareamento cônico</option><option value="spotface">Faceamento localizado</option></select></label>
 <label>Medida do parafuso<select id="seatSize"></select></label>
 </div>
 <div id="seat-standard" class="hint"></div>
 <div class="field-grid">
 <label>Ø do alojamento · mm<input id="seatDiameter" type="number" min="0.001" step="any"></label>
 <label>Profundidade do alojamento · mm<input id="seatDepth" type="number" min="0.001" step="any"></label>
 <label id="seat-angle-field">Ângulo total · °<input id="seatAngle" type="number" min="0.1" max="179.9" step="any"></label>
 <label id="seat-offset-field">Deslocamento da ponta · mm<input id="seatTipOffset" type="number" min="0" step="any"></label>
 </div>
 <div class="field-grid" id="seat-pilot-fields">
 <label>Profundidade livre do pré-furo · mm<input id="seatPilotDepth" type="number" min="0.001" step="any"></label>
 </div>
 <canvas id="seat-section" width="640" height="210" role="img" aria-label="Seção do alojamento"></canvas>
 <div id="seat-tip-readout" class="hint"></div>
 <p id="seat-sizing-note" class="hint"></p>
 <p id="seat-validation" class="hint" role="status"></p>
 <button type="button" id="seat-example" hidden>Usar exemplo em V de 90°</button>
 <p id="seat-example-note" class="hint" hidden>Exemplo sem vínculo com a biblioteca. Confira a ferramenta real, o número T e os avanços.</p>`;
 field('seatSize').replaceChildren(...SCREW_SIZES.map(key=>new Option(key,key)),new Option('Personalizada','custom'));
 fillScrewSeat();
 function change({target}){
  if(panel.hidden)return;
  field('blankConfirmed').checked=false;
  if(customKeys.includes(target.id))field('seatSize').value='custom';
  if(target.id==='seatType'||target.id==='seatSize')setSuggestion();
  if(target.id==='seatType')onTool(false);
  onChange();
 }
 panel.addEventListener('input',change);
 // The pilot control is shared with bore/thread milling and moves back on exit.
 for(const id of ['vAngle','tipDiameter','tool','depth','step'])field(id).addEventListener('input',()=>{
  if(!panel.hidden)field('blankConfirmed').checked=false;
 },true);
 field('seat-example').onclick=()=>{
  field('blankConfirmed').checked=false;
  onTool(true);
  onChange();
 };
}
export function fillScrewSeat(p={}){
 const type=p.seatType??'counterbore',size=p.seatSize??'M6';
 field('seatType').value=type;
 field('seatSize').value=size;
 const data={...screwSeatSuggestion(type,'M6'),seatPilotDepth:8,seatTipOffset:.1,...screwSeatSuggestion(type,size),...p};
 for(const key of numericKeys)field(key).value=data[key]??'';
}
export function readScrewSeat(){
 return {seatType:field('seatType').value,seatSize:field('seatSize').value,
  seatDiameter:read('seatDiameter'),seatAngle:read('seatAngle'),seatDepth:conical()?coneDepth():read('seatDepth'),
  seatPilotDepth:read('seatPilotDepth'),seatTipOffset:read('seatTipOffset'),allowance:0};
}

// The preview depicts the target, independently of whether a particular
// cutter can produce it. Cyan is the cut surface; gold is the tip plane.
function section(p){
 const canvas=field('seat-section'),ctx=canvas.getContext('2d');
 const r=p.seatDiameter/2,b=p.pilotDiameter/2,d=p.seatDepth;
 const z=d+(p.seatType==='countersink'?p.seatTipOffset:0);
 ctx.clearRect(0,0,640,210);
 if(![r,b,d,z].every(Number.isFinite)||!(r>b&&b>0&&d>0&&z>=d))return;
 const scale=Math.min(215/r,114/z),top=51,bottom=187;
 const finish=top+scale*d,x=scale*r,inner=scale*b;
 ctx.save();ctx.translate(320,0);ctx.lineWidth=3;ctx.lineJoin='round';
 for(const sign of [-1,1]){
  ctx.save();ctx.scale(sign,1);
  ctx.beginPath();ctx.moveTo(299,top);ctx.lineTo(x,top);
  if(p.seatType!=='countersink')ctx.lineTo(x,finish);
  ctx.lineTo(inner,finish);ctx.lineTo(inner,bottom);
  ctx.lineTo(299,bottom);ctx.closePath();ctx.fillStyle='#4b6276';ctx.fill();
  ctx.strokeStyle='#76d7f2';ctx.beginPath();ctx.moveTo(299,top);ctx.lineTo(x,top);
  if(p.seatType!=='countersink')ctx.lineTo(x,finish);
  ctx.lineTo(inner,finish);ctx.lineTo(inner,bottom);ctx.stroke();ctx.restore();
 }
 ctx.strokeStyle='#efbe6c';ctx.setLineDash([8,6]);ctx.beginPath();
 ctx.moveTo(-inner,top+z*scale);ctx.lineTo(inner,top+z*scale);ctx.stroke();
 ctx.setLineDash([]);ctx.fillStyle='#e2eff7';ctx.textAlign='center';ctx.font='bold 24px sans-serif';
 const locale=document.documentElement.lang||'en';
 ctx.fillText('Ø '+drawingLength(p.seatDiameter,locale),0,30);
 ctx.fillText(drawingLength(d,locale),0,204);
 ctx.restore();
}
export function updateScrewSeatUI(op,readParameters){
 const panel=field('screw-seat-controls'),active=op==='screwSeat',pilot=field('pilotDiameter-field');
 panel.hidden=!active;
 if(!active){
  if(panel.contains(pilot))field('radialCorrection-field').after(pilot);
  return;
 }
 if(!panel.contains(pilot))field('seat-pilot-fields').prepend(pilot);
 const p=readParameters(),cone=conical(),suggestion=screwSeatSuggestion(p.seatType,p.seatSize);
 field('seatDepth').disabled=cone;
 if(cone)field('seatDepth').value=Number.isFinite(p.seatDepth)?String(Number(p.seatDepth.toFixed(5))):'';
 field('seat-angle-field').hidden=field('seat-offset-field').hidden=!cone;
 field('step-field').hidden=cone;
 const header=field('seat-standard'),label=document.createElement('span');
 label.textContent=labels[p.seatType];
 header.replaceChildren(label,suggestion?' · '+suggestion.standard+' · '+p.seatSize:'');
 field('seat-sizing-note').textContent=!suggestion?'A profundidade é medida a partir do topo do bloco.':
  p.seatType==='spotface'?'Apoio sugerido com 1 mm de folga no diâmetro. Ajuste a profundidade à superfície.':
  'Sugestão de passagem. Confira as dimensões do parafuso e a peça preparada.';
 section(p);
 const tip=field('seat-tip-readout'),caption=document.createElement('span');
 caption.textContent='Profundidade da ponta';
 const tipDepth=p.seatDepth+(cone?p.seatTipOffset:0);
 tip.replaceChildren(caption,' · '+(Number.isFinite(tipDepth)&&tipDepth>0?format(tipDepth)+' mm':'—'));
 const warning=field('seat-validation');
 let message='',incompatible=false;
 try{
  const d=screwSeatDimensions(p);
  if(!(p.seatPilotDepth>=d.tipDepth+.01-1e-9))message='Confirme o pré-furo e sua profundidade livre até abaixo da ponta da ferramenta.';
  else if(p.drillHoles.some(h=>h.radius&&Math.abs(h.radius*2-p.pilotDiameter)>.001))message='O círculo define o centro. Confira se o diâmetro do pré-furo está correto.';
 }catch(error){message=error.message;incompatible=true;}
 warning.textContent=message;warning.hidden=!message;
 field('seat-example').hidden=!cone||!incompatible||p.seatAngle!==90;
 field('seat-example-note').hidden=!cone||!!p.libraryToolId;
}
export function drawScrewSeats(p,top,line){
 const r=p.seatDiameter/2,b=p.pilotDiameter/2,z=top-p.seatDepth;
 if(![r,b,z].every(Number.isFinite)||!(r>b&&b>0&&z<top))return;
 for(const {xy:[x,y]} of p.drillHoles){
  const n=p.drillHoles.length>100?24:64;
  const point=(i,radius,height)=>[x+radius*Math.cos(i*Math.PI*2/n),y+radius*Math.sin(i*Math.PI*2/n),height];
  for(let i=0;i<n;i++){
   line(point(i,r,top),point(i+1,r,top),'#7ae4ef',1.8);
   line(point(i,b,z),point(i+1,b,z),'#f6bd6b',1.2);
   if(i%(n/4)===0){
    const end=point(i,p.seatType==='countersink'?b:r,z);
    line(point(i,r,top),end,'#7ae4ef',1);
    if(p.seatType!=='countersink')line(end,point(i,b,z),'#7ae4ef',1);
   }
  }
 }
}
