import {PRESET_LIBRARY_KEY,syncToolPresets,readPresetLibrary,savePreset,serializePresetLibrary,parsePresetLibrary,importPresetLibrary,presetCompatible,presetProposal,presetReferenceCutter,defaultPresetForTool} from './preset-library.js';
import {TOOL_LIBRARY_KEY,readToolLibrary} from './tool-library.js';

const presetLibraryUIMaterials={aluminum:'Alumínio',softwood:'MDF / Pinus / Madeira macia',plywood:'Compensado / Madeira média',hardwood:'Madeira dura · Ipê, Jatobá, Roxinho',graphite:'Grafite'};
const presetLibraryUICutters={flat:'Topo reto',ball:'Esférica','tapered-ball':'Cônica com ponta esférica'};
function presetLibraryUINumber(value){return Number.isFinite(value)?value.toLocaleString('pt-BR',{maximumFractionDigits:4}):'—';}

// Editing this form only writes the tool-linked preset library. Applying is a
// separate action and receives a fresh, compatible operation change set.
export function initPresetLibraryUI({storage,getTools,getCurrent,onApply,onChanged=()=>{},isBusy=()=>false}){
 const root=document.getElementById('preset-library')??document.createElement('section');root.id='preset-library';root.className='preset-library';
 root.innerHTML=`<h2>Presets das ferramentas</h2><p class="hint">Cada fresa cadastrada possui presets para cinco materiais. Salvar altera apenas o preset desta ferramenta; use Aplicar para copiar os parâmetros à operação atual.</p><label>Ferramenta cadastrada<select id="preset-library-tool"></select></label><p id="preset-library-cutter" class="preset-library-cutter"></p><label>Material<select id="preset-library-list"></select></label><form id="preset-library-form" hidden><h3 id="preset-library-form-title">Editar preset</h3><label>Nome do preset<input id="preset-library-name" maxlength="120" required></label><div class="field-grid"><label>Passo lateral · % do diâmetro<input id="preset-library-stepPercent" type="number" min="0.001" step="any" required><small id="preset-library-step-hint" class="preset-library-percent"></small></label><label>Descida máxima · % do diâmetro<input id="preset-library-depthPercent" type="number" min="0.001" step="any" required><small id="preset-library-depth-hint" class="preset-library-percent"></small></label><label>Avanço · mm/min<input id="preset-library-feed" type="number" min="0.001" max="3000" step="any" required></label><label>Mergulho · mm/min<input id="preset-library-plunge" type="number" min="0.001" max="3000" step="any" required></label><label>Rotação · rpm<input id="preset-library-rpm" type="number" min="0.001" max="24000" step="any" required></label></div><p class="hint">Os percentuais usam o diâmetro cadastrado da fresa; na cônica, usam o diâmetro da ponta. Ao aplicar, são convertidos em milímetros nos campos utilizados pela operação. A descida respeita o corte útil e o comprimento livre.</p><p class="hint">Limites da máquina: avanço e mergulho até 3.000 mm/min; rotação até 24.000 rpm. Os valores são pontos de partida; confira a ferramenta, a montagem e o material.</p><label>Condições de uso e observações<textarea id="preset-library-notes" maxlength="5000" rows="5"></textarea></label><div class="preset-library-actions"><button id="preset-library-save" type="submit">Salvar preset</button><button id="preset-library-reload" type="button">Descartar alterações</button></div></form><div class="preset-library-apply"><p id="preset-library-compatibility" class="hint"></p><button id="preset-library-use" type="button" disabled>Aplicar nesta operação</button></div><div id="preset-library-confirm" class="preset-library-confirm" hidden><p id="preset-library-confirm-text"></p><div class="preset-library-actions"><button id="preset-library-confirm-yes" type="button">Descartar e continuar</button><button id="preset-library-confirm-no" type="button">Continuar editando</button></div></div><p id="preset-library-message" class="preset-library-message" role="status" aria-live="polite" hidden></p><div class="preset-library-backup"><h3>Backup e transferência</h3><div class="preset-library-actions"><button id="preset-library-export" type="button">Exportar presets .json</button><label class="preset-library-import">Importar presets .json<input id="preset-library-import" type="file" accept=".json,application/json"></label></div><p class="hint">Os presets ficam neste navegador. Para outro computador, leve também o backup da biblioteca de ferramentas, que contém os cadastros aos quais estes presets pertencem.</p></div>`;
 const find=id=>root.querySelector('#preset-library-'+id),store=()=>storage??window.localStorage,readTools=()=>getTools?getTools():readToolLibrary(store()),fields=['name','stepPercent','depthPercent','feed','rpm','plunge','notes'];
 const review=document.createElement('p');review.id='preset-library-review';review.className='preset-library-message';review.dataset.kind='warning';review.setAttribute('role','status');review.hidden=true;find('form').prepend(review);
 const restore=document.createElement('button');restore.id='preset-library-restore';restore.type='button';restore.textContent='Restaurar avanços e RPM';find('save').parentElement.append(restore);
 const applyPreview=document.createElement('div');applyPreview.id='preset-library-preview';applyPreview.className='preset-library-preview';applyPreview.hidden=true;find('use').parentElement.prepend(applyPreview);
 find('stepPercent').max='80';find('depthPercent').max='1000';
 let records=[],tools=[],original=null,dirty=false,pending=null,importing=false;
 function option(value,label){const element=document.createElement('option');element.value=value;element.textContent=label;element.title=label;return element;}
 function message(text,kind='info'){find('message').textContent=text;find('message').dataset.kind=kind;find('message').hidden=!text;}
 function action(fn){try{return fn();}catch(error){message('Não foi possível concluir: '+error.message,'error');return null;}}
 function toolLabel(tool){return 'T'+tool.toolNumber+' · '+tool.name+' · '+(presetLibraryUICutters[tool.tool]??'Fresa')+' Ø'+presetLibraryUINumber(tool.diameter)+' mm · '+(tool.flutes??2)+' cortes';}
 function linkedTool(){return tools.find(tool=>tool.id===(original?.toolId??find('tool').value));}
 function latestSelected(){
  const record=readPresetLibrary(store()).find(item=>item.id===original?.id);if(!record)throw Error('Este preset não está mais na biblioteca. Selecione o material novamente.');
  if(JSON.stringify(record)!==JSON.stringify(original))throw Error('O preset mudou em outra aba. Selecione o material novamente para carregar a versão atual.');return record;
 }
 function updateHints(){
  const tool=linkedTool();find('cutter').textContent=tool?toolLabel(tool)+' · corte útil '+presetLibraryUINumber(tool.flute)+' mm · comprimento livre '+(tool.reach==null?'não informado':presetLibraryUINumber(tool.reach)+' mm')+(tool.tool==='tapered-ball'?' · ângulo por lado '+presetLibraryUINumber(tool.taperAngle)+'°':''):'Cadastre uma fresa na biblioteca de ferramentas para criar seus presets.';
  const diameter=tool?.diameter;for(const [key,target] of [['stepPercent','step-hint'],['depthPercent','depth-hint']]){const value=Number(find(key).value);find(target).textContent=diameter>0&&value>0?presetLibraryUINumber(diameter*value/100)+' mm para Ø'+presetLibraryUINumber(diameter)+' mm':'';}
  review.hidden=!original?.needsReview;review.textContent=original?.needsReview?(original.reviewReason||'Revise os valores para esta ferramenta.')+' Preencha os avanços e a rotação reais, confira os demais campos e salve para liberar a aplicação.':'';
 }
 function updateButtons(){
  updateHints();let compatible=false,reason='Selecione uma ferramenta e um material para consultar o preset.';applyPreview.replaceChildren();applyPreview.hidden=true;
  if(original&&dirty)reason='Salve as alterações deste preset antes de aplicar.';
  else if(original)try{
   const record=latestSelected(),current=getCurrent(),result=presetCompatible(record,current,{tools});compatible=result.compatible;reason=result.reason||'Compatível com a ferramenta da operação atual. Aplicar altera somente seus parâmetros de usinagem.';
   if(compatible){const proposal=presetProposal(record,current,{tools});if(proposal.blocked){compatible=false;reason=proposal.blocked;}else{
    const heading=document.createElement('p');heading.textContent='Ao aplicar: '+proposal.context;applyPreview.append(heading);
    const labels={feed:['Avanço','mm/min'],plunge:['Mergulho','mm/min'],rpm:['Rotação','rpm'],step:['Passo lateral','mm'],adaptiveLoad:['Passo lateral XY','mm'],depth:['Descida máxima','mm'],adaptiveFineStep:['Subida nas paredes','mm']};
    for(const [key,value] of Object.entries(proposal.changes)){const row=document.createElement('p'),[label,unit]=labels[key]??[key,''];row.textContent=label+': '+presetLibraryUINumber(value)+' '+unit;applyPreview.append(row);}
    for(const note of proposal.notes??[])if(/^(Descida limitada|Esta operação não usa|Subida nas paredes ajustada|Acabamento pressupõe)/.test(note)){const row=document.createElement('p');row.className='hint';row.textContent=note;applyPreview.append(row);}applyPreview.hidden=false;
   }}
  }catch(error){reason=error.message;}
  if(isBusy())reason='Aguarde o cálculo ou a atualização do projeto terminar para aplicar.';
  find('compatibility').textContent=reason;find('use').disabled=!compatible||dirty||!!pending||importing||isBusy();find('save').disabled=!original||!!pending||importing;find('reload').disabled=!original||!dirty||!!pending||importing;restore.disabled=!original||!linkedTool()||!!pending||importing;
 }
 function fill(record=null){
  original=record?structuredClone(record):null;for(const key of fields)find(key).value=String(record?.[key]??'');dirty=false;pending=null;find('confirm').hidden=true;find('form').hidden=!record;find('list').value=record?.id??'';find('form-title').textContent=record?presetLibraryUIMaterials[record.material]:'Editar preset';updateButtons();
 }
 function renderMaterials(){const selected=find('tool').value;find('list').replaceChildren(option('','Selecione o material'));for(const [material,label] of Object.entries(presetLibraryUIMaterials)){const record=records.find(item=>item.toolId===selected&&item.material===material);if(record)find('list').append(option(record.id,label));}find('list').value=original?.toolId===selected?original.id:'';updateButtons();}
 function refresh(){return action(()=>{
  const selected=find('tool').value;tools=readTools();records=syncToolPresets(store(),tools);find('tool').replaceChildren(option('','Selecione a ferramenta'),...tools.map(tool=>option(tool.id,toolLabel(tool))));find('tool').value=tools.some(tool=>tool.id===selected)?selected:'';renderMaterials();return records;
 });}
 function changed(){refresh();onChanged(structuredClone(records));}
 function confirm(text,resume,{accept='Descartar e continuar',cancel='Continuar editando'}={}){pending=resume;find('confirm-text').textContent=text;find('confirm-yes').textContent=accept;find('confirm-no').textContent=cancel;find('confirm').hidden=false;updateButtons();}
 function guard(resume){if(dirty){confirm('Descartar as alterações não salvas deste preset?',resume);return false;}resume();return true;}
 function select(id){return action(()=>{const record=readPresetLibrary(store()).find(item=>item.id===id);if(!record)throw Error('Preset não encontrado.');find('tool').value=record.toolId;fill(record);renderMaterials();message('Edite e salve o preset, ou aplique-o na operação compatível.');return record;});}
 find('confirm-yes').onclick=()=>{const resume=pending;pending=null;find('confirm').hidden=true;if(resume)action(resume);updateButtons();};
 find('confirm-no').onclick=()=>{pending=null;find('confirm').hidden=true;find('tool').value=original?.toolId??'';renderMaterials();updateButtons();};
 find('tool').onchange=()=>{const id=find('tool').value;guard(()=>{fill();find('tool').value=id;renderMaterials();message('Selecione o material para editar o preset desta fresa.');});};
 find('list').onchange=()=>{const id=find('list').value;guard(()=>{if(id)select(id);else fill();});};
 find('form').oninput=()=>{dirty=true;pending=null;find('confirm').hidden=true;updateButtons();};
 find('form').onsubmit=event=>{event.preventDefault();if(!original||pending||importing)return;action(()=>{
  const tool=readTools().find(item=>item.id===original.toolId);if(!tool)throw Error('A fresa deste preset não está mais cadastrada.');
  const input={...latestSelected(),referenceCutter:presetReferenceCutter(tool)};for(const key of fields){const text=find(key).value;input[key]=key==='name'||key==='notes'?text:text.trim()===''?NaN:Number(text);}
  const saved=savePreset(store(),input,original.id);fill(saved);changed();message('Preset salvo para esta fresa e material. Os parâmetros da operação permanecem como estavam.','success');
 });};
 find('reload').onclick=()=>{if(original)guard(()=>select(original.id));};
 restore.onclick=()=>action(()=>{
  const tool=readTools().find(item=>item.id===original?.toolId);if(!tool)throw Error('A fresa deste preset não está mais cadastrada.');const defaults=defaultPresetForTool(tool,original.material);
  for(const key of ['feed','rpm','plunge'])find(key).value=defaults[key]==null?'':String(defaults[key]);dirty=true;updateButtons();message(defaults.needsReview?(defaults.reviewReason||'Não há referência de avanços para esta combinação. Preencha os valores reais antes de salvar.'):'Avanços e RPM de referência carregados no formulário. Os percentuais foram mantidos. Confira e clique em Salvar preset.');
 });
 find('use').onclick=()=>action(()=>{
  if(isBusy()||importing)throw Error('Aguarde o cálculo ou a atualização do projeto terminar.');if(dirty||pending)throw Error('Salve as alterações do preset antes de aplicar.');
  const record=latestSelected(),currentTools=readTools(),proposal=presetProposal(record,getCurrent(),{tools:currentTools});if(proposal.blocked)throw Error(proposal.blocked);onApply({...proposal.changes},structuredClone(record));updateButtons();message('Preset aplicado somente nesta operação. Confira os parâmetros e recalcule o percurso.','success');
 });
 find('export').onclick=()=>action(()=>{const data=serializePresetLibrary(readPresetLibrary(store())),url=URL.createObjectURL(new Blob([data],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='oficina-cam-presets.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Presets exportados. O arquivo contém os cadastros salvos.','success');});
 function completeImport(raw,replaceExisting=false){const report=importPresetLibrary(store(),raw,{replaceExisting});changed();message(report.added+' preset(s) adicionado(s); '+(report.updated??0)+' substituído(s); '+report.skipped+' idêntico(s) ignorado(s). O formulário atual foi preservado.','success');}
 find('import').onchange=async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
   if(importing)throw Error('Aguarde a importação em andamento.');if(file.size>20*1024*1024)throw Error('O backup deve ter até 20 MB.');importing=true;updateButtons();
   const raw=await file.text(),incoming=parsePresetLibrary(raw),existing=readPresetLibrary(store());
   const conflicts=incoming.filter(record=>{const local=existing.find(item=>item.toolId===record.toolId&&item.material===record.material);return local&&JSON.stringify({...record,id:local.id})!==JSON.stringify(local);}).length;
   if(conflicts)confirm('Substituir '+conflicts+' preset(s) correspondentes pelos valores do backup? As operações e o formulário atual serão preservados.',()=>completeImport(raw,true),{accept:'Substituir presets',cancel:'Cancelar importação'});
   else completeImport(raw);
  }catch(error){message('Não foi possível importar: '+error.message,'error');}
  finally{importing=false;event.target.value='';updateButtons();}
 };
 if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('storage',event=>{if(event.key===PRESET_LIBRARY_KEY||event.key===TOOL_LIBRARY_KEY||event.key===null){refresh();message('Biblioteca alterada em outra aba. O formulário atual foi preservado; selecione novamente o material para carregar a versão salva.');}});
 fill();refresh();
 return {element:root,refresh,hasUnsavedChanges:()=>dirty,openForCurrent(){refresh();return root;},edit(id){guard(()=>{refresh();select(id);});},beforeLeave(resume){if(!dirty)return true;confirm('Descartar as alterações não salvas deste preset e sair da biblioteca?',()=>{fill(original);resume();});return false;}};
}
