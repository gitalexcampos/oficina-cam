import {translateText} from './i18n.js';

// One XY cutting plane, its filled contour passes and a flat-end cutter.
export function flatFinishIcon(){return '<svg class="flat-finish-icon" viewBox="0 0 32 34" width="32" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 16 16 9 30 16 16 23z M2 16v6l14 7 14-7v-6 M16 23v6" fill="currentColor" fill-opacity=".08"/><path d="M6 16 16 11 26 16 16 21z M10 16 16 13 22 16 16 19z M14 16h4" fill="none"/><path d="M23 2v11h5V2 M23 8h5 M24 11l3-3" fill="none"/><path d="M22 14h7" stroke-width="2"/></svg>';}

// Move the existing controls: one source of state and one handler per CAM action.
export function initWorkspace({library,presetLibrary,reachAnalysis,machineLibrary,fixtures,settingsBackup,importModel,importImage,getModelSource=()=>({kind:'none',desktop:false,busy:false,canImport:true}),onOpenSolidCraft=()=>{},onNewOperation,canCreateOperation=()=>true,getEditingOperation=()=>null,onPanelChange=()=>{},onTabChange=()=>{},beforePanelChange=()=>true,onCalculateProgram=()=>{},onRecalculateOperation=()=>{},onRefreshModel=()=>{},onExportModel=()=>{},onExportSTEP=()=>{},canRecalculateOperation=()=>true}){
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
 const icons={file:'M5 3h10l6 6v20H5z M15 3v7h6 M9 17h8 M9 22h8',setup:'M16 3 29 10v14L16 31 3 24V10z M3 10l13 7 13-7 M16 17v14',face:'M3 22 16 29 29 22 16 15z M6 15 16 20 26 15 M6 10 16 15 26 10 M16 2v7',adaptive3d:'M4 24c0 4 24 4 24 0s-24-4-24 0 M7 17c0 3 18 3 18 0s-18-3-18 0 M10 10c0 2 12 2 12 0s-12-2-12 0 M16 3v5 M10 10v7 M7 17v7 M22 10v7 M25 17v7',contour:'M16 4a12 12 0 1 0 12 12 M16 8a8 8 0 1 0 8 8 M16 12a4 4 0 1 0 4 4 M16 2v12',rough:'M3 24h26 M6 19h20 M9 14h14 M12 9h8 M16 2v7',parallel:'M3 22q6-18 12-3t14-8 M3 28q6-18 12-3t14-8 M3 16q6-18 12-3t14-8',tool:'M12 3h8v15l-4 12-4-12z M12 10h8 M12 17h8',play:'M10 5 27 17 10 29z',export:'M5 4h13l7 7v18H5z M18 4v8h7 M10 21h12 M17 16l5 5-5 5',calc:'M5 3h22v28H5z M9 8h14 M10 15h3 M19 15h3 M10 21h3 M19 21h3',eye:'M2 17q14-19 28 0-14 19-28 0z M21 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0'};
 icons.profile='M5 5h22v24H5z M9 1v8 M23 1v8 M1 13h8 M23 21h8 M9 25v8 M23 25v8';
 icons.adaptive2d='M3 5h26v24H3z M17 17c0-2-4-2-4 1s6 5 8 1-1-8-5-8-8 4-8 8 4 7 8 7 10-4 10-10-5-8-10-8';
 icons.new='M5 3h14l6 6v7 M5 3v27h11 M19 3v7h6 M19 24h12 M25 18v12';
 icons.open='M3 10h10l3 4h13l-4 15H3z M3 22V6h11l4 4h9v4';icons.save='M5 3h20l4 4v24H3V3z M9 3v9h14V3 M8 31V19h16v12 M19 5v5';
 const icon=name=>name==='flatFinish'?flatFinishIcon():`<svg viewBox="0 0 32 34" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
 const main=q('main'),oldAside=q('main>aside'),header=q('header');
 document.body.classList.add('cad-app');
 q('.header-meta').textContent='MANUFATURA';
 const title=make('span','document-title');title.setAttribute('data-i18n-skip','');header.insertBefore(title,$('header-credit'));
 const ribbon=make('nav','ribbon','<div class="workspace-label">MANUFATURA<small>Fresagem · 3 eixos</small></div>');ribbon.setAttribute('aria-label','Ferramentas de manufatura');header.after(ribbon);
 const dimensions=make('div','workspace-dimensions','<span class="dimensions-order">X × Y × Z <span>· mm</span></span><span class="dimensions-item"><span id="viewport-model-kind">STL</span><strong id="viewport-stl-dimensions">—</strong></span><span class="dimensions-item"><span>Bloco</span><strong id="viewport-stock-dimensions">—</strong></span>');dimensions.id='viewport-dimensions';dimensions.setAttribute('role','group');dimensions.setAttribute('aria-label','Dimensões em milímetros, na ordem X, Y e Z');dimensions.dataset.camHelp='viewport-dimensions';dimensions.tabIndex=0;q('.viewport').prepend(dimensions);
 const group=(label)=>{const g=make('div','ribbon-group');const row=make('div','ribbon-row');g.append(row,make('small','ribbon-caption',label));ribbon.append(g);return row;};
 const command=(parent,label,image,fn)=>{const b=make('button','ribbon-command',icon(image)+`<span>${label}</span>`);b.type='button';b.onclick=fn;parent.append(b);return b;};
 const inspector=make('aside','app-inspector',`<div class="inspector-heading"><strong id="inspector-title"></strong><button id="close-inspector" aria-label="Fechar painel de opções">×</button></div><div class="inspector-tabs" role="tablist" aria-label="Opções do painel"></div><div class="inspector-content"></div>`);inspector.hidden=true;main.append(inspector);
 const content=inspector.querySelector('.inspector-content'),tabs=inspector.querySelector('.inspector-tabs');
 const libraryReturn=make('button','library-return','← Voltar à operação');libraryReturn.id='library-return-operation';libraryReturn.type='button';libraryReturn.hidden=true;libraryReturn.onclick=()=>returnToOperation();inspector.insertBefore(libraryReturn,tabs);
 const pages={};
 function page(id,label,node){const p=make('div','inspector-page');p.id='panel-'+id;p.setAttribute('role','tabpanel');p.setAttribute('aria-label',label);p.hidden=true;p.append(node);content.append(p);pages[id]={label,node:p};}
 const project=make('section','project-files app-settings-panel',`<h2>Configurações do aplicativo</h2><div class="app-preferences"><label>Idioma<select id="settings-language" aria-label="Idioma das configurações"><option value="pt" lang="pt-BR">Português</option><option value="en" lang="en">English</option><option value="es" lang="es">Español</option></select></label><div id="settings-startup"></div></div><div id="settings-backup"></div><div class="project-update-section"><h3>Modelo atual</h3><button id="stl-refresh" type="button">Atualizar modelo atual</button><input id="stl-update-file" class="project-file-input" type="file" accept=".stl,.step,.stp,.ste,.igs,.iges,.obj,.png,.jpg,.jpeg" aria-label="Escolher modelo atualizado"><p id="project-source-label" class="project-source-label"></p></div><div class="project-update-section"><h3>Projeto e recuperação</h3><label>Nome do projeto<input id="project-name" type="text" value="Projeto CAM" maxlength="120"></label><p id="project-summary" class="project-summary" role="status" aria-live="polite"></p><button id="project-save-as" type="button">Salvar projeto como…</button><p id="project-recovery-status" class="project-source-label" role="status" aria-live="polite">Nenhuma cópia local disponível.</p><button id="project-recover" type="button" disabled>Recuperar cópia local</button></div><div hidden><button id="project-save" type="button">Salvar projeto .ofcam</button><button id="project-open" type="button">Abrir projeto</button><input id="project-file" class="project-file-input" type="file" accept=".ofcam,.json,application/json" aria-label="Escolher arquivo de projeto"><button id="program-recalculate" type="button" disabled>Recalcular operações</button></div>`);
 const newProject=make('button','','Novo');newProject.id='project-new';newProject.type='button';project.querySelector('div[hidden]').prepend(newProject);
 page('project','Preferências',project);
 const recoveryPicker=make('label','project-recovery-picker','Cópia de recuperação<select id="project-recovery-select" aria-label="Cópia de recuperação"><option value="">Cópia mais recente</option></select>');$('project-recovery-status').before(recoveryPicker);
 if(settingsBackup)project.querySelector('#settings-backup').append(settingsBackup.element);
 const mcpHost=make('div','mcp-settings-host');mcpHost.id='mcp-settings-host';mcpHost.hidden=true;project.append(mcpHost);
 const settingsButton=make('button','header-settings-button','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3h5l.6 2.4 2 .9 2.2-.7 2.5 4.3-1.7 1.8v2.4l1.7 1.8-2.5 4.3-2.3-.7-2 .9-.5 2.4h-5l-.6-2.4-2-.9-2.2.7-2.5-4.3 1.7-1.8v-2.4L2.2 9.9 4.7 5.6l2.3.7 2-.9z" transform="translate(0 -1)"/><circle cx="12" cy="12" r="3.2"/></svg>');settingsButton.id='app-settings-button';settingsButton.type='button';settingsButton.dataset.panel='project';settingsButton.dataset.camHelp='app-settings';settingsButton.setAttribute('aria-label','Configurações do aplicativo');settingsButton.setAttribute('title','Configurações do aplicativo');settingsButton.setAttribute('aria-expanded','false');settingsButton.setAttribute('aria-controls','panel-project');$('github-project').after(settingsButton);settingsButton.onclick=()=>active==='project'?close():open('project');
 page('model','Modelo',$('file').closest('section'));
 const modelSection=pages.model.node.querySelector('section'),modelUpload=$('file').closest('label'),modelOriginalHint=modelSection.querySelector('.hint');
 modelUpload.hidden=true;if(modelOriginalHint)modelOriginalHint.hidden=true;
 const modelSources=make('div','model-sources'),modelComputer=make('button','model-source-button','Do computador'),modelSolidCraft=make('button','model-source-button','Do SolidCraft');
 modelSources.id='model-source-chooser';modelComputer.id='model-import-computer';modelSolidCraft.id='model-import-solidcraft';modelComputer.type=modelSolidCraft.type='button';modelSources.append(modelComputer,modelSolidCraft);modelSection.prepend(modelSources);
 const modelImage=make('button','model-source-button','Importar imagem');modelImage.id='model-import-image';modelImage.type='button';modelImage.onclick=()=>importImage?.();modelSection.prepend(modelImage);
 const modelSolidCraftHost=make('div','model-solidcraft-host');modelSolidCraftHost.id='model-solidcraft-host';modelSolidCraftHost.hidden=true;modelSection.append(modelSolidCraftHost);
 let modelChoice=null,modelSourceContext=null;
 modelComputer.onclick=()=>{const source=getModelSource();if(source.busy||source.canImport===false)return;if(importModel)importModel();else $('file').click();};
 modelSolidCraft.onclick=()=>{const source=getModelSource();if(!source.desktop||source.busy||source.canImport===false)return;showSolidCraftOptions({afterOpen:onOpenSolidCraft});};
 const modelRefresh=make('button','model-refresh','Atualizar modelo');modelRefresh.id='model-refresh';modelRefresh.type='button';modelRefresh.dataset.camHelp='stl-refresh';modelRefresh.onclick=()=>{if(!modelRefresh.disabled)onRefreshModel();};pages.model.node.querySelector('section').append(modelRefresh);
 const modelRefreshHint=make('p','hint','Atualizar modelo verifica se o arquivo vinculado mudou. Se estiver igual, os percursos são mantidos. Só pede o arquivo quando não consegue acessá-lo.');pages.model.node.querySelector('section').append(modelRefreshHint);
 const modelExport=make('button','model-export','Exportar STL');modelExport.id='model-export-stl';modelExport.type='button';modelExport.title='Exporta a malha incorporada ao projeto, antes da orientação CAM, sem o bloco ou o zero G54.';modelExport.onclick=()=>{if(!modelExport.disabled)onExportModel();};pages.model.node.querySelector('section').append(modelExport);
 const stepExport=make('button','model-export','Exportar STEP original');stepExport.id='model-export-step';stepExport.type='button';stepExport.hidden=true;stepExport.onclick=()=>onExportSTEP();modelSection.append(stepExport);
 const modelExportHint=make('p','hint','Baixa a malha STL incorporada, antes da orientação CAM. A posição já normalizada pelo aplicativo é mantida; o bloco e o zero G54 não são exportados.');pages.model.node.querySelector('section').append(modelExportHint);
 const modelOrientation=make('button','model-orientation','Orientar peça');modelOrientation.id='model-orientation';modelOrientation.type='button';modelOrientation.onclick=()=>{if(!modelOrientation.disabled)open('setup','orientation');};modelSection.append(modelOrientation);
 const modelStock=make('button','model-orientation','Configurar bloco');modelStock.id='model-configure-stock';modelStock.type='button';modelStock.hidden=true;modelStock.onclick=()=>open('setup','stock');modelSection.append(modelStock);
 function syncModelSource(){
  const source=getModelSource(),context=JSON.stringify([source.key??null,source.kind,!!source.desktop]);if(context!==modelSourceContext){modelSourceContext=context;modelChoice=null;}
  const loaded=source.kind!=='none',vector=source.format==='dxf',cad=source.desktop&&(source.kind==='solidcraft'||!loaded&&modelChoice==='solidcraft');
  modelImage.disabled=!!source.busy;modelSources.hidden=loaded;modelSolidCraft.hidden=!source.desktop;modelComputer.disabled=modelSolidCraft.disabled=!!source.busy||source.canImport===false;
  if($('viewport-model-kind'))$('viewport-model-kind').textContent=source.format==='image'?'Relevo':source.format?.toUpperCase()??'STL';
  stepExport.hidden=!source.hasSTEP;stepExport.disabled=!!source.busy;
  modelSolidCraftHost.hidden=!cad;modelRefresh.hidden=modelRefreshHint.hidden=vector||source.kind!=='file';modelRefresh.disabled=!!source.busy||!loaded;
  for(const id of ['filename','dimensions'])if($(id))$(id).hidden=!loaded;
  for(const id of ['demo','demo-faces'])if($(id))$(id).hidden=loaded||cad;
  modelExport.hidden=modelExportHint.hidden=modelOrientation.hidden=vector||!loaded;modelExport.disabled=modelOrientation.disabled=!!source.busy||!loaded;
  modelStock.hidden=!vector||!loaded;
  const analyze=$('model-analyze-reach');if(analyze)analyze.hidden=vector||!loaded;
  if(typeof importButton!=='undefined'){
   const label=loaded?'Configurar modelo':'Importar modelo';importButton.querySelector('span').textContent=label;importButton.dataset.camHelp=loaded?'model-configure':'import';importButton.setAttribute('aria-label',label);importButton.setAttribute('aria-haspopup',loaded||source.desktop?'false':'dialog');importButton.dataset.panel=loaded||source.desktop?'model':'';
   importButton.disabled=!!source.busy||!loaded&&(source.canImport===false||$('file').disabled);
  }
  if(typeof sets!=='undefined'){sets.model.title=loaded?'Configurar modelo':'Importar modelo';if(active==='model')$('inspector-title').textContent=sets.model.title;}
 }
 function showSolidCraftOptions(options={}){
  if(!getModelSource().desktop)return false;
  return open('model',undefined,{...options,afterOpen:()=>{syncModelSource();modelChoice='solidcraft';syncModelSource();options.afterOpen?.();}});
 }
 let reachReturn=null,reachReturnContext=false;
 if(reachAnalysis){page('reach','Alcance',reachAnalysis.element);reachReturn=make('button','library-return','← Voltar à operação');reachReturn.id='reach-return-operation';reachReturn.type='button';reachReturn.hidden=true;reachReturn.onclick=()=>{const tab=reachReturnContext||'strategy';open('operation',tab);};reachAnalysis.element.prepend(reachReturn);const analyze=make('button','textbutton','Analisar alcance da ferramenta');analyze.id='model-analyze-reach';analyze.type='button';analyze.dataset.camHelp='analyze-reach';analyze.onclick=()=>open('reach');pages.model.node.querySelector('section').append(analyze);}
 page('library','Fresas',library.element);if(presetLibrary)page('presetlibrary','Presets',presetLibrary.element);
 page('orientation','Orientação',q('.rotation-panel'));page('origin','Zero G54',q('.origin-section'));page('stock','Bloco',$('marginX').closest('section'));if(machineLibrary)page('machine','Máquina',machineLibrary.element);if(fixtures)page('fixtures','Fixadores',fixtures.element);
 const strategy=$('parallelAngle').closest('section');page('strategy','Passadas',strategy);page('tool','Ferramenta',$('tool').closest('section'));page('area','Geometria',$('area-fields'));page('heights','Alturas',$('limits-section'));
 const strategyPicker=strategy.querySelector('.operation-picker'),strategyName=make('p','operation-strategy-name');strategyName.id='operation-strategy-name';strategyName.hidden=true;strategyName.setAttribute('aria-label','Estratégia da operação');strategyPicker.after(strategyName);
 const operationTools=q('.operation-library'),operationPresets=$('material-presets');strategyName.after(...[operationTools,operationPresets].filter(Boolean));
 const toolWarning=make('p','tool-number-warning');toolWarning.id='tool-number-warning';toolWarning.hidden=true;toolWarning.setAttribute('role','status');toolWarning.setAttribute('aria-live','polite');pages.tool.node.querySelector('h2').after(toolWarning);
 const draft=q('.draft-fields'),save=$('save-operation').parentElement,resultbar=q('.resultbar');
 const operationFooter=make('div','operation-footer');save.prepend($('generate'));save.append($('cancel-calc'),$('discard-edit'));operationFooter.append(draft,save,$('calculation-status'),resultbar,$('planar-wall-warning'),$('limits-result'),$('fixture-planning-warning'),$('contour-result'),$('adaptive3d-result'),$('mesh-result'));inspector.append(operationFooter);operationFooter.hidden=true;
 const exportPanel=q('.export-panel');page('output','G-code',exportPanel);
 const notice=q('.notice');pages.output.node.append(notice);
 const statusbar=make('footer','app-status');statusbar.append($('status'),$('machining-estimate'));document.body.append(statusbar);
 const tree=make('aside','project-tree',`<div class="tree-heading"><strong>NAVEGADOR</strong><span>mm</span></div><div class="tree-scroll"><details open class="tree-root"><summary>▣ &nbsp; <span id="tree-project-name">Projeto CAM</span></summary><ul><li><span class="tree-static">▧ &nbsp; Unidades: mm · <span id="tree-post-processor" data-i18n-skip>Mach3</span></span></li><li><details open><summary id="tree-models-heading">◈ &nbsp; Modelos</summary><button id="tree-model" class="tree-link"></button></details></li><li><details open><summary>▣ &nbsp; Configuração 1</summary><button id="tree-setup" class="tree-link">▧ &nbsp; Bloco e orientação</button><button id="tree-origin" class="tree-link">⊙ &nbsp; Origem G54</button><details open id="operations-folder"><summary>≋ &nbsp; Operações <span id="tree-count">0</span></summary><div id="tree-operations"></div></details></details></li></ul></details></div><div class="tree-footer"><p>Use Salvar projeto na barra superior para continuar depois ou em outro computador.</p></div>`);
 if(fixtures){const item=make('button','tree-link','▣  Fixadores');item.id='tree-fixtures';item.type='button';item.onclick=()=>open('setup','fixtures');tree.querySelector('#tree-origin').after(item);}
 main.prepend(tree);tree.querySelector('#tree-operations').append($('program-empty'),$('program-list'));
 const recalc=make('div','tree-recalculation');recalc.id='tree-recalculation';recalc.append($('program-recalculate'));
 const recalcProgress=make('div','recalc-progress','<progress id="recalc-progress-bar" max="100" value="0" aria-labelledby="recalc-progress-label"></progress><p id="recalc-progress-label" role="status" aria-live="polite">Nenhum recálculo em andamento.</p>');recalcProgress.id='recalc-progress';recalcProgress.hidden=true;tree.querySelector('#tree-operations').append(recalc);
 const recalcDialog=make('dialog','recalc-dialog','<h2 id="recalc-dialog-title">Recalculando percursos</h2><p id="recalc-dialog-count" class="recalc-dialog-count"></p><div class="recalc-dialog-actions"><button id="recalc-dialog-close" type="button">Fechar</button></div>');recalcDialog.id='recalc-dialog';recalcDialog.setAttribute('aria-labelledby','recalc-dialog-title');recalcDialog.setAttribute('aria-describedby','recalc-progress-label');recalcDialog.setAttribute('aria-modal','true');document.body.append(recalcDialog);
 const recalcActions=recalcDialog.querySelector('.recalc-dialog-actions'),recalcClose=$('recalc-dialog-close');recalcDialog.insertBefore(recalcProgress,recalcActions);let recalcState=null,recalcReturnFocus=null;
 function closeRecalculationProgress({force=false}={}){
  if(recalcState==='running'&&!force)return false;
  if(recalcDialog.open){if(typeof recalcDialog.close==='function')recalcDialog.close();else recalcDialog.removeAttribute('open');const anchor=recalcReturnFocus;recalcReturnFocus=null;const target=anchor&&anchor.isConnected!==false&&!anchor.disabled&&!anchor.hidden&&anchor.getClientRects?.().length!==0?anchor:$('tree-model');target?.focus?.({preventScroll:true});}
  return true;
 }
 function syncRecalculationProgress(progress){
  const previous=recalcState;recalcState=progress?.state??null;
  // The existing cancellation control is created after the workspace. Moving
  // it here retains its worker cancellation handler and leaves only one button.
  const cancel=$('project-cancel');if(cancel){if(cancel.parentElement!==recalcActions)recalcActions.prepend(cancel);cancel.hidden=recalcState!=='running';}
  recalcClose.hidden=recalcState==='running';recalcDialog.dataset.state=recalcState??'';
  if(!progress){closeRecalculationProgress({force:true});return;}
  $('recalc-dialog-title').textContent=({running:'Recalculando percursos',done:'Percursos atualizados',error:'Recálculo incompleto',cancelled:'Recálculo cancelado'})[recalcState]??'Recálculo de percursos';
  $('recalc-dialog-count').textContent=progress.completed+' de '+progress.total+' operações processadas';
  if(recalcState==='running'&&previous!=='running'){
   recalcReturnFocus=document.activeElement;if(!recalcDialog.open){if(typeof recalcDialog.showModal==='function')recalcDialog.showModal();else recalcDialog.setAttribute('open','');}
   (cancel??recalcClose).focus({preventScroll:true});
  }else if(previous==='running'&&recalcDialog.open)recalcClose.focus({preventScroll:true});
 }
 recalcClose.onclick=()=>closeRecalculationProgress();
 recalcDialog.addEventListener('cancel',event=>{event.preventDefault();closeRecalculationProgress();});
 recalcDialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeRecalculationProgress();}});
 const treeMenu=make('div','tree-context-menu');treeMenu.id='tree-context-menu';treeMenu.hidden=true;treeMenu.tabIndex=-1;treeMenu.setAttribute('role','menu');document.body.append(treeMenu);let contextAnchor=null;
 function closeContextMenu(restoreFocus=false){treeMenu.hidden=true;const anchor=contextAnchor;contextAnchor=null;if(restoreFocus&&anchor?.isConnected!==false)anchor?.focus({preventScroll:true});}
 function showContextMenu(event,anchor,kind,id){
  event.preventDefault();closeContextMenu();contextAnchor=anchor;treeMenu.replaceChildren();
  const item=make('button','',kind==='model'?'Atualizar modelo':'Atualizar percurso');item.type='button';item.setAttribute('role','menuitem');item.disabled=kind==='model'?$('model-refresh').disabled:!canRecalculateOperation(id);
  item.onclick=()=>{if(item.disabled)return;closeContextMenu(true);if(kind==='model')onRefreshModel();else onRecalculateOperation(id);};treeMenu.append(item);treeMenu.setAttribute('aria-label',kind==='model'?'Ações do modelo':'Ações da operação');treeMenu.hidden=false;
  const bounds=anchor.getBoundingClientRect(),keyboard=event.type==='keydown',x=keyboard?bounds.left:event.clientX,y=keyboard?bounds.bottom:event.clientY,menuBounds=treeMenu.getBoundingClientRect();treeMenu.style.left=Math.max(4,Math.min(x,window.innerWidth-menuBounds.width-4))+'px';treeMenu.style.top=Math.max(4,Math.min(y,window.innerHeight-menuBounds.height-4))+'px';
  if(item.disabled)treeMenu.focus({preventScroll:true});else item.focus({preventScroll:true});
 }
 function operationContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;const row=event.target.closest('[data-operation-id]');if(!row)return;const id=Number(row.dataset.operationId);if(!Number.isInteger(id))return;showContextMenu(event,row.querySelector('.operation-node')??row,'operation',id);}
 function modelContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;showContextMenu(event,event.currentTarget,'model');}
 $('program-list').addEventListener('contextmenu',operationContextMenu);$('program-list').addEventListener('keydown',operationContextMenu);
 for(const id of ['tree-model','tree-models-heading']){$(id).addEventListener('contextmenu',modelContextMenu);$(id).addEventListener('keydown',modelContextMenu);}
 treeMenu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeContextMenu(true);}else if(event.key==='Tab')closeContextMenu();else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const item=treeMenu.querySelector('button:not(:disabled)');item?.focus({preventScroll:true});}});
 document.addEventListener('pointerdown',event=>{if(!treeMenu.contains(event.target))closeContextMenu();});document.addEventListener('scroll',()=>closeContextMenu(),true);window.addEventListener('resize',()=>closeContextMenu());window.addEventListener('blur',()=>closeContextMenu());
 const autosaveStatus=tree.querySelector('.tree-footer p');autosaveStatus.id='project-autosave-status';autosaveStatus.setAttribute('role','status');autosaveStatus.setAttribute('aria-live','polite');autosaveStatus.textContent='Salve o projeto para ativar a proteção automática.';
 const programSummary=$('program-summary');pages.output.node.append(programSummary,$('export-program'),$('clear-program'));
 const manualNote=q('.program-panel>.hint:last-child');if(manualNote)pages.output.node.append(manualNote);
 const simulation=q('.simulation-panel');page('simulation','Simulação',simulation);simulation.querySelector('.sim-controls').prepend($('simulate-program'));
 // The empty old containers can now be removed without dropping any inputs.
 oldAside.remove();q('.program-panel').remove();q('.bottom').remove();
 const locked=$('setup-locked'); // Was in the old sidebar: recreate its status in setup.
 if(!locked){const note=make('p','setup-locked','Origem, bloco e orientação são compartilhados. Alterações deixam os percursos pendentes de recálculo.');note.id='setup-locked';note.hidden=!$('file').disabled;pages.orientation.node.prepend(note);}
 const sets={reach:{title:'Alcance da ferramenta',pages:['reach']},project:{title:'Configurações do aplicativo',pages:['project']},model:{title:'Importar modelo',pages:['model']},setup:{title:'Configuração da montagem',pages:['orientation','origin','stock',...(fixtures?['fixtures']:[]),...(machineLibrary?['machine']:[])]},operation:{title:'Operação de usinagem',pages:['strategy','tool','area','heights']},simulation:{title:'Simulação de usinagem',pages:['simulation']},output:{title:'Programa NC',pages:['output']},library:{title:'Biblioteca de ferramentas e presets',pages:presetLibrary?['library','presetlibrary']:['library']}};
 let active=null,returnFocus=null,libraryReturnContext=false;
 function syncStrategyPresentation(){const name=getEditingOperation(),saved=typeof name==='string'&&name.length>0;strategyPicker.hidden=saved;strategyName.hidden=!saved;strategyName.textContent=saved?name:'';}
 function returnToOperation(){if(active!=='library'||!libraryReturnContext)return false;const tab=libraryReturnContext.activeTab;return open('operation',tab,{reason:'return-operation',afterOpen:()=>$('tab-'+tab).focus({preventScroll:true})});}
 function selectTab(id,{force=false}={}){
  if(!force&&active==='library'&&id!=='presetlibrary'&&pages.presetlibrary?.node.hidden===false&&presetLibrary?.hasUnsavedChanges?.()){
   if(presetLibrary.beforeLeave(()=>{selectTab(id,{force:true});tabs.children[sets.library.pages.indexOf(id)]?.focus();})===false){showPresetReview();return false;}
  }
  for(const [key,p] of Object.entries(pages))p.node.hidden=key!==id;for(const b of tabs.children){const selected=b.dataset.page===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;}
  if(id==='project')settingsBackup?.refresh?.();if(id==='presetlibrary')presetLibrary?.refresh?.();if(id==='machine')machineLibrary?.refresh?.();onTabChange(id);return true;
 }
 function showPresetReview(){
  if(!presetLibrary?.hasUnsavedChanges?.())return;
  if(active!=='library'||inspector.hidden)open('library','presetlibrary',{force:true});else selectTab('presetlibrary',{force:true});
  const prompt=presetLibrary.element?.querySelector?.('#preset-library-confirm');if(prompt&&!prompt.hidden){prompt.scrollIntoView?.({block:'nearest'});presetLibrary.element?.querySelector?.('#preset-library-confirm-no')?.focus?.({preventScroll:true});}
 }
 function pauseSimulation(){if(active==='simulation'&&($('sim-play').dataset.playing==='true'||(!$('sim-play').dataset.playing&&$('sim-play').textContent.includes('Pausar'))))$('sim-play').click();}
 // The application may defer navigation while asking about an unsaved operation.
 // Only the accepted resume callback bypasses the guard. Operation parameter
 // tabs remain ordinary editing; the separate preset editor guards its draft.
 function canLeave(next,options,resume){if(options.force||active===null||active===next)return true;if(active==='library'&&presetLibrary?.hasUnsavedChanges?.())selectTab('presetlibrary',{force:true});const allowed=beforePanelChange(next,{current:active,reason:options.reason??(next===null?'close':'switch'),resume})!==false;if(!allowed&&active==='library')showPresetReview();return allowed;}
 function close(options={}){if(!canLeave(null,options,()=>close({...options,force:true})))return false;pauseSimulation();inspector.hidden=true;main.classList.remove('inspector-open');active=null;libraryReturnContext=false;libraryReturn.hidden=true;for(const b of ribbon.querySelectorAll('[data-panel][aria-expanded]'))b.setAttribute('aria-expanded','false');$('app-settings-button')?.setAttribute('aria-expanded','false');returnFocus?.focus({preventScroll:true});onPanelChange(null);return true;}
 function open(which,tab,options={}){if(!canLeave(which,options,()=>open(which,tab,{...options,force:true})))return false;if(which!==active)pauseSimulation();if(typeof reachReturn!=='undefined'&&reachReturn){if(which==='reach'&&active!=='reach')reachReturnContext=active==='operation'?(sets.operation.pages.find(id=>!pages[id].node.hidden)||'strategy'):false;reachReturn.hidden=which!=='reach'||!reachReturnContext;if(which==='reach')reachAnalysis.refresh();}if(which==='library'){if(active!=='library')libraryReturnContext=active==='operation'?{activeTab:tab==='presetlibrary'||pages.strategy.node.hidden===false?'strategy':'tool'}:false;}else libraryReturnContext=false;libraryReturn.hidden=which!=='library'||!libraryReturnContext;const set=sets[which];returnFocus=document.activeElement;active=which;inspector.hidden=false;main.classList.add('inspector-open');$('inspector-title').textContent=set.title;operationFooter.hidden=which!=='operation';syncStrategyPresentation();content.scrollTop=0;tabs.replaceChildren();for(const id of set.pages){const b=make('button','',pages[id].label);b.dataset.page=id;b.id='tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-controls',pages[id].node.id);pages[id].node.setAttribute('aria-labelledby',b.id);b.onclick=()=>selectTab(id);b.onkeydown=e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();let index=set.pages.indexOf(id);index=e.key==='Home'?0:e.key==='End'?set.pages.length-1:(index+(e.key==='ArrowRight'?1:-1)+set.pages.length)%set.pages.length;if(selectTab(set.pages[index])!==false)tabs.children[index].focus();}};tabs.append(b);}selectTab(tab??set.pages[0]);for(const b of ribbon.querySelectorAll('[data-panel]'))b.setAttribute('aria-expanded',String(b.dataset.panel===which));$('app-settings-button')?.setAttribute('aria-expanded',String(which==='project'));onPanelChange(which);options.afterOpen?.();return true;}
 function panelCommand(parent,label,image,panel){const b=command(parent,label,image,()=>active===panel?close():open(panel));b.dataset.panel=panel;b.dataset.camHelp=({setup:'setup',library:'library',simulation:'simulation',output:'output',project:'project',reach:'analyze-reach'})[panel];b.setAttribute('aria-expanded','false');return b;}
 const fileCommands=group('ARQUIVO');
 for(const [id,label,image] of [['project-new','Novo','new'],['project-open','Abrir projeto','open'],['project-save','Salvar projeto','save']]){
  const source=$(id),isSave=id==='project-save',button=command(fileCommands,label,image,()=>{if(!source.disabled)source.click();});button.id='ribbon-'+id;button.dataset.camHelp=isSave?'project':id;button.setAttribute('aria-label',label);button.setAttribute('aria-haspopup','dialog');
  const syncFileCommand=()=>{button.disabled=source.disabled;};new MutationObserver(syncFileCommand).observe(source,{attributes:true,attributeFilter:['disabled']});syncFileCommand();
 }
 const imageButton=command(fileCommands,'Importar imagem','file',()=>importImage?.());imageButton.id='ribbon-image';
 const importButton=command(fileCommands,'Importar modelo','file',()=>{const source=getModelSource();if(source.busy)return;if(source.kind!=='none'||source.desktop){open('model',undefined,{afterOpen:syncModelSource});return;}if(source.canImport!==false&&!$('file').disabled){if(importModel)importModel();else $('file').click();}});importButton.id='ribbon-model';importButton.dataset.camHelp='import';importButton.setAttribute('aria-haspopup','dialog');
 const syncImport=()=>syncModelSource();new MutationObserver(syncImport).observe($('file'),{attributes:true,attributeFilter:['disabled']});syncImport();
 panelCommand(group('PREPARAÇÃO'),'Configuração','setup','setup');
 const libraryCommands=group('BIBLIOTECA');panelCommand(libraryCommands,'Ferramentas','tool','library');
 if(presetLibrary){const presetsButton=command(libraryCommands,'Presets','calc',()=>open('library','presetlibrary'));presetsButton.dataset.camHelp='preset-library';}
 const strategySync=[];
 const ops=group('OPERAÇÕES');
 function strategyButton(parent,op,label,image,beforeAction){
  const source=q('[data-op="'+op+'"]'),button=command(parent,label,image,()=>{if(!canCreateOperation(op))return;beforeAction?.();showPresetReview();const resume=()=>open('operation',undefined,{force:true});if(onNewOperation)onNewOperation(op,resume);else if(!source.disabled)open('operation',undefined,{afterOpen:()=>{if(!source.disabled)source.click();}});showPresetReview();});button.dataset.camHelp=op;
  const syncStrategy=()=>{button.disabled=!canCreateOperation(op);};strategySync.push(syncStrategy);const observer=new MutationObserver(syncStrategy);observer.observe(source,{attributes:true,attributeFilter:['disabled']});observer.observe($('generate'),{attributes:true,attributeFilter:['disabled']});syncStrategy();
  return button;
 }
 strategyButton(ops,'face','Faceamento','face');
 const roughing=make('div','ribbon-split');
 const roughingMenu=make('div','ribbon-split-menu');
 roughingMenu.id='ribbon-roughing-menu';
 const roughingToggle=make('button','ribbon-split-toggle','<span aria-hidden="true">▾</span>');
 roughingToggle.type='button';
 roughingToggle.setAttribute('aria-label','Opções de desbaste 2D');
 roughingToggle.setAttribute('aria-controls',roughingMenu.id);
 let roughingPinned=false;
 function showRoughingMenu(visible){
  roughingMenu.hidden=!visible;
  roughingToggle.setAttribute('aria-expanded',String(visible));
  if(!visible)roughingPinned=false;
 }
 const roughingMain=strategyButton(roughing,'contours2d','Desbaste 2D','flatFinish',()=>showRoughingMenu(false));
 roughing.append(roughingToggle,roughingMenu);
 ops.append(roughing);
 const roughingChoices=[
  strategyButton(roughingMenu,'contours2d','Desbaste 2D','flatFinish',chooseRoughing),
  strategyButton(roughingMenu,'adaptive2d','Desbaste Adaptativo 2D (experimental)','adaptive2d',chooseRoughing)
 ];
 function chooseRoughing(){roughingToggle.focus();showRoughingMenu(false);}
 showRoughingMenu(false);
 roughing.onpointerenter=e=>{if(e.pointerType==='mouse')showRoughingMenu(true);};
 roughing.onpointerleave=()=>{if(!roughingPinned&&!roughingMenu.contains(document.activeElement))showRoughingMenu(false);};
 roughingToggle.onclick=()=>{roughingPinned=!roughingPinned;showRoughingMenu(roughingPinned);};
 roughing.onkeydown=e=>{
  if(e.key==='Escape'&&!roughingMenu.hidden){e.preventDefault();showRoughingMenu(false);roughingToggle.focus();}
  if(e.key==='ArrowDown'&&(e.target===roughingToggle||e.target===roughingMain)){
   e.preventDefault();roughingPinned=true;showRoughingMenu(true);roughingChoices.find(button=>!button.disabled)?.focus();
  }
 };
 roughing.onfocusout=e=>{if(e.relatedTarget&&!roughing.contains(e.relatedTarget))showRoughingMenu(false);};
 document.addEventListener('pointerdown',e=>{if(!roughing.contains(e.target))showRoughingMenu(false);});
 for(const [op,label,image] of [['vcarve','Entalhe em V','profile'],['trace','Gravação em Linha','profile'],['profile2d','Contorno 2D','profile'],['adaptive3d','Desbaste 3D','adaptive3d'],['parallel','Paralelo 3D','parallel'],['drill','Furação','tool']])strategyButton(ops,op,label,image);
 const actions=group('AÇÕES');if(reachAnalysis){const inspect=panelCommand(actions,'Analisar alcance','tool','reach');inspect.setAttribute('aria-label','Analisar alcance da ferramenta');inspect.id='ribbon-analyze-reach';}command(actions,'Calcular','calc',()=>onCalculateProgram()).dataset.camHelp='calculate';panelCommand(actions,'Simular','play','simulation');panelCommand(group('PROGRAMA NC'),'Pós-processar','export','output');
 $('close-inspector').onclick=()=>close();
 $('tree-model').onclick=()=>open('model',undefined,{afterOpen:syncModelSource});$('tree-setup').onclick=()=>open('setup',getModelSource().format==='dxf'?'stock':undefined);$('tree-origin').onclick=()=>open('setup','origin');
 $('save-operation').addEventListener('click',()=>{if($('calculation-status').dataset.kind==='success'&&($('status').dataset.sourceText??$('status').textContent).startsWith('Operação salva'))close({force:true,reason:'saved'});});
 for(const id of ['pick-zero-from-panel','view-limits'])$(id).addEventListener('click',()=>close({force:true,reason:'pick'}));
 $('pick-zero').addEventListener('click',()=>{if(window.innerWidth<1000)close({force:true,reason:'pick'});});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!$('modal').open&&!$('operation-confirm').open&&!inspector.hidden)close();});
 function sync(){for(const refresh of strategySync)refresh();syncStrategyPresentation();syncModelSource();const name=$('filename').textContent,projectName=$('project-name').value.trim()||translateText('Projeto CAM');title.textContent=projectName+' · '+name;title.title=title.textContent;$('tree-project-name').textContent=projectName;$('tree-project-name').title=projectName;$('tree-model').textContent='◈  '+name;$('tree-model').title=name;$('tree-count').textContent=$('program-list').children.length;}
 $('project-name').addEventListener('input',sync);
 new MutationObserver(sync).observe($('filename'),{childList:true,characterData:true,subtree:true});new MutationObserver(sync).observe($('program-list'),{childList:true});sync();
 const getViewState=()=>({panel:active,tab:active?sets[active].pages.find(id=>!pages[id].node.hidden)??null:null});
 const restoreViewState=state=>{closeContextMenu();if(state?.panel&&sets[state.panel])return open(state.panel,sets[state.panel].pages.includes(state.tab)?state.tab:undefined,{force:true,reason:'project-tab'});return close({force:true,reason:'project-tab'});};
 return {open,close,sync,closeContextMenu,syncRecalculationProgress,getViewState,restoreViewState,showSolidCraftOptions};
}
