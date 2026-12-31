import {installTabletWorkspace} from './tablet.js';
import {recalculationNavigation} from './recalculation-navigation.js';
import {translateText,getLanguage,subscribeLanguage} from '../i18n/i18n.js';

// One XY cutting plane, its filled contour passes and a flat-end cutter.
export function flatFinishIcon(){return '<svg class="flat-finish-icon" viewBox="0 0 32 34" width="32" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 16 16 9 30 16 16 23z M2 16v6l14 7 14-7v-6 M16 23v6" fill="currentColor" fill-opacity=".08"/><path d="M6 16 16 11 26 16 16 21z M10 16 16 13 22 16 16 19z M14 16h4" fill="none"/><path d="M23 2v11h5V2 M23 8h5 M24 11l3-3" fill="none"/><path d="M22 14h7" stroke-width="2"/></svg>';}

// Move the existing controls: one source of state and one handler per CAM action.
export function initWorkspace({leadUI,pluginContext,pluginProject,webActivity,getModelActions=()=>[],isAssembly=()=>false,library,presetLibrary,reachAnalysis,machineLibrary,fixtures,settingsBackup,importModel,getModelSource=()=>({kind:'none',desktop:false,busy:false,canImport:true}),onOpenSolidCraft=()=>{},onExternalNC,onCylinderTrace,onRotaryFinish,onNewOperation,onWorkbenchChange,supportsOperation=()=>true,canCreateOperation=()=>true,getEditingOperation=()=>null,onPanelChange=()=>{},onTabChange=()=>{},beforePanelChange=()=>true,onCalculateProgram=()=>{},onRecalculateOperation=()=>{},onRefreshModel=()=>{},onEditRelief=()=>{},onEditVectorization=()=>{},onExportModel=()=>{},onExportSTEP=()=>{},canRecalculateOperation=()=>true}){
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
 const icons={file:'M5 3h10l6 6v20H5z M15 3v7h6 M9 17h8 M9 22h8',setup:'M16 3 29 10v14L16 31 3 24V10z M3 10l13 7 13-7 M16 17v14',face:'M3 22 16 29 29 22 16 15z M6 15 16 20 26 15 M6 10 16 15 26 10 M16 2v7',adaptive3d:'M4 24c0 4 24 4 24 0s-24-4-24 0 M7 17c0 3 18 3 18 0s-18-3-18 0 M10 10c0 2 12 2 12 0s-12-2-12 0 M16 3v5 M10 10v7 M7 17v7 M22 10v7 M25 17v7',contour:'M16 4a12 12 0 1 0 12 12 M16 8a8 8 0 1 0 8 8 M16 12a4 4 0 1 0 4 4 M16 2v12',rough:'M3 24h26 M6 19h20 M9 14h14 M12 9h8 M16 2v7',scallop:'M3 25q13-25 26 0 M7 25q9-17 18 0 M11 25q5-9 10 0',parallel:'M3 22q6-18 12-3t14-8 M3 28q6-18 12-3t14-8 M3 16q6-18 12-3t14-8',tool:'M12 3h8v15l-4 12-4-12z M12 10h8 M12 17h8',play:'M10 5 27 17 10 29z',export:'M5 4h13l7 7v18H5z M18 4v8h7 M10 21h12 M17 16l5 5-5 5',calc:'M5 3h22v28H5z M9 8h14 M10 15h3 M19 15h3 M10 21h3 M19 21h3',eye:'M2 17q14-19 28 0-14 19-28 0z M21 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0'};
 icons.fourAxis='M8 9h16c6 0 6 15 0 15H8c-6 0-6-15 0-15 M8 9c6 0 6 15 0 15 M1 16.5h4m3 0h4m3 0h4m3 0h4m3 0h2 M17 4c8 2 9 24 0 26m0-5v5l5 1';
 icons.profile='M4 9c0-3 24-3 24 0s-24 3-24 0 M4 16c0-3 24-3 24 0s-24 3-24 0 M4 23c0-3 24-3 24 0s-24 3-24 0 M8 24.7v5h5v-4.5 M19 25.2v4.5h5v-5';
 icons.adaptive2d='M3 5h26v24H3z M17 17c0-2-4-2-4 1s6 5 8 1-1-8-5-8-8 4-8 8 4 7 8 7 10-4 10-10-5-8-10-8';
 icons.vcarve='M5 19h5l6 10 6-10h5 M12 3h8v8l-4 7-4-7z M16 19v4';
 icons.tap='M12 2h8v11l2 2v11l-4 4h-4l-4-4V15l2-2z M10 18l12-3m-12 7l12-3m-12 7l12-3m-10 6l9-2 M16 3v8';
 icons.bore='M7 2h8v19H7z M7 10h8 M7 16l7-6 M9 21l6-5 M4.5 17.8C-2 21 5 25 16 25s14-2.4 14-5-5-4.7-12-5 M2 20v6c0 7 28 7 28 0v-6 M19 5q7 0 8 7 M22 10l5 2 2-5';
 icons.screwSeat='M2 9h7l4 7v12H2z M30 9h-7l-4 7v12h11z M16 3v5m0 3v3m0 3v3m0 3v5 M10 4h12';
 icons.chamfer='M3 28V15h12l6 6v7H3 M16 3h12v5l-6 6-6-6z M13 12l11 11';
 icons.trace='M13 2h6v9l-3 5-3-5z M4 26c5 0 5-7 10-7s5 7 10 7h4 M4 30h24';
 icons.zContour='M16 4a12 4 0 1 1 0 8a12 4 0 1 1 0-8z M16 14a8 3 0 1 1 0 6a8 3 0 1 1 0-6z M16 23a4 2 0 1 1 0 4a4 2 0 1 1 0-4z';
 icons.open='M3 10h10l3 4h13l-4 15H3z M3 22V6h11l4 4h9v4';icons.save='M5 3h20l4 4v24H3V3z M9 3v9h14V3 M8 31V19h16v12 M19 5v5';
 icons.machineA='M3 25H29V30H3Z M4 25V7H10V25M10 11H14V21H10M14 13H24V19H14M28 25V10L24 16 28 21M16 8C21 4 24 8 22 11M19 9L22 11 25 8';
 const icon=name=>name==='flatFinish'?flatFinishIcon():`<svg viewBox="0 0 32 34" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
 const main=q('main'),oldAside=q('main>aside'),header=q('header');
 document.body.classList.add('cad-app');
 q('.header-meta').textContent='MANUFATURA';
 const title=make('span','document-title');title.setAttribute('data-i18n-skip','');header.insertBefore(title,$('header-credit'));
 const ribbon=make('nav','ribbon');ribbon.setAttribute('aria-label','Ferramentas de manufatura');header.after(ribbon);
 const workbench=make('div','workspace-label');
 const switcher=make('button','workbench-switch','<span>MANUFATURA</span><strong data-i18n-skip></strong><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" stroke="currentColor" stroke-width="2" fill="none"/></svg>');
 switcher.type='button';switcher.id='ribbon-four-axis';
 switcher.setAttribute('aria-expanded','false');switcher.setAttribute('aria-controls','workbench-options');
 const options=make('div','workbench-options');options.id='workbench-options';options.hidden=true;
 options.setAttribute('data-i18n-skip','');
 workbench.append(switcher,options);ribbon.append(workbench);
 const modes={
  xyz:'M6 15 21 8 36 15 21 22 6 15V28L21 35 36 28V15M21 22V35M21 2V13M17 9 21 13 25 9',
  indexed:'M4 13 12 8H35L27 13H4V28H27V13M27 28 35 23V8M1 21H13M18 21H24M30 18H40M22 3C29 4 34 12 33 18M29 15 33 19 37 14',
  continuous:'M10 10H32C41 10 41 29 32 29H10C1 29 1 10 10 10C19 10 19 29 10 29M1 20H8M12 20H21M25 20H41M21 4C33 8 33 31 21 35M22 29 20 35 26 36'
 };
 const lockNote=make('p','workbench-lock');lockNote.id='workbench-lock';lockNote.hidden=true;
 const modeButtons=Object.entries(modes).map(([mode,path])=>{
  const b=make('button','workbench-option','<svg viewBox="0 0 42 38" aria-hidden="true"><path d="'+path+'"/></svg><span><strong></strong><span></span></span>');
  b.type='button';b.id='workbench-'+mode;b.dataset.mode=mode;options.append(b);
  b.onclick=()=>{
   showOptions(false);switcher.focus();
   if(pluginHost?.active()){
    pluginHost.restore();
    if(mode===currentWorkbench())return;
   }
   onWorkbenchChange(mode);
  };
  return b;
 });
 options.append(lockNote);
 function showOptions(visible){
  if(visible)activeGrouping?.(false);
  options.hidden=!visible;switcher.setAttribute('aria-expanded',String(visible));
  if(visible)options.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 }
 switcher.onclick=()=>showOptions(options.hidden);
 workbench.onkeydown=e=>{
  if(e.key==='Escape'&&!options.hidden){e.preventDefault();e.stopPropagation();showOptions(false);switcher.focus();}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   if(options.hidden)return showOptions(true);
   const choices=[...options.querySelectorAll('button:enabled')],i=choices.indexOf(document.activeElement),n=choices.length;
   choices[(i+n+(e.key==='ArrowDown'?1:-1))%n].focus();
  }
 };
 workbench.onfocusout=e=>{if(e.relatedTarget&&!workbench.contains(e.relatedTarget))showOptions(false);};
 document.addEventListener('pointerdown',e=>{if(!workbench.contains(e.target))showOptions(false);});
 const dimensions=make('div','workspace-dimensions','<span class="dimensions-order">X × Y × Z <span>· mm</span></span><span class="dimensions-item"><span id="viewport-model-kind">STL</span><strong id="viewport-stl-dimensions">—</strong></span><span class="dimensions-item"><span>Bloco</span><strong id="viewport-stock-dimensions">—</strong></span>');dimensions.id='viewport-dimensions';dimensions.setAttribute('role','group');dimensions.setAttribute('aria-label','Dimensões em milímetros, na ordem X, Y e Z');dimensions.dataset.camHelp='viewport-dimensions';dimensions.tabIndex=0;q('.viewport').prepend(dimensions);
 const group=(label)=>{const g=make('div','ribbon-group');const row=make('div','ribbon-row');g.append(row,make('small','ribbon-caption',label));ribbon.append(g);return row;};
 const command=(parent,label,image,fn)=>{const b=make('button','ribbon-command',icon(image)+`<span>${label}</span>`);b.type='button';b.onclick=fn;parent.append(b);return b;};
 const inspector=make('aside','app-inspector',`<div class="inspector-heading"><strong id="inspector-title"></strong><button id="close-inspector" aria-label="Fechar painel de opções">×</button></div><div class="inspector-tabs" role="tablist" aria-label="Opções do painel"></div><div class="inspector-content"></div>`);inspector.hidden=true;main.append(inspector);
 const content=inspector.querySelector('.inspector-content'),tabs=inspector.querySelector('.inspector-tabs');
 const libraryReturn=make('button','library-return','← Voltar à operação');libraryReturn.id='library-return-operation';libraryReturn.type='button';libraryReturn.hidden=true;libraryReturn.onclick=()=>returnToOperation();inspector.insertBefore(libraryReturn,tabs);
 const pages={};
 function page(id,label,node){const p=make('div','inspector-page');p.id='panel-'+id;p.setAttribute('role','tabpanel');p.setAttribute('aria-label',label);p.hidden=true;p.append(node);content.append(p);pages[id]={label,node:p};}
 const project=make('section','project-files app-settings-panel',`<h2>Configurações do aplicativo</h2><div class="app-preferences"><label>Idioma<select id="settings-language" aria-label="Idioma das configurações"><option value="pt" lang="pt-BR">Português</option><option value="en" lang="en">English</option><option value="es" lang="es">Español</option><option value="de" lang="de">Deutsch</option><option value="it" lang="it">Italiano</option><option value="fr" lang="fr">Français</option><option value="ru" lang="ru">Русский</option><option value="tr" lang="tr">Türkçe</option><option value="pl" lang="pl">Polski</option><option value="zh-TW" lang="zh-TW">繁體中文（台灣）</option></select></label><label data-i18n-skip><span id="default-unit-label"></span><select id="default-unit"></select></label><label class="unit-import-preference" data-i18n-skip><input type="checkbox" id="ask-stl-unit"><span id="ask-stl-unit-label"></span></label><div id="settings-startup"></div></div><div id="settings-backup"></div><div class="project-update-section"><h3>Modelo atual</h3><button id="stl-refresh" type="button">Atualizar modelo atual</button><input id="stl-update-file" class="project-file-input" type="file" accept=".stl,.step,.stp,.ste,.igs,.iges,.obj,.png,.jpg,.jpeg" aria-label="Escolher modelo atualizado"><p id="project-source-label" class="project-source-label"></p></div><div class="project-update-section"><h3>Projeto e recuperação</h3><label>Nome do projeto<input id="project-name" type="text" value="Projeto CAM" maxlength="120"></label><p id="project-summary" class="project-summary" role="status" aria-live="polite"></p><button id="project-save-as" type="button">Salvar projeto como…</button><p id="project-recovery-status" class="project-source-label" role="status" aria-live="polite">Nenhuma cópia local disponível.</p><button id="project-recover" type="button" disabled>Recuperar cópia local</button></div><div hidden><button id="project-save" type="button">Salvar projeto .ofcam</button><button id="project-open" type="button">Abrir projeto</button><input id="project-file" class="project-file-input" type="file" accept=".ofcam,.json,application/json" aria-label="Escolher arquivo de projeto"><button id="program-recalculate" type="button" disabled>Recalcular operações</button></div>`);
 const newProject=make('button','','Novo');newProject.id='project-new';newProject.type='button';project.querySelector('div[hidden]').prepend(newProject);
 page('project','Preferências',project);
 const pluginSettings=make('section','plugin-settings');
 let pluginUI,pluginHost;
 const pluginPreview=globalThis.isSecureContext&&globalThis.location?.origin==='http://127.0.0.1:19109';
 if(!$('portable-rotary')&&(globalThis.__TAURI__?.core?.invoke||globalThis.location?.protocol==='https:'||pluginPreview)){
  page('plugins','Plugins',pluginSettings);
 }
 async function showPlugins(){
  if(pluginUI)return pluginUI.refresh();
  try{
   const {openPluginSettings}=await import('./plugin-settings.js');
   pluginUI??=openPluginSettings(pluginSettings,{getLanguage,subscribeLanguage,pluginContext});
  }catch{pluginSettings.textContent='Plugins · '+translateText('Erro');}
 }
 const recoveryPicker=make('label','project-recovery-picker','Cópia de recuperação<select id="project-recovery-select" aria-label="Cópia de recuperação"><option value="">Cópia mais recente</option></select>');$('project-recovery-status').before(recoveryPicker);
 if(settingsBackup)project.querySelector('#settings-backup').append(settingsBackup.element);
 const mcpHost=make('div','mcp-settings-host');mcpHost.id='mcp-settings-host';mcpHost.hidden=true;
 if(globalThis.__TAURI__?.core?.invoke)page('ai','AI',mcpHost);
 else project.append(mcpHost);
 const settingsButton=make('button','header-settings-button','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3h5l.6 2.4 2 .9 2.2-.7 2.5 4.3-1.7 1.8v2.4l1.7 1.8-2.5 4.3-2.3-.7-2 .9-.5 2.4h-5l-.6-2.4-2-.9-2.2.7-2.5-4.3 1.7-1.8v-2.4L2.2 9.9 4.7 5.6l2.3.7 2-.9z" transform="translate(0 -1)"/><circle cx="12" cy="12" r="3.2"/></svg>');settingsButton.id='app-settings-button';settingsButton.type='button';settingsButton.dataset.panel='project';settingsButton.dataset.camHelp='app-settings';settingsButton.setAttribute('aria-label','Configurações do aplicativo');settingsButton.setAttribute('title','Configurações do aplicativo');settingsButton.setAttribute('aria-expanded','false');settingsButton.setAttribute('aria-controls','panel-project');$('github-project').after(settingsButton);settingsButton.onclick=()=>active==='project'?close():open('project');
 page('model','Modelo',$('file').closest('section'));
 const modelSection=pages.model.node.querySelector('section'),modelUpload=$('file').closest('label'),modelOriginalHint=modelSection.querySelector('.hint');
 modelUpload.hidden=true;if(modelOriginalHint)modelOriginalHint.hidden=true;
 const modelSources=make('div','model-sources'),modelComputer=make('button','model-source-button','Do computador'),modelSolidCraft=make('button','model-source-button','Do SolidCraft');
 modelSources.id='model-source-chooser';modelComputer.id='model-import-computer';modelSolidCraft.id='model-import-solidcraft';modelComputer.type=modelSolidCraft.type='button';modelSources.append(modelComputer,modelSolidCraft);modelSection.prepend(modelSources);
 const modelSolidCraftHost=make('div','model-solidcraft-host');modelSolidCraftHost.id='model-solidcraft-host';modelSolidCraftHost.hidden=true;modelSection.append(modelSolidCraftHost);
 let modelChoice=null,modelSourceContext=null;
 modelComputer.onclick=()=>{const source=getModelSource();if(source.busy||source.canImport===false)return;if(importModel)importModel();else $('file').click();};
 modelSolidCraft.onclick=()=>{const source=getModelSource();if(!source.desktop||source.busy||source.canImport===false)return;showSolidCraftOptions({afterOpen:onOpenSolidCraft});};
 const editRelief=make('button','model-refresh','Editar relevo');
 editRelief.id='model-edit-relief';editRelief.type='button';editRelief.hidden=true;
 editRelief.onclick=()=>{if(!editRelief.disabled)onEditRelief();};
 const reliefHint=make('p','hint','Após alterar o relevo, recalcule os percursos das operações.');
 reliefHint.hidden=true;modelSection.append(editRelief,reliefHint);
 const editVector=make('button','model-refresh','Editar vetorização');
 editVector.id='model-edit-vectorization';editVector.type='button';editVector.hidden=true;
 editVector.onclick=()=>{if(!editVector.disabled)onEditVectorization();};
 const vectorHint=make('p','hint','Após alterar a vetorização, revise as seleções e recalcule os percursos.');
 vectorHint.hidden=true;modelSection.append(editVector,vectorHint);
 const modelRefresh=make('button','model-refresh','Atualizar modelo');modelRefresh.id='model-refresh';modelRefresh.type='button';modelRefresh.dataset.camHelp='stl-refresh';modelRefresh.onclick=()=>{if(!modelRefresh.disabled)onRefreshModel();};pages.model.node.querySelector('section').append(modelRefresh);
 const modelRefreshHint=make('p','hint','Atualizar modelo verifica se o arquivo vinculado mudou. Se estiver igual, os percursos são mantidos. Só pede o arquivo quando não consegue acessá-lo.');pages.model.node.querySelector('section').append(modelRefreshHint);
 const modelExport=make('button','model-export','Exportar STL');modelExport.id='model-export-stl';modelExport.type='button';modelExport.title='Exporta a malha incorporada ao projeto, antes da orientação CAM, sem o bloco ou o zero G54.';modelExport.onclick=()=>{if(!modelExport.disabled)onExportModel();};pages.model.node.querySelector('section').append(modelExport);
 const stepExport=make('button','model-export','Exportar STEP original');stepExport.id='model-export-step';stepExport.type='button';stepExport.hidden=true;stepExport.onclick=()=>onExportSTEP();modelSection.append(stepExport);
 const modelExportHint=make('p','hint','Baixa a malha STL incorporada, antes da orientação CAM. A posição já normalizada pelo aplicativo é mantida; o bloco e o zero G54 não são exportados.');pages.model.node.querySelector('section').append(modelExportHint);
 const modelOrientation=make('button','model-orientation','Orientar peça');modelOrientation.id='model-orientation';modelOrientation.type='button';modelOrientation.onclick=()=>{if(!modelOrientation.disabled)open('setup','orientation');};modelSection.append(modelOrientation);
 const modelStock=make('button','model-orientation','Configurar bloco');modelStock.id='model-configure-stock';modelStock.type='button';modelStock.hidden=true;modelStock.onclick=()=>open('setup','stock');modelSection.append(modelStock);
 function syncModelSource(){
  const source=getModelSource(),context=JSON.stringify([source.key??null,source.kind,!!source.desktop]);if(context!==modelSourceContext){modelSourceContext=context;modelChoice=null;}
  const loaded=source.kind!=='none',vector=['dxf','svg','bitmap'].includes(source.format),cad=source.desktop&&(source.kind==='solidcraft'||!loaded&&modelChoice==='solidcraft');
  modelSources.hidden=loaded;modelSolidCraft.hidden=!source.desktop;modelComputer.disabled=modelSolidCraft.disabled=!!source.busy||source.canImport===false;
  if((typeof isAssembly!=='function'||!isAssembly())&&$('viewport-model-kind'))$('viewport-model-kind').textContent=source.format==='bitmap'?'Vetor':source.format==='image'||source.canEditRelief?'Relevo':source.format?.toUpperCase()??'STL';
  editVector.hidden=vectorHint.hidden=!source.canEditVectorization;
  editVector.disabled=!!source.busy||!source.canEditVectorization;
  editRelief.hidden=reliefHint.hidden=!source.canEditRelief;
  editRelief.disabled=!!source.busy||!source.canEditRelief;
  stepExport.hidden=!source.hasSTEP;stepExport.disabled=!!source.busy;
  modelSolidCraftHost.hidden=!cad;modelRefresh.hidden=modelRefreshHint.hidden=vector||source.internalRelief||source.kind!=='file';modelRefresh.disabled=!!source.busy||!loaded;
  for(const id of ['filename','dimensions'])if($(id))$(id).hidden=!loaded;
  for(const id of ['demo','demo-faces'])if($(id))$(id).hidden=loaded||cad;
  modelExport.hidden=modelExportHint.hidden=modelOrientation.hidden=vector||!loaded;modelExport.disabled=modelOrientation.disabled=!!source.busy||!loaded;
  modelStock.hidden=!vector||!loaded;
  const analyze=$('model-analyze-reach');if(analyze)analyze.hidden=vector||!loaded||ribbon.dataset.workbench==='continuous';
  if(typeof importButton!=='undefined'){
   const label='Importar modelo';importButton.querySelector('span').textContent=label;importButton.dataset.camHelp='import';importButton.setAttribute('aria-label',label);importButton.setAttribute('aria-haspopup',source.desktop&&!loaded?'false':'dialog');importButton.dataset.panel=source.desktop&&!loaded?'model':'';
   importButton.disabled=!!source.busy;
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
 if(leadUI)page('linking','Ligações',leadUI.element);
 pages.heights.node.prepend($('operation-clearance'));
 const strategyPicker=strategy.querySelector('.operation-picker'),strategyName=make('p','operation-strategy-name');strategyName.id='operation-strategy-name';strategyName.hidden=true;strategyName.setAttribute('aria-label','Estratégia da operação');strategyPicker.after(strategyName);
 const operationTools=q('.operation-library'),operationPresets=$('material-presets');strategyName.after(...[$('drill-controls'),operationTools,operationPresets].filter(Boolean));
 const toolWarning=make('p','tool-number-warning');toolWarning.id='tool-number-warning';toolWarning.hidden=true;toolWarning.setAttribute('role','status');toolWarning.setAttribute('aria-live','polite');pages.tool.node.querySelector('h2').after(toolWarning);
 const draft=q('.draft-fields'),save=$('save-operation').parentElement,resultbar=q('.resultbar');
 const operationFooter=make('div','operation-footer');save.prepend($('generate'));save.append($('cancel-calc'),$('discard-edit'));operationFooter.append(draft,$('operation-needs'),save,$('calculation-status'),resultbar,$('planar-wall-warning'),$('limits-result'),$('fixture-planning-warning'),$('contour-result'),$('adaptive3d-result'),$('mesh-result'));if(typeof leadUI!=='undefined'&&leadUI)operationFooter.append(leadUI.warning);inspector.append(operationFooter);operationFooter.hidden=true;
 const exportPanel=q('.export-panel');page('output','G-code',exportPanel);
 const notice=q('.notice');pages.output.node.append(notice);
 const statusbar=make('footer','app-status','<progress id="calculation-progress" max="1" aria-labelledby="calculation-status" hidden></progress>');
 statusbar.append($('status'),$('machining-estimate'));document.body.append(statusbar);
 const tree=make('aside','project-tree',`<div class="tree-heading"><strong>NAVEGADOR</strong><span id="tree-units" data-i18n-skip>mm</span></div><div class="tree-scroll"><details open class="tree-root"><summary>▣ &nbsp; <span id="tree-project-name">Projeto CAM</span></summary>
  <label class="project-unit-row" data-i18n-skip><span id="project-unit-label"></span><select id="project-unit" aria-labelledby="project-unit-label"><option value="mm">mm</option><option value="in">in</option></select></label>
  <ul><li id="configuration-tree"><div id="configuration-list"><div id="configuration-content">
  <span class="tree-static">▧ &nbsp; <span id="tree-post-processor" data-i18n-skip>Mach3</span></span>
  <details open><summary id="tree-models-heading">◈ &nbsp; Modelos</summary><button id="tree-model" class="tree-link"></button></details>
  <button id="tree-setup" class="tree-link">▧ &nbsp; Bloco e orientação</button><button id="tree-origin" class="tree-link">⊙ &nbsp; Origem G54</button>
  <details open id="operations-folder"><summary>≋ &nbsp; Operações <span id="tree-count">0</span></summary><div id="tree-operations"></div></details>
  </div></div></li></ul></details></div><div class="tree-footer"><p>Use Salvar projeto na barra superior para continuar depois ou em outro computador.</p></div>`);
 if(fixtures){const item=make('button','tree-link','▣  Fixadores');item.id='tree-fixtures';item.type='button';item.onclick=()=>open('setup','fixtures');tree.querySelector('#tree-origin').after(item);}
 main.prepend(tree);tree.querySelector('#tree-operations').append($('program-empty'),$('program-list'),$('draft-list'));
 const recalc=make('div','tree-recalculation');recalc.id='tree-recalculation';recalc.append($('program-recalculate'));
 const recalcProgress=make('div','recalc-progress','<progress id="recalc-progress-bar" max="100" value="0" aria-labelledby="recalc-progress-label"></progress><p id="recalc-progress-label" role="status" aria-live="polite">Nenhum recálculo em andamento.</p>');recalcProgress.id='recalc-progress';recalcProgress.hidden=true;tree.querySelector('#tree-operations').append(recalc);
 const recalcDialog=make('dialog','recalc-dialog','<h2 id="recalc-dialog-title">Recalculando percursos</h2><p id="recalc-dialog-count" class="recalc-dialog-count"></p><div class="recalc-dialog-actions"><button id="recalc-dialog-close" type="button">Fechar</button></div>');recalcDialog.id='recalc-dialog';recalcDialog.setAttribute('aria-labelledby','recalc-dialog-title');recalcDialog.setAttribute('aria-describedby','recalc-progress-label');recalcDialog.setAttribute('aria-modal','true');document.body.append(recalcDialog);
 const recalcActions=recalcDialog.querySelector('.recalc-dialog-actions'),recalcClose=$('recalc-dialog-close');recalcDialog.insertBefore(recalcProgress,recalcActions);let recalcState=null,recalcReturnFocus=null;
 const navigation=recalculationNavigation(recalcDialog,()=>{
  closeContextMenu();activeGrouping?.(false);$('project-cancel')?.focus({preventScroll:true});
 });
 const chatFocus=()=>document.activeElement?.closest?.('#agent-chat, #agent-chat-toggle');
 function closeRecalculationProgress({force=false}={}){
  if(recalcState==='running'&&!force)return false;
  if(recalcDialog.open){
   const chat=recalcDialog.dataset.source==='chat';
   const keep=chat&&chatFocus()?document.activeElement:null;
   if(typeof recalcDialog.close==='function')recalcDialog.close();
   else recalcDialog.removeAttribute('open');
   const anchor=keep??recalcReturnFocus;
   recalcReturnFocus=null;
   const available=anchor&&anchor.isConnected!==false&&!anchor.disabled&&!anchor.hidden&&anchor.getClientRects?.().length!==0;
   const target=available?anchor:chat?$('agent-chat-toggle')??$('tree-model'):$('tree-model');
   target?.focus?.({preventScroll:true});
  }
  return true;
 }
 function syncRecalculationProgress(progress,{run,navigate=!!run&&!run.control}={}){
  const previous=recalcState;recalcState=progress?.state??null;
  if(previous==='running'&&recalcState!=='running'){
   navigation.stop();closeContextMenu();activeGrouping?.(false);
  }
  // The existing cancellation control is created after the workspace. Moving
  // it here retains its worker cancellation handler and leaves only one button.
  const cancel=$('project-cancel');if(cancel){if(cancel.parentElement!==recalcActions)recalcActions.prepend(cancel);cancel.hidden=recalcState!=='running';}
  recalcClose.hidden=recalcState==='running';recalcDialog.dataset.state=recalcState??'';
  if(!progress||previous==='running'&&recalcState==='done'&&['chat','external'].includes(recalcDialog.dataset.source)){
   closeRecalculationProgress({force:true});
   return;
  }
  $('recalc-dialog-title').textContent=({running:'Recalculando percursos',done:'Percursos atualizados',error:'Recálculo incompleto',cancelled:'Recálculo cancelado'})[recalcState]??'Recálculo de percursos';
  $('recalc-dialog-count').textContent=progress.completed+' de '+progress.total+(progress.total===1?' operação processada':' operações processadas');
  if(recalcState==='running'&&previous!=='running'){
   const chat=run?.control?.chat===true;
   recalcDialog.dataset.source=chat?'chat':run?.external?'external':'';
   const keep=chat&&chatFocus();
   recalcReturnFocus=document.activeElement;
   if(recalcDialog.open)recalcDialog.close();
   const floating=(chat||navigate)&&navigation.start(chat);
   if(!floating){
    recalcDialog.setAttribute?.('aria-modal','true');
    if(typeof recalcDialog.showModal==='function')recalcDialog.showModal();else recalcDialog.setAttribute('open','');
   }
   const target=keep&&floating?recalcReturnFocus:cancel??recalcClose;
   target.focus({preventScroll:true});
  }else if(previous==='running'&&recalcDialog.open&&!(recalcDialog.dataset.source==='chat'&&chatFocus())){
   recalcClose.focus({preventScroll:true});
  }
 }
 recalcClose.onclick=()=>closeRecalculationProgress();
 recalcDialog.addEventListener('cancel',event=>{event.preventDefault();closeRecalculationProgress();});
 recalcDialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeRecalculationProgress();}});
 const treeMenu=make('div','tree-context-menu');treeMenu.id='tree-context-menu';treeMenu.hidden=true;treeMenu.tabIndex=-1;treeMenu.setAttribute('role','menu');document.body.append(treeMenu);let contextAnchor=null;
 function closeContextMenu(restoreFocus=false){treeMenu.hidden=true;const anchor=contextAnchor;contextAnchor=null;if(restoreFocus&&anchor?.isConnected!==false)anchor?.focus({preventScroll:true});}
 function showContextMenu(event,anchor,kind,id){
  event.preventDefault();closeContextMenu();contextAnchor=anchor;treeMenu.replaceChildren();
  const source=kind==='model'?getModelSource():null;
  const editModel=source?.internalRelief,editDrawing=source?.canEditVectorization;
  const item=make('button','',editDrawing?'Editar vetorização':editModel?'Editar relevo':kind==='model'?'Atualizar modelo':'Atualizar percurso');item.type='button';item.setAttribute('role','menuitem');item.disabled=kind==='model'?$('model-refresh').disabled:!canRecalculateOperation(id);
  item.onclick=()=>{if(item.disabled)return;closeContextMenu(true);if(editDrawing)onEditVectorization();else if(editModel)onEditRelief();else if(kind==='model')onRefreshModel();else onRecalculateOperation(id);};treeMenu.append(item);
  if(kind==='model'&&typeof getModelActions==='function')for(const action of getModelActions()){
   const choice=make('button','');choice.setAttribute('data-i18n-skip','');choice.type='button';choice.textContent=action.label;
   choice.setAttribute('role','menuitem');choice.onclick=()=>{closeContextMenu(true);action.run();};treeMenu.append(choice);
  }
  treeMenu.setAttribute('aria-label',kind==='model'?'Ações do modelo':'Ações da operação');treeMenu.hidden=false;
  const bounds=anchor.getBoundingClientRect(),keyboard=event.type==='keydown',x=keyboard?bounds.left:event.clientX,y=keyboard?bounds.bottom:event.clientY,menuBounds=treeMenu.getBoundingClientRect();treeMenu.style.left=Math.max(4,Math.min(x,window.innerWidth-menuBounds.width-4))+'px';treeMenu.style.top=Math.max(4,Math.min(y,window.innerHeight-menuBounds.height-4))+'px';
  if(item.disabled)treeMenu.focus({preventScroll:true});else item.focus({preventScroll:true});
 }
 function operationContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;const row=event.target.closest('[data-operation-id]');if(!row)return;const id=Number(row.dataset.operationId);if(!Number.isInteger(id))return;showContextMenu(event,row.querySelector('.operation-node')??row,'operation',id);}
 function modelContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;showContextMenu(event,event.currentTarget,'model');}
 $('program-list').addEventListener('contextmenu',operationContextMenu);$('program-list').addEventListener('keydown',operationContextMenu);
 for(const id of ['tree-model','tree-models-heading']){$(id).addEventListener('contextmenu',modelContextMenu);$(id).addEventListener('keydown',modelContextMenu);}
 treeMenu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeContextMenu(true);}else if(event.key==='Tab')closeContextMenu();else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const choices=[...treeMenu.querySelectorAll('button:not(:disabled)')],n=choices.length;if(!n)return;
   const index=event.key==='Home'?0:event.key==='End'?n-1:(choices.indexOf(document.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;
   choices[index].focus({preventScroll:true});}});
 document.addEventListener('pointerdown',event=>{if(!treeMenu.contains(event.target))closeContextMenu();});document.addEventListener('scroll',()=>closeContextMenu(),true);window.addEventListener('resize',()=>closeContextMenu());window.addEventListener('blur',()=>closeContextMenu());
 const autosaveStatus=tree.querySelector('.tree-footer p');autosaveStatus.id='project-autosave-status';autosaveStatus.setAttribute('role','status');autosaveStatus.setAttribute('aria-live','polite');autosaveStatus.textContent='Salve o projeto para ativar a proteção automática.';
 const programSummary=$('program-summary');pages.output.node.append(programSummary,$('draft-excluded'),$('export-program'),$('clear-program'));
 const manualNote=q('.program-panel>.hint:last-child');if(manualNote)pages.output.node.append(manualNote);
 const simulation=q('.simulation-panel');page('simulation','Simulação',simulation);simulation.querySelector('.sim-controls').prepend($('simulate-program'));
 // The empty old containers can now be removed without dropping any inputs.
 oldAside.remove();q('.program-panel').remove();q('.bottom').remove();
 const locked=$('setup-locked'); // Was in the old sidebar: recreate its status in setup.
 if(!locked){const note=make('p','setup-locked','Origem, bloco e orientação são compartilhados. Alterações deixam os percursos pendentes de recálculo.');note.id='setup-locked';note.hidden=!$('file').disabled;pages.orientation.node.prepend(note);}
 const sets={reach:{title:'Alcance da ferramenta',pages:['reach']},project:{title:'Configurações do aplicativo',pages:['project',...(pages.ai?['ai']:[]),...(pages.plugins?['plugins']:[])]},model:{title:'Importar modelo',pages:['model']},setup:{title:'Configuração da montagem',pages:['orientation','origin','stock',...(fixtures?['fixtures']:[]),...(machineLibrary?['machine']:[])]},operation:{title:'Operação de usinagem',pages:['strategy','tool','area','heights']},simulation:{title:'Simulação de usinagem',pages:['simulation']},output:{title:'Programa NC',pages:['output']},library:{title:'Biblioteca de ferramentas e presets',pages:presetLibrary?['library','presetlibrary']:['library']}};
 let active=null,returnFocus=null,libraryReturnContext=false;
 function syncStrategyPresentation(){const name=getEditingOperation(),saved=typeof name==='string'&&name.length>0;strategyPicker.hidden=saved;strategyName.hidden=!saved;strategyName.textContent=saved?name:'';}
 function returnToOperation(){if(!libraryReturnContext||!['library','setup'].includes(active))return false;const tab=libraryReturnContext.activeTab;return open('operation',tab,{reason:'return-operation',afterOpen:()=>$('tab-'+tab).focus({preventScroll:true})});}
 function selectTab(id,{force=false}={}){
  if(id==='plugins')void showPlugins();
  if(typeof isAssembly==='function'&&isAssembly()&&id==='orientation')id='stock';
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
 function canLeave(next,options,resume){
  if(options.force||active===null||active===next)return true;
  // A live machine form may move to classic Setup while an operation is being edited.
  const current=active==='setup'&&libraryReturnContext?'library':active;
  if(current==='library'&&presetLibrary?.hasUnsavedChanges?.())selectTab('presetlibrary',{force:true});
  const allowed=beforePanelChange(next,{current,reason:options.reason??(next===null?'close':'switch'),resume})!==false;
  if(!allowed&&current==='library')showPresetReview();
  return allowed;
 }
 function close(options={}){if(!canLeave(null,options,()=>close({...options,force:true})))return false;pauseSimulation();inspector.hidden=true;main.classList.remove('inspector-open');active=null;libraryReturnContext=false;libraryReturn.hidden=true;for(const b of ribbon.querySelectorAll('[data-panel][aria-expanded]'))b.setAttribute('aria-expanded','false');$('app-settings-button')?.setAttribute('aria-expanded','false');returnFocus?.focus({preventScroll:true});onPanelChange(null);return true;}
 function operationPages(){
  return ['strategy','tool','area','heights',...(leadUI?.available()?['linking']:[])];
 }
 function syncLinkingTab(){
  if(active!=='operation'||!leadUI||!!$('tab-linking')===leadUI.available())return;
  const current=sets.operation.pages.find(id=>!pages[id].node.hidden);
  open('operation',current==='linking'?'strategy':current,{force:true});
 }
 function drawPanelTabs(set,selected){
  tabs.replaceChildren();
  for(const id of set.pages){
   const b=make('button','',pages[id].label);
   b.dataset.page=id;
   b.id='tab-'+id;
   b.setAttribute('role','tab');
   b.setAttribute('aria-controls',pages[id].node.id);
   b.setAttribute('aria-selected',String(id===selected));
   b.tabIndex=id===selected?0:-1;
   pages[id].node.setAttribute('aria-labelledby',b.id);
   b.onclick=()=>selectTab(id);
   b.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();
    const count=set.pages.length;
    const next=(set.pages.indexOf(id)+(e.key==='ArrowRight'?1:-1)+count)%count;
    const index=e.key==='Home'?0:e.key==='End'?count-1:next;
    if(selectTab(set.pages[index])!==false)tabs.children[index].focus();
   };
   tabs.append(b);
  }
 }
 // Change only the navigation. Never reload a form or discard an edit on resize.
 function setTabletLibrary(tablet){
  if(!pages.machine)return;
  const owner=tablet?'library':'setup';
  const previous=tablet?'setup':'library';
  if(sets[owner].pages.includes('machine'))return;
  const shown=active==='library'||active==='setup';
  const selected=shown&&sets[active].pages.find(id=>!pages[id].node.hidden);
  sets[previous].pages=sets[previous].pages.filter(id=>id!=='machine');
  sets[owner].pages.push('machine');
  sets.library.title=tablet?'Biblioteca':'Biblioteca de ferramentas e presets';
  if(!shown)return;
  if(selected==='machine'&&active!==owner){
   active=owner;
   for(const b of ribbon.querySelectorAll('[data-panel]'))b.setAttribute('aria-expanded',String(b.dataset.panel===active));
   onPanelChange(active);
  }
  $('inspector-title').textContent=sets[active].title;
  drawPanelTabs(sets[active],selected);
 }
 function open(which,tab,options={}){
  if(tab==='machine'&&pages.machine)which=sets.library.pages.includes('machine')?'library':'setup';
  if(which==='operation'&&pages.linking){
   sets.operation.pages=operationPages();
   if(tab==='linking'&&!sets.operation.pages.includes(tab))tab='strategy';
  }
  if(which==='setup'&&!tab&&ribbon.dataset.workbench!=='xyz')tab='stock';
  if(typeof isAssembly==='function'&&isAssembly()){
   if(which==='model'||which==='setup'&&(!tab||tab==='orientation')){which='setup';tab='stock';}
  }
  if(!canLeave(which,options,()=>open(which,tab,{...options,force:true})))return false;if(which!==active)pauseSimulation();if(typeof reachReturn!=='undefined'&&reachReturn){if(which==='reach'&&active!=='reach')reachReturnContext=active==='operation'?(sets.operation.pages.find(id=>!pages[id].node.hidden)||'strategy'):false;reachReturn.hidden=which!=='reach'||!reachReturnContext;if(which==='reach')reachAnalysis.refresh();}if(which==='library'){if(active!=='library'&&!libraryReturnContext)libraryReturnContext=active==='operation'?{activeTab:tab==='presetlibrary'||pages.strategy.node.hidden===false?'strategy':'tool'}:false;}else if(active!=='setup'||which!=='setup')libraryReturnContext=false;libraryReturn.hidden=!libraryReturnContext;const set=sets[which];returnFocus=document.activeElement;active=which;inspector.hidden=false;main.classList.add('inspector-open');$('inspector-title').textContent=set.title;operationFooter.hidden=which!=='operation';syncStrategyPresentation();content.scrollTop=0;drawPanelTabs(set,tab);selectTab(tab??set.pages[0]);for(const b of ribbon.querySelectorAll('[data-panel]'))b.setAttribute('aria-expanded',String(b.dataset.panel===which));$('app-settings-button')?.setAttribute('aria-expanded',String(which==='project'));onPanelChange(which);options.afterOpen?.();return true;}
 function panelCommand(parent,label,image,panel,beforeAction){const b=command(parent,label,image,()=>{beforeAction?.();return active===panel?close():open(panel);});b.dataset.panel=panel;b.dataset.camHelp=({setup:'setup',library:'library',simulation:'simulation',output:'output',project:'project',reach:'analyze-reach'})[panel];b.setAttribute('aria-expanded','false');return b;}
 let activeGrouping=null;
 function ribbonGrouping(parent,key,label,addPrimary,addChoices){
  const grouping=make('div','ribbon-split'),menu=make('div','ribbon-split-menu');
  const toggle=make('button','ribbon-split-toggle','<span aria-hidden="true">▾</span>');
  menu.id='ribbon-'+key+'-menu';
  toggle.type='button';
  toggle.setAttribute('aria-label',label);
  toggle.setAttribute('aria-controls',menu.id);
  let pinned=false;
  function show(visible){
   if(visible&&(grouping.hidden||toggle.disabled))return;
   if(visible&&activeGrouping!==show){activeGrouping?.(false);activeGrouping=show;}
   if(!visible){pinned=false;if(activeGrouping===show)activeGrouping=null;}
   menu.hidden=!visible;
   if(visible){
    menu.style.translate='';
    const right=menu.getBoundingClientRect().right;
    const overflow=right+8-document.documentElement.clientWidth;
    if(overflow>0)menu.style.translate=-overflow+'px';
   }
   toggle.setAttribute('aria-expanded',String(visible));
  }
  const primary=addPrimary(grouping,()=>show(false));
  grouping.append(toggle,menu);
  parent.append(grouping);
  const choices=addChoices(menu,()=>{if(!grouping.hidden)toggle.focus();show(false);});
  show(false);
  grouping.onpointerenter=e=>{if(e.pointerType==='mouse')show(true);};
  grouping.onpointerleave=()=>{if(!pinned&&!menu.contains(document.activeElement))show(false);};
  toggle.onclick=()=>{pinned=!pinned;show(pinned);};
  grouping.onkeydown=e=>{
   if(e.key==='Escape'&&!menu.hidden){e.preventDefault();show(false);toggle.focus();}
   if(e.key==='ArrowDown'&&(e.target===toggle||e.target===primary)){
    e.preventDefault();pinned=true;show(true);choices.find(button=>!button.hidden&&!button.disabled)?.focus();
   }
  };
  grouping.onfocusout=e=>{if(e.relatedTarget&&!grouping.contains(e.relatedTarget))show(false);};
  document.addEventListener('pointerdown',e=>{if(!grouping.contains(e.target))show(false);});
 }
 const fileCommands=group('ARQUIVO');
 for(const [id,label,image] of [['project-open','Abrir projeto','open'],['project-save','Salvar projeto','save']]){
  const source=$(id),isSave=id==='project-save',button=command(fileCommands,label,image,()=>{if(!source.disabled)source.click();});button.id='ribbon-'+id;button.dataset.camHelp=isSave?'project':id;button.setAttribute('aria-label',label);button.setAttribute('aria-haspopup','dialog');
  const syncFileCommand=()=>{button.disabled=source.disabled;};new MutationObserver(syncFileCommand).observe(source,{attributes:true,attributeFilter:['disabled']});syncFileCommand();
 }
 const importButton=command(fileCommands,'Importar modelo','file',()=>{const source=getModelSource();if(source.busy)return;if(source.kind==='none'&&source.desktop){open('model',undefined,{afterOpen:syncModelSource});return;}if(importModel)importModel();else $('file').click();});importButton.id='ribbon-model';importButton.dataset.camHelp='import';importButton.setAttribute('aria-haspopup','dialog');
 const syncImport=()=>syncModelSource();new MutationObserver(syncImport).observe($('file'),{attributes:true,attributeFilter:['disabled']});syncImport();
 const preparation=group('PREPARAÇÃO');
 panelCommand(preparation,'Configuração','setup','setup');
 const machineButton=machineLibrary&&command(preparation,'Máquinas','machineA',()=>open('setup','machine'));
 if(machineButton)machineButton.classList.add('rotary-machine-shortcut');
 const libraryCommands=group('BIBLIOTECA');
 if(presetLibrary||machineLibrary)ribbonGrouping(libraryCommands,'tools','Agrupamento de ferramentas',
  (parent,closeGrouping)=>panelCommand(parent,'Ferramentas','tool','library',closeGrouping),
  (menu,choose)=>{
   const buttons=[];
   if(presetLibrary){
    const presets=command(menu,'Presets','calc',()=>{choose();open('library','presetlibrary');});
    presets.dataset.camHelp='preset-library';buttons.push(presets);
   }
   if(machineLibrary)buttons.push(command(menu,'Máquinas','setup',()=>{choose();open('setup','machine');}));
   return buttons;
  });
 else panelCommand(libraryCommands,'Ferramentas','tool','library');
 const strategySync=[];
 const ops=group('OPERAÇÕES');ops.id='workbench-operations';
 // A tab can enter the simultaneous workspace before it has a toolpath.
 // Once a cylinder is defined, its geometry determines the available commands.
 let rotaryMode=null,preferContinuous=false;
 const currentWorkbench=()=>rotaryMode==='indexed'?'indexed':rotaryMode||preferContinuous?'continuous':'xyz';
 const rotaryCommands=new Map([
  ['rough',{source:'model',icon:'adaptive3d'}],['model',{source:'model',icon:'parallel'}],
  ['relief',{source:'relief',icon:'scallop'}],['trace',{source:'trace',icon:'trace'}]
 ]);
 function rotaryActionAllowed(key){
  if(currentWorkbench()!=='continuous'||isAssembly())return false;
  const source=getModelSource();
  const kind=rotaryMode||(source.kind==='none'?null:source.vector?'trace':source.format==='image'||source.internalRelief?'relief':'model');
  const command=rotaryCommands.get(key);
  return !!command&&(!kind||kind===command.source);
 }
 function syncWorkbench(){
  const mode=currentWorkbench();
  if(ribbon.dataset.workbench!==mode)ribbon.dataset.workbench=mode;
  if(machineButton)machineButton.hidden=mode==='xyz';
  const imported=getModelSource().imported;
  for(const id of ['demo-contours','demo-adaptive3d'])if($(id))$(id).hidden=!!imported||mode!=='xyz';
  const locked=!!imported;
  lockNote.hidden=!locked;
  const visual=pluginHost?.active();
  for(const b of modeButtons){
   b.setAttribute('aria-pressed',String(!visual&&b.dataset.mode===mode));
   b.disabled=locked&&(b.dataset.mode==='xyz')!==(mode==='xyz');
   if(b.disabled)b.setAttribute('aria-describedby',lockNote.id);else b.removeAttribute('aria-describedby');
  }
  const selected=$('workbench-'+mode);
  const caption=switcher.querySelector('strong'),label=visual?.name??selected.querySelector('strong').textContent;
  if(caption.textContent!==label)caption.textContent=label;
  switcher.title=visual?visual.name+' · '+visual.id:selected.querySelector('span span').textContent;

  for(const fn of strategySync)fn();
 }
 function setWorkbench(mode){
  preferContinuous=mode==='continuous';
  showOptions(false);syncWorkbench();
 }
 function setRotaryMode(mode){
  rotaryMode=mode;
  if(mode)preferContinuous=mode!=='indexed';
  syncWorkbench();
 }
 // Indexed cuts use the same solid strategies at a fixed A angle.
 const indexedOperations=new Set(['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']);
 const planarOperations=new Set([...indexedOperations,'trace','vcarve','bore','thread','chamfer','screwSeat','tap']);
 function available(op){
  const mode=currentWorkbench();
  return mode!=='continuous'&&(mode==='indexed'?indexedOperations:planarOperations).has(op)&&supportsOperation(op);
 }
 const canStart=op=>available(op)&&canCreateOperation(op);
 function strategyButton(parent,op,label,image,beforeAction){
  const source=q('[data-op="'+op+'"]'),button=command(parent,label,image,()=>{if(!canStart(op))return;beforeAction?.();showPresetReview();const resume=()=>open('operation',undefined,{force:true});if(onNewOperation)onNewOperation(op,resume);else if(!source.disabled)open('operation',undefined,{afterOpen:()=>{if(!source.disabled)source.click();}});showPresetReview();});button.dataset.camHelp=op;
  const syncStrategy=()=>{
   const show=available(op);
   // Rotary editors still trigger the underlying planar command internally.
   source.hidden=button.hidden=!show;
   button.disabled=!show||!canCreateOperation(op);
  };
  strategySync.push(syncStrategy);const observer=new MutationObserver(syncStrategy);observer.observe(source,{attributes:true,attributeFilter:['disabled']});observer.observe($('generate'),{attributes:true,attributeFilter:['disabled']});syncStrategy();
  return button;
 }
 strategyButton(ops,'face','Faceamento','face');
 strategyButton(ops,'contours2d','Desbaste 2D','flatFinish');
 let traceCommand;
 ribbonGrouping(ops,'engraving','Agrupamento de gravação',
  (parent,closeGrouping)=>strategyButton(parent,'vcarve','Entalhe em V','vcarve',closeGrouping),
  (menu,choose)=>{
   traceCommand=strategyButton(menu,'trace','Gravação em Linha','trace',choose);
   return [traceCommand];
  });
 const engravingMenu=$('ribbon-engraving-menu'),engraving=engravingMenu.parentElement;
 strategySync.push(()=>{
  // With only open strokes, expose Trace directly instead of an empty split button.
  engraving.hidden=!available('vcarve');
  const traceOnly=engraving.hidden&&available('trace');
  if(traceOnly&&traceCommand.parentElement!==ops)ops.insertBefore(traceCommand,engraving);
  if(!traceOnly&&traceCommand.parentElement===ops)engravingMenu.append(traceCommand);
 });
 ribbonGrouping(ops,'contours','Agrupamento de contornos',
  (parent,closeGrouping)=>strategyButton(parent,'profile2d','Contorno 2D','profile',closeGrouping),
  (menu,choose)=>[strategyButton(menu,'chamfer','Chanfro 2D','chamfer',choose)]);
 const contourGroup=$('ribbon-contours-menu').parentElement;
 strategySync.push(()=>{
  contourGroup.hidden=!available('profile2d')&&!available('chamfer');
  contourGroup.querySelector('.ribbon-split-toggle').hidden=!available('chamfer');
 });
 for(const [op,label,image] of [['adaptive3d','Desbaste 3D','adaptive3d'],['parallel','Paralelo 3D','parallel'],['zContour','Contorno 3D em Z','zContour'],['scallop','Crista Constante','scallop']])strategyButton(ops,op,label,image);
 ribbonGrouping(ops,'holes','Agrupamento de furação',
  (parent,closeGrouping)=>strategyButton(parent,'drill','Furação','tool',closeGrouping),
  (menu,choose)=>[strategyButton(menu,'bore','Fresamento de furos','bore',choose),strategyButton(menu,'screwSeat','Alojamentos de parafusos','screwSeat',choose),strategyButton(menu,'thread','Rosqueamento com fresa','tool',choose),strategyButton(menu,'tap','Rosqueamento com macho','tap',choose)]);
 const holeMenu=$('ribbon-holes-menu'),holeGroup=holeMenu.parentElement;
 strategySync.push(()=>{
  holeGroup.hidden=!['drill','bore','thread','screwSeat','tap'].some(available);
  holeGroup.querySelector('.ribbon-split-toggle').hidden=!available('bore')&&!available('thread')&&!available('screwSeat')&&!available('tap');
 });
 for(const [mode,{icon:image}] of rotaryCommands){
  const button=command(ops,'',image,()=>{
   if(!rotaryActionAllowed(mode))return;
   if(mode==='trace')onCylinderTrace();else onRotaryFinish(mode);
  });
  button.id='ribbon-active-'+mode;button.dataset.rotaryAction=mode;button.setAttribute('data-i18n-skip','');
  strategySync.push(()=>{
   button.hidden=!rotaryActionAllowed(mode);
   button.disabled=button.hidden||getModelSource().busy;
  });
 }
 const actions=group('AÇÕES');
 ribbonGrouping(actions,'actions','Agrupamento de simulação',
  (parent,closeGrouping)=>panelCommand(parent,'Simular','play','simulation',closeGrouping),
  (menu,choose)=>{
   const buttons=[];
   if(reachAnalysis){
    const inspect=panelCommand(menu,'Analisar alcance','tool','reach',choose);
    inspect.setAttribute('aria-label','Analisar alcance da ferramenta');inspect.id='ribbon-analyze-reach';buttons.push(inspect);
    // The reach map only inspects a stationary mesh along Z.
    strategySync.push(()=>{inspect.hidden=!available('parallel');});
   }
   const calculate=command(menu,'Calcular','calc',()=>{choose();onCalculateProgram();});
   calculate.dataset.camHelp='calculate';buttons.push(calculate);
   if(onExternalNC){
    const preview=command(menu,'','play',()=>{choose();onExternalNC();});
    preview.id='ribbon-rotary-nc';
    preview.setAttribute('data-i18n-skip','');
    const labels=['Visualizar NC rotativo','Preview rotary NC','Ver NC rotativo','Rotations-NC ansehen',
     'Anteprima NC rotativo','Aperçu CN rotatif','Просмотр поворотной УП','Döner NC önizlemesi','Podgląd obrotowego NC','預覽旋轉軸 NC'];
    const refresh=()=>{preview.querySelector('span').textContent=labels[['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(getLanguage())]??labels[1];};
    refresh();
    subscribeLanguage(refresh);
    buttons.push(preview);
   }
   return buttons;
  });
 panelCommand(group('PROGRAMA NC'),'Pós-processar','export','output');
 $('close-inspector').onclick=()=>close();
 $('tree-model').onclick=()=>open('model',undefined,{afterOpen:syncModelSource});$('tree-setup').onclick=()=>open('setup',getModelSource().format==='dxf'?'stock':undefined);$('tree-origin').onclick=()=>open('setup','origin');
 $('save-operation').addEventListener('click',()=>{if($('calculation-status').dataset.kind==='success'&&($('status').dataset.sourceText??$('status').textContent).startsWith('Operação salva'))close({force:true,reason:'saved'});});
 for(const id of ['pick-zero-from-panel','view-limits'])$(id).addEventListener('click',()=>{
  if(id!=='pick-zero-from-panel'||!document.body?.classList?.contains('tablet'))close({force:true,reason:'pick'});
 });
 $('pick-zero').addEventListener('click',()=>{if(window.innerWidth<1000&&!document.body?.classList?.contains('tablet'))close({force:true,reason:'pick'});});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!$('modal').open&&!$('asm-pack-dialog')?.open&&!inspector.hidden)close();});
 function sync(){syncWorkbench();syncStrategyPresentation();syncModelSource();const name=$('filename').textContent,projectName=$('project-name').value.trim()||translateText('Projeto CAM');title.textContent=projectName+' · '+name;title.title=title.textContent;$('tree-project-name').textContent=projectName;$('tree-project-name').title=projectName;$('tree-model').textContent='◈  '+name;$('tree-model').title=name;$('tree-count').textContent=$('program-list').children.length;}
 $('project-name').addEventListener('input',sync);
 new MutationObserver(sync).observe($('filename'),{childList:true,characterData:true,subtree:true});new MutationObserver(sync).observe($('program-list'),{childList:true});sync();
 if(pages.plugins){
  const connect=async()=>{
   try{
    const {connectPluginUI}=await import('./plugin-service.js');
    pluginHost=connectPluginUI({pluginContext,pluginProject,getLanguage,subscribeLanguage,ribbon,options,switcher,showOptions,syncWorkbench,
     tree:tree.querySelector('.tree-scroll'),closeNative:()=>activeGrouping?.(false),
     targets:{project:fileCommands,model:preparation,operations:ops,inspect:actions,tools:libraryCommands}});
   }catch{} // Storage or an optional asset must never block the manual editor.
  };
  if(window.requestIdleCallback)window.requestIdleCallback(connect,{timeout:2000});else setTimeout(connect,100);
 }
 queueMicrotask(()=>installTabletWorkspace({doc:document,ribbon,tree,inspector,fileCommands,ops,actions,libraryCommands,
  translate:translateText,subscribe:subscribeLanguage,setTabletLibrary,webActivity}));
 const getViewState=()=>({workbench:currentWorkbench(),pluginWorkbench:pluginHost?.current(),panel:active,tab:active?sets[active].pages.find(id=>!pages[id].node.hidden)??null:null});
 const restoreViewState=state=>{
  closeContextMenu();
  sets.operation.pages=operationPages();
  setWorkbench(state?.workbench);
  pluginHost?.restore(state?.pluginWorkbench);
  if(!state?.panel||!sets[state.panel])return close({force:true,reason:'project-tab'});
  const machine=state.tab==='machine'&&pages.machine;
  const tab=machine||sets[state.panel].pages.includes(state.tab)?state.tab:undefined;
  return open(state.panel,tab,{force:true,reason:'project-tab'});
 };
 return {open,close,sync,syncLinkingTab,setWorkbench,currentWorkbench,setRotaryMode,rotaryActionAllowed,closeContextMenu,syncRecalculationProgress,getViewState,restoreViewState,showSolidCraftOptions,reviewExternal:op=>pluginHost?.review(op),resetPluginView:()=>pluginHost?.restore()};
}
