// One watcher per source, never one per placed instance. Providers own
// document identity, export, stale reply validation and reconnect policy.
// This layer handles subscriptions, project lifetime and serialized changes.
export function findLinkedSource(assembly,provider,link){
 const matches=assembly.sources.filter(s=>{
  const previous=provider.read(s.source);
  return previous&&provider.sameBody(previous,link);
 });
 if(matches.length>1)throw Error('assembly.invalid');
 return matches[0]??null;
}
export function createLinkedSources(provider,{getController,getAssembly,busy,applyModel,setLink,onChange=()=>{}}){
 const children=new Map();
 let browser=null,epoch=0,tail=Promise.resolve(),importedId=null;
 const source=id=>getAssembly()?.sources.find(s=>s.id===id);
 const linkOf=id=>provider.read(source(id)?.source);
 const identity=link=>link&&provider.identity(link);
 const idle=()=>({mode:'idle',documents:[],link:null,savedLink:null,error:null,reviewCount:0});
 const state=id=>(id==null?browser:children.get(id)?.controller)?.getState()??idle();
 const isBusy=()=>!!browser?.isBusy()||[...children.values()].some(item=>item.controller.isBusy());

 // Several bodies can change in one CAD transaction. Serialize the actual
 // mutations so a slow tessellation cannot overwrite another source's update.
 function apply(id,output,options){
  const job=tail.then(async()=>{
   if(!options.isCurrent()||busy())return false;
   const result=await applyModel(id,output,options);
   if(!result||result.applied===false)return false;
   if(id===null&&options.isCurrent())importedId=result.sourceId;
   return result;
  });
  tail=job.catch(()=>{});
  return job;
 }
 function attach(factory,id,link){
  const session=epoch,record={identity:identity(link)};
  const controller=factory.createChild({
   getContext:()=>({key:JSON.stringify([session,id,identity(linkOf(id))]),link:linkOf(id),busy:busy()}),
   applyModel:(output,options)=>apply(id,output,options),
   setLink:value=>setLink(id,value),
   onChange:next=>{
    // No panel redraw for periodic polls of an unchanged source.
    const signature=JSON.stringify([next.mode,next.link,next.savedLink,next.error,next.reviewCount]);
    if(signature===record.signature)return;
    record.signature=signature;
    if(children.get(id)===record)onChange();
   }
  });
  record.controller=controller;
  children.set(id,record);
  controller.start();
 }
 function sync(){
  const factory=getController(),assembly=getAssembly();
  for(const [id,item] of children){
   if(!factory?.createChild||item.identity!==identity(linkOf(id))){
    item.controller.destroy();
    children.delete(id);
   }
  }
  if(!factory?.createChild||!assembly)return;
  for(const {id,source} of assembly.sources){
   const link=provider.read(source);
   if(link&&!children.has(id))attach(factory,id,link);
  }
 }
 function reset(){
  epoch++;
  browser?.destroy();
  browser=null;
  importedId=null;
  for(const {controller} of children.values())controller.destroy();
  children.clear();
  tail=Promise.resolve();
 }
 // Never let a document search or a new import rebind an existing controller.
 function begin(){
  const factory=getController();
  if(!factory?.createChild||!getAssembly())throw Error('assembly.unsupported');
  if(browser?.isBusy())throw Error('BusyError');
  browser?.destroy();
  importedId=null;
  browser=factory.createChild({
   getContext:()=>({key:getAssembly()?epoch:null,link:null,busy:busy()}),
   applyModel:(output,options)=>apply(null,output,options),
   setLink:()=>{},onChange:()=>onChange()
  });
  return browser;
 }
 async function list(){
  const query=begin();
  if(!await query.refresh()||query!==browser){
   const {mode,error}=query.getState();
   throw Object.assign(Error(error||mode),{mode});
  }
  return query.getState().documents;
 }
 async function connect(documentId,bodyId,automatic=true){
  const query=begin();
  if(!await query.connect(documentId,bodyId,{automatic})||query!==browser)return false;
  const binding=query.captureBinding();
  const id=importedId,link=linkOf(id);
  if(!link||!binding||identity(link)!==identity(binding)||!provider.sameSession(link,binding))return false;
  // applyModel can already have called sync(). Transfer only the verified
  // live binding, including for an unsaved document with no persistent key.
  sync();
  const child=children.get(id)?.controller;
  child?.restoreBinding(binding);
  return !!child?.getState().link;
 }
 function capture(){
  const data=[];
  for(const [sourceId,{controller}] of children){
   const binding=controller.captureBinding();
   if(binding)data.push({sourceId,binding});
  }
  return data;
 }
 function restore(data){
  reset();
  sync();
  for(const {sourceId,binding} of data??[])children.get(sourceId)?.controller.restoreBinding(binding);
 }
 function disconnect(id){
  const child=children.get(id)?.controller;
  if(!child)return false;
  child.disconnect();
  sync();
  onChange();
  return true;
 }
 // A saved, keyless document never reconnects on its own. The user can
 // explicitly select the same body from the active document to rebind it.
 async function reconnect(id,documentId,bodyId){
  const saved=linkOf(id),child=children.get(id)?.controller;
  if(!child||!saved||!provider.canRebind(saved,documentId,bodyId))return false;
  return child.connect(documentId,bodyId,{automatic:saved.automatic===true});
 }
 return {sync,reset,list,connect,reconnect,state,getState:state,capture,restore,isBusy,disconnect,
  updateNow:async id=>children.get(id)?.controller.updateNow()??false,
  setAutomatic:(id,value)=>children.get(id)?.controller.setAutomatic(value)??false};
}
