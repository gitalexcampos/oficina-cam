const materialPresetUIFields={
 drillPeck:['Passo máximo de furação','mm'],
 feed:['Avanço','mm/min'],rpm:['Rotação','rpm'],plunge:['Mergulho','mm/min'],
 step:['Passo lateral','mm'],adaptiveLoad:['Passo lateral XY','mm'],depth:['Descida máxima por camada','mm'],
 adaptiveFineStep:['Subida nas paredes','mm'],adaptiveHelixDiameter:['Diâmetro da hélice','mm'],adaptiveRampAngle:['Ângulo da rampa','°']
};
// Selecting a material only evaluates it until Apply is clicked. This compact
// control has no access to library
// storage or saved operations; the app receives only a validated change set.
export function initMaterialPresets({getCurrent,getPreset,applyPreset,openLibrary=()=>{},isBusy=()=>false,getMaterials,materials=[
 {id:'aluminum',label:'Alumínio'},
 {id:'softwood',label:'MDF / Pinus / Madeira macia'},
 {id:'plywood',label:'Compensado / Madeira média'},
 {id:'hardwood',label:'Madeira dura · Ipê, Jatobá, Roxinho'},
 {id:'graphite',label:'Grafite'}
]}){
 const root=document.getElementById('material-presets');if(!root)return null;
 root.className='material-presets material-presets-compact';
 root.innerHTML='<h3>Presets para esta operação</h3><label>Material<select id="material-preset-select" aria-describedby="material-preset-message"></select></label><div class="material-preset-actions"><button id="material-preset-apply" type="button" disabled aria-describedby="material-preset-message">Aplicar nesta operação</button><button id="material-preset-library" type="button">Biblioteca de presets</button></div><p id="material-preset-message" class="material-preset-message" role="status" aria-live="polite" hidden></p>';
 const find=id=>root.querySelector('#'+id),select=find('material-preset-select'),apply=find('material-preset-apply'),message=find('material-preset-message');
 function option(value,label){const node=document.createElement('option');node.value=value;node.textContent=label;if(({aluminum:'Alumínio',softwood:'MDF / Pinus / Madeira macia',plywood:'Compensado / Madeira média',hardwood:'Madeira dura · Ipê, Jatobá, Roxinho',graphite:'Grafite',steel:'Aço baixo carbono'})[value]===label)node.setAttribute('data-i18n-authored','');return node;}
 select.value='';let materialSignature=null;
 function refreshMaterials(){
  const available=getMaterials?getMaterials(getCurrent()):materials;
  if(!Array.isArray(available)||available.some(item=>!item||typeof item.id!=='string'||typeof item.label!=='string'))throw Error('Não foi possível carregar os materiais desta fresa.');
  const signature=JSON.stringify(available);if(signature===materialSignature)return;
  const selected=select.value;select.replaceChildren(option('','Selecione um material'),...available.map(item=>option(item.id,item.label)));
  select.value=available.some(item=>item.id===selected)?selected:'';materialSignature=signature;
 }
 let displayedSignature=null,applying=false;
 function notice(text,kind='info'){message.textContent=text;message.hidden=!text;message.dataset.kind=kind;}
 function options(parameters){return {flutes:parameters.flutes===undefined?2:parameters.flutes};}
 function evaluate(){
  const parameters=getCurrent(),settings=options(parameters);
  if(!select.value)return {parameters,proposal:null,signature:null};
  const proposal=getPreset(select.value,parameters,settings);
  if(!proposal||typeof proposal!=='object')throw Error('Não foi possível obter uma sugestão para esta combinação.');
  if(proposal.blocked)throw Error(proposal.blocked);
  const changes=proposal.changes;
  if(!changes||typeof changes!=='object'||Array.isArray(changes)||!Object.keys(changes).length)throw Error('Nenhum parâmetro disponível para aplicar.');
  for(const [key,value] of Object.entries(changes))if(!materialPresetUIFields[key]||!Number.isFinite(value)||value<0)throw Error('O preset retornou um parâmetro inválido.');
  const context={operation:parameters.operation,libraryToolId:parameters.libraryToolId,tool:parameters.tool,diameter:parameters.diameter,taperAngle:parameters.taperAngle,drillAngle:parameters.drillAngle,drillCycle:parameters.drillCycle,flute:parameters.flute,reach:parameters.reach,...Object.fromEntries(Object.keys(materialPresetUIFields).map(key=>[key,parameters[key]]))};
  const signature=JSON.stringify([select.value,settings,context,changes]);
  return {parameters,proposal,signature};
 }
 function show(data){
  apply.disabled=!data.proposal||isBusy();displayedSignature=data.signature;
 }
 function refresh({clearMessage=false}={}){
  try{refreshMaterials();const data=evaluate(),changed=data.signature!==displayedSignature;show(data);if(clearMessage||changed&&!applying)notice('');return data;}
  catch(error){displayedSignature=null;apply.disabled=true;notice(error.message,'error');return null;}
 }
 select.onchange=()=>refresh({clearMessage:true});find('material-preset-library').onclick=()=>openLibrary(select.value);
 apply.onclick=()=>{
  if(isBusy()){notice('Aguarde o cálculo terminar antes de aplicar um preset.','info');return;}
  const previous=displayedSignature,data=refresh();if(!data?.proposal)return;
  if(data.signature!==previous){notice('A operação ou a fresa mudou. Confira o preset na biblioteca e aplique novamente.','info');return;}
  try{applying=true;applyPreset({...data.proposal.changes});refresh();notice('');}
  catch(error){notice('Não foi possível aplicar: '+error.message,'error');}
  finally{applying=false;apply.disabled=isBusy()||displayedSignature===null;}
 };
 refresh();
 return {element:root,refresh,choose(material){try{refreshMaterials();select.value=material;refresh({clearMessage:true});}catch(error){apply.disabled=true;notice(error.message,'error');}},reset(){select.value='';displayedSignature=null;refresh({clearMessage:true});}};
}
