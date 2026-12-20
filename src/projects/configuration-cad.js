import {configurationCADSources,copyConfigurationSource,shareConfigurationModel} from './configuration-model.js';
import {loadConfigurationState} from './project.js';
import {updateConfigurationCAD} from './configuration-cad-update.js';

function invalidLink(){return Error('Vínculo CAD incompatível. Torne a configuração independente antes de trocar a origem.');}

// Groups belong to a single file. Neither matching filenames, equal geometry
// nor a cached local file key imply a link between two configurations.
export function linkConfigurationCopy(item,state){
 const parts=configurationCADSources(state);
 if(!parts.length)throw invalidLink();
 const existing=new Map(item.cadLinks?.map(link=>[link.key,link.group]));
 return parts.map(({source:{key}})=>({key,group:existing.get(key)??crypto.randomUUID()}));
}

export function trimConfigurationLinks(items){
 const counts=new Map();
 for(const item of items)for(const {group} of item.cadLinks??[])counts.set(group,(counts.get(group)??0)+1);
 return items.map(item=>{
  if(!item.cadLinks)return item;
  const cadLinks=item.cadLinks.filter(({group})=>counts.get(group)>1);
  if(cadLinks.length===item.cadLinks.length)return item;
  const {cadLinks:removed,...rest}=item;
  return cadLinks.length?{...rest,cadLinks}:rest;
 });
}

function withMetadata(item,state,part,source,handle){
 const primary=!state.assembly||part.id===state.assembly.sources[0].id;
 const doc={...state,...(primary?{source,modelName:source.name}:{})};
 if(state.assembly)doc.assembly={...state.assembly,sources:state.assembly.sources.map(s=>
  s.id===part.id?{...s,name:source.name,source}:s)};
 const next={...item,state:doc};
 if(item.session){
  const session=next.session={...item.session,document:doc,projectSource:doc.source};
  if(primary&&handle!==undefined)session.linkedSTLHandle=handle;
  // A saved document ID alone must never grant a live binding.
  if(state.assembly)session.assemblyBindings=(session.assemblyBindings??[]).map(b=>
   b.sourceId===part.id&&source.solidcraft?{...b,binding:{...source.solidcraft}}:b);
  else if(session.solidCraftBinding&&source.solidcraft)session.solidCraftBinding={...source.solidcraft};
 }
 return next;
}

export function detachConfiguration(item){
 const {cadLinks,...rest}=item;
 if(!cadLinks?.length)throw invalidLink();
 let next=rest;
 for(const {key} of cadLinks){
  const state=loadConfigurationState(next.state);
  const part=configurationCADSources(state).find(p=>p.source.key===key);
  if(!part)throw invalidLink();
  // Retain a portable snapshot. A detached setup must not follow the
  // former group's next automatic SolidCraft revision independently.
  if(part.source.solidcraft?.automatic){
   const source={...part.source,solidcraft:{...part.source.solidcraft,automatic:false}};
   next=withMetadata(next,state,part,source);
  }
 }
 return next;
}

// Removing a part from a layout or explicitly disconnecting a body affects
// that member only. Keep other shared bodies, including the same group's
// remaining peers, intact.
export function dropConfigurationSources(book,keys){
 const active=book?.items.find(item=>item.id===book.activeId);
 if(!active?.cadLinks?.some(link=>keys.has(link.key)))return book;
 const {cadLinks,...rest}=active,keep=cadLinks.filter(link=>!keys.has(link.key));
 const items=book.items.map(item=>item===active?(keep.length?{...rest,cadLinks:keep}:rest):item);
 return {...book,items:trimConfigurationLinks(items)};
}

// Older STEP projects can acquire missing face ranges when activated.
// OCCT has verified vertex-for-vertex equivalence. Carry the enriched
// descriptor to all copies of this exact asset, never to unrelated setups.
export function shareRecoveredCADFaces(items,activeId,key,model){
 const link=items.find(i=>i.id===activeId)?.cadLinks?.find(l=>l.key===key);
 if(!link||!model.cadFaceRanges)return items;
 return items.map(item=>{
  if(item.id===activeId||!item.cadLinks?.some(l=>l.group===link.group))return item;
  const state=loadConfigurationState(item.state);
  const part=configurationCADSources(state).find(p=>p.source.key===key);
  if(!part)throw invalidLink();
  const geometry=shareConfigurationModel(model);
  const next={...state};
  if(!state.assembly||part.id===state.assembly.sources[0].id)next.originalModel=geometry;
  if(state.assembly)next.assembly={...state.assembly,sources:state.assembly.sources.map(s=>s.id===part.id?{...s,model:geometry}:s)};
  const {session,...row}=item;
  return {...row,state:next};
 });
}

function sameOrigin(before,after){
 const a=before?.solidcraft,b=after?.solidcraft;
 if(a||b)return !!(a&&b&&a.bodyId===b.bodyId&&(a.documentKey&&b.documentKey?
  a.documentKey===b.documentKey:a.documentId===b.documentId));
 return before.format===after?.format&&before.name===after.name&&!after.solidcraftOrigin;
}

// Stage every affected peer before changing anything live. An old session
// contains calculated moves, stock and transient picks: drop it on geometry
// changes, but retain it for a metadata-only refresh.
export function propagateConfigurationCAD(book,previous,model,source,{geometry=true,handle}={}){
 const active=book?.items.find(item=>item.id===book.activeId);
 const link=active?.cadLinks?.find(l=>l.key===previous?.key);
 if(!link)return book;
 if(!sameOrigin(previous,source))throw invalidLink();
 let touched=0;
 const items=book.items.map(item=>{
  const member=item.cadLinks?.find(l=>l.group===link.group);
  if(!member)return item;
  const cadLinks=item.cadLinks.map(l=>l===member?{...l,key:source.key}:l);
  const next={...item,cadLinks};
  if(item===active)return next;
  const state=loadConfigurationState(item.state);
  const part=configurationCADSources(state).find(p=>p.source.key===member.key);
  if(!part||!sameOrigin(previous,part.source))throw invalidLink();
  touched++;
  const copy=copyConfigurationSource(source);
  if(!geometry)return withMetadata(next,state,part,copy,handle);
  next.state=updateConfigurationCAD(state,part.id,shareConfigurationModel(model),copy);
  delete next.session;
  return next;
 });
 if(!touched)throw invalidLink();
 return {...book,items};
}

// Only in-memory peers of an explicit link may pass on a live CAD binding.
// The controller checks the exact document and body again on restoration.
export function configurationBindings(book,state){
 const active=book.items.find(item=>item.id===book.activeId);
 const parts=configurationCADSources(state),bindings={assemblyBindings:[],solidCraftBinding:null,linkedSTLHandle:null};
 for(const {group,key} of active.cadLinks??[]){
  const target=parts.find(p=>p.source.key===key);
  if(!target)continue;
  for(const peer of book.items){
   if(!peer.session||!peer.cadLinks?.some(l=>l.group===group))continue;
   const part=configurationCADSources(peer.state).find(p=>p.source.key===key);
   if(!part)continue;
   const session=peer.session;
   if(!state.assembly&&!peer.state.assembly&&session.linkedSTLHandle)bindings.linkedSTLHandle=session.linkedSTLHandle;
   const binding=peer.state.assembly?session.assemblyBindings?.find(b=>b.sourceId===part.id)?.binding:session.solidCraftBinding;
   if(!binding)continue;
   if(state.assembly)bindings.assemblyBindings.push({sourceId:target.id,binding:{...binding}});
   else bindings.solidCraftBinding={...binding};
   break;
  }
 }
 return bindings;
}
