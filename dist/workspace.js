// Move the existing controls: one source of state and one handler per CAM action.
export function initWorkspace({library}){
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
 const icons={file:'M5 3h10l6 6v20H5z M15 3v7h6 M9 17h8 M9 22h8',setup:'M16 3 29 10v14L16 31 3 24V10z M3 10l13 7 13-7 M16 17v14',face:'M3 22 16 29 29 22 16 15z M6 15 16 20 26 15 M6 10 16 15 26 10 M16 2v7',adaptive3d:'M4 24c0 4 24 4 24 0s-24-4-24 0 M7 17c0 3 18 3 18 0s-18-3-18 0 M10 10c0 2 12 2 12 0s-12-2-12 0 M16 3v5 M10 10v7 M7 17v7 M22 10v7 M25 17v7',contour:'M16 4a12 12 0 1 0 12 12 M16 8a8 8 0 1 0 8 8 M16 12a4 4 0 1 0 4 4 M16 2v12',rough:'M3 24h26 M6 19h20 M9 14h14 M12 9h8 M16 2v7',parallel:'M3 22q6-18 12-3t14-8 M3 28q6-18 12-3t14-8 M3 16q6-18 12-3t14-8',tool:'M12 3h8v15l-4 12-4-12z M12 10h8 M12 17h8',play:'M10 5 27 17 10 29z',export:'M5 4h13l7 7v18H5z M18 4v8h7 M10 21h12 M17 16l5 5-5 5',calc:'M5 3h22v28H5z M9 8h14 M10 15h3 M19 15h3 M10 21h3 M19 21h3',eye:'M2 17q14-19 28 0-14 19-28 0z M21 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0'};
 const icon=name=>`<svg viewBox="0 0 32 34" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
 const main=q('main'),oldAside=q('main>aside'),header=q('header');
 document.body.classList.add('cad-app');
 q('.header-meta').innerHTML='MANUFATURA <span class="badge">OFICINA CAM 0.37</span>';
 const title=make('span','document-title');header.insertBefore(title,$('help'));
 const ribbon=make('nav','ribbon','<div class="workspace-label">MANUFATURA<small>Fresagem · 3 eixos</small></div>');ribbon.setAttribute('aria-label','Ferramentas de manufatura');header.after(ribbon);
 const group=(label)=>{const g=make('div','ribbon-group');const row=make('div','ribbon-row');g.append(row,make('small','ribbon-caption',label));ribbon.append(g);return row;};
 const command=(parent,label,image,fn)=>{const b=make('button','ribbon-command',icon(image)+`<span>${label}</span>`);b.type='button';b.onclick=fn;parent.append(b);return b;};
 const inspector=make('aside','app-inspector',`<div class="inspector-heading"><strong id="inspector-title"></strong><button id="close-inspector" aria-label="Fechar painel de opções">×</button></div><div class="inspector-tabs" role="tablist" aria-label="Opções do painel"></div><div class="inspector-content"></div>`);inspector.hidden=true;main.append(inspector);
 const content=inspector.querySelector('.inspector-content'),tabs=inspector.querySelector('.inspector-tabs');
 const pages={};
 function page(id,label,node){const p=make('div','inspector-page');p.id='panel-'+id;p.setAttribute('role','tabpanel');p.setAttribute('aria-label',label);p.hidden=true;p.append(node);content.append(p);pages[id]={label,node:p};}
 page('model','Arquivo STL',$('file').closest('section'));
 page('library','Cadastro',library.element);
 page('orientation','Orientação',q('.rotation-panel'));page('origin','Zero G54',q('.origin-section'));page('stock','Bloco',$('marginX').closest('section'));
 const strategy=$('direction').closest('section');page('strategy','Passadas',strategy);page('tool','Ferramenta',$('tool').closest('section'));page('area','Geometria',$('area-fields'));page('heights','Alturas',$('limits-section'));
 const draft=q('.draft-fields'),save=$('save-operation').parentElement,resultbar=q('.resultbar');
 const operationFooter=make('div','operation-footer');operationFooter.append(draft,resultbar,save,$('limits-result'),$('contour-result'),$('adaptive3d-result'),$('mesh-result'));inspector.append(operationFooter);operationFooter.hidden=true;
 const exportPanel=q('.export-panel');page('output','G-code Mach3',exportPanel);
 const notice=q('.notice');pages.output.node.append(notice);
 const statusbar=make('footer','app-status');statusbar.append($('status'));document.body.append(statusbar);
 const tree=make('aside','project-tree',`<div class="tree-heading"><strong>NAVEGADOR</strong><span>mm</span></div><div class="tree-scroll"><details open class="tree-root"><summary>▣ &nbsp; Projeto CAM</summary><ul><li><span class="tree-static">▧ &nbsp; Unidades: mm · Mach3</span></li><li><details open><summary>◈ &nbsp; Modelos</summary><button id="tree-model" class="tree-link"></button></details></li><li><details open><summary>▣ &nbsp; Configuração 1</summary><button id="tree-setup" class="tree-link">▧ &nbsp; Bloco e orientação</button><button id="tree-origin" class="tree-link">⊙ &nbsp; Origem G54</button><details open id="operations-folder"><summary>≋ &nbsp; Operações <span id="tree-count">0</span></summary><div id="tree-operations"></div></details></details></li></ul></details></div><div class="tree-footer"><p>A sequência fica nesta aba. Exporte antes de fechar.</p></div>`);
 main.prepend(tree);tree.querySelector('#tree-operations').append($('program-empty'),$('program-list'));
 const newOperation=$('new-operation');tree.querySelector('.tree-footer').prepend(newOperation);
 const programSummary=$('program-summary');pages.output.node.append(programSummary,$('export-program'),$('clear-program'));
 const manualNote=q('.program-panel>.hint:last-child');if(manualNote)pages.output.node.append(manualNote);
 const simulation=q('.simulation-panel');page('simulation','Simulação',simulation);simulation.querySelector('.sim-controls').prepend($('simulate-program'));
 // The empty old containers can now be removed without dropping any inputs.
 oldAside.remove();q('.program-panel').remove();q('.bottom').remove();
 const locked=$('setup-locked'); // Was in the old sidebar: recreate its status in setup.
 if(!locked){const note=make('p','setup-locked','Modelo, orientação, bloco e zero compartilhados. Limpe o programa para alterá-los.');note.id='setup-locked';note.hidden=!$('file').disabled;pages.orientation.node.prepend(note);}
 const sets={model:{title:'Importar modelo',pages:['model']},setup:{title:'Configuração da montagem',pages:['orientation','origin','stock']},operation:{title:'Operação de usinagem',pages:['strategy','tool','area','heights']},simulation:{title:'Simulação de usinagem',pages:['simulation']},output:{title:'Programa NC · Mach3',pages:['output']},library:{title:'Biblioteca de ferramentas',pages:['library']}};
 let active=null,returnFocus=null;
 function selectTab(id){for(const [key,p] of Object.entries(pages))p.node.hidden=key!==id;for(const b of tabs.children){const selected=b.dataset.page===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;}}
 function pauseSimulation(){if(active==='simulation'&&$('sim-play').textContent.includes('Pausar'))$('sim-play').click();}
 function close(){pauseSimulation();inspector.hidden=true;main.classList.remove('inspector-open');active=null;for(const b of ribbon.querySelectorAll('[aria-expanded]'))b.setAttribute('aria-expanded','false');returnFocus?.focus({preventScroll:true});}
 function open(which,tab){if(which!==active)pauseSimulation();const set=sets[which];returnFocus=document.activeElement;active=which;inspector.hidden=false;main.classList.add('inspector-open');$('inspector-title').textContent=set.title;operationFooter.hidden=which!=='operation';content.scrollTop=0;tabs.replaceChildren();for(const id of set.pages){const b=make('button','',pages[id].label);b.dataset.page=id;b.id='tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-controls',pages[id].node.id);pages[id].node.setAttribute('aria-labelledby',b.id);b.onclick=()=>selectTab(id);b.onkeydown=e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();let index=set.pages.indexOf(id);index=e.key==='Home'?0:e.key==='End'?set.pages.length-1:(index+(e.key==='ArrowRight'?1:-1)+set.pages.length)%set.pages.length;selectTab(set.pages[index]);tabs.children[index].focus();}};tabs.append(b);}selectTab(tab??set.pages[0]);for(const b of ribbon.querySelectorAll('[data-panel]'))b.setAttribute('aria-expanded',String(b.dataset.panel===which));}
 function panelCommand(parent,label,image,panel){const b=command(parent,label,image,()=>active===panel?close():open(panel));b.dataset.panel=panel;b.setAttribute('aria-expanded','false');return b;}
 const importButton=command(group('ARQUIVO'),'Importar STL','file',()=>{if(!$('file').disabled)$('file').click();});importButton.setAttribute('aria-haspopup','dialog');
 const syncImport=()=>{importButton.disabled=$('file').disabled;};new MutationObserver(syncImport).observe($('file'),{attributes:true,attributeFilter:['disabled']});syncImport();
 panelCommand(group('PREPARAÇÃO'),'Configuração','setup','setup');
 panelCommand(group('BIBLIOTECA'),'Ferramentas','tool','library');
 const ops=group('OPERAÇÕES');for(const [op,label,image] of [['face','Faceamento','face'],['rough','Desbaste','rough'],['adaptive3d','Desbaste Adaptativo 3D','adaptive3d'],['contours2d','Contornos 2D','contour'],['parallel','Paralelo 3D','parallel']])command(ops,label,image,()=>{open('operation');q('[data-op="'+op+'"]').click();});
 const actions=group('AÇÕES');command(actions,'Calcular','calc',()=>{open('operation');$('generate').click();});panelCommand(actions,'Simular','play','simulation');panelCommand(group('PROGRAMA NC'),'Pós-processar','export','output');
 $('close-inspector').onclick=close;
 $('tree-model').onclick=()=>open('model');$('tree-setup').onclick=()=>open('setup');$('tree-origin').onclick=()=>open('setup','origin');
 newOperation.addEventListener('click',()=>open('operation'));
 $('program-list').addEventListener('click',e=>{if(e.target.closest('button')?.getAttribute('aria-label')?.startsWith('Editar '))open('operation');});
 $('save-operation').addEventListener('click',()=>{if($('calculation-status').dataset.kind==='success'&&$('status').textContent.startsWith('Operação salva'))close();});
 for(const id of ['pick-zero-from-panel','area-pick','view-limits'])$(id).addEventListener('click',close);
 for(const id of ['pick-boundary','pick-cavity','pick-zero'])$(id).addEventListener('click',()=>{if(window.innerWidth<1000)close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').open&&!inspector.hidden)close();});
 function sync(){const name=$('filename').textContent;title.textContent=name;$('tree-model').textContent='◈  '+name;$('tree-model').title=name;$('tree-count').textContent=$('program-list').children.length;}
 new MutationObserver(sync).observe($('filename'),{childList:true,characterData:true,subtree:true});new MutationObserver(sync).observe($('program-list'),{childList:true});sync();
 return {open,close};
}
