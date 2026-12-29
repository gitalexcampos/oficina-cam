// @ts-check
import {machineCanvas} from './machine-canvas.js';
import {machineGroups,machineLimits,machineFace,machineBinding,checkedMount,calibrateMount} from '../simulation/machine-mount.js';
import {machineViewLabel} from '../simulation/machine-view-labels.js';
import {modelCaption} from './machine-model-labels.js';

export function editMachineModel({model,name,mapping,save,language,close}){
 const tr=k=>modelCaption(k,language());
 const groups=new Map(model.ranges.map(p=>[p.id,'base']));
 /** @typedef {{id:number,tri:number,position:number[]}|null} Reference */
 const state={mode:'parts',selected:new Set(),groups,y:'gantry',axis:'gantry',distance:0,solo:false,
  table:/** @type {Reference} */(null),nose:/** @type {Reference} */(null)};
 if(mapping){
  const saved=checkedMount(model,mapping);
  state.groups=saved.groups;
  if(saved.tableY){state.y=saved.xy?'tableXY':'tableY';state.axis='tableY';}
  for(const key of ['table','nose'])state[key]={...saved[key],position:machineFace(model,saved[key])};
 }
 const size=machineLimits(model.ranges).size;
 const fmt=values=>values.map(n=>Number(n.toFixed(3))).join(' × ')+' mm';
 const dialog=document.createElement('dialog');
 dialog.className='mm-editor';
 dialog.id='machine-model-editor';
 dialog.dataset.i18nSkip='';
 dialog.setAttribute('aria-labelledby','mm-title');
 dialog.innerHTML=`
  <header><div><strong id="mm-title"></strong><div id="mm-size"></div></div><button id="mm-fit"></button></header>
  <div class="mm-layout">
   <div class="mm-pane">
    <div class="mm-view"><canvas id="mm-canvas"></canvas><canvas id="mm-overlay"></canvas></div>
    <span id="mm-mouse"></span>
    <div class="mm-test"><label for="mm-axis" id="mm-test"></label><select id="mm-axis"></select>
     <input type="range" id="mm-slide" min="-100" max="100" value="0" aria-labelledby="mm-test">
     <output id="mm-displacement"></output><button id="mm-home">0</button>
    </div>
   </div>
   <div class="mm-panel">
    <div class="mm-modes"><button id="mm-parts"></button><button id="mm-table"></button><button id="mm-nose"></button></div>
    <select id="mm-y" aria-label="Y"></select>
    <p id="mm-hint"></p>
    <div class="mm-tags"></div>
    <input id="mm-search" type="search">
    <div id="mm-list"></div>
    <div class="mm-actions"><button id="mm-isolate"></button><button id="mm-clear"></button></div>
    <div id="mm-references"></div>
    <details id="mm-limits"><summary></summary></details>
   </div>
  </div>
  <div id="mm-error" role="alert"></div>
  <footer><span id="mm-warning"></span><button id="mm-cancel"></button><button id="mm-save" class="primary"></button></footer>`;
 /** @template {string} K @param {K} id */
 const find=id=>{
  const node=dialog.querySelector('#mm-'+id);
  if(!node)throw Error('invalid');
  return /** @type {K extends 'axis'|'y'?HTMLSelectElement:K extends 'search'|'slide'?HTMLInputElement:K extends 'canvas'|'overlay'?HTMLCanvasElement:K extends 'save'|'cancel'|'clear'|'isolate'?HTMLButtonElement:HTMLElement} */ (node);
 };
 const message=key=>{find('error').textContent=key?tr(key):'';};
 const tableRole=()=>state.y!=='gantry'?'tableY':'base';
 const axisLabel={tableX:'X',base:'',tableY:'Y',gantry:'Y',carriage:'X',head:'Z'};
 const groupLabel=k=>(axisLabel[k]?axisLabel[k]+' · ':'')+tr(k);
 let viewer,saving=false,failed=false;
 function release(){
  viewer?.dispose();
  dialog.remove();
  close();
 }
 function cancel(){
  if(!saving)dialog.close();
 }
 dialog.oncancel=e=>{if(saving)e.preventDefault();};
 dialog.onclose=release;
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 find('title').textContent=tr('title')+' · '+name;
 find('size').textContent=fmt(size)+'   ·   '+model.ranges.length+'   ·   '+(model.vertices.length/27)+' △';
 for(const key of ['fit','clear','isolate','save','cancel','test','mouse'])find(key).textContent=tr(key);
 find('warning').textContent=machineViewLabel('notice',language());
 find('search').placeholder=tr('search');
 find('search').setAttribute('aria-label',tr('search'));
 const panel=find('limits');
 const summary=panel.querySelector('summary');
 if(summary)summary.textContent=tr('travel');
 const groupsOfFields={};
 for(const [key,label] of [['zero',tr('zero')],['low','Min · mm'],['high','Max · mm'],['pivot',tr('pivot')]]){
  const line=document.createElement('div');
  groupsOfFields[key]=['X','Y','Z'].map((axis,i)=>{
   const input=document.createElement('input');
   input.type='number';
   input.step='any';
   input.id='mm-'+key+'-'+axis;
   input.placeholder=axis;
   input.setAttribute('aria-label',label+' · '+axis);
   input.value=mapping?.reference?.[key]?.[i]??'';
   line.append(input);
   return input;
  });
  panel.append(label,line);
 }
 function references(){
  const ref={};
  for(const [key,inputs] of Object.entries(groupsOfFields)){
   if(inputs.some(e=>e.value!==''||e.validity.badInput))ref[key]=inputs.map(e=>e.valueAsNumber);
  }
  return Object.keys(ref).length?ref:null;
 }
 const buttons=new Map(),rows=new Map(),branches=new Map();
 for(const k of ['gantry','tableY'])find('y').append(new Option(tr(k==='gantry'?'movingGantry':'movingTable'),k));
 find('y').append(new Option(tr('tableXY'),'tableXY'));
 find('y').value=state.y;
 const role=key=>state.y==='tableXY'?({gantry:'tableY',carriage:'tableX'}[key]??key):key==='gantry'?state.y:key;
 function paintRow(row,group,pressed){
  if(row.dataset.group!==group){
   row.dataset.group=group;
   row.lastChild.textContent=axisLabel[group]||'—';
  }
  if(row.getAttribute('aria-pressed')!==pressed)row.setAttribute('aria-pressed',pressed);
 }
 function update(){
  for(const key of ['parts','table','nose']){
   const button=find(key);
   button.textContent=(state[key]?'✓ ':'')+tr(key==='parts'?key:key+'Label');
   button.setAttribute('aria-pressed',String(state.mode===key));
  }
  const hint=state.mode==='parts'?(state.y==='tableXY'?'selectXY':state.y==='tableY'?'selectTable':'select'):state.mode;
  find('hint').textContent=tr(hint);
  for(const [id,row] of rows)paintRow(row,state.groups.get(id),String(state.selected.has(id)));
  for(const {ids,button} of branches.values()){
   const group=state.groups.get(ids[0]);
   const count=ids.filter(id=>state.selected.has(id)).length;
   const same=ids.every(id=>state.groups.get(id)===group);
   paintRow(button,same?group:'mixed',count===0?'false':count===ids.length?'true':'mixed');
  }
  for(const [key,b] of buttons){
   const group=role(key);
   b.dataset.group=group;
   b.disabled=!state.selected.size||state.mode!=='parts';
   b.textContent=groupLabel(group)+'  ·  '+model.ranges.filter(p=>state.groups.get(p.id)===group).length;
  }
  find('isolate').disabled=!state.selected.size||state.mode!=='parts';
  find('clear').disabled=!state.selected.size;
  find('isolate').setAttribute('aria-pressed',String(state.solo));
  find('references').textContent=['table','nose'].map(k=>tr(k+'Label')+'   '+(state[k]?fmt(state[k].position):'—')).join('\n');
  find('displacement').textContent=Number(state.distance.toFixed(2))+' mm';
  viewer?.schedule();
 }
 function home(){
  find('slide').value='0';
  state.distance=0;
 }
 function mode(key){
  home();
  state.mode=key;
  state.solo=false;
  if(key!=='parts')state.selected.clear();
  message('');
  viewer.fit(key==='parts'?'iso':key);
  update();
 }
 function select(ids){
  if(state.mode!=='parts')mode('parts');
  const remove=ids.every(id=>state.selected.has(id));
  for(const id of ids){
   if(remove)state.selected.delete(id);
   else state.selected.add(id);
  }
  if(!state.selected.size&&state.solo)mode('parts');
  message('');
  update();
 }
 function pick(hit){
  if(!hit){
   if(state.mode!=='parts')message('plane');
   return;
  }
  if(state.mode==='parts'){
   select([hit.id]);
   const row=rows.get(hit.id);
   const branch=row.closest('details');
   if(branch)branch.open=true;
   if(row.hidden||branch?.hidden){
    find('search').value='';
    filter();
   }
   row.scrollIntoView({block:'nearest'});
   return;
  }
  try{
   state[state.mode]={...hit,position:machineFace(model,hit)};
   mode('parts');
  }catch(error){message(error instanceof Error?error.message:'invalid');}
 }
 for(const key of machineGroups){
  const b=document.createElement('button');
  buttons.set(key,b);
  b.onclick=()=>{
   const group=role(key);
   for(const id of state.selected){
    state.groups.set(id,group);
    if(state.table?.id===id&&group!==tableRole())state.table=null;
    if(state.nose?.id===id&&group!=='head')state.nose=null;
   }
   state.selected.clear();
   const wasIsolated=state.solo;
   state.mode='parts';
   state.solo=false;
   if(wasIsolated)viewer.fit('iso');
   home();
   message('');
   update();
  };
  dialog.querySelector('.mm-tags')?.append(b);
 }
 function setAxes(){
  const options=machineGroups.slice(1).map(key=>new Option(groupLabel(role(key)),role(key)));
  find('axis').replaceChildren(...options);
  find('axis').value=state.axis;
 }
 setAxes();
 find('y').onchange=()=>{
  const prior=state.y;
  state.y=find('y').value;
  if(prior===state.y)return;
  // A moving gantry must never silently become a moving table (or vice versa).
  for(const [id,group] of state.groups)if(['gantry','tableY','tableX','carriage'].includes(group))state.groups.set(id,'base');
  if(state.table&&state.groups.get(state.table.id)!==tableRole())state.table=null;
  state.axis=role('gantry');
  setAxes();
  mode('parts');
 };
 function rowFor(title,ids){
  const row=document.createElement('button');
  row.title=title;
  const name=document.createElement('span');
  name.textContent=title;
  row.append(name,document.createElement('b'));
  row.onclick=()=>select(ids);
  return row;
 }
 const sets=new Map();
 for(const {id,assembly} of model.ranges){
  if(!assembly)continue;
  if(!sets.has(assembly.id))sets.set(assembly.id,[]);
  sets.get(assembly.id).push(id);
 }
 const list=find('list');
 for(const r of model.ranges){
  const a=r.assembly,ids=a&&sets.get(a.id);
  const together=ids?.length>1;
  const title=a&&!together&&a.name!==r.name?a.name+' · '+r.name:r.name;
  const row=rowFor(title,[r.id]);
  row.dataset.node=String(r.id);
  rows.set(r.id,row);
  if(!together){
   if(a)row.dataset.assembly=String(a.id);
   list.append(row);
   continue;
  }
  if(!branches.has(a.id)){
   const section=document.createElement('details');
   const heading=document.createElement('summary');
   const button=rowFor(a.name+' ('+ids.length+')',ids);
   button.dataset.assembly=String(a.id);
   heading.append(button);
   section.append(heading);
   list.append(section);
   branches.set(a.id,{section,button,ids});
  }
  branches.get(a.id).section.append(row);
 }
 function filter(){
  const q=find('search').value.trim().toLowerCase();
  for(const b of rows.values())b.hidden=!b.title.toLowerCase().includes(q);
  for(const {section,ids,button} of branches.values()){
   const match=button.title.toLowerCase().includes(q);
   if(match)for(const id of ids)rows.get(id).hidden=false;
   section.hidden=!match&&!ids.some(id=>!rows.get(id).hidden);
   section.open=!!q&&!match&&!section.hidden;
  }
 }
 find('search').oninput=filter;
 find('clear').onclick=()=>{
  state.selected.clear();
  if(state.solo)mode('parts');
  else update();
 };
 find('isolate').onclick=()=>{
  state.solo=!state.solo;
  viewer.fit('iso');
  update();
 };
 for(const k of ['parts','table','nose'])find(k).onclick=()=>{
  const required=k==='nose'?'head':tableRole();
  if(k!=='parts'&&![...state.groups.values()].includes(required))return message('groups');
  mode(k);
 };
 find('fit').onclick=()=>viewer.fit(state.mode==='parts'?'iso':state.mode);
 find('home').onclick=()=>{
  home();
  update();
 };
 find('axis').onchange=()=>{
  state.axis=find('axis').value;
  mode('parts');
 };
 find('slide').oninput=()=>{
  if(state.mode!=='parts'){
   const value=find('slide').value;
   mode('parts');
   find('slide').value=value;
  }
  const k=[role('carriage'),role('gantry'),'head'].indexOf(state.axis);
  state.distance=size[k]*.001*Number(find('slide').value);
  find('displacement').textContent=Number(state.distance.toFixed(2))+' mm';
  viewer.schedule();
 };
 find('cancel').onclick=cancel;
 find('save').onclick=async()=>{
  if(failed||saving)return;
  saving=true;
  find('save').disabled=find('cancel').disabled=true;
  try{
   const ready=machineBinding(model,state.groups,state.table,state.nose);
   await save(calibrateMount(ready,references()));
   dialog.close();
  }catch(error){message(error instanceof Error?error.message:'storage');}
  finally{
   saving=false;
   find('save').disabled=failed;
   find('cancel').disabled=false;
  }
 };
 document.body.append(dialog);
 try{
  dialog.showModal();
  viewer=machineCanvas(find('canvas'),find('overlay'),model,state,pick,()=>{
   failed=true;
   find('error').textContent=machineViewLabel('graphics',language());
   find('save').disabled=true;
  });
  update();
 }catch{
  dialog.onclose=null;
  dialog.remove();
  throw Error('graphics');
 }
}
