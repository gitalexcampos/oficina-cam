import {PROJECT_MAX_CONFIGURATIONS,loadConfigurationState,checkModelProjectSize} from './project.js';
import {copyConfigurationDocument,configurationCADSources} from './configuration-model.js';
import {externalDependency,validatedExternalOperation} from './plugin-recipe.js';
import {checkSetupOrder} from './configuration-work.js';
import {importConfigurationItems} from './configuration-import.js';
import {reviewParkedRegion} from './project-regions.js';
import {updateAssemblyParameters} from '../assembly/assembly-cam.js';
import {propagateConfigurationCAD,dropConfigurationSources} from './configuration-cad.js';
import {linkConfigurationCopy,detachConfiguration,trimConfigurationLinks} from './configuration-cad.js';

// The active setup lives in the existing CAM workspace. Only inactive setups
// hold a session, kept separate from the editable inputs written to disk.
export function createConfigurationBook(data){
 // One opaque identity per open project. Even the same file opened twice
 // must not inherit calculated stock from another tab or an earlier load.
 const stockScope={};
 const restriction=data?.assisted?{assisted:true}:{};
 if(data?.configurations){
  const activeId=data.activeConfigurationId;
  return {...restriction,stockScope,activeId,items:data.configurations.map(({id,name,state,cadLinks,workOffset,stockFrom,externalOperation})=>({
   id,name,...(workOffset?{workOffset}:{}),...(stockFrom?{stockFrom}:{}),...(cadLinks?{cadLinks}:{}),...(externalOperation?{externalOperation:validatedExternalOperation(externalOperation)}:{}),...(id===activeId?{}:{state})
  }))};
 }
 const activeId=crypto.randomUUID();
 return {...restriction,stockScope,activeId,items:[{id:activeId,name:null}]};
}

export function hasNamedConfigurations(book){
 return !!book&&(book.items.length>1||book.items[0].name!==null);
}

export function configurationDocument(book,current){
 // Keep the old format for projects that never opt in.
 if(book?.assisted)current={...current,assisted:true};
 if(!hasNamedConfigurations(book))return current;
 return {...current,activeConfigurationId:book.activeId,configurations:book.items.map(({id,name,state,cadLinks,workOffset,stockFrom,externalOperation})=>({
  id,name,...(workOffset?{workOffset}:{}),...(stockFrom?{stockFrom}:{}),...(cadLinks?{cadLinks}:{}),...(externalOperation?{externalOperation}:{}),state:id===book.activeId?current:state
 }))};
}

// Copy-on-write. Keep the original book authoritative until the complete
// document (including inactive setups and the size limit) passes preflight.
export function stageExternalOperation(book,expected,recipe,current,defaultName,serialize){
 const row=book.items.find(item=>item.id===book.activeId);
 if(!row||book.assisted||row.externalOperation!==expected||row.stockFrom||row.workOffset&&row.workOffset!=='G54'||
    current.operations.length||current.drafts?.length||current.draft.pending||current.draft.editingDirty||current.draft.rotationPending)throw Error('stale');
 const next={...book,items:book.items.map(item=>item===row?
  {...item,name:item.name??defaultName,externalOperation:validatedExternalOperation(recipe)}:item)};
 serialize(configurationDocument(next,current));
 return next;
}

// The active editor has already remapped the replacement in its own workbench.
// Preserve that proposal, including selections that require operator review.
function revisedModel(current,after,update){
 const proposed={...current,originalModel:after.model,modelName:after.source.name,source:after.source};
 if(!update)return proposed;
 const {draftRegion,updated}=update;
 const draft={...current.draft,parameters:draftRegion.parameters,
  needsAreaReview:!!current.draft.needsAreaReview||draftRegion.needsAreaReview};
 const operations=current.operations.map((entry,i)=>({...entry,parameters:updated[i].parameters,
  needsAreaReview:updated[i].needsAreaReview}));
 return {...proposed,draft,operations,...(update.drafts?{drafts:update.drafts}:{})};
}
function revisedAssembly(current,assembly,update){
 const root=assembly.sources[0];
 const proposed={...current,assembly,originalModel:root.model,source:root.source,modelName:root.name};
 if(!update)return proposed;
 // Apply the same selection rules as the editor will on commit. An unrelated
 // addition can preserve chamfer indices, whereas a replacement may lose them.
 function remap(entry){
  const {param,review}=updateAssemblyParameters(entry.parameters,assembly,update);
  return {...entry,parameters:param,needsAreaReview:!!entry.needsAreaReview||review};
 }
 return {...proposed,draft:remap(current.draft),...(current.drafts?{drafts:current.drafts.map(d=>reviewParkedRegion(d,remap(d).parameters))}:{}),operations:current.operations.map(remap)};
}

