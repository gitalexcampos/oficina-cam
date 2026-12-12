import {getLanguage,subscribeLanguage} from './i18n.js';

const messages={
 pt:{title:'Conectar ao SolidCraft',document:'Documento',body:'Corpo a usinar',choose:'Selecione um corpo',refresh:'Buscar documentos',connect:'Importar e vincular',update:'Atualizar agora',disconnect:'Desvincular',automatic:'Atualizar automaticamente',close:'Fechar',idle:'Abra a peça no SolidCraft e busque os documentos.',checking:'Consultando o SolidCraft…',ready:'Escolha o corpo do documento ativo para vincular ao projeto.',syncing:'Recebendo a geometria do SolidCraft…',linked:'Modelo sincronizado. Alterações na geometria deixam os percursos pendentes de recálculo.',pending:'Atualização aguardando: conclua a edição, o cálculo ou a simulação no CAM.',offline:'SolidCraft indisponível. A última geometria incorporada continua disponível.',missing:'O corpo vinculado não está disponível. Ative o documento original ou selecione o corpo novamente.',inactive:'Ative o documento vinculado no SolidCraft para receber suas alterações.',reconnect:'Este projeto tem um vínculo salvo. Selecione o corpo para reconectar nesta sessão.',error:'Não foi possível atualizar o modelo.',notAutomatic:'Vinculado. A atualização automática está desativada.',unchanged:'A geometria não mudou; os percursos foram mantidos.',retained:'Vínculo removido. A geometria incorporada e as operações foram mantidas.',help:'No SolidCraft, habilite Preferences → Assistant → Agents through MCP → Let AI agents connect. Somente o documento ativo pode ser importado; ative a aba desejada e clique em Buscar documentos.',kept:'O modelo fica incorporado ao projeto e pode ser usado mesmo com o SolidCraft fechado.',activate:'Ative esta aba no SolidCraft',saved:'Vínculo salvo',none:'Nenhum corpo disponível',invalid:'Resposta inválida do SolidCraft.',review:'Seleções para revisar: {count}.',version:'SolidCraft · conexão local'},
 en:{title:'Connect to SolidCraft',document:'Document',body:'Body to machine',choose:'Select a body',refresh:'Find documents',connect:'Import and link',update:'Update now',disconnect:'Unlink',automatic:'Update automatically',close:'Close',idle:'Open the part in SolidCraft, then find documents.',checking:'Checking SolidCraft…',ready:'Select a body in the active document to link to this project.',syncing:'Receiving geometry from SolidCraft…',linked:'Model synchronized. Geometry changes mark toolpaths for recalculation.',pending:'Update waiting: finish editing, calculation or simulation in CAM.',offline:'SolidCraft is unavailable. The last embedded geometry remains available.',missing:'The linked body is unavailable. Activate the original document or select the body again.',inactive:'Activate the linked document in SolidCraft to receive its changes.',reconnect:'This project has a saved link. Select its body to reconnect in this session.',error:'Could not update the model.',notAutomatic:'Linked. Automatic updates are disabled.',unchanged:'Geometry is unchanged; toolpaths were preserved.',retained:'Link removed. Embedded geometry and operations were preserved.',help:'In SolidCraft, enable Preferences → Assistant → Agents through MCP → Let AI agents connect. Only the active document can be imported; activate its tab and click Find documents.',kept:'The model is embedded in the project and remains usable with SolidCraft closed.',activate:'Activate this tab in SolidCraft',saved:'Saved link',none:'No bodies available',invalid:'Invalid SolidCraft response.',review:'Selections to review: {count}.',version:'SolidCraft · local connection'},
 es:{title:'Conectar con SolidCraft',document:'Documento',body:'Cuerpo a mecanizar',choose:'Seleccione un cuerpo',refresh:'Buscar documentos',connect:'Importar y vincular',update:'Actualizar ahora',disconnect:'Desvincular',automatic:'Actualizar automáticamente',close:'Cerrar',idle:'Abra la pieza en SolidCraft y busque los documentos.',checking:'Consultando SolidCraft…',ready:'Seleccione el cuerpo del documento activo para vincularlo al proyecto.',syncing:'Recibiendo la geometría de SolidCraft…',linked:'Modelo sincronizado. Los cambios geométricos dejan las trayectorias pendientes de recálculo.',pending:'Actualización en espera: termine la edición, el cálculo o la simulación en CAM.',offline:'SolidCraft no está disponible. La última geometría incorporada sigue disponible.',missing:'El cuerpo vinculado no está disponible. Active el documento original o seleccione el cuerpo de nuevo.',inactive:'Active el documento vinculado en SolidCraft para recibir sus cambios.',reconnect:'Este proyecto tiene un vínculo guardado. Seleccione el cuerpo para reconectarlo en esta sesión.',error:'No se pudo actualizar el modelo.',notAutomatic:'Vinculado. La actualización automática está desactivada.',unchanged:'La geometría no cambió; se conservaron las trayectorias.',retained:'Vínculo eliminado. Se conservaron la geometría incorporada y las operaciones.',help:'En SolidCraft, active Preferences → Assistant → Agents through MCP → Let AI agents connect. Solo se puede importar el documento activo; active su pestaña y pulse Buscar documentos.',kept:'El modelo se incorpora al proyecto y puede utilizarse con SolidCraft cerrado.',activate:'Active esta pestaña en SolidCraft',saved:'Vínculo guardado',none:'No hay cuerpos disponibles',invalid:'Respuesta no válida de SolidCraft.',review:'Selecciones por revisar: {count}.',version:'SolidCraft · conexión local'}
};
const t=(key,values={})=>(messages[getLanguage()]??messages.pt)[key].replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??''));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=4096;
const revision=value=>Number.isSafeInteger(value)&&value>=0;
const stableKey=value=>typeof value==='string'&&/^file-sha256:[a-f0-9]{64}$/.test(value);
messages.pt.reconnecting='Reconectando ao arquivo original do SolidCraft quando ele estiver disponível.';
messages.en.reconnecting='Reconnecting to the original SolidCraft file when it becomes available.';
messages.es.reconnecting='Reconectando al archivo original de SolidCraft cuando esté disponible.';
messages.pt.step='STEP original e malha incorporados ao projeto.';
messages.en.step='Original STEP and mesh embedded in the project.';
messages.es.step='STEP original y malla incorporados al proyecto.';
messages.pt.stl='Somente malha STL disponível.';
messages.en.stl='Only the STL mesh is available.';
messages.es.stl='Solo está disponible la malla STL.';
const savedMode=link=>!link?'idle':stableKey(link.documentKey)?link.automatic===true?'reconnecting':'notAutomatic':'reconnect';
function documentsOf(reply){
 if(!reply||!Array.isArray(reply.documents)||reply.documents.length>1000)throw Error(t('invalid'));
 const documents=reply.documents.map(document=>{
  if(!id(document.id)||typeof document.name!=='string'||!Array.isArray(document.bodies))throw Error(t('invalid'));
  if(document.documentKey!==undefined&&!stableKey(document.documentKey))throw Error(t('invalid'));
  const bodies=document.bodies.map(body=>{if(!id(body.id)||typeof body.name!=='string')throw Error(t('invalid'));return {id:body.id,name:body.name};});
  if(new Set(bodies.map(body=>body.id)).size!==bodies.length)throw Error(t('invalid'));
  const active=document.id===reply.activeDocumentId||document.active===true;
  return {id:document.id,name:document.name,...(document.documentKey?{documentKey:document.documentKey}:{}),active,revision:document.revision,bodies,inProgress:document.inProgress===true||active&&reply.busy===true};
 });
 if(new Set(documents.map(document=>document.id)).size!==documents.length)throw Error(t('invalid'));
 return documents;
}

