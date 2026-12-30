import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {translateText} from '../../../src/i18n/i18n.js';

const source=fs.readFileSync('src/ui/workspace.js','utf8');
function functionSource(name){
 const match=new RegExp('(?:^|\\n) (function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+2;
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function element(){return {children:[],dataset:{},attributes:{},listeners:{},classList:{add(){},remove(){}},setAttribute(key,value){this.attributes[key]=value;},replaceChildren(){this.children=[];},append(child){this.children.push(child);},focus(){},addEventListener(type,handler){(this.listeners[type]??=[]).push(handler);},dispatch(type,event={}){for(const handler of this.listeners[type]??[])handler(event);}};}
const nodes=new Map(),calls=[],tabChanges=[],guardCalls=[],main=element(),inspector={hidden:false},tabs=element(),content={scrollTop:52},operationFooter={hidden:false};
let decision=false;
const ctx={active:'operation',returnFocus:{focus(){calls.push('focus');}},main,inspector,tabs,content,operationFooter,presetLibrary:null,settingsBackup:null,libraryReturnContext:false,libraryReturn:element(),syncStrategyPresentation(){},
 sets:{operation:{title:'Operação',pages:['strategy','tool','area']},simulation:{title:'Simulação',pages:['simulation']},project:{title:'Projeto',pages:['project']}},
 pages:Object.fromEntries(['strategy','tool','area','simulation','project'].map(id=>[id,{label:id,node:{...element(),id:'panel-'+id}}])),
 $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
 make(){return element();},ribbon:{querySelectorAll(){return [];}},document:{...element(),activeElement:null},window:{innerWidth:700},
 pauseSimulation(){calls.push('pause');},onPanelChange(panel){calls.push(panel);},onTabChange(id){tabChanges.push(id);},
 beforePanelChange(next,details){guardCalls.push({next,...details});return decision;},
};
vm.createContext(ctx);vm.runInContext(['selectTab','showPresetReview','canLeave','close','drawPanelTabs','setTabletLibrary','open','returnToOperation'].map(functionSource).join('\n'),ctx);

assert.equal(ctx.close(),false);assert.equal(ctx.active,'operation');assert.equal(inspector.hidden,false);assert.deepEqual(calls,[]);
assert.equal(guardCalls[0].next,null);assert.equal(guardCalls[0].reason,'close');assert.equal(guardCalls[0].current,'operation');
guardCalls[0].resume();assert.equal(ctx.active,null);assert.equal(inspector.hidden,true);assert.equal(guardCalls.length,1,'accepting the prompt resumes without asking again');

ctx.open('operation');calls.length=0;
assert.equal(ctx.open('simulation'),false);assert.equal(ctx.active,'operation');assert.equal(operationFooter.hidden,false);assert.deepEqual(calls,[]);
assert.equal(guardCalls[1].reason,'switch');assert.equal(guardCalls[1].next,'simulation');
guardCalls[1].resume();assert.equal(ctx.active,'simulation');assert.equal(operationFooter.hidden,true);assert.equal(ctx.$('inspector-title').textContent,'Simulação');

ctx.open('operation',undefined,{force:true});const count=guardCalls.length;
assert.equal(ctx.open('operation','tool'),true);assert.equal(guardCalls.length,count,'changing parameter tabs does not abandon the operation');assert.equal(ctx.pages.tool.node.hidden,false);
assert.equal(tabChanges.at(-1),'tool','tab changes notify the app so it can stop geometry picking');
assert.equal(ctx.close({force:true,reason:'pick'}),true);assert.equal(guardCalls.length,count,'temporary zero selection is not a request to discard the draft');
ctx.open('operation');assert.equal(ctx.close({force:true,reason:'saved'}),true);assert.equal(guardCalls.length,count,'successful save closes directly');
ctx.open('operation');decision=true;assert.equal(ctx.open('project'),true);assert.equal(ctx.active,'project');assert.equal(guardCalls.length,count+1);
decision=false;let replayedActions=0;
assert.equal(ctx.open('operation',undefined,{afterOpen:()=>replayedActions++}),false);assert.equal(replayedActions,0);
guardCalls.at(-1).resume();assert.equal(ctx.active,'operation');assert.equal(replayedActions,1,'deferred navigation resumes the intended action as well as opening its panel');

// Geometry selection stays beside its operation even in narrow layouts. Escape
// already handled by the picker or a modal must not also abandon that operation.
const bindingsStart=source.indexOf(" for(const id of ['pick-zero-from-panel'"),bindingsEnd=source.indexOf(' function sync()',bindingsStart);
assert.ok(bindingsStart>0&&bindingsEnd>bindingsStart);
vm.runInContext(source.slice(bindingsStart,bindingsEnd),ctx);
ctx.open('operation','area');const geometryGuardCount=guardCalls.length;
assert.equal(tabChanges.at(-1),'area');
for(const id of ['pick-curved-boundary','pick-cavity']){ctx.$(id).dispatch('click');assert.equal(inspector.hidden,false);assert.equal(ctx.active,'operation');assert.equal(ctx.pages.area.node.hidden,false);}
assert.equal(guardCalls.length,geometryGuardCount,'selecting an operation boundary never closes its geometry panel');
ctx.selectTab('tool');assert.equal(tabChanges.at(-1),'tool');assert.equal(ctx.pages.area.node.hidden,true);
ctx.document.dispatch('keydown',{key:'Escape',defaultPrevented:true});assert.equal(guardCalls.length,geometryGuardCount,'picker-consumed Escape does not trigger the save dialog');
ctx.$('operation-confirm').open=true;ctx.document.dispatch('keydown',{key:'Escape',defaultPrevented:false});assert.equal(guardCalls.length,geometryGuardCount,'operation modal owns Escape');ctx.$('operation-confirm').open=false;
ctx.document.dispatch('keydown',{key:'Escape',defaultPrevented:false});assert.equal(guardCalls.length,geometryGuardCount+1,'unhandled Escape still requests a panel close');
ctx.$('pick-zero').dispatch('click');assert.equal(inspector.hidden,true,'shared zero picker retains its narrow-screen close behavior');

// The ribbon starts a new operation through the application callback. Locked
// strategy controls in an existing editor must never be clicked directly.
{
const start=source.indexOf(" const libraryCommands=group('BIBLIOTECA');"),end=source.indexOf(" $('close-inspector').onclick",start);
assert.ok(start>0&&end>start);
const controls=new Map(),commands=[],observers=[],newOperations=[],openedOperations=[];
let createAllowed=true,acceptNewOperation=true,calculations=0;
const ribbonEvents=[];
let previews=0,language='pt',refreshLanguage;
function ribbonNode(cls){
 return {cls,children:[],dataset:{},attributes:{},style:{},getBoundingClientRect(){return {right:900};},append(...children){this.children.push(...children);},
  querySelector(selector){assert.equal(selector,'span');return this.caption??={};},
  contains(node){return this===node||this.children.some(child=>child.contains(node));},
  setAttribute(name,value){this.attributes[name]=value;},focus(){ribbonContext.document.activeElement=this;}};
}
const ribbonContext={
 onExternalNC(){previews++;},
 getLanguage(){return language;},
 subscribeLanguage(fn){refreshLanguage=fn;},
 active:null,activeGrouping:null,presetLibrary:{},machineLibrary:{},reachAnalysis:{},onCalculateProgram(){calculations++;},
 showPresetReview(){},supportsOperation(){return true;},$(){return {disabled:false};},
 make(tag,cls){return ribbonNode(cls);},group(){return ribbonNode('row');},q(selector){if(!controls.has(selector))controls.set(selector,{disabled:true,clicks:0,click(){this.clicks++;}});return controls.get(selector);},
 command(parent,label,image,onclick){const node=Object.assign(ribbonNode('command'),{label,image,onclick});parent.append(node);commands.push(node);return node;},
 onNewOperation(op,resume){newOperations.push(op);if(acceptNewOperation)resume();},canCreateOperation(){return createAllowed;},
 open(which,tab,options){openedOperations.push([which,tab]);options?.afterOpen?.();return true;},MutationObserver:class{constructor(callback){this.callback=callback;observers.push(this);}observe(){}},
 document:{documentElement:{clientWidth:920},addEventListener(type,callback){assert.equal(type,'pointerdown');ribbonEvents.push(callback);}},
};
vm.createContext(ribbonContext);
const {ops:ribbon,libraryCommands,actions}=vm.runInContext(
 ['panelCommand','ribbonGrouping'].map(functionSource).join('\n')+'\n'+source.slice(start,end)+'\n({ops,libraryCommands,actions})',ribbonContext);
const mainRoughing=ribbon.children[1],split=ribbon.children[2],[,arrow,menu]=split.children;
assert.equal(mainRoughing.dataset.camHelp,'contours2d');
assert.equal(mainRoughing.children.length,0,'2D roughing goes straight to the shared strategy editor');
assert.equal(commands.filter(c=>c.dataset.camHelp==='adaptive2d').length,0);
assert.equal(libraryCommands.children.length,1,'Tools is the only command directly in the library ribbon');
const libraryGrouping=libraryCommands.children[0],[tools,toolsArrow,toolsMenu]=libraryGrouping.children;
assert.equal(tools.label,'Ferramentas');
assert.deepEqual(toolsMenu.children.map(item=>item.label),['Presets','Máquinas']);
assert.equal(toolsArrow.attributes['aria-controls'],toolsMenu.id);
assert.equal(toolsArrow.attributes['aria-label'],'Agrupamento de ferramentas');
assert.equal(toolsMenu.hidden,true);
libraryGrouping.onpointerenter({pointerType:'mouse'});assert.equal(toolsMenu.hidden,false);
split.onpointerenter({pointerType:'mouse'});assert.equal(toolsMenu.hidden,true,'only one grouping is open');
split.onpointerleave();
libraryGrouping.onkeydown({key:'ArrowDown',target:toolsArrow,preventDefault(){}});
assert.equal(ribbonContext.document.activeElement,toolsMenu.children[0]);
toolsMenu.children[0].onclick();assert.deepEqual(openedOperations.pop(),['library','presetlibrary']);
assert.equal(toolsMenu.hidden,true);
toolsArrow.onclick();toolsMenu.children[1].onclick();assert.deepEqual(openedOperations.pop(),['setup','machine']);
assert.equal(toolsMenu.hidden,true);
tools.onclick();assert.deepEqual(openedOperations.pop(),['library',undefined]);
assert.equal(translateText('Agrupamento de ferramentas','en'),'Tool group');
assert.equal(translateText('Agrupamento de ferramentas','es'),'Agrupación de herramientas');
assert.equal(translateText('Máquinas','en'),'Machines');
assert.deepEqual(ribbon.children.filter(item=>item.dataset.rotaryAction).map(item=>item.dataset.rotaryAction),['rough','model','relief','trace']);
assert.deepEqual(ribbon.children.filter(item=>!item.dataset.rotaryAction).map(item=>item.label??item.children[0].label),['Faceamento','Desbaste 2D','Entalhe em V','Contorno 2D','Desbaste 3D','Paralelo 3D','Contorno 3D em Z','Crista Constante','Furação']);
const [engrave,engraveArrow,engraveMenu]=ribbon.children[2].children;
assert.equal(engrave.image,'vcarve');
assert.deepEqual(engraveMenu.children.map(item=>[item.label,item.image]),[['Gravação em Linha','trace']]);
engrave.onclick();assert.equal(newOperations.pop(),'vcarve');openedOperations.pop();
engraveArrow.onclick();engraveMenu.children[0].onclick();assert.equal(newOperations.pop(),'trace');openedOperations.pop();
assert.equal(actions.children.length,1);
const [simulate,actionsArrow,actionsMenu]=actions.children[0].children;
assert.equal(simulate.label,'Simular');
assert.deepEqual(actionsMenu.children.map(item=>item.caption?.textContent??item.label),
 ['Analisar alcance','Calcular','Visualizar NC rotativo']);
language='en';
refreshLanguage();
assert.equal(actionsMenu.children[2].caption.textContent,'Preview rotary NC');
actionsArrow.onclick();
actionsMenu.children[2].onclick();
assert.equal(previews,1);
assert.equal(actionsMenu.hidden,true);
assert.equal(calculations,0);
assert.equal(openedOperations.length,0);
simulate.onclick();assert.deepEqual(openedOperations.pop(),['simulation',undefined]);
actionsArrow.onclick();actionsMenu.children[0].onclick();assert.deepEqual(openedOperations.pop(),['reach',undefined]);
actionsArrow.onclick();actionsMenu.children[1].onclick();assert.equal(calculations,1);
assert.equal(actionsMenu.hidden,true);
assert.equal(openedOperations.length,0,'Calculate delegates without opening a draft');
assert.deepEqual(menu.children.map(item=>item.dataset.camHelp),['trace']);
assert.equal(menu.hidden,true);
split.onpointerenter({pointerType:'mouse'});assert.equal(menu.hidden,false);
split.onpointerleave();assert.equal(menu.hidden,true);
split.onpointerenter({pointerType:'mouse'});arrow.onclick();split.onpointerleave();
assert.equal(menu.hidden,false,'clicking the arrow leaves a hovered menu open for selection');
assert.equal(arrow.attributes['aria-expanded'],'true');
for(const dismiss of ribbonEvents)dismiss({target:ribbon});assert.equal(menu.hidden,true);
split.onkeydown({key:'ArrowDown',target:arrow,preventDefault(){}});
assert.equal(ribbonContext.document.activeElement,menu.children[0]);
split.onkeydown({key:'Escape',preventDefault(){}});assert.equal(menu.hidden,true);
assert.equal(ribbonContext.document.activeElement,arrow);
mainRoughing.onclick();assert.equal(newOperations.pop(),'contours2d');openedOperations.pop();
arrow.onclick();menu.children[0].onclick();assert.equal(newOperations.pop(),'trace');openedOperations.pop();
assert.equal(menu.hidden,true);
const parallel=ribbonContext.q('[data-op="parallel"]'),button=commands.find(item=>item.dataset.camHelp==='parallel');
button.onclick();assert.deepEqual(newOperations,['parallel']);assert.deepEqual(openedOperations,[['operation',undefined]]);
assert.equal(parallel.clicks,0,'ribbon delegates creation rather than modifying the locked saved operation');
acceptNewOperation=false;button.onclick();assert.equal(newOperations.length,2);assert.equal(openedOperations.length,1,'cancelled/deferred operation creation does not open a new editor');
createAllowed=false;observers.forEach(observer=>observer.callback());button.onclick();assert.equal(newOperations.length,2,'busy app blocks a new operation');
}
assert.doesNotMatch(source,/new-operation|newOperation|project-options|tree-project-options/,'redundant tree commands are removed');

// Open and Save delegate directly to file actions; settings have their own gear.
const fileStart=source.indexOf(" const fileCommands=group('ARQUIVO');"),fileEnd=source.indexOf(' const importButton=',fileStart);
assert.ok(fileStart>0&&fileEnd>fileStart);
const fileSources=new Map(),fileCommands=[],fileObservers=[],filePanels=[];
const fileContext={group(){return {};},$(id){if(!fileSources.has(id))fileSources.set(id,{disabled:false,clicks:0,click(){this.clicks++;}});return fileSources.get(id);},
 command(parent,label,image,onclick){const button={label,image,onclick,dataset:{},attributes:{},setAttribute(name,value){this.attributes[name]=value;}};fileCommands.push(button);return button;},
 open(panel){filePanels.push(panel);return true;},
 MutationObserver:class{constructor(callback){this.callback=callback;fileObservers.push(this);}observe(){}}
};
vm.createContext(fileContext);vm.runInContext(source.slice(fileStart,fileEnd),fileContext);
assert.deepEqual(fileCommands.map(button=>button.label),['Abrir projeto','Salvar projeto']);
assert.ok(!source.includes('ribbon-image'));
const openButton=fileCommands.find(button=>button.id==='ribbon-project-open'),saveButton=fileCommands.find(button=>button.id==='ribbon-project-save');
assert.equal(openButton.attributes['aria-haspopup'],'dialog');assert.equal(openButton.dataset.camHelp,'project-open');
assert.equal(saveButton.dataset.panel,undefined);assert.equal(saveButton.dataset.camHelp,'project');assert.equal(saveButton.attributes['aria-haspopup'],'dialog');
openButton.onclick();assert.equal(fileContext.$('project-open').clicks,1);assert.deepEqual(filePanels,[]);
saveButton.onclick();assert.deepEqual(filePanels,[]);assert.equal(fileContext.$('project-save').clicks,1,'top save delegates to the save action without opening settings');
for(const id of ['project-open','project-save']){
 const button=fileCommands.find(button=>button.id==='ribbon-'+id),control=fileContext.$(id),clicks=control.clicks,panels=filePanels.length;
 assert.equal(button.attributes['aria-label'],button.label);
 control.disabled=true;fileObservers.forEach(observer=>observer.callback());assert.equal(button.disabled,true);
 button.onclick();assert.equal(control.clicks,clicks);assert.equal(filePanels.length,panels,'disabled navigation and file actions do nothing');
 control.disabled=false;fileObservers.forEach(observer=>observer.callback());assert.equal(button.disabled,false);
}
assert.ok(!source.includes("panelCommand(fileCommands,'Projeto'"),'project settings use a header gear rather than an extra ribbon item');

// The model entry point is source-aware. Web keeps its direct STL picker;
// desktop chooses PC/SolidCraft, and loaded models share one configuration pane.
const modelStart=source.indexOf(" page('model'"),modelEnd=source.indexOf(' let reachReturn=',modelStart),modelRibbonStart=source.indexOf(' const importButton='),modelRibbonEnd=source.indexOf(' const preparation=group(',modelRibbonStart);
assert.ok(modelStart>0&&modelEnd>modelStart&&modelRibbonStart>0&&modelRibbonEnd>modelRibbonStart,'model panel and import command must be isolated from the rest of initWorkspace');
const modelNodes=new Map(),modelButtons=[],modelCalls=[],modelOpens=[];
function modelElement(tag='div',text=''){return {...element(),tag,textContent:text,hidden:false,disabled:false,append(...children){this.children.push(...children);},prepend(...children){this.children.unshift(...children);}};}
const modelHint=modelElement('p'),modelUpload=modelElement('label'),modelSection=modelElement('section');modelSection.querySelector=()=>modelHint;
const modelNode=id=>{if(!modelNodes.has(id))modelNodes.set(id,modelElement());return modelNodes.get(id);};modelNode('file').closest=selector=>selector==='section'?modelSection:modelUpload;modelNode('file').click=()=>modelCalls.push('fallback-picker');
let modelSource={kind:'none',desktop:false,busy:false,canImport:true,key:'initial'},modelNavigationAllowed=true,deferredModelOpen=null;
const modelContext={ribbon:{dataset:{workbench:'xyz'}},pages:{},sets:{model:{title:''}},active:null,fileCommands:{},$:modelNode,getModelSource:()=>modelSource,
 page(id,label,node){modelContext.pages[id]={label,node:{querySelector:()=>node}};},
 make(tag,cls,text){const node=modelElement(tag,text);node.className=cls;modelButtons.push(node);return node;},
 onRefreshModel(){modelCalls.push('refresh');},onExportModel(){modelCalls.push('export');},importModel(){modelCalls.push('picker');},onOpenSolidCraft(){modelCalls.push('solidcraft');},
 open(panel,tab,options={}){if(!modelNavigationAllowed){deferredModelOpen=()=>{modelNavigationAllowed=true;modelContext.open(panel,tab,options);};return false;}modelOpens.push({panel,tab});modelContext.active=panel;options.afterOpen?.();return true;},
 command(parent,label,image,onclick){const node=modelElement('button'),span=modelElement('span',label);node.onclick=onclick;node.querySelector=()=>span;modelButtons.push(node);return node;},
 MutationObserver:class{observe(){}}
};
vm.createContext(modelContext);vm.runInContext(source.slice(modelStart,modelEnd)+'\n'+source.slice(modelRibbonStart,modelRibbonEnd),modelContext);
const modelButton=id=>modelButtons.find(node=>node.id===id),refreshButton=modelButton('model-refresh'),exportButton=modelButton('model-export-stl'),orientationButton=modelButton('model-orientation'),ribbonModel=modelButton('ribbon-model'),cadHost=modelButton('model-solidcraft-host'),chooser=modelButton('model-source-chooser');
assert.equal(modelUpload.hidden,true,'the native file input remains available without a duplicate visible upload block');
assert.equal(modelButton('model-import-solidcraft').hidden,true);ribbonModel.onclick();assert.deepEqual(modelCalls,['picker']);assert.equal(modelOpens.length,0,'initial web import opens the picker directly');
modelSource={...modelSource,desktop:true};modelContext.syncModelSource();ribbonModel.onclick();assert.equal(modelOpens.at(-1).panel,'model');assert.equal(chooser.hidden,false);assert.equal(modelButton('model-import-solidcraft').hidden,false);assert.equal(modelCalls.length,1,'desktop first offers the two model sources');
modelButton('model-import-computer').onclick();assert.equal(modelCalls.at(-1),'picker');
modelNavigationAllowed=false;modelButton('model-import-solidcraft').onclick();assert.equal(cadHost.hidden,true);assert.notEqual(modelCalls.at(-1),'solidcraft','a rejected/deferred draft guard never opens the connector');deferredModelOpen();assert.equal(cadHost.hidden,false);assert.equal(modelCalls.at(-1),'solidcraft');
modelSource={...modelSource,key:'new-tab'};modelContext.syncModelSource();assert.equal(cadHost.hidden,true,'new project context clears an unfinished CAD choice');
modelSource={kind:'file',desktop:true,busy:false,canImport:false,key:'pc-model'};modelNode('file').disabled=true;modelContext.syncModelSource();assert.equal(ribbonModel.disabled,false,'configuration stays available after operations disable new imports');assert.equal(ribbonModel.querySelector('span').textContent,'Importar modelo');assert.equal(chooser.hidden,true);assert.equal(cadHost.hidden,true);assert.equal(refreshButton.hidden,false);assert.equal(exportButton.hidden,false);assert.equal(orientationButton.hidden,false);ribbonModel.onclick();assert.equal(modelCalls.at(-1),'picker');
assert.equal(modelNode('model-analyze-reach').hidden,false);
modelContext.ribbon.dataset.workbench='continuous';modelContext.syncModelSource();assert.equal(modelNode('model-analyze-reach').hidden,true);
modelContext.ribbon.dataset.workbench='indexed';modelContext.syncModelSource();assert.equal(modelNode('model-analyze-reach').hidden,false);
refreshButton.onclick();assert.equal(modelCalls.at(-1),'refresh');refreshButton.disabled=true;const callCount=modelCalls.length;refreshButton.onclick();assert.equal(modelCalls.length,callCount);
assert.equal(exportButton.textContent,'Exportar STL');assert.match(exportButton.title,/antes da orientação CAM/);exportButton.onclick();assert.equal(modelCalls.at(-1),'export');exportButton.disabled=true;exportButton.onclick();assert.equal(modelCalls.length,callCount+1);
orientationButton.onclick();assert.deepEqual(modelOpens.at(-1),{panel:'setup',tab:'orientation'});
const modelStockButton=modelButton('model-configure-stock');
assert.equal(modelStockButton.hidden,true);
modelSource={...modelSource,key:'vector-model',format:'dxf'};modelContext.syncModelSource();
assert.equal(modelStockButton.hidden,false);assert.equal(orientationButton.hidden,true);
modelStockButton.onclick();assert.deepEqual(modelOpens.at(-1),{panel:'setup',tab:'stock'});
delete modelSource.format;
modelSource={...modelSource,kind:'solidcraft',key:'cad-model'};modelContext.syncModelSource();assert.equal(cadHost.hidden,false);assert.equal(refreshButton.hidden,true);assert.equal(exportButton.hidden,false);assert.equal(orientationButton.hidden,false);assert.equal(chooser.hidden,true);
modelSource={...modelSource,busy:true};modelContext.syncModelSource();assert.equal(ribbonModel.disabled,true);assert.equal(exportButton.disabled,true);assert.equal(orientationButton.disabled,true);
modelSource={kind:'none',desktop:false,busy:false,canImport:true,key:'new-web-tab'};modelNode('file').disabled=false;modelContext.syncModelSource();assert.equal(cadHost.hidden,true);assert.equal(exportButton.hidden,true);assert.equal(refreshButton.hidden,true);assert.equal(ribbonModel.querySelector('span').textContent,'Importar modelo');
assert.doesNotMatch(source,/onChooseModel|model-choose-stl|Escolher outro STL|Abrir outro STL/,'separate replacement command has been removed');

// Dimensions are an HTML overlay inside the 3D viewport, independent of the
// canvas drawing and removal state.
const dimensionsStart=source.indexOf(' const dimensions='),dimensionsEnd=source.indexOf(' const group=',dimensionsStart);
assert.ok(dimensionsStart>0&&dimensionsEnd>dimensionsStart);
let dimensionsNode;
const dimensionsContext={make(tag,className,innerHTML){return {...element(),tag,className,innerHTML};},q(selector){assert.equal(selector,'.viewport');return {prepend(node){dimensionsNode=node;}};}};
vm.createContext(dimensionsContext);vm.runInContext(source.slice(dimensionsStart,dimensionsEnd),dimensionsContext);
assert.equal(dimensionsNode.id,'viewport-dimensions');assert.equal(dimensionsNode.attributes.role,'group');
assert.equal(dimensionsNode.dataset.camHelp,'viewport-dimensions');assert.equal(dimensionsNode.tabIndex,0);
assert.match(dimensionsNode.attributes['aria-label'],/milímetros.*X, Y e Z/);
assert.match(dimensionsNode.innerHTML,/>STL<.*id="viewport-stl-dimensions"/);
assert.match(dimensionsNode.innerHTML,/>Bloco<.*id="viewport-stock-dimensions"/);
assert.match(dimensionsNode.innerHTML,/X × Y × Z/);

// Test the real context-menu bindings. They select a stable operation ID without
// entering its editor, and use the same model refresh callback as the panel.
function menuElement(){return {children:[],dataset:{},attributes:{},listeners:{},style:{},hidden:false,disabled:false,focusCount:0,isConnected:true,
 setAttribute(name,value){this.attributes[name]=value;},replaceChildren(){this.children=[];},append(child){this.children.push(child);},focus(){this.focusCount++;},
 addEventListener(type,handler){(this.listeners[type]??=[]).push(handler);},contains(target){return this===target||this.children.some(child=>child.contains(target));},
 getBoundingClientRect(){return {left:20,bottom:60,width:190,height:40};},querySelector(){return this.children.find(child=>!child.disabled)??null;},
 dispatch(type,options={}){const event={type,key:'',target:this,currentTarget:this,clientX:790,clientY:590,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},...options};for(const handler of this.listeners[type]??[])handler(event);return event;}
};}
const menuNodes=new Map(),recalculated=[],refreshes=[],menuDoc=menuElement(),menuWindow={...menuElement(),innerWidth:800,innerHeight:600};menuDoc.body=menuElement();
let recalcAllowed=true;
const menuContext={document:menuDoc,window:menuWindow,Number,Math,
 getModelSource:()=>({internalRelief:false}),
 $(id){if(!menuNodes.has(id))menuNodes.set(id,menuElement());return menuNodes.get(id);},
 make(tag,cls,text){const node=menuElement();node.tag=tag;node.className=cls;node.textContent=text;return node;},
 onRecalculateOperation(id){recalculated.push(id);},onRefreshModel(){refreshes.push(true);},canRecalculateOperation(){return recalcAllowed;}
};
vm.createContext(menuContext);
const menuStart=source.indexOf(' const treeMenu='),menuEnd=source.indexOf(' const autosaveStatus=',menuStart);assert.ok(menuStart>0&&menuEnd>menuStart);
vm.runInContext(source.slice(menuStart,menuEnd)+'\nthis.menu=treeMenu;',menuContext);
const menu=menuContext.menu,operationAnchor=menuElement(),row={dataset:{operationId:'17'},querySelector(){return operationAnchor;}},operationTarget={closest(){return row;}};
const rightClick=menuContext.$('program-list').dispatch('contextmenu',{target:operationTarget});
assert.equal(rightClick.prevented,true);assert.equal(menu.hidden,false);assert.equal(menu.attributes.role,'menu');assert.equal(menu.attributes['aria-label'],'Ações da operação');
assert.equal(menu.children[0].attributes.role,'menuitem');assert.equal(menu.children[0].textContent,'Atualizar percurso');assert.equal(menu.children[0].focusCount,1);
assert.equal(menu.style.left,'606px');assert.equal(menu.style.top,'556px','menu is clamped inside the viewport');
row.dataset.operationId='23';menu.children[0].onclick();assert.deepEqual(recalculated,[17],'context action uses the ID selected when opened');assert.equal(menu.hidden,true);assert.equal(operationAnchor.focusCount,1);

const wrongKey=menuContext.$('program-list').dispatch('keydown',{target:operationTarget,key:'Enter'});assert.equal(wrongKey.prevented,false);assert.equal(menu.hidden,true);
menuContext.$('program-list').dispatch('keydown',{target:operationTarget,key:'F10',shiftKey:true});assert.equal(menu.hidden,false);assert.equal(menu.style.left,'20px');assert.equal(menu.style.top,'60px');
const menuEscape=menu.dispatch('keydown',{key:'Escape'});assert.equal(menuEscape.prevented,true);assert.equal(menuEscape.stopped,true);assert.equal(menu.hidden,true);
recalcAllowed=false;menuContext.$('program-list').dispatch('contextmenu',{target:operationTarget});assert.equal(menu.children[0].disabled,true);menu.children[0].onclick();assert.deepEqual(recalculated,[17]);assert.equal(menu.focusCount,1,'a disabled action leaves keyboard focus on the menu');
menuDoc.dispatch('pointerdown',{target:menuElement()});assert.equal(menu.hidden,true,'outside pointer closes the menu');

for(const id of ['tree-model','tree-models-heading']){
 menuContext.$(id).dispatch('keydown',{key:'ContextMenu'});assert.equal(menu.children[0].textContent,'Atualizar modelo');assert.equal(menu.attributes['aria-label'],'Ações do modelo');menu.children[0].onclick();
}
assert.equal(refreshes.length,2,'both the model row and Models heading expose refresh');
menuContext.$('model-refresh').disabled=true;menuContext.$('tree-model').dispatch('contextmenu');assert.equal(menu.children[0].disabled,true);menu.children[0].onclick();assert.equal(refreshes.length,2);
menuWindow.dispatch('resize');assert.equal(menu.hidden,true);menuContext.$('model-refresh').disabled=false;
menuContext.$('tree-model').dispatch('contextmenu');menuDoc.dispatch('pointerdown',{target:menu.children[0]});assert.equal(menu.hidden,false,'clicking inside keeps the action available');
menu.dispatch('keydown',{key:'Tab'});assert.equal(menu.hidden,true);menuContext.$('tree-model').dispatch('contextmenu');menuDoc.dispatch('scroll');assert.equal(menu.hidden,true);

let reliefEdits=0;
menuContext.getModelSource=()=>({internalRelief:true});
menuContext.onEditRelief=()=>reliefEdits++;
menuContext.$('tree-model').dispatch('contextmenu');
assert.equal(menu.children[0].textContent,'Editar relevo');menu.children[0].onclick();
assert.equal(reliefEdits,1);assert.equal(refreshes.length,2);

// Preset drafts stay visible when a tab/panel navigation needs confirmation.
// Returning to Presets refreshes the operation preview without resetting input.
{
 let dirty=true,reviewResume=null,refreshes=0,scrolls=0,cancelFocus=0;
 const prompt={hidden:true,scrollIntoView(){scrolls++;}},cancel={focus(){cancelFocus++;}};
 ctx.presetLibrary={hasUnsavedChanges:()=>dirty,refresh(){refreshes++;},beforeLeave(resume){reviewResume=resume;prompt.hidden=false;return false;},element:{querySelector(selector){return selector==='#preset-library-confirm'?prompt:selector==='#preset-library-confirm-no'?cancel:null;}}};
 ctx.sets.library={title:'Biblioteca',pages:['library','presetlibrary']};for(const id of ctx.sets.library.pages)ctx.pages[id]={label:id,node:{...element(),id:'panel-'+id}};
 ctx.open('library','presetlibrary',{force:true});assert.equal(refreshes,1);assert.equal(ctx.pages.presetlibrary.node.hidden,false);
 assert.equal(ctx.selectTab('library'),false);assert.equal(ctx.pages.presetlibrary.node.hidden,false);assert.equal(ctx.pages.library.node.hidden,true);assert.equal(prompt.hidden,false);assert.ok(scrolls>0&&cancelFocus>0);assert.equal(ctx.tabs.children[1].attributes['aria-selected'],'true');
 dirty=false;prompt.hidden=true;reviewResume();assert.equal(ctx.pages.library.node.hidden,false);assert.equal(ctx.pages.presetlibrary.node.hidden,true);
 const beforeRefresh=refreshes;ctx.selectTab('presetlibrary');assert.equal(refreshes,beforeRefresh+1);ctx.selectTab('library');dirty=true;
 ctx.beforePanelChange=(next,{resume})=>ctx.presetLibrary.beforeLeave(resume);assert.equal(ctx.close(),false);assert.equal(ctx.pages.presetlibrary.node.hidden,false,'panel close reveals a dirty preset even if another library tab was visible');assert.equal(ctx.inspector.hidden,false);
 ctx.close({force:true});assert.equal(ctx.inspector.hidden,true);ctx.showPresetReview();assert.equal(ctx.active,'library');assert.equal(ctx.inspector.hidden,false);assert.equal(ctx.pages.presetlibrary.node.hidden,false,'new-operation review can reveal an editor hidden by a temporary forced close');
 dirty=false;prompt.hidden=true;ctx.open('library','library');assert.equal(ctx.pages.library.node.hidden,false);
}
// Library navigation returns to the live operation form, with no snapshot or
// parameter write. Preset edits must be resolved before that return can run.
{
 const params={operation:'parallel',feed:2175,step:.15,tool:'taperball'},savedOperation={id:17,name:'Paredes',parameters:{feed:1800}};
 ctx.operationParameters=params;ctx.savedOperation=savedOperation;ctx.beforePanelChange=()=>true;ctx.presetLibrary=null;
 ctx.close({force:true});ctx.open('library');assert.equal(ctx.libraryReturn.hidden,true,'a standalone library has no operation-return button');assert.equal(ctx.returnToOperation(),false);
 for(const target of ['library','presetlibrary']){
  ctx.open('operation','area');ctx.open('library',target);assert.equal(ctx.libraryReturn.hidden,false);
  ctx.selectTab(target==='library'?'presetlibrary':'library');assert.equal(ctx.libraryReturn.hidden,false,'return context survives library tab switches');
  const returnTab=target==='presetlibrary'?'strategy':'tool';assert.equal(ctx.libraryReturnContext.activeTab,returnTab);
  assert.equal(ctx.returnToOperation(),true);assert.equal(ctx.active,'operation');assert.equal(ctx.pages[returnTab].node.hidden,false);assert.equal(ctx.libraryReturn.hidden,true);
  assert.equal(ctx.operationParameters,params);assert.equal(ctx.savedOperation,savedOperation);assert.equal(params.feed,2175);assert.equal(savedOperation.parameters.feed,1800);
 }
 ctx.open('operation','strategy');ctx.open('library');assert.equal(ctx.libraryReturnContext.activeTab,'strategy');ctx.returnToOperation();assert.equal(ctx.pages.strategy.node.hidden,false,'managing the tool picker from Passadas returns to Passadas');
 let dirty=true,resumeReturn=null;const prompt={hidden:true,scrollIntoView(){}},cancel={focus(){}};
 ctx.presetLibrary={hasUnsavedChanges:()=>dirty,refresh(){},element:{querySelector(selector){return selector==='#preset-library-confirm'?prompt:cancel;}},beforeLeave(resume){resumeReturn=resume;prompt.hidden=false;return false;}};
 ctx.beforePanelChange=(next,{current,resume})=>current==='library'&&dirty?ctx.presetLibrary.beforeLeave(resume):true;
 ctx.open('library','presetlibrary');assert.equal(ctx.returnToOperation(),false);assert.equal(ctx.active,'library');assert.equal(ctx.libraryReturn.hidden,false);assert.equal(ctx.pages.presetlibrary.node.hidden,false);assert.equal(prompt.hidden,false);
 // Cancel means the continuation is not called; all operation values stay put.
 assert.equal(ctx.operationParameters,params);assert.equal(params.step,.15);assert.equal(savedOperation.parameters.feed,1800);
 dirty=false;prompt.hidden=true;resumeReturn();assert.equal(ctx.active,'operation');assert.equal(ctx.pages.strategy.node.hidden,false);assert.equal(ctx.operationParameters,params);
 ctx.open('library');ctx.open('project');ctx.open('library');assert.equal(ctx.libraryReturn.hidden,true,'leaving for another panel clears the return context');
 ctx.open('operation');ctx.open('library');ctx.close({force:true});ctx.open('library');assert.equal(ctx.libraryReturn.hidden,true,'closing clears context before a later standalone visit');
}

// Passadas receives both initialized controls, with the tool picker directly
// above presets. Their handlers and values survive moving out of Ferramenta.
{
 const preset={value:'hardwood',onclick(){},parent:'tool'},picker={value:'ball',onclick(){},parent:'tool'},moved=[],strategyName={after(...nodes){for(const node of nodes){node.parent='strategy';moved.push(node);}}};
 const line=source.split('\n').find(line=>line.startsWith(" const operationTools="));assert.ok(line);
 vm.runInNewContext(line,{strategyName,q:selector=>selector==='.operation-library'?picker:null,$:id=>id==='material-presets'?preset:null});
 assert.equal(moved.length,2);assert.equal(moved[0],picker);assert.equal(moved[1],preset);assert.equal(preset.parent,'strategy');assert.equal(picker.parent,'strategy');assert.equal(preset.value,'hardwood');assert.equal(picker.value,'ball');assert.equal(typeof preset.onclick,'function');assert.equal(typeof picker.onclick,'function');
 vm.runInNewContext(line,{strategyName,q:()=>null,$:()=>null});assert.equal(moved.length,2,'optional control UIs are not duplicated');
}

// A saved operation displays only its current strategy name. A new operation
// still has the normal picker, even when its buttons are disabled by busy work.
{
 let editingName=null;const picker={hidden:false,buttons:[{disabled:true},{disabled:true}]},name={hidden:true,textContent:''};
 const context={getEditingOperation:()=>editingName,strategyPicker:picker,strategyName:name};vm.createContext(context);vm.runInContext(functionSource('syncStrategyPresentation'),context);
 context.syncStrategyPresentation();assert.equal(picker.hidden,false);assert.equal(name.hidden,true);
 for(const label of ['Faceamento','Paralelo 3D','Desbaste 2D','Desbaste 3D','Desbaste em camadas']){
  editingName=label;context.syncStrategyPresentation();assert.equal(picker.hidden,true);assert.equal(name.hidden,false);assert.equal(name.textContent,label);
 }
 editingName=null;context.syncStrategyPresentation();assert.equal(picker.hidden,false);assert.equal(name.hidden,true);assert.equal(name.textContent,'');assert.equal(picker.buttons[0].disabled,true,'presentation does not unlock a control');
}
// External MCP progress is modal while running and retains the final result.
// Dismissing a result must not reopen it on unrelated application renders.
{
 const nodes=new Map(),events={},focuses=[];let opens=0,closes=0,cancels=0;
 const node=id=>{if(!nodes.has(id))nodes.set(id,{id,hidden:false,textContent:'',parentElement:null,focus(){focuses.push(id);}});return nodes.get(id);};
 const anchor={isConnected:true,focus(){focuses.push('trigger');}},dialog={open:false,dataset:{},showModal(){this.open=true;opens++;},close(){this.open=false;closes++;},addEventListener(type,handler){assert.ok(!events[type],type);events[type]=handler;}},actions={children:[],prepend(child){child.parentElement=this;this.children.unshift(child);}};
 const close=node('recalc-dialog-close'),cancel=node('project-cancel');cancel.onclick=()=>cancels++;
 // Run the original dialog setup and registrations together, including the
 // accessibility attributes and movement of the existing progress view.
 const progress=element(),body=element(),dialogStart=source.search(/\bconst\s+recalcDialog\s*=/);
 assert.ok(dialogStart>=0&&dialogStart<menuStart);
 Object.assign(dialog,{attributes:{},setAttribute(name,value){this.attributes[name]=value;},
  querySelector(selector){assert.equal(selector,'.recalc-dialog-actions');return actions;},
  insertBefore(child,before){this.inserted=[child,before];}});
 const c=vm.createContext({recalcProgress:progress,$:node,document:{activeElement:anchor,body},
  make(tag){assert.equal(tag,'dialog');return dialog;},recalculationNavigation:()=>({stop(){}}),closeContextMenu(){},activeGrouping:null});
 vm.runInContext(source.slice(dialogStart,menuStart),c);
 assert.equal(body.children[0],dialog);assert.equal(dialog.attributes['aria-labelledby'],'recalc-dialog-title');assert.equal(dialog.attributes['aria-describedby'],'recalc-progress-label');
 assert.equal(dialog.inserted[0],progress);assert.equal(dialog.inserted[1],actions);
 assert.deepEqual(Object.keys(events).sort(),['cancel','keydown']);assert.equal(typeof close.onclick,'function');
 c.syncRecalculationProgress(null);assert.equal(opens,0);assert.equal(cancel.hidden,true);assert.equal(cancel.parentElement,actions);assert.equal(actions.children.length,1,'the original cancellation button is moved once');
 c.syncRecalculationProgress({state:'running',completed:0,total:2,label:'Desbaste',message:'Preparando cálculo…'});assert.equal(dialog.open,true);assert.equal(opens,1);assert.equal(close.hidden,true);assert.equal(cancel.hidden,false);assert.equal(node('recalc-dialog-title').textContent,'Recalculando percursos');assert.equal(node('recalc-dialog-count').textContent,'0 de 2 operações processadas');assert.equal(focuses.at(-1),'project-cancel');
 const key={key:'Escape',preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;}};events.keydown(key);assert.equal(key.prevented,true);assert.equal(key.stopped,true);assert.equal(dialog.open,true);assert.equal(cancels,0,'Escape cannot hide or cancel active computation');
 const nativeCancel={preventDefault(){this.prevented=true;}};events.cancel(nativeCancel);assert.equal(nativeCancel.prevented,true);assert.equal(dialog.open,true);close.onclick();assert.equal(dialog.open,true);
 c.syncRecalculationProgress({state:'running',completed:1,total:2,label:'Acabamento',message:'Faixa 10 de 20'});assert.equal(opens,1);assert.equal(actions.children.length,1);assert.equal(node('recalc-dialog-count').textContent,'1 de 2 operações processadas');
 c.syncRecalculationProgress({state:'done',completed:2,total:2,message:'Percursos atualizados.'});assert.equal(dialog.open,true);assert.equal(cancel.hidden,true);assert.equal(close.hidden,false);assert.equal(node('recalc-dialog-title').textContent,'Percursos atualizados');assert.equal(focuses.at(-1),'recalc-dialog-close');close.onclick();assert.equal(dialog.open,false);assert.equal(closes,1);assert.equal(focuses.at(-1),'trigger');
 c.syncRecalculationProgress({state:'done',completed:2,total:2,message:'Percursos atualizados.'});assert.equal(dialog.open,false);assert.equal(opens,1,'a render after dismissal does not reopen an old result');
 for(const state of ['cancelled','error']){c.syncRecalculationProgress({state:'running',completed:0,total:1});assert.equal(dialog.open,true);cancel.onclick();assert.equal(cancels,state==='cancelled'?1:2,'the moved cancel button retains its handler');c.syncRecalculationProgress({state,completed:0,total:1});assert.equal(dialog.open,true);assert.equal(cancel.hidden,true);assert.equal(close.hidden,false);assert.equal(dialog.dataset.state,state);events.cancel({preventDefault(){}});assert.equal(dialog.open,false);c.syncRecalculationProgress({state,completed:0,total:1});assert.equal(dialog.open,false);}
 anchor.hidden=true;c.syncRecalculationProgress({state:'running',completed:0,total:1});assert.equal(dialog.open,true);c.syncRecalculationProgress(null);assert.equal(dialog.open,false,'opening/resetting a project clears stale progress');assert.equal(vm.runInContext('recalcState',c),null);assert.equal(focuses.at(-1),'tree-model','a trigger hidden after completion falls back to a visible tree control');
 test('chat progress preserves approval focus, closes on success and retains failures',()=>{
  const starts=[];
  const navigation=vm.runInContext('navigation',c);
  navigation.start=chat=>{
   starts.push(chat);
   dialog.open=true;
   return true;
  };
  const card={closest:()=>true,focus:()=>focuses.push('card')};
  c.document.activeElement=card;
  const run={control:{chat:true}};
  const running={state:'running',completed:0,total:1};
  c.syncRecalculationProgress(running,{run});
  assert.equal(focuses.at(-1),'card');
  assert.equal(cancel.hidden,false);
  c.syncRecalculationProgress(running,{run});
  assert.deepEqual(starts,[true]);
  c.syncRecalculationProgress({...running,state:'done',completed:1});
  assert.equal(dialog.open,false);
  assert.equal(focuses.at(-1),'card');
  c.syncRecalculationProgress(running,{run});
  c.syncRecalculationProgress({...running,state:'error'});
  assert.equal(dialog.open,true);
  assert.equal(close.hidden,false);
  assert.equal(focuses.at(-1),'card');
  close.onclick();
  c.syncRecalculationProgress(running,{run:{external:true,control:{}}});
  c.syncRecalculationProgress({...running,state:'done',completed:1});
  assert.equal(dialog.open,false,'a completed MCP job must not obstruct the simulation');
  for(const control of [undefined,{}]){
   c.syncRecalculationProgress(running,{run:{control}});
   c.syncRecalculationProgress({...running,state:'done'});
   assert.equal(dialog.open,true);
   assert.equal(focuses.at(-1),'recalc-dialog-close');
   close.onclick();
  }
  assert.deepEqual(starts,[true,true,false]);
 });
}
{
 let refreshes=0;ctx.machineLibrary={refresh(){refreshes++;}};ctx.sets.setup={title:'Configuração da montagem',pages:['machine']};ctx.pages.machine={label:'Máquina',node:{...element(),id:'panel-machine'}};
 ctx.open('setup','machine',{force:true});assert.equal(ctx.pages.machine.node.hidden,false);assert.equal(refreshes,1);assert.equal(operationFooter.hidden,true);assert.equal(tabs.children[0].dataset.page,'machine');
 ctx.setTabletLibrary(true);
 assert.deepEqual(Array.from(ctx.sets.library.pages),['library','presetlibrary','machine']);
 assert.equal(ctx.active,'library');
 assert.equal(tabs.children[2].attributes['aria-selected'],'true');
 assert.equal(refreshes,1,'moving the tab keeps the live machine form intact');
 ctx.open('setup','machine',{force:true});
 assert.equal(ctx.active,'library','direct setup links follow the tablet machine tab');
 ctx.setTabletLibrary(false);
 assert.equal(ctx.active,'setup');
 assert.equal(refreshes,2);
 assert.equal(tabs.children[0].dataset.page,'machine');
 assert.equal(ctx.sets.library.pages.includes('machine'),false);
 ctx.setTabletLibrary(true);
 ctx.open('operation','tool',{force:true});
 ctx.open('library','machine',{force:true});
 ctx.setTabletLibrary(false);
 assert.equal(ctx.libraryReturn.hidden,false);
 const guard=ctx.beforePanelChange;
 let protectedDraft=false;
 ctx.beforePanelChange=(next,{current})=>{
  protectedDraft=next===null&&current==='library';
  return next==='operation';
 };
 assert.equal(ctx.close(),false);
 assert.ok(protectedDraft,'a layout switch must not bypass the pending operation guard');
 assert.equal(ctx.returnToOperation(),true);
 assert.equal(ctx.pages.tool.node.hidden,false);
 ctx.beforePanelChange=guard;
 const registration=source.match(/\bpage\s*\(\s*['"]orientation['"][\s\S]*?(?=\bconst\s+strategy\s*=)/)?.[0];
 const declarations=source.match(/\bconst\s+sets\s*=\s*\{[\s\S]*?\}\s*;/)?.[0];
 assert.ok(registration&&declarations);
 for(const fixtures of [null,{element:element()}])for(const machineLibrary of [null,{element:element()}]){
  const pages={};
  const actual=vm.runInNewContext(registration+declarations+'\nsets.setup.pages',{fixtures,machineLibrary,presetLibrary:null,pages,
   q:element,$:()=>({closest:element}),page(id,label,node){pages[id]={label,node};}});
  assert.equal(Object.hasOwn(pages,'machine'),!!machineLibrary);
  if(machineLibrary){assert.equal(pages.machine.label,'Máquina');assert.equal(pages.machine.node,machineLibrary.element);}
  assert.deepEqual(Array.from(actual),['orientation','origin','stock',...(fixtures?['fixtures']:[]),...(machineLibrary?['machine']:[])],'optional fixtures and machine tabs retain setup order');
 }
 // Run the actual registration guard and tab list for each distribution.
 // Opening Preferences must never start the installer, even on supported hosts.
 const pluginRegistration=source.match(/\bconst\s+pluginSettings\s*=[\s\S]*?(?=\basync\s+function\s+showPlugins\s*\()/)?.[0];
 assert.ok(pluginRegistration);
 for(const [protocol,desktop,portable,available] of [
  ['https:',false,false,true],['tauri:',true,false,true],['http:',false,false,false],
  ['file:',false,true,false],['https:',false,true,false]
 ]){
  const pages={project:ctx.pages.project};
  const settings=vm.runInNewContext(pluginRegistration+declarations+'\nsets.project',{
   fixtures:null,machineLibrary:null,presetLibrary:null,pages,location:{protocol},
   __TAURI__:desktop?{core:{invoke(){assert.fail('unexpected IPC');}}}:undefined,
   $:id=>id==='portable-rotary'&&portable,make:element,
   page(id,label,node){pages[id]={label,node:{...node,id:'panel-'+id}};}
  });
  const expected=available?['project','plugins']:['project'];
  assert.deepEqual(Array.from(settings.pages),expected);
  assert.equal(Object.hasOwn(pages,'plugins'),available);
  let opened=0;
  ctx.showPlugins=()=>{opened++;};
  ctx.sets.project=settings;
  if(available)ctx.pages.plugins=pages.plugins;
  else delete ctx.pages.plugins;
  ctx.open('project',undefined,{force:true});
  assert.deepEqual(tabs.children.map(tab=>tab.dataset.page),expected);
  assert.equal(opened,0);
  if(available){
   tabs.children[1].onclick();
   assert.equal(opened,1);assert.equal(ctx.pages.plugins.node.hidden,false);assert.equal(ctx.pages.project.node.hidden,true);
   tabs.children[0].onclick();
   assert.equal(ctx.pages.plugins.node.hidden,true);assert.equal(ctx.pages.project.node.hidden,false);
  }
 }
}
console.log('Workspace navigation: guarded panels, geometry context, new-operation delegation, direct Save delegation, model refresh, viewport dimensions, context actions, disabled states, keyboard/focus, operation-return guards, saved-strategy presentation, machine setup and recalculation popup lifecycle OK.');
