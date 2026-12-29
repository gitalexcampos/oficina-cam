// @ts-check
import {readLocalModel,hasLocalModel} from '../machines/machine-model-store.js';
import {readMachineGLB} from '../machines/machine-glb.js';
import {tableLabel} from './table-labels.js';
import {placeOnTable,tableFootprint,placementIssue} from './table-placement.js';
import {displayMeasure,measureSuffix,parseMeasure} from '../ui/units.js';

const sides=['left','right','front','back','board','support'];
const display=n=>String(Number(displayMeasure(n).toFixed(measureSuffix()==='in'?6:4)));
const svgPoints=list=>list.map(([x,y])=>x+','+(-y)).join(' ');

export function setupTable({get,getMachineId,getStock,getFixtures,getPins,toWork,language,changed,moveTable}){
 const panel=get('panel-stock');
 const doc=panel.ownerDocument;
 const section=doc.createElement('details');
 section.id='table-placement';
 section.className='mm-section';
 section.hidden=true;
 section.dataset.i18nSkip='';
 const label=key=>'<span data-table-label="'+key+'"></span>';
 const input=key=>'<label>'+label(key)+'<input id="table-'+key+'" inputmode="decimal" autocomplete="off"></label>';
 const btn=axis=>'<button type="button" id="table-center'+axis+'">'+label('center')+' '+axis.toUpperCase()+'</button>';
 section.innerHTML=`
  <summary>${label('title')}</summary>
  <div id="table-controls" hidden>
   <div id="table-dims"></div>
   <svg id="table-map" role="img">
    <rect id="table-face" rx="2" fill="#374e60" stroke="#92a9b9" vector-effect="non-scaling-stroke"/>
    <path id="table-grid" stroke="#95acba" stroke-dasharray="3 4" opacity=".6" vector-effect="non-scaling-stroke"/>
    <g id="table-parts">
     <polygon id="table-stock" data-drag="xy" fill="#d2ad79" stroke="#ffe8bd" vector-effect="non-scaling-stroke"/>
     <path id="table-fixtures" fill="#64dfc0" stroke="#123a3b" vector-effect="non-scaling-stroke"/>
     <g id="table-arrows" font-size="11" font-weight="bold">
      <g data-drag="x" fill="#ff887a">
       <path stroke="transparent" stroke-width="14" d="M2 0H39"/><path d="M0 -2H26V-6L37 0L26 6V2H0Z"/>
       <text x="14" y="15">X</text>
      </g>
      <g data-drag="y" fill="#9fea81">
       <path stroke="transparent" stroke-width="14" d="M0 -2V-39"/><path d="M-2 0V-26H-6L0 -37L6 -26H2V0Z"/>
       <text x="-15" y="-13">Y</text>
      </g>
      <circle r="5" data-drag="xy" fill="#fff" stroke="#243344"/>
     </g>
    </g>
    <path id="table-fixed" fill="#ffb167" stroke="#603918" pointer-events="none" vector-effect="non-scaling-stroke"/>
   </svg>
   <p class="hint">${label('hint')}</p>
   <div class="field-grid">${sides.slice(0,4).map(input).join('')}</div>
   <div class="table-center">${btn('x')}${btn('y')}${btn('')}</div>
   <div class="field-grid">${input('board')}${input('support')}</div>
   <p class="hint">${label('note')}</p>
  </div>
  <p id="table-warning" role="status"></p>`;
 panel.append(section);
 const find=k=>section.querySelector('#table-'+k);
 const map=find('map'),controls=find('controls');
 const tr=k=>tableLabel(k,language());
 let serial=0,cached;
 /** @typedef {{machineId:string,revision:string,x:number,y:number,board:number,support?:number}} Placement */
 /** @type {Placement|null} */
 let placement=null;
 /** @type {{width:number,depth:number}|null} */
 let bed=null;
 /** @type {ReturnType<typeof placeOnTable>|null} */
 let layout=null;
 /** @type {{axis:string,id:number,start:DOMPoint,initial:Placement,next:Placement}|null} */
 let drag=null;
 let machineId='',revision='',warning='';
 const warn=key=>{
  warning=key;
  find('warning').textContent=key?tr(key):'';
 };
 function move(value){
  if(!layout)return;
  const {space}=layout;
  const {x,y,board}=value;
  const values=[space.x+x,space.x-x,space.y+y,space.y-y,board,value.support??0];
  sides.forEach((key,i)=>{find(key).value=display(values[i]);});
  find('parts').setAttribute('transform','translate('+x+' '+(-y)+')');
 }
 function render(){
  section.querySelectorAll('[data-table-label]').forEach(e=>{e.textContent=tr(e.dataset.tableLabel);});
  map.setAttribute('aria-label',tr('title'));
  warn(warning);
  if(panel.hidden||!section.open||!bed)return;
  let foot;
  try{
   const stock=getStock();
   if(!stock?.origin)throw Error('stock');
   foot=tableFootprint({...stock,toWork,fixtures:getFixtures()});
  }catch{
   controls.hidden=true;
   warn('invalid');
   return;
  }
  layout=placeOnTable(bed,foot,machineId,revision,placement);
  const {width:w,depth:d}=bed;
  const u=Math.max(w/310,d/195);
  const pad=26*u;
  const x=w/2,y=d/2;
  map.setAttribute('viewBox',[-x-pad,-y-pad,w+2*pad,d+2*pad].join(' '));
  const rect=find('face');
  for(const [key,v] of Object.entries({x:-x,y:-y,width:w,height:d}))rect.setAttribute(key,v);
  find('grid').setAttribute('d','M'+(-x)+' 0H'+x+'M0 '+(-y)+'V'+y);
  find('arrows').setAttribute('transform','scale('+u+')');
  find('stock').setAttribute('points',svgPoints(foot.outline));
  const clamps=foot.clamps.map(poly=>'M'+svgPoints(poly)+'Z');
  const pinned=getPins?.()??[];
  find('fixtures').setAttribute('d',clamps.filter((_,i)=>!pinned[i]).join(' '));
  find('fixed').setAttribute('d',clamps.filter((_,i)=>pinned[i]).join(' '));
  find('fixed').setAttribute('transform','translate('+layout.value.x+' '+(-layout.value.y)+')');
  find('dims').textContent=display(w)+' × '+display(d)+' '+measureSuffix();
  controls.hidden=false;
  const blocked=layout.issue==='oversize';
  section.querySelectorAll('input,button').forEach(e=>{e.disabled=blocked;});
  map.classList.toggle('blocked',blocked);
  move(layout.value);
  warn(layout.issue||(layout.overhang?'overhang':''));
 }
 function save(proposed){
  if(!layout||controls.hidden||machineId!==getMachineId())return;
  const issue=placementIssue(proposed,layout.space);
  if(issue){
   move(layout.value);
   warn('invalid');
   return;
  }
  const different=placement?.x!==proposed.x||placement?.y!==proposed.y||placement?.board!==proposed.board||
   (placement?.support??0)!==(proposed.support??0)||placement?.machineId!==machineId||placement?.revision!==revision;
  if(different){
   try{moveTable?.(layout.value,proposed);}
   catch{
    move(layout.value);
    warn('invalid');
    return;
   }
  }
  placement={...proposed};
  render();
  if(different)changed();
 }
 for(const [i,k] of sides.entries()){
  const field=find(k);
  field.onchange=()=>{
   if(!layout)return;
   const n=parseMeasure(field.value);
   if(!(n>=0)){
    move(layout.value);
    warn('invalid');
    return;
   }
   const prop=i<2?'x':i<4?'y':k;
   const v=i>=4?n:(i%2===0?1:-1)*(n-layout.space[prop]);
   save({...layout.value,[prop]:v});
  };
  field.onkeydown=e=>{
   if(e.key==='Enter'){
    e.preventDefault();
    field.blur();
   }
   if(e.key==='Escape'&&layout){
    e.stopPropagation();
    move(layout.value);
    field.blur();
   }
  };
 }
 for(const k of ['x','y','']){
  find('center'+k).onclick=()=>{if(layout)save({...layout.value,...(k?{[k]:0}:{x:0,y:0})});};
 }
 const pointer=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse());
 map.onpointerdown=e=>{
  const axis=e.target.closest('[data-drag]')?.dataset.drag;
  if(!axis||!layout||drag||e.button!==0||layout.issue==='oversize')return;
  e.preventDefault();
  map.setPointerCapture(e.pointerId);
  drag={axis,id:e.pointerId,start:pointer(e),initial:layout.value,next:layout.value};
 };
 map.onpointermove=e=>{
  if(!layout||!drag||drag.id!==e.pointerId)return;
  const {axis,initial,start}=drag;
  const pt=pointer(e);
  const clamp=(v,span)=>Math.max(-span,Math.min(span,Math.round(v*100)/100));
  drag.next={...initial,x:axis==='y'?initial.x:clamp(initial.x+pt.x-start.x,layout.space.x),
   y:axis==='x'?initial.y:clamp(initial.y+start.y-pt.y,layout.space.y)};
  move(drag.next);
 };
 map.onpointerup=e=>{
  if(drag&&drag.id===e.pointerId){
   const {next}=drag;
   drag=null;
   save(next);
  }
 };
 map.onlostpointercapture=map.onpointercancel=()=>{
  if(drag)move(drag.initial);
  drag=null;
 };
 async function load(){
  const token=++serial;
  drag=null;
  bed=null;
  layout=null;
  controls.hidden=true;
  const stock=getStock();
  const id=getMachineId();
  section.hidden=!stock||!id&&!placement;
  if(section.hidden)return;
  const current=()=>serial===token&&id===getMachineId();
  try{
   if(!section.open){
    const available=await hasLocalModel(id);
    if(current())section.hidden=!available&&!placement;
    return;
   }
   warn('loading');
   const record=await readLocalModel(id);
   if(!current())return;
   if(!record){
    section.hidden=!placement;
    warn('missing');
    return;
   }
   const {mountingSurface}=await import('./machine-mount.js');
   if(!current())return;
   if(!cached||cached.id!==id||cached.revision!==record.revision){
    const model=await readMachineGLB(record.bytes,current);
    if(!current())return;
    cached={id,revision:record.revision,surface:mountingSurface(model,record.mapping.table)};
   }
   bed=cached.surface;
   machineId=id;
   revision=record.revision;
   render();
  }catch{
   if(current())warn('missing');
  }
 }
 function enter(tab){
  if(tab==='stock')void load();
  else{
   serial++;
   drag=null;
   bed=null;
   layout=null;
  }
 }
 section.ontoggle=()=>{if(!panel.hidden)void load();};
 function restore(value){
  placement=value?{...value}:null;
  section.open=false;
  enter(panel.hidden?'':'stock');
 }
 render();
 return {enter,restore,render,saved:()=>placement?{...placement}:null};
}
