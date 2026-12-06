// Move the existing controls: one source of state and one handler per CAM action.
export function initWorkspace({library,presetLibrary,importModel,onNewOperation,canCreateOperation=()=>true,getEditingOperation=()=>null,onPanelChange=()=>{},onTabChange=()=>{},beforePanelChange=()=>true,onCalculateProgram=()=>{},onRecalculateOperation=()=>{},onRefreshModel=()=>{},onExportModel=()=>{},canRecalculateOperation=()=>true}){
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
 const icons={file:'M5 3h10l6 6v20H5z M15 3v7h6 M9 17h8 M9 22h8',setup:'M16 3 29 10v14L16 31 3 24V10z M3 10l13 7 13-7 M16 17v14',face:'M3 22 16 29 29 22 16 15z M6 15 16 20 26 15 M6 10 16 15 26 10 M16 2v7',adaptive3d:'M4 24c0 4 24 4 24 0s-24-4-24 0 M7 17c0 3 18 3 18 0s-18-3-18 0 M10 10c0 2 12 2 12 0s-12-2-12 0 M16 3v5 M10 10v7 M7 17v7 M22 10v7 M25 17v7',contour:'M16 4a12 12 0 1 0 12 12 M16 8a8 8 0 1 0 8 8 M16 12a4 4 0 1 0 4 4 M16 2v12',rough:'M3 24h26 M6 19h20 M9 14h14 M12 9h8 M16 2v7',parallel:'M3 22q6-18 12-3t14-8 M3 28q6-18 12-3t14-8 M3 16q6-18 12-3t14-8',tool:'M12 3h8v15l-4 12-4-12z M12 10h8 M12 17h8',play:'M10 5 27 17 10 29z',export:'M5 4h13l7 7v18H5z M18 4v8h7 M10 21h12 M17 16l5 5-5 5',calc:'M5 3h22v28H5z M9 8h14 M10 15h3 M19 15h3 M10 21h3 M19 21h3',eye:'M2 17q14-19 28 0-14 19-28 0z M21 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0'};
 icons.profile='M5 5h22v24H5z M9 1v8 M23 1v8 M1 13h8 M23 21h8 M9 25v8 M23 25v8';
 icons.open='M3 10h10l3 4h13l-4 15H3z M3 22V6h11l4 4h9v4';icons.save='M5 3h20l4 4v24H3V3z M9 3v9h14V3 M8 31V19h16v12 M19 5v5';
 const icon=name=>`<svg viewBox="0 0 32 34" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
 const main=q('main'),oldAside=q('main>aside'),header=q('header');
 document.body.classList.add('cad-app');
 q('.header-meta').innerHTML='MANUFATURA <span class="badge">OFICINA CAM 0.82</span>';
 const title=make('span','document-title');header.insertBefore(title,$('header-credit'));
 const ribbon=make('nav','ribbon','<div class="workspace-label">MANUFATURA<small>Fresagem · 3 eixos</small></div>');ribbon.setAttribute('aria-label','Ferramentas de manufatura');header.after(ribbon);
 const dimensions=make('div','workspace-dimensions','<span class="dimensions-order">X × Y × Z <span>· mm</span></span><span class="dimensions-item"><span>STL</span><strong id="viewport-stl-dimensions">—</strong></span><span class="dimensions-item"><span>Bloco</span><strong id="viewport-stock-dimensions">—</strong></span>');dimensions.id='viewport-dimensions';dimensions.setAttribute('role','group');dimensions.setAttribute('aria-label','Dimensões em milímetros, na ordem X, Y e Z');dimensions.dataset.camHelp='viewport-dimensions';dimensions.tabIndex=0;q('.viewport').prepend(dimensions);
 const group=(label)=>{const g=make('div','ribbon-group');const row=make('div','ribbon-row');g.append(row,make('small','ribbon-caption',label));ribbon.append(g);return row;};
 const command=(parent,label,image,fn)=>{const b=make('button','ribbon-command',icon(image)+`<span>${label}</span>`);b.type='button';b.onclick=fn;parent.append(b);return b;};
 const inspector=make('aside','app-inspector',`<div class="inspector-heading"><strong id="inspector-title"></strong><button id="close-inspector" aria-label="Fechar painel de opções">×</button></div><div class="inspector-tabs" role="tablist" aria-label="Opções do painel"></div><div class="inspector-content"></div>`);inspector.hidden=true;main.append(inspector);
 const content=inspector.querySelector('.inspector-content'),tabs=inspector.querySelector('.inspector-tabs');
 const libraryReturn=make('button','library-return','← Voltar à operação');libraryReturn.id='library-return-operation';libraryReturn.type='button';libraryReturn.hidden=true;libraryReturn.onclick=()=>returnToOperation();inspector.insertBefore(libraryReturn,tabs);
 const pages={};
 function page(id,label,node){const p=make('div','inspector-page');p.id='panel-'+id;p.setAttribute('role','tabpanel');p.setAttribute('aria-label',label);p.hidden=true;p.append(node);content.append(p);pages[id]={label,node:p};}
 const project=make('section','project-files',`<h2>Arquivo de projeto</h2><label>Nome do projeto<input id="project-name" maxlength="120" value="Projeto CAM" autocomplete="off"></label><p class="hint">O arquivo .ofcam inclui a malha completa do STL, a montagem, as operações e as fresas. Leve somente o .ofcam para outro computador: a peça abre sem procurar o STL original.</p><div class="project-file-actions"><button id="project-save" type="button">Salvar projeto .ofcam</button><button id="project-open" type="button">Abrir projeto</button></div><input id="project-file" class="project-file-input" type="file" accept=".ofcam,.json,application/json" aria-label="Escolher arquivo de projeto"><p id="project-summary" class="project-summary" role="status" aria-live="polite">Salve o projeto para manter seu trabalho.</p><div class="project-update-section"><h3>Modelo STL</h3><p id="project-source-label" class="project-source-label">O modelo é incluído no arquivo de projeto.</p><button id="stl-refresh" type="button">Atualizar STL</button><input id="stl-update-file" class="project-file-input" type="file" accept=".stl" aria-label="Escolher STL atualizado"><p class="hint">Opcional: verifica se o STL original mudou. O projeto abre e funciona com o modelo incorporado mesmo sem o original. Se pedir um arquivo, é apenas para atualizar a peça; uma alteração deixa os percursos pendentes.</p></div><div class="project-update-section"><h3>Percursos das operações</h3><button id="program-recalculate" type="button" disabled>Recalcular operações</button><p class="hint">Ao abrir um projeto ou confirmar alterações no STL, recalcule os percursos antes de simular ou exportar o programa. As regiões reconhecidas são preservadas. Se alguma não puder ser confirmada, revise a seleção na aba Geometria antes de recalcular.</p></div>`);
 page('project','Projeto',project);
 const saveAs=make('button','','Salvar como…');saveAs.id='project-save-as';saveAs.type='button';project.querySelector('.project-file-actions').append(saveAs);
 const recovery=make('div','project-update-section','<h3>Recuperação do trabalho</h3><p id="project-recovery-status" class="project-source-label" role="status" aria-live="polite">Após salvar pela primeira vez, as alterações serão protegidas automaticamente neste navegador.</p><button id="project-recover" type="button" hidden>Recuperar cópia local</button><p class="hint">A cópia de recuperação pertence a este navegador. Para levar o trabalho a outro computador, use o arquivo .ofcam.</p>');project.append(recovery);
 page('model','Arquivo STL',$('file').closest('section'));
 const modelRefresh=make('button','model-refresh','Atualizar modelo');modelRefresh.id='model-refresh';modelRefresh.type='button';modelRefresh.dataset.camHelp='stl-refresh';modelRefresh.onclick=()=>{if(!modelRefresh.disabled)onRefreshModel();};pages.model.node.querySelector('section').append(modelRefresh);
 const modelRefreshHint=make('p','hint','Atualizar modelo verifica se o STL vinculado mudou. Se estiver igual, os percursos são mantidos. Só pede o arquivo quando não consegue acessá-lo.');pages.model.node.querySelector('section').append(modelRefreshHint);
 const modelExport=make('button','model-export','Exportar STL');modelExport.id='model-export-stl';modelExport.type='button';modelExport.title='Exporta a malha incorporada ao projeto, antes da orientação CAM, sem o bloco ou o zero G54.';modelExport.onclick=()=>{if(!modelExport.disabled)onExportModel();};pages.model.node.querySelector('section').append(modelExport);
 const modelExportHint=make('p','hint','Baixa a malha STL incorporada, antes da orientação CAM. A posição já normalizada pelo aplicativo é mantida; o bloco e o zero G54 não são exportados.');pages.model.node.querySelector('section').append(modelExportHint);
 page('library','Fresas',library.element);if(presetLibrary)page('presetlibrary','Presets',presetLibrary.element);
 page('orientation','Orientação',q('.rotation-panel'));page('origin','Zero G54',q('.origin-section'));page('stock','Bloco',$('marginX').closest('section'));
 const strategy=$('direction').closest('section');page('strategy','Passadas',strategy);page('tool','Ferramenta',$('tool').closest('section'));page('area','Geometria',$('area-fields'));page('heights','Alturas',$('limits-section'));
 const strategyPicker=strategy.querySelector('.operation-picker'),strategyName=make('p','operation-strategy-name');strategyName.id='operation-strategy-name';strategyName.hidden=true;strategyName.setAttribute('aria-label','Estratégia da operação');strategyPicker.after(strategyName);
 const operationTools=q('.operation-library'),operationPresets=$('material-presets');strategyName.after(...[operationTools,operationPresets].filter(Boolean));
 const toolWarning=make('p','tool-number-warning');toolWarning.id='tool-number-warning';toolWarning.hidden=true;toolWarning.setAttribute('role','status');toolWarning.setAttribute('aria-live','polite');pages.tool.node.querySelector('h2').after(toolWarning);
 const draft=q('.draft-fields'),save=$('save-operation').parentElement,resultbar=q('.resultbar');
 const operationFooter=make('div','operation-footer');save.prepend($('generate'));save.append($('cancel-calc'),$('discard-edit'));operationFooter.append(draft,save,$('calculation-status'),resultbar,$('limits-result'),$('contour-result'),$('adaptive3d-result'),$('mesh-result'));inspector.append(operationFooter);operationFooter.hidden=true;
 const exportPanel=q('.export-panel');page('output','G-code Mach3',exportPanel);
 const notice=q('.notice');pages.output.node.append(notice);
 const statusbar=make('footer','app-status');statusbar.append($('status'),$('machining-estimate'));document.body.append(statusbar);
 const tree=make('aside','project-tree',`<div class="tree-heading"><strong>NAVEGADOR</strong><span>mm</span></div><div class="tree-scroll"><details open class="tree-root"><summary>▣ &nbsp; <span id="tree-project-name">Projeto CAM</span></summary><ul><li><span class="tree-static">▧ &nbsp; Unidades: mm · Mach3</span></li><li><details open><summary id="tree-models-heading">◈ &nbsp; Modelos</summary><button id="tree-model" class="tree-link"></button></details></li><li><details open><summary>▣ &nbsp; Configuração 1</summary><button id="tree-setup" class="tree-link">▧ &nbsp; Bloco e orientação</button><button id="tree-origin" class="tree-link">⊙ &nbsp; Origem G54</button><details open id="operations-folder"><summary>≋ &nbsp; Operações <span id="tree-count">0</span></summary><div id="tree-operations"></div></details></details></li></ul></details></div><div class="tree-footer"><p>Use Salvar projeto na barra superior para continuar depois ou em outro computador.</p></div>`);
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
 const manualNote=q('.program-panel>.hint:last-child');if(manualNote){manualNote.textContent='Troca manual: operações podem usar o mesmo número T; o aviso não bloqueia a aplicação da fresa. Quando o número ou a geometria mudar, o programa retrai, desliga o spindle e pausa com M0, mesmo com o mesmo T. Após a troca, refaça o zero Z da ponta no mesmo referencial G54 e confira antes de retomar. Use Salvar projeto na barra superior para continuar depois ou em outro computador.';pages.output.node.append(manualNote);}
 const simulation=q('.simulation-panel');page('simulation','Simulação',simulation);simulation.querySelector('.sim-controls').prepend($('simulate-program'));
 // The empty old containers can now be removed without dropping any inputs.
 oldAside.remove();q('.program-panel').remove();q('.bottom').remove();
 const locked=$('setup-locked'); // Was in the old sidebar: recreate its status in setup.
 if(!locked){const note=make('p','setup-locked','Origem, bloco e orientação são compartilhados. Alterações deixam os percursos pendentes de recálculo.');note.id='setup-locked';note.hidden=!$('file').disabled;pages.orientation.node.prepend(note);}
 const sets={project:{title:'Projeto de usinagem',pages:['project']},model:{title:'Importar modelo',pages:['model']},setup:{title:'Configuração da montagem',pages:['orientation','origin','stock']},operation:{title:'Operação de usinagem',pages:['strategy','tool','area','heights']},simulation:{title:'Simulação de usinagem',pages:['simulation']},output:{title:'Programa NC · Mach3',pages:['output']},library:{title:'Biblioteca de ferramentas e presets',pages:presetLibrary?['library','presetlibrary']:['library']}};
 let active=null,returnFocus=null,libraryReturnContext=false;
 function syncStrategyPresentation(){const name=getEditingOperation(),saved=typeof name==='string'&&name.length>0;strategyPicker.hidden=saved;strategyName.hidden=!saved;strategyName.textContent=saved?name:'';}
 function returnToOperation(){if(active!=='library'||!libraryReturnContext)return false;const tab=libraryReturnContext.activeTab;return open('operation',tab,{reason:'return-operation',afterOpen:()=>$('tab-'+tab).focus({preventScroll:true})});}
 function selectTab(id,{force=false}={}){
  if(!force&&active==='library'&&id!=='presetlibrary'&&pages.presetlibrary?.node.hidden===false&&presetLibrary?.hasUnsavedChanges?.()){
   if(presetLibrary.beforeLeave(()=>{selectTab(id,{force:true});tabs.children[sets.library.pages.indexOf(id)]?.focus();})===false){showPresetReview();return false;}
  }
  for(const [key,p] of Object.entries(pages))p.node.hidden=key!==id;for(const b of tabs.children){const selected=b.dataset.page===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;}
  if(id==='presetlibrary')presetLibrary?.refresh?.();onTabChange(id);return true;
 }
 function showPresetReview(){
  if(!presetLibrary?.hasUnsavedChanges?.())return;
  if(active!=='library'||inspector.hidden)open('library','presetlibrary',{force:true});else selectTab('presetlibrary',{force:true});
  const prompt=presetLibrary.element?.querySelector?.('#preset-library-confirm');if(prompt&&!prompt.hidden){prompt.scrollIntoView?.({block:'nearest'});presetLibrary.element?.querySelector?.('#preset-library-confirm-no')?.focus?.({preventScroll:true});}
 }
 function pauseSimulation(){if(active==='simulation'&&$('sim-play').textContent.includes('Pausar'))$('sim-play').click();}
 // The application may defer navigation while asking about an unsaved operation.
 // Only the accepted resume callback bypasses the guard. Operation parameter
 // tabs remain ordinary editing; the separate preset editor guards its draft.
 function canLeave(next,options,resume){if(options.force||active===null||active===next)return true;if(active==='library'&&presetLibrary?.hasUnsavedChanges?.())selectTab('presetlibrary',{force:true});const allowed=beforePanelChange(next,{current:active,reason:options.reason??(next===null?'close':'switch'),resume})!==false;if(!allowed&&active==='library')showPresetReview();return allowed;}
 function close(options={}){if(!canLeave(null,options,()=>close({...options,force:true})))return false;pauseSimulation();inspector.hidden=true;main.classList.remove('inspector-open');active=null;libraryReturnContext=false;libraryReturn.hidden=true;for(const b of ribbon.querySelectorAll('[aria-expanded]'))b.setAttribute('aria-expanded','false');returnFocus?.focus({preventScroll:true});onPanelChange(null);return true;}
 function open(which,tab,options={}){if(!canLeave(which,options,()=>open(which,tab,{...options,force:true})))return false;if(which!==active)pauseSimulation();if(which==='library'){if(active!=='library')libraryReturnContext=active==='operation'?{activeTab:tab==='presetlibrary'||pages.strategy.node.hidden===false?'strategy':'tool'}:false;}else libraryReturnContext=false;libraryReturn.hidden=which!=='library'||!libraryReturnContext;const set=sets[which];returnFocus=document.activeElement;active=which;inspector.hidden=false;main.classList.add('inspector-open');$('inspector-title').textContent=set.title;operationFooter.hidden=which!=='operation';syncStrategyPresentation();content.scrollTop=0;tabs.replaceChildren();for(const id of set.pages){const b=make('button','',pages[id].label);b.dataset.page=id;b.id='tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-controls',pages[id].node.id);pages[id].node.setAttribute('aria-labelledby',b.id);b.onclick=()=>selectTab(id);b.onkeydown=e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();let index=set.pages.indexOf(id);index=e.key==='Home'?0:e.key==='End'?set.pages.length-1:(index+(e.key==='ArrowRight'?1:-1)+set.pages.length)%set.pages.length;if(selectTab(set.pages[index])!==false)tabs.children[index].focus();}};tabs.append(b);}selectTab(tab??set.pages[0]);for(const b of ribbon.querySelectorAll('[data-panel]'))b.setAttribute('aria-expanded',String(b.dataset.panel===which));onPanelChange(which);options.afterOpen?.();return true;}
 function panelCommand(parent,label,image,panel){const b=command(parent,label,image,()=>active===panel?close():open(panel));b.dataset.panel=panel;b.dataset.camHelp=({setup:'setup',library:'library',simulation:'simulation',output:'output',project:'project'})[panel];b.setAttribute('aria-expanded','false');return b;}
 const fileCommands=group('ARQUIVO');
 for(const [id,label,image] of [['project-open','Abrir projeto','open'],['project-save','Salvar projeto','save']]){
  const source=$(id),isSave=id==='project-save',button=command(fileCommands,label,image,()=>{if(source.disabled)return;if(isSave)open('project');else source.click();});button.id='ribbon-'+id;button.dataset.camHelp=isSave?'project':id;button.setAttribute('aria-label',label);if(isSave){button.dataset.panel='project';button.setAttribute('aria-expanded','false');}else button.setAttribute('aria-haspopup','dialog');
  const syncFileCommand=()=>{button.disabled=source.disabled;};new MutationObserver(syncFileCommand).observe(source,{attributes:true,attributeFilter:['disabled']});syncFileCommand();
 }
 const importButton=command(fileCommands,'Importar STL','file',()=>{if(!$('file').disabled){if(importModel)importModel();else $('file').click();}});importButton.dataset.camHelp='import';importButton.setAttribute('aria-haspopup','dialog');
 const syncImport=()=>{importButton.disabled=$('file').disabled;};new MutationObserver(syncImport).observe($('file'),{attributes:true,attributeFilter:['disabled']});syncImport();
 panelCommand(group('PREPARAÇÃO'),'Configuração','setup','setup');
 const libraryCommands=group('BIBLIOTECA');panelCommand(libraryCommands,'Ferramentas','tool','library');
 if(presetLibrary){const presetsButton=command(libraryCommands,'Presets','calc',()=>open('library','presetlibrary'));presetsButton.dataset.camHelp='preset-library';}
 const strategySync=[];
 const ops=group('OPERAÇÕES');for(const [op,label,image] of [['face','Faceamento','face'],['rough','Desbaste','rough'],['adaptive3d','Desbaste Adaptativo 3D','adaptive3d'],['profile2d','Contorno 2D','profile'],['contours2d','Acabamento Plano','contour'],['parallel','Paralelo 3D','parallel']]){
  const source=q('[data-op="'+op+'"]'),button=command(ops,label,image,()=>{if(!canCreateOperation())return;showPresetReview();const resume=()=>open('operation',undefined,{force:true});if(onNewOperation)onNewOperation(op,resume);else if(!source.disabled)open('operation',undefined,{afterOpen:()=>{if(!source.disabled)source.click();}});showPresetReview();});button.dataset.camHelp=op;
  const syncStrategy=()=>{button.disabled=!canCreateOperation();};strategySync.push(syncStrategy);const observer=new MutationObserver(syncStrategy);observer.observe(source,{attributes:true,attributeFilter:['disabled']});observer.observe($('generate'),{attributes:true,attributeFilter:['disabled']});syncStrategy();
 }
 const actions=group('AÇÕES');command(actions,'Calcular','calc',()=>onCalculateProgram()).dataset.camHelp='calculate';panelCommand(actions,'Simular','play','simulation');panelCommand(group('PROGRAMA NC'),'Pós-processar','export','output');
 $('close-inspector').onclick=()=>close();
 $('tree-model').onclick=()=>open('model');$('tree-setup').onclick=()=>open('setup');$('tree-origin').onclick=()=>open('setup','origin');
 $('program-list').addEventListener('click',e=>{if(e.target.closest('button')?.getAttribute('aria-label')?.startsWith('Editar '))open('operation');});
 $('save-operation').addEventListener('click',()=>{if($('calculation-status').dataset.kind==='success'&&$('status').textContent.startsWith('Operação salva'))close({force:true,reason:'saved'});});
 for(const id of ['pick-zero-from-panel','view-limits'])$(id).addEventListener('click',()=>close({force:true,reason:'pick'}));
 $('pick-zero').addEventListener('click',()=>{if(window.innerWidth<1000)close({force:true,reason:'pick'});});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!$('modal').open&&!$('operation-confirm').open&&!inspector.hidden)close();});
 function sync(){for(const refresh of strategySync)refresh();syncStrategyPresentation();const name=$('filename').textContent,projectName=$('project-name').value.trim()||'Projeto CAM';title.textContent=projectName+' · '+name;title.title=title.textContent;$('tree-project-name').textContent=projectName;$('tree-project-name').title=projectName;$('tree-model').textContent='◈  '+name;$('tree-model').title=name;$('tree-count').textContent=$('program-list').children.length;}
 $('project-name').addEventListener('input',sync);
 new MutationObserver(sync).observe($('filename'),{childList:true,characterData:true,subtree:true});new MutationObserver(sync).observe($('program-list'),{childList:true});sync();
 return {open,close,sync,closeContextMenu,syncRecalculationProgress};
}
