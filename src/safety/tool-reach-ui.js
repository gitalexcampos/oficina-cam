// Independent inspection state: never modifies an operation or its toolpath.
import {translateText} from '../i18n/i18n.js';
import {isBuiltInToolName} from '../tools/tool-library.js';
import {withMachineHolder} from '../machines/machine-tool.js';
export function initToolReachUI({getModel,getTools,getCurrentTool,getMachine,onMapChange=()=>{},workerFactory=()=>new Worker('./worker.js',{type:'module'})}){
 const root=document.createElement('section');root.className='tool-reach-panel';
 root.innerHTML='<h2>Analisar alcance da ferramenta</h2><label>Ferramenta<select id="reach-tool"></select></label><p id="reach-tool-summary" class="hint"></p><label>Resolução da análise · mm<input id="reach-resolution" type="number" value="0.5" min="0.01" step="any"></label><div class="reach-actions"><button id="reach-analyze" type="button">Analisar</button><button id="reach-cancel" type="button" hidden>Cancelar</button><button id="reach-map-toggle" type="button" disabled>Ocultar mapa</button></div><progress id="reach-progress" max="100" hidden></progress><p id="reach-message" role="status" aria-live="polite">Escolha a ferramenta e analise a peça orientada.</p><ul class="reach-legend"><li><span data-reach-status="reachable"></span>Verde · alcançável nos pontos analisados</li><li><span data-reach-status="unreachable"></span>Vermelho · impedimento identificado</li><li><span data-reach-status="unknown"></span>Âmbar · não determinado</li></ul><div id="reach-components"></div><ul id="reach-warnings"></ul><p class="hint">Inspeção pela direção Z da montagem, sem alterar percursos. Medidas de haste e porta-ferramenta em branco permanecem desconhecidas. Verde não comprova fixações, rigidez ou segurança de um programa CNC.</p>';
 const find=id=>root.querySelector('#'+id),fields=['tool','diameter','flute','taperAngle','cornerRadius','tipDiameter','barrelRadius','reach','shankDiameter','holderDiameter','holderLength'];
 let records=[],active=null,generation=0,analysis=null,displayModel=null,sourceModel=null,sourceSignature=null,sourceChoice=null,mapVisible=false;
 const message=(text,kind='info')=>{find('reach-message').textContent=text;find('reach-message').dataset.kind=kind;};
 const tool=()=>{const selected=find('reach-tool').value==='current'?getCurrentTool():records.find(value=>value.id===find('reach-tool').value);return selected&&getMachine?withMachineHolder(selected,getMachine()):selected;};
 const signature=value=>JSON.stringify(fields.map(key=>value?.[key]??null));
 const toolLabel=()=>{
  const value=tool(),lang=document.documentElement.lang;
  if(!value)return translateText('Alcance da ferramenta',lang);
  // The legend protects user text. Localize only defaults and authored type names.
  const type=({flat:'Topo reto',ball:'Esférica','tapered-ball':'Cônica esférica',bull:'Topo com raio de canto','tapered-flat':'Cônica de topo reto',barrel:'Fresa barril',form:'Perfil personalizado'})[value.tool]||'Ferramenta';
  const label=value.name&&!isBuiltInToolName(value)?value.name:translateText(value.name||type,lang);
  return 'T'+(Number.isInteger(value.toolNumber)?value.toolNumber:'?')+' · '+label+(Number.isFinite(value.diameter)?' · Ø '+value.diameter+' mm':'');
 };
 const coverageLabel=value=>{const stats=value?.stats??{},parts=[];if(Number.isFinite(stats.certifiedAreaPercent))parts.push('Área conclusiva: '+Math.max(0,Math.min(100,stats.certifiedAreaPercent)).toLocaleString(globalThis.document?.documentElement?.lang||'en',{minimumFractionDigits:1,maximumFractionDigits:1})+'%');if(Number.isFinite(stats.resolution)&&stats.resolution>0)parts.push('resolução '+stats.resolution.toLocaleString(globalThis.document?.documentElement?.lang||'en',{maximumFractionDigits:5})+' mm');return parts.join(' · ');};
 const updateButtons=()=>{find('reach-analyze').disabled=!!active||!tool()||!getModel();find('reach-cancel').hidden=!active;find('reach-map-toggle').disabled=!analysis;find('reach-map-toggle').textContent=mapVisible?'Ocultar mapa':'Mostrar mapa';find('reach-progress').hidden=!active;};
 function discard(text='',notify=true){generation++;active?.terminate();active=null;analysis=null;displayModel=null;sourceModel=null;sourceSignature=null;sourceChoice=null;mapVisible=false;find('reach-components').replaceChildren();find('reach-warnings').replaceChildren();updateButtons();if(text)message(text);if(notify)onMapChange();}
 function describeTool(){const value=tool(),measure=n=>Number.isFinite(n)&&n>0?n+' mm':'não informado';find('reach-tool-summary').textContent=value?'T'+(Number.isInteger(value.toolNumber)?value.toolNumber:'?')+' · '+(({flat:'Topo reto',ball:'Esférica','tapered-ball':'Cônica esférica',bull:'Topo com raio de canto','tapered-flat':'Cônica de topo reto',barrel:'Fresa barril',form:'Perfil personalizado'})[value.tool]??'Ferramenta não definida')+' · Ø '+measure(value.diameter)+' · corte útil '+measure(value.flute)+' · livre '+measure(value.reach):'Escolha uma ferramenta cadastrada.';}
 function sync(notify=true){
  if((active||analysis)&&(sourceModel!==getModel()||sourceChoice!==find('reach-tool').value||sourceSignature!==signature(tool())))discard('Modelo ou geometria da ferramenta alterado. Analise novamente.',notify);
  describeTool();updateButtons();
 }
 function refresh(){
  const selected=find('reach-tool').value||'current';
  try{records=getTools()??[];}catch(error){records=[];message(error.message,'error');}
  find('reach-tool').replaceChildren();const current=document.createElement('option');current.value='current';current.textContent='Ferramenta da operação atual';current.setAttribute('data-i18n-authored','');find('reach-tool').append(current);
  for(const value of records){const option=document.createElement('option');option.value=value.id;option.textContent='T'+value.toolNumber+' · '+value.name;if(isBuiltInToolName(value))option.setAttribute('data-i18n-authored','');find('reach-tool').append(option);}
  find('reach-tool').value=selected==='current'||records.some(value=>value.id===selected)?selected:'current';sync();
 }
 function renderReport(value){
  const counts={reachable:0,unreachable:0,unknown:0};for(const status of value.statuses??[])if(Object.hasOwn(counts,status))counts[status]++;
  const coverage=coverageLabel(value);if(coverage){const text=document.createElement('p');text.className='reach-coverage';text.textContent=coverage;find('reach-components').append(text);}
  const summary=document.createElement('p');summary.className='reach-counts';summary.textContent='Patches: '+counts.reachable+' possíveis · '+counts.unreachable+' impedidos · '+counts.unknown+' não determinados';find('reach-components').append(summary);
  if(value.components){const heading=document.createElement('h3');heading.textContent='Componentes da análise';find('reach-components').append(heading);const list=document.createElement('ul');for(const [key,component] of Object.entries(value.components)){const item=document.createElement('li');item.textContent=({cutter:'Parte cortante',shank:'Haste',holder:'Porta-ferramenta'})[key]??key;const state=({included:'incluído',conditional:'condicional','not-needed':'não necessário',unknown:'não determinado'})[component?.status];item.textContent+=': '+(state??(typeof component==='string'?component:component===true?'informado':component===false?'não informado':'não determinado'))+(component?.message?' — '+component.message:'');list.append(item);}find('reach-components').append(list);}
  for(const warning of value.warnings??[]){const item=document.createElement('li');item.textContent=String(warning);find('reach-warnings').append(item);}
 }
 function analyze(){
  discard('',false);const selected=tool(),resolution=Number(find('reach-resolution').value);
  if(!selected){message('Selecione uma ferramenta.','error');return;}
  if(selected.tool==='form'){message('Análise de alcance indisponível para fresas de perfil personalizado. Confira a montagem na simulação.','error');onMapChange();return;}
  if(!Number.isFinite(resolution)||resolution<=0){message('Informe uma resolução maior que zero.','error');return;}
  const model=getModel();if(!model){message('Importe um STL antes de analisar.','error');return;}
  const ticket=generation,snapshot=structuredClone(selected);sourceModel=model;sourceSignature=signature(selected);sourceChoice=find('reach-tool').value;
  const finish=()=>{active?.terminate();active=null;updateButtons();};
  const fail=text=>{if(ticket!==generation)return;finish();message('Não foi possível analisar: '+text,'error');onMapChange();};
  try{
   const pending=workerFactory();active=pending;find('reach-progress').removeAttribute('value');updateButtons();message('Analisando a ferramenta e a peça orientada…','busy');onMapChange();
   pending.onmessage=({data})=>{
    if(ticket!==generation||active!==pending)return;
    if(sourceModel!==getModel()||sourceChoice!==find('reach-tool').value||sourceSignature!==signature(tool())){sync();return;}
    if(data?.progress){message(data.progress.message??'Analisando…','busy');if(Number.isFinite(data.progress.percent))find('reach-progress').value=Math.max(0,Math.min(100,data.progress.percent));return;}
    if(data?.error){fail(data.error);return;}
    const value=data?.reachAnalysis;
    if(!value||!Array.isArray(value.triangles)||!Array.isArray(value.statuses)||value.triangles.length!==value.statuses.length||!value.triangles.length||value.statuses.some(status=>!['reachable','unreachable','unknown'].includes(status))){fail('O cálculo não retornou um mapa válido.');return;}
    analysis=value;displayModel={triangles:value.triangles,reachStatuses:value.statuses};mapVisible=true;finish();renderReport(value);message('Mapa calculado. As cores mostram os pontos analisados para a ferramenta escolhida.','success');onMapChange();
   };
   pending.onerror=event=>{event.preventDefault?.();fail(event.message||'Falha no worker de análise.');};pending.onmessageerror=()=>fail('Falha ao receber o mapa.');pending.postMessage({task:'analyze-reach',model,tool:snapshot,options:{resolution}});
  }catch(error){fail(error.message);}
 }
 find('reach-tool').onchange=()=>{discard('Ferramenta alterada. Clique em Analisar.');describeTool();};
 find('reach-resolution').oninput=()=>discard('Resolução alterada. Clique em Analisar.');
 find('reach-analyze').onclick=analyze;
 find('reach-cancel').onclick=()=>discard('Análise cancelada.');
 find('reach-map-toggle').onclick=()=>{if(!analysis)return;mapVisible=!mapVisible;updateButtons();onMapChange();};
 refresh();
 const getDisplayModel=({simulation=false}={})=>!simulation&&mapVisible&&sourceModel===getModel()&&sourceChoice===find('reach-tool').value&&sourceSignature===signature(tool())?displayModel:null;
 const captureSession=()=>({analysis,displayModel,sourceModel,sourceSignature,sourceChoice,mapVisible,choice:find('reach-tool').value,resolution:find('reach-resolution').value,message:find('reach-message').textContent,kind:find('reach-message').dataset.kind});
 function restoreSession(saved){
  discard('',false);refresh();find('reach-tool').value=saved?.choice==='current'||records.some(value=>value.id===saved?.choice)?saved.choice:'current';
  if(saved?.resolution!==undefined)find('reach-resolution').value=saved.resolution;
  if(saved?.analysis&&saved.sourceModel===getModel()&&saved.sourceChoice===find('reach-tool').value&&saved.sourceSignature===signature(tool())){
   ({analysis,displayModel,sourceModel,sourceSignature,sourceChoice,mapVisible}=saved);renderReport(analysis);
  }
  message(saved?.message??'Escolha a ferramenta e analise a peça orientada.',saved?.kind??'info');sync(false);
 }
 return {element:root,refresh,sync,analyze,isBusy:()=>!!active,captureSession,restoreSession,cancel:()=>discard('Análise cancelada.'),getDisplayModel,getMapLegend:(options={})=>getDisplayModel(options)?{toolLabel:toolLabel(),coverageLabel:coverageLabel(analysis)}:null};
}
