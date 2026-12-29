// @ts-check
import {readAssemblyFiles} from '../machines/machine-model-ui.js';
import {modelCaption} from '../machines/machine-model-labels.js';
import {readMachineGLB} from '../machines/machine-glb.js';
import {saveDownload} from '../desktop/desktop.js';
import {deviceBoxes,fixtureEnvelopes,loadDeviceSet,saveDeviceSet} from './device-geometry.js';

export function devicePanel({root,find,records,current,change,busy,showMessage,getStock,getLanguage,label}){
 const doc=root.ownerDocument;
 if(!doc?.body||!find('form')?.prepend)return null;
 const section=doc.createElement('details');
 section.className='mm-section';
 section.innerHTML=`<summary></summary><select id="fixture-device"></select>
  <div class="fixture-dimensions"></div>
  <div class="fixture-actions"><button type="button" id="fixture-insert"></button>
   <button type="button" id="fixture-3d"></button></div>
  <label>STL <select id="fixture-scale"><option value="1">mm</option><option value="25.4">in</option></select></label>
  <button type="button" id="fixture-save-set"></button>
   <input type="file" id="fixture-file" multiple accept=".glb,.stp,.step,.stl,.json" hidden><p class="hint"></p>`;
 find('form').before(section);
 const anchor=doc.createElement('label');
 anchor.style.cssText='display:flex;gap:8px;align-items:center';
 anchor.innerHTML='<input type="checkbox" style="width:auto;margin:0"><span></span>';
 find('form').prepend(anchor);
 const pin=anchor.firstChild;
 const tr=k=>modelCaption(k,getLanguage());
 const select=find('device');
 const inputs={};
 for(const [k,n] of Object.entries({width:80,depth:12,height:15,opening:125})){
  const wrap=doc.createElement('label'),input=doc.createElement('input');
  input.type='number';
  input.min='0.001';
  input.step='any';
  input.value=String(n);
  input.id='fixture-device-'+k;
  wrap.append(doc.createElement('span'),input);
  section.querySelector('.fixture-dimensions').append(wrap);
  inputs[k]=input;
 }
 select.onchange=()=>{inputs.opening.parentElement.hidden=select.value!=='vise';};
 pin.onchange=async()=>{
  const item=current();
  if(!item||busy())return refresh();
  const list=records().map(f=>f.id===item.id?{...f,anchor:pin.checked?'table':undefined}:f);
  if(!await change(list,item.id,'edit'))refresh();
 };
 async function add(items){
  if(!items.length||records().length+items.length>64)throw Error('limit');
  await change([...records(),...items],items[0].id,'add');
 }
 find('insert').onclick=async()=>{
  if(busy())return;
  const params=Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,input.valueAsNumber]));
  const kind=select.value;
  try{await add(deviceBoxes(getStock(),kind,params,tr(kind)));}
  catch(error){showMessage(error instanceof Error&&error.message==='limit'?label('limit'):tr('opening'),true);}
 };
 find('save-set').onclick=async()=>{
  if(busy()||!records().length)return;
  try{
   const raw=saveDeviceSet(getStock(),records());
   await saveDownload(raw,'oficina-cam-fixtures.json',{kind:'fixtures',type:'application/json'});
  }catch{showMessage(tr('invalid'),true);}
 };
 let generation=0;
 find('3d').onclick=()=>{if(!busy())find('file').click();};
 find('file').onchange=async e=>{
  const files=Array.from(/** @type {FileList} */(e.target.files));
  e.target.value='';
  if(!files.length||busy())return;
  const token=++generation,before=records(),snapshot=JSON.stringify([getStock(),records()]);
  const valid=()=>token===generation&&!busy()&&section.isConnected&&before===records()&&
    snapshot===JSON.stringify([getStock(),records()]);
  try{
   if(files.length===1&&/\.json$/i.test(files[0].name)){
    if(files[0].size>1024*1024)throw Error('limit');
    const raw=await files[0].text();
    if(valid())await add(loadDeviceSet(getStock(),raw));
    return;
   }
   const model=await readMachineGLB(await readAssemblyFiles(files,Number(find('scale').value),valid),valid);
   if(!valid())throw Error('conflict');
   if(model.ranges.length+records().length>64)throw Error('limit');
   await add(fixtureEnvelopes(model,getStock()));
  }catch(error){
   if(valid())showMessage(error instanceof Error&&error.message==='limit'?label('limit'):
    tr(error instanceof Error&&['stepLimit','fitStock','opening'].includes(error.message)?error.message:'invalid'),true);
  }
 };
 let language='';
 function refresh(){
  pin.checked=current()?.anchor==='table';
  pin.disabled=busy();
  find('save-set').hidden=!records().length;
  if(language===getLanguage())return;
  language=getLanguage();
  const saved=select.value;
  select.replaceChildren(...['vise','parallels','clamp'].map(k=>new Option(tr(k),k)));
  select.value=saved||'vise';
  select.onchange();
  anchor.lastChild.textContent=tr('anchor');
  section.querySelector('summary').textContent=tr('devices');
  section.querySelector('p').textContent=tr('envelope');
  find('insert').textContent='+ '+tr('devices');
  find('3d').textContent=tr('loadSet')+' / JSON';
  find('save-set').textContent=tr('saveSet');
  for(const [key,input] of Object.entries(inputs)){
   input.previousSibling.textContent=(key==='opening'?tr('aperture'):label(key))+' · mm';
  }
 }
 return refresh;
}
