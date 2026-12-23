import {threadRunout} from '../cam/2d/hole-milling.js';
import {threadStandards} from '../cam/2d/thread-standards.js';
import {threadToolKeys,threadReferenceKeys,validateThreadMill} from '../tools/thread-mill.js';
import {threadToolFields,updateThreadToolFields,syncThreadTPI} from './thread-tool.js';
import {drillHoleFromProfile} from '../cam/2d/drilling.js';

const field=id=>document.getElementById(id);
const commonFields=['millDirection','pilotDiameter','finishPasses','radialCorrection','blankConfirmed'];
const operationFields={
 screwSeat:[],
 bore:['boreMode','boreDiameter','axialAllowance'],
 thread:['threadSide','threadHand','threadStandard','threadSize','threadDiameter','threadPitch','threadMinorDiameter','threadStarts','threadPasses','holeClearance']
};
function numeric(id,label,value,min,max,step='any'){
 return '<label id="'+id+'-field"><span id="'+id+'-caption">'+label+'</span><input type="number" id="'+id+'" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
}
function options(id,label,choices){
 return '<label id="'+id+'-field">'+label+'<select id="'+id+'">'+Object.entries(choices).map(([key,text])=>'<option value="'+key+'">'+text+'</option>').join('')+'</select></label>';
}
function sizes(key){
 const list=threadStandards[field('threadStandard').value],select=field('threadSize');
 select.replaceChildren(...list.map(size=>new Option(size.key,size.key)));
 if(list.some(x=>x.key===key))select.value=key;
 else if(list.some(x=>x.key.startsWith('1/4-')))select.value=list.find(x=>x.key.startsWith('1/4-')).key;
}
function selectSize(){
 const item=threadStandards[field('threadStandard').value].find(s=>s.key===field('threadSize').value);
 if(item){
  field('threadDiameter').value=String(item.diameter);
  field('threadPitch').value=String(item.pitch);
  field('pilotDiameter').value=String(field('threadSide').value==='internal'?item.pilot:item.diameter);
 }else if(field('threadSide').value==='external')field('pilotDiameter').value=field('threadDiameter').value;
 field('threadMinorDiameter').value='0';
}
export function initHoleMillingUI(invalidate){
 field('drill-angle-field').insertAdjacentHTML('afterend',threadToolFields());
 field('hole-milling-controls').innerHTML=[
  '<div id="bore-parameters"><div class="field-grid">',
  options('boreMode','Estratégia do furo',{helical:'Helicoidal',circular:'Camadas circulares'}),
  numeric('boreDiameter','Ø final · mm',0,0,100000),
  numeric('axialAllowance','Sobremetal axial · mm',0,0,1000),
  '</div><p class="hint">Ø final zero usa o círculo selecionado. Para centros manuais, informe o diâmetro. Pré-furo zero abre em material maciço.</p></div>',
  '<div id="thread-parameters"><h3>Rosqueamento com fresa</h3><p class="hint">Experimental · confirme as dimensões da fresa e da peça preparada.</p><div class="field-grid">',
  options('threadSide','Tipo de rosca',{internal:'Interna',external:'Externa'}),
  options('threadHand','Sentido da rosca',{right:'Direita',left:'Esquerda'}),
  options('threadStandard','Padrão de rosca',{iso:'ISO métrica',fine:'ISO métrica fina',unc:'UNC',unf:'UNF',custom:'Personalizada'}),
  options('threadSize','Medida da rosca',{}),
  numeric('threadDiameter','Ø nominal · mm',8,.01,100000),
  numeric('threadPitch','Passo da rosca · mm',1.25,.01,2000),
  numeric('threadStarts','Entradas da rosca',1,1,4,1),
  numeric('threadPasses','Passadas radiais',2,1,20,1),
  numeric('threadMinorDiameter','Ø menor · 0 = automático',0,0,100000),
  numeric('holeClearance','Folga abaixo da ponta · mm',1,0,100000),
  '</div><p class="hint" id="thread-advice"></p><p class="hint" id="thread-depth-info"></p></div>',
  '<div class="field-grid">',
  options('millDirection','Direção de corte',{climb:'Concordante',conventional:'Discordante'}),
  numeric('finishPasses','Repetições de acabamento',0,0,5,1),
  numeric('radialCorrection','Correção do raio · mm',0,-1000,1000),
  numeric('pilotDiameter','Ø pré-furo · mm',0,0,100000),
  '</div><p id="hole-correction-note" class="hint">A correção positiva aumenta o raio da trajetória. O avanço é compensado no centro da fresa.</p>',
  '<label id="blankConfirmed-field"><input type="checkbox" id="blankConfirmed"><span id="blank-confirm-text"></span></label>'
 ].join('');
 sizes('M8x1.25');
 const change=e=>{
  const key=e.target.id;
  if(key==='threadStandard')sizes();
  if(['threadStandard','threadSize','threadSide'].includes(key))selectSize();
  if(key!=='blankConfirmed')field('blankConfirmed').checked=false;
  invalidate();
 };
 field('hole-milling-controls').addEventListener('input',change);
 for(const key of threadToolKeys)field(key).addEventListener('input',change);
 for(const key of ['diameter','flute','reach','shankDiameter','neckLength','neckDiameter','limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset','top','originZ','originZValue']){
  field(key)?.addEventListener('input',()=>{field('blankConfirmed').checked=false;},true);
 }
}
export function readThreadTool(){
 return Object.fromEntries(threadReferenceKeys.map(key=>[key,field(key).valueAsNumber]));
}
export function fillThreadTool(p){
 for(const key of threadReferenceKeys)field(key).value=String(p[key]??'');
}
export function readHoleMilling(op){
 const values={areaMode:'stock',areaFaces:[]};
 for(const key of [...commonFields,...operationFields[op]]){
  const input=field(key);
  values[key]=input.type==='number'||input.dataset?.unitField?input.valueAsNumber:input.type==='checkbox'?input.checked:input.value;
 }
 if(op==='thread')Object.assign(values,readThreadTool(),{allowance:0});
 if(op==='screwSeat'){delete values.radialCorrection;delete values.finishPasses;}
 return values;
}
export function fillHoleMilling(p){
 const thread=p.operation==='thread';
 const values={millDirection:'climb',pilotDiameter:thread?6.8:0,finishPasses:0,radialCorrection:0,boreMode:'helical',
  boreDiameter:0,axialAllowance:0,threadSide:'internal',threadHand:'right',threadStandard:p.threadPitch!=null?'custom':'iso',
  threadSize:'M8x1.25',threadDiameter:8,threadPitch:1.25,threadMinorDiameter:0,threadStarts:1,threadPasses:2,holeClearance:1,...p};
 if(thread){
  fillThreadTool(p);
  field('threadStandard').value=values.threadStandard;
  sizes(values.threadSize);
 }
 for(const key of [...commonFields,...operationFields[p.operation]]){
  if(key==='blankConfirmed')field(key).checked=p.blankConfirmed===true;
  else field(key).value=String(values[key]??'');
 }
}
export function updateHoleMilling(op,limits){
 const thread=op==='thread',bore=op==='bore',seat=op==='screwSeat',active=thread||bore||seat;
 field('hole-milling-controls').hidden=!active;
 updateThreadToolFields(thread);
 if(!active)return;
 field('bore-parameters').hidden=!bore;
 field('thread-parameters').hidden=!thread;
 field('step-field').hidden=thread;
 field('allowance-field').hidden=thread||seat;
 for(const id of ['finishPasses-field','radialCorrection-field','hole-correction-note'])field(id).hidden=seat;
 field('surface-hint').hidden=field('direction-field').hidden=true;
 field('depthlabel').style.display=bore||seat?'block':'none';
 field('depth-caption').textContent=bore&&field('boreMode').value==='helical'?'Descida por volta · mm':'Passo vertical · mm';
 const external=thread&&field('threadSide').value==='external',custom=field('threadStandard').value==='custom';
 field('pilotDiameter-caption').textContent=external?'Ø ressalto · mm':'Ø pré-furo · mm';
 field('blankConfirmed-field').hidden=bore&&field('pilotDiameter').valueAsNumber===0;
 field('blank-confirm-text').textContent=external?'Confirmo o ressalto preparado e o espaço livre ao redor até a profundidade definida.':'Confirmo o pré-furo já aberto, com diâmetro e profundidade suficientes.';
 if(!thread)return;
 field('threadSize-field').hidden=custom;
 field('threadDiameter').readOnly=field('threadPitch').readOnly=!custom;
 syncThreadTPI(field('threadPitch'));
 field('threadMinorDiameter-field').hidden=!external;
 field('holeClearance-caption').textContent=external?'Folga radial livre · mm':'Folga abaixo da ponta · mm';
 field('thread-advice').textContent=external?'Deixe espaço para a fresa ao redor de todo o ressalto.':'O pré-furo sugerido é uma referência. Confira o diâmetro real e a folga no fundo.';
 const detail=field('thread-depth-info');detail.replaceChildren();
 try{
  const p={...readThreadTool(),tool:'threadMill',diameter:field('diameter').valueAsNumber,flute:field('flute').valueAsNumber,reach:field('reach').valueAsNumber};
  const pitch=field('threadPitch').valueAsNumber,lead=pitch*field('threadStarts').valueAsNumber;
  const {firstTooth}=validateThreadMill(p,pitch),range=limits();
  if(!range)return;
  const usable=Math.min(range.top,field('top').valueAsNumber)-range.bottom-firstTooth-threadRunout(lead);
  if(Number.isFinite(usable)){
   const label=document.createElement('span'),height=document.createElement('span');
   label.textContent='Avanço axial por volta';height.textContent='Altura útil da rosca';
   detail.append(label,' · '+lead.toFixed(3)+' mm',document.createElement('br'),height,' · '+Math.max(0,usable).toFixed(3)+' mm');
  }
 }catch(error){detail.textContent=error.message;}
}

// Only analytic circles. Projected top and bottom edges can describe one centre.
export function matchingHoleCenters(selected,kind,profiles,maxHoles){
 const reference=selected.at(-1);
 if(!reference?.radius)throw Error('Selecione primeiro um círculo para comparar os diâmetros.');
 const holes=selected.slice(),matched=profiles.filter(profile=>Math.abs((profile.circle??profile.drillCircle)?.radius-reference.radius)<1e-6);
 if(kind==='step')matched.sort((a,b)=>b.z-a.z);
 for(const profile of matched){
  const candidate=drillHoleFromProfile(kind,profile);
  if(holes.some(h=>Math.hypot(h.xy[0]-candidate.xy[0],h.xy[1]-candidate.xy[1])<.0005))continue;
  if(holes.length>=maxHoles)throw Error('Selecione de 1 a 1000 centros para furar.');
  holes.push(candidate);
 }
 return holes;
}
