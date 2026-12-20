import {isBuiltInToolName} from '../tools/tool-library.js';
import {cutterProfile,isSlotTool,isUndercutTool} from '../tools/cutter.js';

const maleHint='Para o macho, selecione uma única linha central reta em X ou Y que atravesse o bloco de borda a borda.';
const fields=['toolNumber','diameter','flute','reach','shankDiameter','flutes','feed','plunge','rpm'];
const sameTool=(a,b)=>a.id===b.id&&a.name===b.name&&fields.every(k=>a[k]===b[k]);

// Persist the chosen tool itself. Deleting or editing a library record must
// not silently change the first cutter of a saved two-tool operation.
export function initDovetailJointUI({getTools,onChange,isTrace=()=>true}){
 const $=id=>document.getElementById(id);
 const strategy=$('dovetail-strategy-hint'),geometry=$('dovetail-trace-hint');
 const root=document.createElement('div');
 root.id='dovetail-joint';root.hidden=true;
 root.innerHTML=`<div class="material-presets-compact">
  <div class="field-grid">
   <label>Tipo de encaixe<select id="jointType"><option value="female">Fêmea</option><option value="male">Macho</option></select></label>
   <label id="joint-clearance-field">Folga por lado · mm<input type="number" id="jointClearance" value="0" min="0" step="any"></label>
  </div>
  <div id="joint-male" hidden>
   <div class="field-grid">
    <label>Desbaste do macho<select id="jointRoughing"><option value="none">Nenhum</option><option value="full">Completo</option><option value="limited">Limitado</option></select></label>
    <label id="joint-band-field">Faixa por lado · mm<input id="jointBand" type="number" min="0.001" step="any"></label>
   </div>
   <p class="hint" id="joint-roughing-note"></p>
   <div id="joint-roughing-fields" hidden>
    <label>Fresa reta de desbaste<select id="jointRoughTool"></select></label>
    <p class="hint" id="joint-project-tool" hidden>Usando a fresa salva no projeto.</p>
    <div class="field-grid">
     <label>Passo vertical · mm<input id="jointStepdown" type="number" min="0.001" step="any"></label>
     <label>Passo lateral · mm<input id="jointStepover" type="number" min="0.001" step="any"></label>
    </div>
    <p class="hint">Troque a fresa reta pela fresa de acabamento e confira o zero Z.</p>
   </div>
   <p class="hint" id="joint-section" aria-live="polite"><span>Topo do macho</span> <b id="joint-head"></b> · <span>Pé do macho</span> <b id="joint-foot"></b></p>
  </div>
 </div>`;
 strategy.before(root);
 const pickHint=document.createElement('p');
 pickHint.textContent=maleHint;pickHint.className='hint';pickHint.hidden=true;
 geometry.before(pickHint);
 const type=$('jointType'),mode=$('jointRoughing'),tools=$('jointRoughTool');
 let selected=null,previousList='',current=null;
 const format=v=>new Intl.NumberFormat(document.documentElement.lang||'en',{maximumFractionDigits:3}).format(v);
 const options=new Map();
 function refreshTools(){
  let flat=[];
  try{flat=getTools().filter(t=>t.tool==='flat').sort((a,b)=>a.toolNumber-b.toolNumber);}
  catch{/* A stored tool stays available if the local library cannot be read. */}
  const matching=selected&&flat.find(t=>sameTool(t,selected));
  $('joint-project-tool').hidden=!selected||!!matching;
  const key=JSON.stringify([flat,selected]);
  if(key===previousList)return;
  previousList=key;
  options.clear();
  tools.replaceChildren(new Option('Selecione uma ferramenta',''));
  function append(id,tool){
   const label='T'+tool.toolNumber+' · '+tool.name+' · Ø'+tool.diameter;
   const option=new Option(label,id);
   option.title=label;
   if(!isBuiltInToolName(tool))option.setAttribute('data-i18n-skip','');
   options.set(id,tool);tools.append(option);
  }
  if(selected&&!matching)append('saved',selected);
  for(const tool of flat)append('tool-'+tool.id,tool);
  tools.value=matching?'tool-'+matching.id:selected?'saved':'';
 }

 function read(){
  const p={jointType:type.value};
  if(p.jointType!=='male')return p;
  p.jointClearance=$('jointClearance').valueAsNumber;
  p.jointRoughing=mode.value;
  if(mode.value==='limited')p.jointBand=$('jointBand').valueAsNumber;
  if(mode.value!=='none'){
   p.jointRoughTool=structuredClone(selected);
   p.jointStepdown=$('jointStepdown').valueAsNumber;
   p.jointStepover=$('jointStepover').valueAsNumber;
  }
  return p;
 }

 function showSection(p){
  const gap=$('jointClearance').valueAsNumber;
  let head,foot;
  try{
   const profile=cutterProfile(p);
   head=2*(profile.radius-gap);
   foot=isSlotTool(p)?(p.neckCutting?p.neckDiameter:p.slotWidth)-2*gap:2*(profile.radiusAtHeight(p.depth)-gap);
  }catch{/* An unfinished cutter has no reliable section. */}
  const valid=foot>0&&head>foot&&gap>=0&&p.depth>0&&(isSlotTool(p)?p.depth>=2*p.flute&&p.depth<p.flute+p.neckLength:p.depth<=p.flute);
  $('joint-section').hidden=!valid;
  if(valid){
   $('joint-head').textContent=format(head)+' mm';
   $('joint-foot').textContent=format(foot)+' mm';
  }
 }

 function sync(p){
  current=p;
  const active=p.operation==='trace'&&isUndercutTool(p)&&p.slotMode!=='hanger'&&!p.cylinderTrace&&p.rotaryAngle===undefined&&isTrace();
  const male=active&&type.value==='male',rough=male&&mode.value!=='none',limited=rough&&mode.value==='limited';
  root.hidden=!active;
  pickHint.hidden=!male;
  if(!active)return;
  strategy.hidden=geometry.hidden=male||isSlotTool(p);
  $('joint-clearance-field').hidden=$('joint-male').hidden=!male;
  $('joint-roughing-fields').hidden=!rough;
  $('joint-band-field').hidden=!limited;
  if(!male)return;
  const note=$('joint-roughing-note');
  note.textContent=limited?'A faixa começa na borda superior do macho e termina, no máximo, na borda do bloco.':
   rough?'Remova os dois ombros até as bordas do bloco.':'Sem desbaste, prepare os dois ombros antes do acabamento.';
  if(rough)refreshTools();
  showSection(p);
 }

 function restore(p={}){
  type.value=p.jointType??'female';
  mode.value=p.jointRoughing??'none';
  selected=p.jointRoughTool?structuredClone(p.jointRoughTool):null;
  $('jointClearance').value=p.jointClearance??0;
  for(const k of ['jointBand','jointStepdown','jointStepover'])$(k).value=p[k]??'';
  previousList='';
  sync(p);
 }

 function changed(event){
  if(event.target===tools)selected=structuredClone(options.get(tools.value)??null);
  if(mode.value==='limited'&&!$('jointBand').value&&current?.diameter>0)
   $('jointBand').value=String(Math.max(current.diameter,selected?.diameter??0)+1);
  if(current)sync(current);
  onChange();
 }
 root.addEventListener('change',event=>{if(event.target.tagName==='SELECT')changed(event);});
 root.addEventListener('input',event=>{if(event.target.tagName==='INPUT')onChange();});
 return {read,restore,sync};
}
