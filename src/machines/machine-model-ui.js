// @ts-check
import {readLocalModel,writeLocalModel} from './machine-model-store.js';
import {modelCaption} from './machine-model-labels.js';
import {getDesktop,saveDownload} from '../desktop/desktop.js';
import {readMachineGLB} from './machine-glb.js';
import {machineViewLabel} from '../simulation/machine-view-labels.js';

export async function readAssemblyFiles(files,scale,active){
 const {machineFiles}=await import('./machine-exchange.js');
 return machineFiles(files,scale,active);
}

export function machineModelSection({root,current,language,flush,exists,profile,install}){
 const doc=root.ownerDocument;
 if(!doc?.body)return;
 const element=doc.createElement('details');
 element.className='machine-advanced mm-section';
 element.dataset.i18nSkip='';
 element.id='machine-model-section';
 element.innerHTML=`
  <summary id="mm-title-section"></summary>
  <p id="mm-file"></p>
  <div class="machine-actions">
   <button type="button" id="mm-load"></button>
   <button type="button" id="mm-edit"></button>
   <button type="button" id="mm-remove"></button>
   <button type="button" id="mm-stop" hidden></button>
  </div>
  <input type="file" id="mm-import" multiple accept=".glb,.step,.stp,.ste,.stl" hidden>
  <div class="machine-actions">
   <label>STL <select id="mm-scale"><option value="1">mm</option><option value="25.4">in</option></select></label>
   <button type="button" id="mm-solid">SolidCraft</button>
  </div>
  <div id="mm-bodies" hidden></div>
  <div class="machine-actions">
   <button type="button" id="mm-unpack"></button>
   <button type="button" id="mm-pack"></button>
  </div>
  <input type="file" id="mm-package" accept=".ofmachine" hidden>
  <p id="mm-info" class="hint" role="status"></p>
  <p id="mm-export-hint" class="hint"></p>`;
 root.querySelector('#machine-rotary').closest('label').before(element);
 const warning=doc.createElement('p');
 warning.className='hint';
 warning.dataset.i18nSkip='';
 root.querySelector('#machine-export').parentElement.after(warning);
 const find=id=>element.querySelector('#mm-'+id);
 const tr=key=>modelCaption(key,language());
 /** @type {{name:string,bytes:ArrayBuffer,mapping:object,revision:string}|null} */
 let record=null;
 let id='',version=0,busy=false,confirming=false,reason='',ready=false;
 function render(){
  find('title-section').textContent=tr('title')+(record?' · 3D':'');
  find('load').textContent=tr(record?'replace':'loadSet');
  find('solid').hidden=!getDesktop()?.solidcraftStatus;
  find('solid').disabled=!ready||busy||confirming;
  find('pack').textContent=tr('pack');
  find('pack').hidden=!record;
  find('pack').disabled=busy||confirming;
  find('unpack').textContent=tr('unpack');
  find('unpack').disabled=busy||confirming;
  find('edit').textContent=tr('edit');
  find('remove').textContent=(confirming?'✓ ':'')+tr('remove');
  find('stop').textContent=tr('cancel');
  find('stop').hidden=!busy&&!confirming;
  find('load').disabled=!id||!ready||busy||confirming;
  find('edit').disabled=busy||confirming;
  find('remove').disabled=busy;
  find('remove').hidden=find('edit').hidden=!record;
  find('file').textContent=record?.name??'';
  find('export-hint').textContent=tr('files')+' · '+tr('export');
  warning.textContent=tr('backup');
  const msg=find('info');
  msg.dataset.error=String(!!reason);
  msg.textContent=reason==='graphics'?machineViewLabel('graphics',language()):reason?tr(reason):
   !id?tr('saveFirst'):busy||!ready?'…':record?tr('apply'):'';
 }
 function report(e){
  reason=e instanceof Error?e.message:'invalid';
  busy=false;
  render();
 }
 async function refresh(){
  const target=current();
  const token=++version;
  record=null;
  find('bodies').hidden=true;
  id=target;
  reason='';
  busy=confirming=ready=false;
  render();
  if(!id||!element.open)return;
  try{
   const loaded=await readLocalModel(id);
   if(token!==version)return;
   record=loaded;
   ready=true;
   render();
  }catch(error){if(token===version)report(error);}
 }
 /** @param {{name:string,load:(active:()=>boolean)=>Promise<ArrayBuffer>}|null} file */
 async function open(file=null){
  if(!ready||!id||busy||(!file&&!record))return;
  const token=++version,machineId=id;
  const saved=record,revision=saved?.revision??null;
  const active=()=>token===version&&machineId===current();
  reason='';
  busy=true;
  render();
  try{
   const {editMachineModel}=await import('./machine-editor.js');
   if(!active())return;
   const bytes=file?await file.load(active):saved?.bytes;
   if(!bytes)throw Error('invalid');
   if(!active())return;
   const model=await readMachineGLB(bytes,active);
   if(!active())return;
   if(model.ranges.length<4)throw Error('groups');
   const name=file?file.name:saved?.name;
   editMachineModel({model,name,language,mapping:file?null:saved?.mapping,close:()=>void refresh(),
    async save(mapping){
     await flush();
     if(!active()||!exists(machineId))throw Error('conflict');
     await writeLocalModel(machineId,{bytes,name,mapping},revision);
    }
   });
  }catch(error){if(active())report(error);}
 }
 find('load').onclick=()=>find('import').click();
 find('import').onchange=e=>{
  const files=Array.from(/** @type {FileList} */ (e.target.files));
  e.target.value='';
  const scale=Number(find('scale').value);
  if(files.length)void open({name:files[0].name,load:active=>readAssemblyFiles(files,scale,active)});
 };
 find('solid').onclick=async()=>{
  const token=++version;
  const panel=find('bodies');
  panel.hidden=true;
  try{
   const host=getDesktop();
   const status=await host.solidcraftStatus();
   if(token!==version)return;
   const doc=status.documents.find(d=>d.active&&d.id===status.activeDocumentId);
   if(!doc||doc.inProgress||status.busy)throw Error('scError');
   const select=document.createElement('select');
   select.multiple=true;
   for(const b of doc.bodies)select.append(new Option(b.name,b.id));
   const go=document.createElement('button');
   go.type='button';
   go.textContent=tr('loadSet');
   go.onclick=()=>{
    const ids=[...select.selectedOptions].map(o=>o.value);
    if(!ids.length||token!==version)return;
    panel.hidden=true;
    void open({name:doc.name,load:async active=>{
     const {solidAssembly}=await import('./machine-exchange.js');
     return solidAssembly(host,doc,ids,active);
    }});
   };
   const all=document.createElement('button');
   all.type='button';
   all.textContent=tr('visible');
   all.onclick=()=>{
    if(token!==version)return;
    panel.hidden=true;
    void open({name:doc.name,load:async active=>{
     let bytes;
     try{bytes=await host.solidcraftMachineSnapshot(doc);}
     catch{throw Error('scError');}
     if(!active()||!(bytes instanceof ArrayBuffer))throw Error('conflict');
     return bytes;
    }});
   };
   const title=document.createElement('p');
   title.textContent=doc.name+' · r'+doc.revision;
   panel.replaceChildren(title,all);
   if(doc.bodies.length)panel.append(select,go);
   panel.hidden=false;
  }catch{if(token===version)report(Error('scError'));}
 };
 find('pack').onclick=async()=>{
  if(!record||busy)return;
  const token=++version;
  const item=record,machine=profile();
  busy=true;
  render();
  try{
   const {packMachine}=await import('./machine-exchange.js');
   const data=await packMachine(machine,item);
   if(token!==version)return;
   const name=machine.name.replace(/[^\p{L}\p{N} _-]/gu,'_');
   await saveDownload(new Blob([data]),name+'.ofmachine',{kind:'ofmachine'});
   if(token===version)void refresh();
  }catch(e){if(token===version)report(e);}
 };
 find('unpack').onclick=()=>find('package').click();
 find('package').onchange=async e=>{
  const file=e.target.files?.[0];
  e.target.value='';
  if(!file||busy)return;
  const token=++version;
  busy=true;
  render();
  try{
   const {machineFileLimit,unpackMachine}=await import('./machine-exchange.js');
   if(file.size>machineFileLimit)throw Error('limit');
   const item=await unpackMachine(await file.arrayBuffer(),()=>token===version);
   if(token===version)await install(item.profile,item.record);
  }catch(error){if(token===version)report(error);}
 };
 find('edit').onclick=()=>void open();
 find('stop').onclick=()=>void refresh();
 find('remove').onclick=async()=>{
  if(!record||busy)return;
  if(!confirming){
   confirming=true;
   render();
   return;
  }
  const token=++version;
  busy=true;
  render();
  try{
   await writeLocalModel(id,null,record.revision);
   if(token===version)await refresh();
  }catch(error){if(token===version)report(error);}
 };
 element.ontoggle=refresh;
 return {refresh,language:render};
}