// Validate the proposed document before any peer or live source changes.
// An independent setup can overflow the same file as a linked setup.
export function stageConfigurationModels(book,changes,nextAssembly,capture,serialize,update=null){
 if(!book||!nextAssembly&&book.items.length<2&&!update)return book;
 const links=book.items.find(item=>item.id===book.activeId)?.cadLinks??[];
 let next=book,revision;
 for(const {before,after,handle} of changes){
  const key=before.source?.key;
  const linked=links.some(link=>link.key===key);
  if(!after||before.source?.solidcraft&&!after.source?.solidcraft&&before.model===after.model){
   if(linked)next=dropConfigurationSources(next,new Set([key]));
   continue;
  }
  if(after.source===before.source&&before.model===after.model)continue;
  const geometry=before.model!==after.model;
  if(linked)next=propagateConfigurationCAD(next,before.source,after.model,after.source,{geometry,handle});
  revision=after;
 }
 // New assembly sources do not appear among the previous source IDs.
 const added=nextAssembly?.sources.some(part=>!changes.some(change=>change.before.id===part.id));
 if(!revision&&!added)return next;
 const proposed=nextAssembly?revisedAssembly(capture(),nextAssembly,update):revisedModel(capture(),revision,update);
 if(hasNamedConfigurations(next))serialize(configurationDocument(next,proposed));
 else checkModelProjectSize(proposed);
 return next;
}

// Loading a new part in an empty setup replaces the built-in sample only.
// Skip serialization for ordinary one-setup imports and built-in examples.
export function stageConfigurationImport(book,model,name,source,capture,serialize){
 const links=book.items.find(item=>item.id===book.activeId)?.cadLinks;
 const next=links?dropConfigurationSources(book,new Set(links.map(link=>link.key))):book;
 if(source&&book.items.length>1){
  const {assembly,rotary,rotaryStock,...current}=capture();
  const proposed={...current,originalModel:model,modelName:name,source,operations:[],fixtures:[],rotation:[0,0,0]};
  serialize(configurationDocument(next,proposed));
 }
 return next;
}

export function configurationRows(book,entries,defaultName,current){
 const members=new Map();
 for(const item of book.items)for(const {group} of item.cadLinks??[]){
  if(!members.has(group))members.set(group,[]);
  members.get(group).push(item);
 }
 return book.items.map(({id,name,state,session,cadLinks,workOffset,stockFrom,externalOperation})=>{
  const blocked=externalDependency(book.items,id);
  const operations=id===book.activeId?entries:session?.entries??state.operations;
  const data=id===book.activeId?current:state;
  const canLink=data?.canLinkCAD??(configurationCADSources(data).length>0);
  const peers=new Set(cadLinks?.flatMap(({group})=>members.get(group)));
  const sharedWith=Array.from(peers).filter(row=>row.id!==id).map(row=>row.name??defaultName);
  const chosen=operations.filter(e=>e.selected!==false);
  const rotary=!!data?.rotary||['indexed','continuous'].includes(data?.workbench);
  const ready=!blocked&&!rotary&&!data?.drafts?.some(d=>d.editingDirty)&&!data?.draft?.editingDirty&&!data?.draft?.rotationPending&&!!chosen.length&&chosen.every(e=>!e.needsAreaReview&&e.result?.paths?.length);
  return {id,name:name??defaultName,workOffset:workOffset??'G54',stockFrom:stockFrom??null,rotary,ready,canLink,sharedWith,linked:!!cadLinks?.length,...(externalOperation?{externalOperation}:{}),count:operations.length+(externalOperation?1:0),stale:!!blocked||operations.some(e=>e.needsAreaReview||!e.result?.paths?.length)};
 });
}

function copyInputs(state,empty,linked){
 // No worker results, simulation buffers, file handles or live CAD sessions.
 const copy=copyConfigurationDocument(loadConfigurationState(state),empty);
 delete copy.drafts;
 // The duplicate keeps its embedded geometry and source identity, but a
 // future external edit must not update two setups without user intent.
 for(const source of [copy.source,...(copy.assembly?.sources??[]).map(part=>part.source)]){
  if(!linked&&source?.solidcraft?.automatic)source.solidcraft.automatic=false;
 }
 Object.assign(copy.draft,{name:'',editingId:null,pending:false,editingDirty:false,rotationPending:false,rotationInputs:copy.rotation.slice()});
 return copy;
}

const sharedFields=['projectDirty','projectRevision','projectFileHandle','projectAutosaveEnabled','projectRecovery','projectSaveMessage','filename'];