// Runtime IDs may change after closing a document. Reconnect only through the
// unique native fingerprint of its saved file and the same body identity. Names
// never authorize a connection, and keyless legacy links require explicit input.
export function createSolidCraftController({status,exportModel,getContext,applyModel,setLink,onChange=()=>{},schedule=setTimeout,cancelSchedule=clearTimeout,interval=2000}){
 let state={mode:'idle',documents:[],link:null,savedLink:null,error:null,reviewCount:0},live=null,contextKey=null,busy=false,destroyed=false,generation=0,timer=null,started=false;
 const snapshot=()=>({...state,documents:state.documents.map(document=>({...document,bodies:document.bodies.map(body=>({...body}))})),link:state.link?{...state.link}:null,savedLink:state.savedLink?{...state.savedLink}:null});
 const publish=patch=>{if(destroyed)return;state={...state,...patch};onChange(snapshot());};
 const current=(key,epoch)=>!destroyed&&generation===epoch&&getContext().key===key;
 function settleContext(key,epoch){
  if(destroyed||generation!==epoch)return;
  const value=getContext();if(value.key===key||live&&contextKey===value.key)return;
  live=null;contextKey=null;generation++;publish({mode:savedMode(value.link),link:null,savedLink:value.link?{...value.link}:null,error:null,reviewCount:0});
 }
 function context(){
  const value=getContext();
  if(live&&contextKey!==value.key){live=null;contextKey=null;generation++;publish({mode:savedMode(value.link),link:null,error:null,reviewCount:0});}
  state.savedLink=value.link?{...value.link}:null;
  return value;
 }
 function refreshContext(){const value=context();publish({savedLink:value.link?{...value.link}:null,...(!live&&['idle','reconnect','reconnecting','notAutomatic'].includes(state.mode)?{mode:savedMode(value.link)}:{})});}
 function fail(error,key,epoch){if(!current(key,epoch))return;const offline=error?.name==='NotFoundError'||/^(NotFoundError|NetworkError):/.test(error?.message??''),pending=error?.name==='BusyError'||/^BusyError:/.test(error?.message??'');publish({mode:pending?'pending':offline?'offline':'error',error:pending?null:error?.message??String(error)});}
 async function refresh(){
  if(busy||destroyed)return false;const value=context(),key=value.key,epoch=generation;busy=true;publish({mode:'checking',error:null});
  try{const documents=documentsOf(await status());if(!current(key,epoch))return false;publish({documents,mode:live?live.automatic?'linked':'notAutomatic':value.link?savedMode(value.link):'ready'});return true;}
  catch(error){fail(error,key,epoch);return false;}finally{busy=false;settleContext(key,epoch);}
 }
 async function transfer(document,body,{automatic=true,connecting=false}={}){
  const value=context(),key=value.key,epoch=generation;
  if(value.busy){publish({mode:'pending',error:null});return false;}
  if(!revision(document.revision)||document.inProgress){publish({mode:'pending',error:null});return false;}
  publish({mode:'syncing',error:null});
  const request={documentId:document.id,bodyId:body.id,revision:document.revision,...(document.documentKey?{documentKey:document.documentKey}:{})};
  const isCurrent=()=>current(key,epoch);
  const validateOutput=output=>{
   if(output?.documentId!==request.documentId||output?.bodyId!==request.bodyId||output?.revision!==request.revision||(output?.documentKey??null)!==(request.documentKey??null)||typeof output.bytesBase64!=='string'||!output.bytesBase64||
      (output.format!==undefined&&!['step','stl'].includes(output.format)))throw Error(t('invalid'));
   return output;
  };
  const output=await exportModel(request);
  if(!isCurrent())return false;
  if(getContext().busy){publish({mode:'pending'});return false;}
  validateOutput(output);
  const link={documentId:document.id,bodyId:body.id,documentName:document.name,bodyName:body.name,revision:document.revision,automatic,...(document.documentKey?{documentKey:document.documentKey}:{})};
  const exportMesh=async()=>{
   if(!isCurrent())throw Error(t('pending'));
   const mesh=validateOutput(await exportModel({...request,meshOnly:true}));
   if(!isCurrent()||mesh.format!=='stl')throw Error(t('invalid'));
   return mesh;
  };
  const result=await applyModel(output,{link,isCurrent,connecting,exportMesh});
  if(!result||result?.applied===false||destroyed||generation!==epoch){if(current(key,epoch))publish({mode:'pending'});return false;}
  // A successful first import creates a new model context. applyModel is the
  // atomic owner of its final guard and link metadata; adopt that context only
  // after it confirms the import.
  live=link;contextKey=getContext().key;
  publish({link:{...link},savedLink:{...link},mode:result?.unchanged?'unchanged':automatic?'linked':'notAutomatic',reviewCount:result?.reviewCount??0});return true;
 }
 async function connect(documentId,bodyId,{automatic=true}={}){
  if(busy||destroyed)return false;const value=context(),key=value.key,epoch=generation;if(value.busy){publish({mode:'pending'});return false;}busy=true;
  publish({mode:'checking',error:null});
  try{
   const documents=documentsOf(await status());if(!current(key,epoch))return false;publish({documents});
   const document=documents.find(item=>item.id===documentId),body=document?.bodies.find(item=>item.id===bodyId);
   if(!document||!body){publish({mode:'missing',error:null});return false;}if(!document.active){publish({mode:'inactive',error:null});return false;}
   return await transfer(document,body,{automatic,connecting:true});
  }catch(error){fail(error,key,epoch);return false;}finally{busy=false;settleContext(key,epoch);}
 }
 async function updateNow({force=true}={}){
  if(busy||destroyed)return false;const value=context(),key=value.key,epoch=generation;
  const target=live??(stableKey(value.link?.documentKey)&&(force||value.link.automatic===true)?value.link:null);
  if(!target){publish({mode:savedMode(value.link)});return false;}
  if(value.busy){publish({mode:'pending',error:null});return false;}busy=true;
  try{
   const documents=documentsOf(await status());if(!current(key,epoch))return false;publish({documents});
   const matches=stableKey(target.documentKey)?documents.filter(item=>item.documentKey===target.documentKey):documents.filter(item=>item.id===target.documentId);
   const document=matches.length===1?matches[0]:null;
   if(!document){publish({mode:'missing',error:null});return false;}
   if(!document.active){publish({mode:'inactive',error:null});return false;}
   const body=document.bodies.find(item=>item.id===target.bodyId);
   if(!body){publish({mode:'missing',error:null});return false;}
   if(document.inProgress){publish({mode:'pending'});return false;}
   const sameIdentity=!!live&&document.id===live.documentId&&(document.documentKey??null)===(live.documentKey??null);
   if(!force&&sameIdentity&&document.revision===target.revision){publish({mode:target.automatic?'linked':'notAutomatic',error:null});return true;}
   return await transfer(document,body,{automatic:target.automatic===true});
  }catch(error){fail(error,key,epoch);return false;}finally{busy=false;settleContext(key,epoch);}
 }
 function setAutomatic(value){
  const ctx=context(),target=live??(stableKey(ctx.link?.documentKey)?ctx.link:null);if(!target)return false;
  if(target.automatic!==!!value)generation++;
  const link={...target,automatic:!!value};if(live)live=link;setLink({...link});publish({link:live?{...live}:null,savedLink:{...link},mode:live?value?'linked':'notAutomatic':savedMode(link)});return true;
 }
 function disconnect(){generation++;live=null;contextKey=null;setLink(null);publish({link:null,savedLink:null,mode:'retained',error:null,reviewCount:0});}
 // Only the in-memory tab controller uses these hooks. A portable project's
 // metadata still cannot establish a keyless connection without user selection.
 function captureBinding(){context();return live?{...live}:null;}
 function restoreBinding(binding){
  generation++;live=null;contextKey=null;const value=getContext(),saved=value.link;
  if(binding&&saved&&binding.documentId===saved.documentId&&binding.bodyId===saved.bodyId&&(binding.documentKey??null)===(saved.documentKey??null)&&revision(binding.revision)){
   live={...binding,automatic:saved.automatic===true};contextKey=value.key;
  }
  publish({link:live?{...live}:null,savedLink:saved?{...saved}:null,mode:live?live.automatic?'linked':'notAutomatic':savedMode(saved),error:null,reviewCount:0});
 }
 function arm(){if(!started||destroyed)return;timer=schedule(async()=>{timer=null;const value=context();if(live?.automatic||!live&&value.link?.automatic===true&&stableKey(value.link.documentKey))await updateNow({force:false});else refreshContext();arm();},interval);}
 return {refresh,connect,updateNow,setAutomatic,disconnect,refreshContext,captureBinding,restoreBinding,getState:snapshot,isBusy:()=>busy,start(){if(started||destroyed)return;started=true;refreshContext();arm();},destroy(){destroyed=true;generation++;if(timer!==null)cancelSchedule(timer);}};
}

