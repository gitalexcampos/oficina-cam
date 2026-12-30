// @ts-check
import {zContourHighlight,zContourHighlightView} from '../cam/3d/z-contour.js';
import {cadFaceSelection} from '../geometry/selection-geometry.js';

const finishing=p=>p.operation==='zContour'||p.operation==='scallop';
const none=new Set();

export function wallCandidate(model,p,limits,id){
 const {indices}=cadFaceSelection(model,[id]);
 const reject=message=>({accepted:false,message,indices});
 if(!limits||!indices.length)return reject('Rever alturas');
 if(indices.every(index=>{
  const t=model.triangles[index];
  return Math.max(t[2],t[5],t[8])<limits.bottom;
 }))return reject('Esta face está fora das alturas de usinagem.');
 if(p.operation==='zContour'&&indices.every(index=>{
  const t=model.triangles[index];
  return t[2]===t[5]&&t[2]===t[8];
 }))return reject('Face plana (0°). Escolha uma parede na faixa de inclinação.');
 const probe={...p,areaMode:'faces',cadFaces:[id],areaFaces:[]};
 try{
  const useful=zContourHighlight({...model},probe,limits);
  if(useful.size)return {accepted:true,indices,message:useful.size<indices.length?
   'Só a parte destacada desta face será usada.':'Face CAD adicionada.'};
  const allHeights=zContourHighlight({...model},probe,{...limits,top:Infinity,bottom:-Infinity});
  if(allHeights.size)return reject('Esta face está fora das alturas de usinagem.');
 }catch{/* The candidate is not a valid region. Leave the selection intact. */}
 return reject('Esta face não tem superfície na região e inclinação escolhidas.');
}

export function wallEligibility(model,p,limits){
 // A separate cache owner prevents the display-only rectangle evicting the user's selection.
 const copy={...model};
 const full={...p,areaMode:'stock',cadFaces:[],areaFaces:[],areaCavities:[],areaCavity:null,
  zRegion:[[0,0],model.size.slice(0,2)]};
 zContourHighlightView(copy,full,limits);
 return zContourHighlight(copy,full,limits);
}

export function createWallPreview(redraw){
 let current,job,visible,revision;
 function reset(){
  clearTimeout(job);
  current=visible=revision=undefined;
 }
 function schedule(model,p,limits){
  if(!limits||!finishing(p))return reset();
  const key=JSON.stringify([p.operation,p.zSlopeMin,p.zSlopeMax,p.tool,p.diameter,p.cornerRadius,p.tipDiameter,
   p.barrelRadius,p.formProfile,p.flute,p.reach,p.shankDiameter,limits.top,limits.bottom]);
  if(current?.model===model&&current.key===key)return;
  reset();
  current={model,key};
  job=setTimeout(()=>{
   try{current.blue=wallEligibility(model,p,limits);}
   catch{current.blue=none;}
   revision=undefined;
   redraw();
  },100);
 }
 function view(model,p,limits){
  let selected;
  try{selected=zContourHighlightView(model,p,limits);}
  catch{selected={model,indices:none};}
  if(current?.model!==model||!current.blue)return selected;
  if(visible===selected.indices&&revision)return revision;
  visible=selected.indices;
  let eligible=current.blue;
  // When clipping adds triangles, their display indices no longer refer to the source mesh.
  if(selected.model!==model){
   const original=new Set(model.triangles);
   const sources=new Set();
   for(const index of current.blue)sources.add(model.triangles[index]);
   eligible=new Set();
   selected.model.triangles.forEach((t,index)=>{
    if(sources.has(t)||!original.has(t))eligible.add(index);
   });
  }
  return revision={...selected,eligible};
 }
 return {schedule,view,reset};
}