// Keep a paused preview available for a quick switch back, but do not pin
// stock grids or reach maps for every setup ever visited. Never edit the
// previous session in place: a failed activation must be able to roll back.
function releasePreviews(session){
 const {reachAnalysis,workspace,simulationViewBefore,fields}=session;
 const saved={...session,sim:null,simTarget:0,simActive:false,simulationPanelOpen:false,simulationViewBefore:null,
  reachAnalysis:reachAnalysis?{choice:reachAnalysis.choice,resolution:reachAnalysis.resolution}:null};
 if(workspace?.panel==='simulation'){
  saved.workspace={...workspace,panel:null,tab:null};
  saved.fields={...fields,showpath:{...fields.showpath,checked:true},'sim-show-paths':{...fields['sim-show-paths'],checked:false}};
  if(simulationViewBefore){
   const {showLimits,...camera}=simulationViewBefore;
   saved.document={...session.document,view:{...session.document.view,...camera,showLimits,showPath:true}};
   saved.fields.showlimits={...fields.showlimits,checked:showLimits};
  }
 }
 return saved;
}

export function changeConfiguration(book,{action,id,name,selection},current,template,defaultName){
 const invalid=()=>Error('Configurações do projeto inválidas. Confira os nomes, os identificadores e a configuração ativa.');
 const adding=['duplicate','duplicateLinked','emptyCopy','new'].includes(action);
 if(adding&&book.items.length>=PROJECT_MAX_CONFIGURATIONS)throw Error('O projeto aceita até 32 configurações.');
 const items=book.items.map(item=>({...item,name:item.name??defaultName}));
 const index=items.findIndex(item=>item.id===id),source=items[index];
 if(!source&&action!=='new'&&action!=='import')throw invalid();
 if(adding||action==='rename'){
  name=name?.trim();
  if(!name||name.length>120||/[\u0000-\u001f\u007f]/.test(name)||items.some(item=>
    (action!=='rename'||item.id!==id)&&item.name.normalize('NFC').toLowerCase()===name.normalize('NFC').toLowerCase()))throw invalid();
 }
 let activeId=book.activeId;
 if(action==='import'){
  const imported=importConfigurationItems(book,selection?.source,selection?.ids,defaultName);
  items.push(...imported);
  activeId=imported[0].id;
 }else if(action==='unlink'){
  const live=id===activeId;
  const detached=detachConfiguration(live?{...source,state:current.document,session:current}:source);
  const {state,session,...row}=detached;
  items[index]=live?row:detached;
  return {next:{...book,activeId,items:trimConfigurationLinks(items)},...(live?{state,session}:{})};
 }else if(adding){
  const linked=action==='duplicateLinked';
  const state=action==='new'?copyConfigurationDocument(template.document):copyInputs(id===activeId?current.document:source.state,action==='emptyCopy',linked);
  activeId=crypto.randomUUID();
  const copy={id:activeId,name,state};
  if(action!=='new'&&action!=='emptyCopy'&&source.externalOperation)copy.externalOperation=validatedExternalOperation(source.externalOperation);
  if(action!=='new'&&source.workOffset)copy.workOffset=source.workOffset;
  if(action!=='new'&&source.stockFrom)copy.stockFrom=source.stockFrom;
  if(linked){
   source.cadLinks=linkConfigurationCopy(source,state);
   copy.cadLinks=structuredClone(source.cadLinks);
  }
  items.splice(action==='new'?items.length:index+1,0,copy);
 }else if(action==='rename')source.name=name;
 else if(action==='activate')activeId=id;
 else if(action==='delete'){
  if(items.length===1)throw invalid();
  items.splice(index,1);
  if(id===activeId)activeId=items[Math.min(index,items.length-1)].id;
 }else if(action==='up'||action==='down'){
  const to=index+(action==='up'?-1:1);
  if(!items[to])throw invalid();
  items.splice(to,0,...items.splice(index,1));
 }else throw invalid();
 checkSetupOrder(items);
 const next={...book,activeId,items:action==='delete'?trimConfigurationLinks(items):items};
 if(items.some(item=>item.state?.assisted))next.assisted=true;
 if(activeId===book.activeId)return {next};
 const prior=next.items.find(item=>item.id===book.activeId);
 if(prior){
  prior.state=current.document;
  // Never retain a second file destination or a full recovery snapshot
  // for each setup previously visited in this tab.
  prior.session={...current};
  for(const key of sharedFields)delete prior.session[key];
 }
 const target=next.items.find(item=>item.id===activeId);
 const {state,session}=target;
 delete target.state;delete target.session;
 if(prior)for(const item of next.items){
  if(item===prior||!item.session)continue;
  const saved=item.session;
  if(!saved.sim&&!saved.simulationPanelOpen&&!saved.reachAnalysis?.analysis&&!saved.reachAnalysis?.displayModel)continue;
  item.session=releasePreviews(saved);
  item.state=item.session.document;
 }
 return {next,state:session?state:loadConfigurationState(state),session};
}

// A setup switch must never restore an older save destination, title, dirty
// flag, backup or revision, even after Save As while another setup was active.
export function configurationSession(session,project){
 const saved={...session,document:{...session.document,name:project.document.name},
  fields:{...session.fields,'project-name':project.fields['project-name']},
  labels:{...session.labels,'project-summary':project.labels['project-summary']}};
 for(const key of sharedFields)
  saved[key]=project[key];
 return saved;
}
