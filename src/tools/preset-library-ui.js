import {getLanguage,translateText} from '../i18n/i18n.js';
import {getDesktop,appStorage,saveDownload} from '../desktop/desktop.js';
import {isFactoryPresetName,rateOnlyPresetTool,PRESET_LIBRARY_KEY,PRESET_OPERATION_NAMES,syncToolPresets,readPresetLibrary,savePreset,serializePresetLibrary,parsePresetLibrary,importPresetLibrary,presetProposal,presetReferenceCutter,presetOperationSettings,defaultPresetForTool,presetOperationsForTool} from './preset-library.js';
import {TOOL_LIBRARY_KEY,readToolLibrary,isBuiltInToolName,libraryDisplayField} from './tool-library.js';
import {tapFeed} from './tap-tool.js';
import {syncCuttingParameters} from './feed-per-tooth.js';

const presetLibraryUIMaterials={aluminum:'Alumínio',softwood:'MDF / Pinus / Madeira macia',plywood:'Compensado / Madeira média',hardwood:'Madeira dura · Ipê, Jatobá, Roxinho',graphite:'Grafite',steel:'Aço baixo carbono'};
const presetLibraryHardwoodNames={pt:'Madeira dura',en:'Hardwood',tr:'Sert ahşap',pl:'Drewno twarde',de:'Hartholz',it:'Legno duro',fr:'Bois dur',es:'Madera dura',ru:'Твёрдая древесина'};
function presetLibraryFactoryText(name){
 const prefix='Madeira dura · ';
 return name.startsWith(prefix)?presetLibraryHardwoodNames[getLanguage()]+' · '+translateText(name.slice(prefix.length)):translateText(name);
}
const presetLibraryUIFields=['stepPercent','depthPercent','feed','plunge','rpm'];
const presetLibraryUIRates=['feed','plunge','rpm'];