export function installSolidCraftUI(desktop,{doc=globalThis.document,schedule,cancelSchedule}={}){
 if(!desktop||!doc)return null;const host=doc.getElementById('model-solidcraft-host');if(!host)return null;
 const make=(tag,id)=>{const node=doc.createElement(tag);if(id)node.id=id;return node;};
 const style=make('style');style.textContent='#solidcraft-panel{min-width:0;outline:none}#solidcraft-panel .solidcraft-field{display:grid;gap:5px;margin:12px 0}#solidcraft-panel select{width:100%;min-width:0;padding:8px;border:1px solid #627080;border-radius:5px;background:#202b37;color:#e1ebf4}#solidcraft-panel .solidcraft-auto{display:flex;align-items:center;gap:8px;margin:14px 0}#solidcraft-panel .solidcraft-actions{display:flex;gap:6px;flex-wrap:wrap}#solidcraft-panel .solidcraft-actions button{flex:1 1 auto}#solidcraft-panel .solidcraft-detail{font-size:12px;line-height:1.45;color:#aabcca;overflow-wrap:anywhere}#solidcraft-panel #solidcraft-status{padding:10px;background:#202b37;border-left:3px solid #86c8ed}#solidcraft-panel #solidcraft-status[data-error="true"]{border-color:#e89c9c}';
 const panel=make('section','solidcraft-panel'),heading=make('h2','solidcraft-title'),status=make('p','solidcraft-status'),detail=make('p'),documentField=make('label'),documentLabel=make('span'),documents=make('select','solidcraft-document'),bodyField=make('label'),bodyLabel=make('span'),bodies=make('select','solidcraft-body'),autoField=make('label'),automatic=make('input','solidcraft-automatic'),autoLabel=make('span'),help=make('p'),kept=make('p'),actions=make('div'),refresh=make('button','solidcraft-refresh'),connect=make('button','solidcraft-import'),update=make('button','solidcraft-update'),disconnect=make('button','solidcraft-unlink');
 panel.className='solidcraft-panel';panel.setAttribute('data-i18n-skip','');panel.setAttribute('aria-labelledby','solidcraft-title');panel.setAttribute('tabindex','-1');status.setAttribute('role','status');status.setAttribute('aria-live','polite');detail.className=help.className=kept.className='solidcraft-detail';documentField.className=bodyField.className='solidcraft-field';autoField.className='solidcraft-auto';automatic.type='checkbox';automatic.checked=true;documentField.append(documentLabel,documents);bodyField.append(bodyLabel,bodies);autoField.append(automatic,autoLabel);actions.className='solidcraft-actions';for(const node of [refresh,connect,update,disconnect])node.type='button';actions.append(refresh,connect,update,disconnect);panel.append(heading,status,detail,documentField,bodyField,autoField,help,kept,actions);host.append(style,panel);
 let controller=null,selectedDocument='',selectedBody='',listSignature='',selectionContext,bindingSignature=null,selectionPending=true,manualChoice=false;
 function options(select,items,value){select.replaceChildren();for(const item of items){const option=make('option');option.value=item.value;option.textContent=item.label;option.disabled=!!item.disabled;select.append(option);}select.value=value;}
 function fillBodies(state,selectOnlyBody=true){const document=state.documents.find(item=>item.id===selectedDocument),items=document?.bodies??[];if(!items.some(body=>body.id===selectedBody))selectedBody=selectOnlyBody&&items.length===1?items[0].id:'';options(bodies,[{value:'',label:items.length?t('choose'):t('none')},...items.map(body=>({value:body.id,label:body.name}))],selectedBody);}
 function render(state){
  const busy=['checking','syncing'].includes(state.mode),language=getLanguage(),signature=JSON.stringify([language,state.documents.map(item=>[item.id,item.name,item.documentKey,item.active,item.bodies])]),chosenLink=state.link??state.savedLink,key=handlers().getContext().key,identity=JSON.stringify(chosenLink?[chosenLink.documentId,chosenLink.documentKey??null,chosenLink.bodyId]:null),changed=key!==selectionContext||identity!==bindingSignature;
  if(changed){selectionContext=key;bindingSignature=identity;selectedDocument=selectedBody='';selectionPending=true;manualChoice=false;}
  let initializedChoice=false;
  if(selectionPending){
   const matches=chosenLink?state.documents.filter(item=>stableKey(chosenLink.documentKey)?item.documentKey===chosenLink.documentKey:item.id===chosenLink.documentId):state.documents.filter(item=>item.active),document=chosenLink?(matches.length===1?matches[0]:null):matches[0];
   if(document){selectedDocument=document.id;selectedBody=chosenLink?.bodyId??'';selectionPending=false;initializedChoice=true;}
  }
  // Initialize from the current project's binding only when its identity
  // changes. Refreshes must preserve a body the user chose before Import.
  if(signature!==listSignature||changed||initializedChoice){listSignature=signature;if(!state.documents.some(item=>item.id===selectedDocument)){selectedDocument='';selectedBody='';}options(documents,state.documents.map(item=>({value:item.id,label:item.name+(item.active?'':' · '+t('activate')),disabled:!item.active})),selectedDocument);fillBodies(state,!chosenLink||manualChoice);}
  panel.dataset.connected=String(!!state.link&&!['offline','missing','error'].includes(state.mode));heading.textContent=t('title');documentLabel.textContent=t('document');bodyLabel.textContent=t('body');autoLabel.textContent=t('automatic');if(chosenLink)automatic.checked=chosenLink.automatic!==false;
  status.textContent=t(state.mode in messages.pt?state.mode:'error');status.dataset.error=String(['error','offline','missing'].includes(state.mode));
  const format=handlers().getContext().format,source=format==='step'||format==='stl'?t(format):'';
  const binding=state.reviewCount?t('review',{count:state.reviewCount}):state.link?state.link.documentName+' · '+state.link.bodyName:state.savedLink?t('saved')+': '+state.savedLink.documentName+' · '+state.savedLink.bodyName:'';
  detail.textContent=[state.error||binding,source].filter(Boolean).join(' · ');detail.hidden=!detail.textContent;help.textContent=t('help');kept.textContent=t('kept');
  for(const [node,key] of [[refresh,'refresh'],[connect,'connect'],[update,'update'],[disconnect,'disconnect']])node.textContent=t(key);
  refresh.disabled=busy;connect.disabled=busy||!state.documents.some(item=>item.id===selectedDocument&&item.active)||!selectedBody;update.disabled=busy||!state.link&&!stableKey(state.savedLink?.documentKey);disconnect.disabled=!state.link&&!state.savedLink;documents.disabled=busy;bodies.disabled=busy;automatic.disabled=busy;panel.setAttribute('aria-busy',String(busy));
 }
 const handlers=()=>desktop.getSolidCraftHandlers();
 controller=createSolidCraftController({status:()=>desktop.solidcraftStatus(),exportModel:request=>desktop.solidcraftExport(request),getContext:()=>handlers().getContext(),applyModel:(output,options)=>handlers().applyModel(output,options),setLink:link=>handlers().setLink(link),onChange:render,...(schedule?{schedule}:{}),...(cancelSchedule?{cancelSchedule}:{})});
 function show(){if(handlers().openModelOptions?.()===false)return Promise.resolve(false);controller.refreshContext();panel.focus();return controller.refresh();}
 desktop.setSolidCraftController?.({...controller,show});
 refresh.onclick=()=>controller.refresh();connect.onclick=()=>controller.connect(selectedDocument,selectedBody,{automatic:automatic.checked});update.onclick=()=>controller.updateNow();disconnect.onclick=()=>controller.disconnect();automatic.onchange=()=>controller.setAutomatic(automatic.checked);documents.onchange=()=>{selectionPending=false;manualChoice=true;selectedDocument=documents.value;selectedBody='';fillBodies(controller.getState());render(controller.getState());};bodies.onchange=()=>{selectionPending=false;manualChoice=true;selectedBody=bodies.value;render(controller.getState());};
 const unsubscribe=subscribeLanguage(()=>render(controller.getState()));controller.start();render(controller.getState());
 return {controller,element:panel,show,destroy(){controller.destroy();desktop.setSolidCraftController?.(null);unsubscribe();panel.remove();style.remove();}};
}
