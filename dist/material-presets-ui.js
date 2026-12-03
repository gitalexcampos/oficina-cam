const materialPresetUIFields={
 feed:['Avanço','mm/min'],rpm:['Rotação','rpm'],plunge:['Mergulho','mm/min'],
 step:['Passo lateral','mm'],adaptiveLoad:['Passo lateral XY','mm'],depth:['Descida máxima por camada','mm'],
 adaptiveFineStep:['Subida nas paredes','mm'],adaptiveHelixDiameter:['Diâmetro da hélice','mm'],adaptiveRampAngle:['Ângulo da rampa','°']
};
const materialPresetUIOperations={face:'Faceamento',rough:'Desbaste',adaptive3d:'Desbaste Adaptativo 3D',contours2d:'Contornos 2D',parallel:'Paralelo 3D'};
const materialPresetUITools={flat:'topo reto',ball:'esférica','tapered-ball':'cônica esférica'};
function materialPresetUINumber(value){return Number.isFinite(value)?value.toLocaleString('pt-BR',{maximumFractionDigits:4}):'—';}

// This panel is a preview until Apply is clicked. It has no access to library
// storage or saved operations; the app receives only a validated change set.
export function initMaterialPresets({getCurrent,getPreset,applyPreset,openLibrary=()=>{},isBusy=()=>false,materials=[
 {id:'aluminum',label:'Alumínio'},
 {id:'softwood',label:'MDF / Pinus / Madeira macia'},
 {id:'plywood',label:'Compensado / Madeira média'},
 {id:'hardwood',label:'Madeira dura · Ipê, Jatobá, Roxinho'},
 {id:'graphite',label:'Grafite'}
]}){
 const root=document.getElementById('material-presets');if(!root)return null;
 root.className='material-presets';
 root.innerHTML='<h3>Presets desta fresa</h3><p class="hint">Escolha o material para consultar o cadastro. Aplicar copia os valores somente para esta operação.</p><label>Material do preset<select id="material-preset-select" aria-describedby="material-preset-context material-preset-message"></select></label><p id="material-preset-flutes-hint" class="hint">Cada fresa tem cinco presets editáveis. Os percentuais usam o diâmetro da fresa; na cônica, o diâmetro da ponta.</p><p id="material-preset-context" class="material-preset-context"></p><div class="material-preset-actions"><button id="material-preset-apply" type="button" disabled aria-describedby="material-preset-message">Aplicar nesta operação</button><button id="material-preset-library" type="button">Biblioteca de presets</button></div><div id="material-preset-preview" hidden><table class="material-preset-table"><thead><tr><th scope="col">Parâmetro</th><th scope="col">Atual</th><th scope="col">Sugestão</th></tr></thead><tbody id="material-preset-values"></tbody></table><details><summary>Condições de uso e ajustes</summary><ul id="material-preset-notes" class="material-preset-notes"></ul></details><details id="material-preset-sources" hidden><summary>Referências do preset</summary><ul id="material-preset-source-list"></ul></details></div><p id="material-preset-message" class="material-preset-message" role="status" aria-live="polite" hidden></p>';
 const find=id=>root.querySelector('#'+id),select=find('material-preset-select'),apply=find('material-preset-apply'),message=find('material-preset-message'),preview=find('material-preset-preview');
 function option(value,label){const node=document.createElement('option');node.value=value;node.textContent=label;return node;}
 select.append(option('','Selecione um material'));for(const material of materials)select.append(option(material.id,material.label));select.value='';
 let displayedSignature=null,applying=false;
 function notice(text,kind='info'){message.textContent=text;message.hidden=!text;message.dataset.kind=kind;}
 function options(parameters){return {flutes:parameters.flutes===undefined?2:parameters.flutes};}
 function edgeCount(parameters){const count=options(parameters).flutes;return materialPresetUINumber(count)+' '+(count===1?'aresta':'arestas');}
 function evaluate(){
  const parameters=getCurrent(),settings=options(parameters);
  const current=materialPresetUIOperations[parameters.operation]??'Operação';
  find('material-preset-context').textContent=current+' · '+(materialPresetUITools[parameters.tool]??'fresa')+' · Ø'+materialPresetUINumber(parameters.diameter)+' mm · '+edgeCount(parameters);
  if(!select.value)return {parameters,proposal:null,signature:null};
  const proposal=getPreset(select.value,parameters,settings);
  if(!proposal||typeof proposal!=='object')throw Error('Não foi possível obter uma sugestão para esta combinação.');
  if(proposal.blocked)throw Error(proposal.blocked);
  const changes=proposal.changes;
  if(!changes||typeof changes!=='object'||Array.isArray(changes)||!Object.keys(changes).length)throw Error('Nenhum parâmetro disponível para aplicar.');
  for(const [key,value] of Object.entries(changes))if(!materialPresetUIFields[key]||!Number.isFinite(value)||value<0)throw Error('O preset retornou um parâmetro inválido.');
  const context={operation:parameters.operation,tool:parameters.tool,diameter:parameters.diameter,taperAngle:parameters.taperAngle,flute:parameters.flute,reach:parameters.reach,...Object.fromEntries(Object.keys(materialPresetUIFields).map(key=>[key,parameters[key]]))};
  const signature=JSON.stringify([select.value,settings,context,changes]);
  return {parameters,proposal,signature};
 }
 function show(data){
  const rows=find('material-preset-values'),notes=find('material-preset-notes'),sources=find('material-preset-source-list');rows.replaceChildren();notes.replaceChildren();sources.replaceChildren();
  preview.hidden=!data.proposal;apply.disabled=!data.proposal||isBusy();displayedSignature=data.signature;
  if(!data.proposal)return;
  if(data.proposal.context)find('material-preset-context').textContent=data.proposal.context+' · '+edgeCount(data.parameters);
  for(const [key,value] of Object.entries(data.proposal.changes)){
   const row=document.createElement('tr'),[label,unit]=materialPresetUIFields[key];
   for(const text of [label,materialPresetUINumber(data.parameters[key])+' '+unit,materialPresetUINumber(value)+' '+unit]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}rows.append(row);
  }
  for(const note of data.proposal.notes??[]){const item=document.createElement('li');item.textContent=String(note);notes.append(item);}notes.hidden=!notes.children.length;
  for(const source of data.proposal.sources??[]){
   if(typeof source?.url!=='string'||!/^https?:\/\//i.test(source.url))continue;
   const item=document.createElement('li'),link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=String(source.title??source.url);item.append(link);sources.append(item);
  }
  find('material-preset-sources').hidden=!sources.children.length;
 }
 function refresh({clearMessage=false}={}){
  try{const data=evaluate(),changed=data.signature!==displayedSignature;show(data);if(clearMessage||changed&&!applying)notice('');return data;}
  catch(error){displayedSignature=null;preview.hidden=true;apply.disabled=true;notice(error.message,'error');return null;}
 }
 select.onchange=()=>refresh({clearMessage:true});find('material-preset-library').onclick=()=>openLibrary(select.value);
 apply.onclick=()=>{
  if(isBusy()){notice('Aguarde o cálculo terminar antes de aplicar um preset.','info');return;}
  const previous=displayedSignature,data=refresh();if(!data?.proposal)return;
  if(data.signature!==previous){notice('A operação ou a fresa mudou. Confira a sugestão atualizada e clique em Aplicar.','info');return;}
  try{applying=true;applyPreset({...data.proposal.changes});refresh();notice('Preset aplicado somente nesta operação. Confira os parâmetros e recalcule o percurso.','success');}
  catch(error){notice('Não foi possível aplicar: '+error.message,'error');}
  finally{applying=false;apply.disabled=isBusy()||displayedSignature===null;}
 };
 refresh();
 return {element:root,refresh,choose(material){select.value=material;refresh({clearMessage:true});},reset(){select.value='';displayedSignature=null;refresh({clearMessage:true});}};
}