// One draft owns all operation profiles. Changing the operation selector only
// changes visible fields; library writes and operation changes stay explicit.
export function initPresetLibraryUI({storage,getTools,getCurrent,onApply,onChanged=()=>{},isBusy=()=>false}){
 const root=document.getElementById('preset-library')??document.createElement('section');root.id='preset-library';root.className='preset-library preset-library-compact';
 root.innerHTML=`<h2>Presets das ferramentas</h2><label>Ferramenta cadastrada<select id="preset-library-tool"></select></label><div class="preset-library-material-row"><label>Material<select id="preset-library-list"></select></label><button id="preset-library-new" type="button">Novo material</button></div><form id="preset-library-form" hidden><label>Nome do material<input id="preset-library-name" maxlength="120" required></label><label>Operação<select id="preset-library-operation"></select></label><div class="field-grid"><label>Passo lateral · % do diâmetro<input id="preset-library-stepPercent" type="number" min="0.001" max="80" step="any" required></label><label>Descida máxima · % do diâmetro<input id="preset-library-depthPercent" type="number" min="0.001" max="1000" step="any" required></label><label hidden>Passo máximo de furação · mm<input id="preset-library-drillPeck" type="number" min="0.001" max="2000" step="any"></label><label>Avanço · mm/min<input id="preset-library-feed" type="number" min="0.001" max="3000" step="any" required></label><label>Avanço por dente · mm/dente<input id="preset-library-feedPerTooth" type="number" min="0" step="any"></label><label>Mergulho · mm/min<input id="preset-library-plunge" type="number" min="0.001" max="3000" step="any" required></label><label>Rotação · rpm<input id="preset-library-rpm" type="number" min="0.001" max="24000" step="any" required></label><label>Velocidade de corte Vc · m/min<input id="preset-library-cuttingSpeed" type="number" min="0" step="any"></label></div><p id="preset-library-review" class="preset-library-message" data-kind="warning" role="status" hidden></p><div class="preset-library-actions"><button id="preset-library-save" type="submit">Salvar preset</button><button id="preset-library-reload" type="button">Descartar alterações</button><button id="preset-library-restore" type="button">Restaurar avanços e RPM</button></div></form><div class="preset-library-apply"><p id="preset-library-compatibility" class="preset-library-message" hidden></p><button id="preset-library-use" type="button" disabled>Aplicar nesta operação</button></div><div id="preset-library-confirm" class="preset-library-confirm" hidden><p id="preset-library-confirm-text"></p><div class="preset-library-actions"><button id="preset-library-confirm-yes" type="button">Descartar e continuar</button><button id="preset-library-confirm-no" type="button">Continuar editando</button></div></div><p id="preset-library-message" class="preset-library-message" role="status" aria-live="polite" hidden></p><div class="preset-library-backup"><div class="preset-library-actions"><button id="preset-library-export" type="button">Exportar presets .json</button><label class="preset-library-import">Importar presets .json<input id="preset-library-import" type="file" accept=".json,application/json"></label></div></div>`;
 const find=id=>root.querySelector('#preset-library-'+id),store=()=>storage??appStorage(),readTools=()=>getTools?getTools():readToolLibrary(store());
 const nameField=libraryDisplayField(find('name'));
 let records=[],tools=[],original=null,draft=null,dirty=false,pending=null,importing=false,selectedOperation='face',seedOperation=null,seedPending=false,seedTargets=new Set();
 function option(value,label,authored=false){const element=document.createElement('option');element.value=value;element.textContent=label;element.title=label;if(authored)element.setAttribute('data-i18n-authored','');return element;}
 const ratesOnly=()=>rateOnlyPresetTool(draft?.referenceCutter.tool);
 const isDrill=()=>draft?.referenceCutter.tool==='drill';
 const isTap=()=>draft?.referenceCutter.tool==='tap';
 const rateFields=()=>isTap()?['rpm']:isDrill()?['feed','rpm']:presetLibraryUIRates;
 const canPeck=()=>isDrill()&&(draft.referenceCutter.drillKind??'twist')==='twist';
 const profileFields=()=>isTap()?['rpm']:ratesOnly()?presetLibraryUIRates:isDrill()?canPeck()?['feed','rpm','drillPeck']:['feed','rpm']:presetLibraryUIFields;
 function message(text,kind='info'){find('message').textContent=text;find('message').dataset.kind=kind;find('message').hidden=!text;}
 function action(fn){const failed=error=>{if(error.name!=='AbortError')message('Não foi possível concluir: '+error.message,'error');return null;};try{const value=fn();return value?.catch?value.catch(failed):value;}catch(error){return failed(error);}}
 function toolLabel(tool){return 'T'+tool.toolNumber+' · '+tool.name;}
 function linkedTool(){return tools.find(tool=>tool.id===(draft?.toolId??find('tool').value));}
 function currentOperation(){try{const parameters=getCurrent(),value=parameters?.operation;if(value==='screwSeat')return parameters.tool==='vbit'?'chamfer':'contours2d';if(value==='bore')return 'contours2d';return Object.hasOwn(PRESET_OPERATION_NAMES,value)?value:'face';}catch{return 'face';}}
 function latestSelected(){
  const record=readPresetLibrary(store()).find(item=>item.id===original?.id);if(!record)throw Error('Este preset não está mais na biblioteca. Selecione o material novamente.');
  if(JSON.stringify(record)!==JSON.stringify(original))throw Error('O preset mudou em outra aba. Selecione o material novamente.');return record;
 }
 function syncCutting(changed=null){
  const tool=linkedTool()??draft?.referenceCutter,fields={feed:find('feed'),rpm:find('rpm'),tooth:find('feedPerTooth'),vc:find('cuttingSpeed'),diameter:{value:tool?.diameter??''},flutes:{value:tool?.flutes??2}};
  if(isTap()){
   try{fields.feed.value=String(tapFeed({rpm:Number(fields.rpm.value),threadPitch:tool.threadPitch}));}
   catch{fields.feed.value='';}
   syncCuttingParameters(fields);return;
  }
  // A manual preset may have its feed entered before its first RPM. Until
  // there is a valid tooth value, initialize from that feed instead of erasing
  // it. Once the tooth value exists, RPM/Vc edits preserve it as usual.
  const initialFeed=fields.feed.value,initialVc=fields.vc.value,initialize=['rpm','vc'].includes(changed)&&!(Number(fields.tooth.value)>0)&&Number(initialFeed)>0;
  syncCuttingParameters(fields,initialize&&changed==='rpm'?null:changed);
  if(initialize&&changed==='vc'&&Number(fields.rpm.value)>0){fields.feed.value=initialFeed;syncCuttingParameters(fields,'feed');fields.vc.value=initialVc;}
 }
 function showProfile(){
  const drill=isDrill(),operations=presetOperationsForTool(draft?.referenceCutter.tool);
  if(!operations.includes(selectedOperation))selectedOperation=operations[0];
  const select=find('operation');select.replaceChildren(...operations.map(id=>{const item=option(id,PRESET_OPERATION_NAMES[id]);item.hidden=id==='rough';return item;}));select.value=selectedOperation;
  const tap=isTap();
  find('feed').readOnly=find('cuttingSpeed').readOnly=tap;
  find('feedPerTooth').parentElement.hidden=find('feedPerTooth').disabled=tap;
  find('rpm').min=tap?'1':'0.001';find('rpm').step=tap?'1':'any';
  for(const key of ['stepPercent','depthPercent','plunge','drillPeck']){
   const field=find(key);field.parentElement.hidden=key==='drillPeck'?!canPeck():tap||drill||ratesOnly()&&key!=='plunge';field.required=key!=='drillPeck'&&!field.parentElement.hidden;
  }
  for(const key of profileFields())find(key).value=String(draft?.operations[selectedOperation]?.[key]??'');
  syncCutting();
 }
 function captureProfile(){
  if(!draft)return;draft.name=nameField.read();
  const profile={};for(const key of profileFields()){const text=find(key).value.trim();profile[key]=text===''?(rateFields().includes(key)||key==='drillPeck'?null:NaN):Number(text);}
  draft.operations[selectedOperation]=profile;
  if(selectedOperation===seedOperation)for(const operation of seedTargets)draft.operations[operation]={...profile};
 }
 function updateButtons(){
  let compatible=false,reason='';
  if(draft&&dirty)reason='Salve antes de aplicar.';
  else if(original)try{const proposal=presetProposal(latestSelected(),getCurrent(),{tools});compatible=!proposal.blocked;reason=proposal.blocked??'';}catch(error){reason=error.message;}
  if(isBusy()&&draft)reason='Aguarde o cálculo terminar.';
  find('compatibility').textContent=reason;find('compatibility').hidden=!reason;
  find('review').hidden=!draft?.needsReview;find('review').textContent=draft?.needsReview?'Revise os parâmetros e salve.':'';
  find('use').disabled=!compatible||dirty||!!pending||importing||isBusy();
  find('save').disabled=!draft||!!pending||importing;
  find('reload').disabled=!draft||!dirty||!!pending||importing;
  find('new').disabled=!tools.some(tool=>tool.id===find('tool').value)||!!pending||importing;
  find('restore').hidden=!!draft&&!Object.hasOwn(presetLibraryUIMaterials,draft.material);
  find('restore').disabled=!draft||!linkedTool()||!!pending||importing;
 }
 function fill(record=null,{fresh=false,operation=currentOperation()}={}){
  original=record&&!fresh?structuredClone(record):null;draft=record?structuredClone(record):null;
  const tool=linkedTool();
  if(draft&&tool&&(presetOperationsForTool(tool.tool)[0]!==presetOperationsForTool(draft.referenceCutter.tool)[0]||
   (tool.tool==='tap'&&JSON.stringify(presetReferenceCutter(tool))!==JSON.stringify(draft.referenceCutter))||
   (tool.drillKind??'twist')!==(draft.referenceCutter.drillKind??'twist'))){
   const base=defaultPresetForTool(tool,'softwood');
   draft={...base,...Object.fromEntries(['id','toolId','material','name','notes'].map(key=>[key,draft[key]]))};
  }
  selectedOperation=Object.hasOwn(PRESET_OPERATION_NAMES,operation)?operation:'face';seedOperation=null;seedPending=false;seedTargets=new Set();
  if(draft&&(fresh||Object.values(draft.operations).every(profile=>rateFields().every(key=>profile[key]===null)))){
   seedPending=true;seedTargets=new Set(Object.keys(draft.operations));
  }
  nameField.fill(draft?.name??'',isFactoryPresetName(draft,tool)&&isBuiltInToolName(tool)?presetLibraryFactoryText:null);
  showProfile();dirty=fresh;pending=null;find('confirm').hidden=true;find('form').hidden=!draft;find('list').value=original?.id??'';updateButtons();
 }
 function renderMaterials(){
  const selected=find('tool').value;find('list').replaceChildren(option('','Selecione o material'));
  const matching=records.filter(record=>record.toolId===selected);
  for(const material of Object.keys(presetLibraryUIMaterials)){const record=matching.find(item=>item.material===material);if(record)find('list').append(option(record.id,presetLibraryUIMaterials[material],true));}
  for(const record of matching)if(!Object.hasOwn(presetLibraryUIMaterials,record.material))find('list').append(option(record.id,record.name));
  find('list').value=original?.toolId===selected?original.id:'';updateButtons();
 }
 function refresh({sync=true,reset=false}={}){return action(()=>{
  const selected=find('tool').value;tools=readTools().filter(tool=>tool.tool!=='drill'||tool.drillKind!=='boring');records=sync?syncToolPresets(store(),tools):readPresetLibrary(store());if(reset&&!dirty)fill(records.find(record=>record.id===original?.id)??null,{operation:selectedOperation});find('tool').replaceChildren(option('','Selecione a ferramenta'),...tools.map(tool=>option(tool.id,toolLabel(tool),isBuiltInToolName(tool))));find('tool').value=tools.some(tool=>tool.id===selected)?selected:'';renderMaterials();return records;
 });}
 function changed(){refresh();onChanged(structuredClone(records));}
 function confirm(text,resume,{accept='Descartar e continuar',cancel='Continuar editando'}={}){pending=resume;find('confirm-text').textContent=text;find('confirm-yes').textContent=accept;find('confirm-no').textContent=cancel;find('confirm').hidden=false;updateButtons();}
 function guard(resume){if(dirty){confirm('Descartar as alterações não salvas?',resume);return false;}resume();return true;}
 function select(id,{operation=currentOperation()}={}){return action(()=>{const record=readPresetLibrary(store()).find(item=>item.id===id);if(!record)throw Error('Preset não encontrado.');find('tool').value=record.toolId;fill(record,{operation});renderMaterials();message('');return record;});}
 find('confirm-yes').onclick=()=>{const resume=pending;pending=null;find('confirm').hidden=true;if(resume)action(resume);updateButtons();};
 find('confirm-no').onclick=()=>{pending=null;find('confirm').hidden=true;find('tool').value=draft?.toolId??'';renderMaterials();updateButtons();};
 find('tool').onchange=()=>{const id=find('tool').value;guard(()=>{fill();find('tool').value=id;renderMaterials();message('');});};
 find('list').onchange=()=>{const id=find('list').value;guard(()=>{if(id)select(id);else fill();});};
 find('operation').onchange=()=>{
  if(!draft)return;const next=find('operation').value;if(!Object.hasOwn(draft.operations,next)){find('operation').value=selectedOperation;return;}
  captureProfile();selectedOperation=next;showProfile();message('');updateButtons();
 };
 find('form').oninput=event=>{
  if(!draft||event?.target===find('operation'))return;
  const changed=event?.target?.id?.replace(/^preset-library-/,'');
  if(['feed','rpm','feedPerTooth','cuttingSpeed'].includes(changed))syncCutting({feedPerTooth:'tooth',cuttingSpeed:'vc'}[changed]??changed);
  if(event?.target===find('name'))nameField.edit();
  else{
   if(seedPending){seedOperation=selectedOperation;seedPending=false;}
   if(selectedOperation!==seedOperation||seedTargets.has(selectedOperation))seedTargets.delete(selectedOperation);
  }
  captureProfile();dirty=true;const canceledPending=!!pending;pending=null;find('confirm').hidden=true;
  if(canceledPending){find('tool').value=draft.toolId;renderMaterials();}
  message('');updateButtons();
 };
 find('new').onclick=()=>guard(()=>action(()=>{
  const tool=readTools().find(item=>item.id===find('tool').value);if(!tool)throw Error('Selecione uma ferramenta.');
  const operations=presetOperationsForTool(tool.tool),current=currentOperation(),operation=operations.includes(current)?current:operations[0];
  const source=original?latestSelected():null,drill=tool.tool==='drill';
  const reference=tool.tool==='tap'?{rpm:null}:source?.operations[operation]?presetOperationSettings(source,operation):drill?{feed:tool.feed,rpm:tool.rpm,drillPeck:null}:rateOnlyPresetTool(tool.tool)?{feed:tool.feed,rpm:tool.rpm,plunge:tool.plunge}:tool.toolNumber===3?presetOperationSettings(defaultPresetForTool(tool,'softwood'),operation):{stepPercent:25,depthPercent:150,feed:tool.feed,plunge:tool.plunge,rpm:tool.rpm};
  const seed={...reference};for(const key of tool.tool==='tap'?[]:drill?['feed','rpm']:presetLibraryUIRates)if(!Number.isFinite(seed[key])||seed[key]<=0)seed[key]=tool[key];
  const material='custom-'+crypto.randomUUID(),record={toolId:tool.id,name:'',material,...seed,referenceCutter:presetReferenceCutter(tool),notes:'',needsReview:false,reviewReason:'',operations:Object.fromEntries(operations.map(id=>[id,{...seed}]))};
  fill(record,{fresh:true,operation});renderMaterials();message('');find('name').focus?.();
 }));
 find('form').onsubmit=event=>{event.preventDefault();if(!draft||pending||importing)return;action(()=>{
  captureProfile();const tool=readTools().find(item=>item.id===draft.toolId);if(!tool)throw Error('A fresa deste preset não está mais cadastrada.');
  if(original)latestSelected();
  const input={...structuredClone(draft),referenceCutter:presetReferenceCutter(tool)};
  // The baseline stays unchanged for complete records. Initially empty records
  // use the first profile as their baseline when first saved.
  if(!original||isDrill()||ratesOnly()||rateFields().some(key=>input[key]===null))Object.assign(input,draft.operations[seedOperation??selectedOperation]);
  const saved=savePreset(store(),input,original?.id);fill(saved,{operation:selectedOperation});changed();message('Preset salvo.','success');
 });};
 find('reload').onclick=()=>{if(draft)guard(()=>{if(original)select(original.id,{operation:selectedOperation});else{fill();renderMaterials();message('');}});};
 find('restore').onclick=()=>action(()=>{
  if(!draft||!Object.hasOwn(presetLibraryUIMaterials,draft.material))throw Error('Material sem referência padrão.');
  const tool=readTools().find(item=>item.id===draft.toolId);if(!tool)throw Error('A fresa deste preset não está mais cadastrada.');const defaults=defaultPresetForTool(tool,draft.material),profile=presetOperationSettings(defaults,selectedOperation);
  seedTargets.delete(selectedOperation);if(selectedOperation===seedOperation)seedOperation=null;
  for(const key of rateFields())find(key).value=profile[key]==null?'':String(profile[key]);if((isDrill()||isTap())&&defaults.needsReview){draft.needsReview=true;draft.reviewReason=defaults.reviewReason;}syncCutting();captureProfile();dirty=true;updateButtons();message(defaults.needsReview?'Preencha as velocidades desta operação.':'');
 });
 find('use').onclick=()=>action(()=>{
  if(isBusy()||importing)throw Error('Aguarde o cálculo terminar.');if(dirty||pending)throw Error('Salve antes de aplicar.');
  const record=latestSelected(),proposal=presetProposal(record,getCurrent(),{tools:readTools()});if(proposal.blocked)throw Error(proposal.blocked);
  onApply({...proposal.changes},structuredClone(record));updateButtons();message('Preset aplicado somente nesta operação.','success');
 });
 find('export').onclick=()=>action(async()=>{const data=serializePresetLibrary(readPresetLibrary(store()));if(getDesktop()){if(await saveDownload(data,'oficina-cam-presets.json',{kind:'presets'}))message('Presets salvos.','success');return;}const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='oficina-cam-presets.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Presets exportados.','success');});
 function completeImport(raw,replaceExisting=false){const report=importPresetLibrary(store(),raw,{replaceExisting});changed();message(report.added+' adicionado(s); '+(report.updated??0)+' substituído(s); '+report.skipped+' idêntico(s) ignorado(s).','success');}
 async function importPresetFile(file){
  if(!file)return;
  try{
   if(importing)throw Error('Aguarde a importação em andamento.');if(file.size>20*1024*1024)throw Error('O backup deve ter até 20 MB.');importing=true;updateButtons();
   const raw=await file.text(),incoming=parsePresetLibrary(raw),existing=readPresetLibrary(store());
   const conflicts=incoming.filter(record=>{const local=existing.find(item=>item.toolId===record.toolId&&item.material===record.material);return local&&JSON.stringify({...record,id:local.id})!==JSON.stringify(local);}).length;
   if(conflicts)confirm('Substituir '+conflicts+' preset(s) pelos valores do backup?',()=>completeImport(raw,true),{accept:'Substituir presets',cancel:'Cancelar importação'});else completeImport(raw);
  }catch(error){message('Não foi possível importar: '+error.message,'error');}
  finally{importing=false;updateButtons();}
 }
 find('import').onchange=async event=>{await importPresetFile(event.target.files?.[0]);event.target.value='';};
 if(getDesktop())find('import').onclick=event=>{event.preventDefault();void action(async()=>{const handle=await getDesktop().pick('presets');await importPresetFile(await handle.getFile());});};
 if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('storage',event=>{if(event.key===PRESET_LIBRARY_KEY||event.key===TOOL_LIBRARY_KEY||event.key===null){const updated=refresh({sync:false});if(updated)onChanged(structuredClone(updated));message('Biblioteca alterada em outra aba. Selecione novamente o material.');}});
 fill();refresh();
 return {element:root,refresh,hasUnsavedChanges:()=>dirty,openForCurrent(toolId){refresh();if(toolId&&!dirty&&tools.some(tool=>tool.id===toolId)&&find('tool').value!==toolId){fill();find('tool').value=toolId;renderMaterials();}return root;},edit(id){guard(()=>{refresh();select(id);});},beforeLeave(resume){if(!dirty)return true;confirm('Descartar as alterações não salvas e sair?',()=>{fill(original);renderMaterials();resume();});return false;}};
}
