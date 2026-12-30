// @ts-check
import {pointOnFixturePlane} from '../safety/fixtures-view.js';
import {cadFaceIdAt,cadFaceSelection} from '../geometry/selection-geometry.js';
import {curvedFace} from '../geometry/curved-faces.js';
import {displayLength} from './unit-display.js';
import {pocketPointer} from './pocket-selection.js';
import {wallCandidate} from './wall-preview.js';

export function regionCorner(project,x,y,size){
 const point=pointOnFixturePlane(project,x,y,0);
 return point?.slice(0,2).map((v,i)=>Math.max(0,Math.min(size[i],v)))??null;
}

export function skinEdges(triangles,indices){
 const edges=new Map();
 for(const index of indices){
  const t=triangles[index];
  if(!t)continue;
  const pts=[t.slice(0,3),t.slice(3,6),t.slice(6,9)];
  for(let n=0;n<3;n++){
   const a=pts[n],b=pts[(n+1)%3];
   const key=a.join(',')<b.join(',')?[a,b].join('|'):[b,a].join('|');
   if(edges.has(key))edges.delete(key);
   else edges.set(key,[a,b]);
  }
 }
 return [...edges.values()];
}

export function roughWall(model,id){
 return cadFaceSelection(model,[id]).zeroAreaIds.length>0;
}

export function outsideRoughingArea(model,id,operation){
 if(operation!=='adaptive3d'||!roughWall(model,id))return '';
 return 'Esta parede não forma área vista de cima. Escolha o fundo ou a cavidade.';
}

export function createGeometryFeedback({canvas,read,hit,refresh}){
 let hover,job,corner;
 function clear(){
  clearTimeout(job);
  const redraw=hover||corner;
  hover=corner=null;
  if(redraw)refresh();
 }
 function move(event){
  if(event.pointerType==='touch'||event.buttons)return;
  const state=read();
  if(!state.active)return;
  const {model,operation,region,project,mode}=state;
  if(['contours2d','adaptive2d'].includes(operation)){
   pocketPointer(canvas,event);
   refresh();
   return;
  }
  if(!['adaptive3d','zContour','scallop','parallel'].includes(operation))return;
  const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
  if(region){
   corner=regionCorner(project,x,y,model.size);
   refresh();
   return;
  }
  clearTimeout(job);
  job=setTimeout(()=>{
   const live=read();
   if(!live.active||live.model!==model||live.operation!==operation||live.mode!==mode||live.region)return clear();
   const point=hit(x,y);
   if(!point)return clear();
   const id=cadFaceIdAt(model,point.index);
   if(hover?.model===model&&hover?.operation===operation&&hover?.id===(id??point.index))return;
   let rejected=false;
   let indices;
   try{
    if(id&&mode==='faces'&&['zContour','scallop'].includes(operation)){
     const candidate=wallCandidate(model,live.parameters(),live.limits(),id);
     rejected=!candidate.accepted;
     indices=candidate.indices;
    }else{
     if(id&&mode==='faces'&&operation==='adaptive3d')rejected=roughWall(model,id);
     indices=id?cadFaceSelection(model,[id]).indices:curvedFace(model,point.index,{angleDegrees:live.angle});
    }
    hover={model,operation,id:id??point.index,rejected,edges:skinEdges(model.triangles,indices)};
    refresh();
   }catch{clear();}
  },model.triangles.length>80000?110:24);
 }
 function paint(ctx,project,line,top,region,first,stock){
  if(stock){
   ctx.save();
   ctx.beginPath();
   stock.forEach((pt,i)=>{
    const [x,y]=project([...pt,top]);
    if(i)ctx.lineTo(x,y);
    else ctx.moveTo(x,y);
   });
   ctx.closePath();
   ctx.fillStyle='#ec78d232';
   ctx.strokeStyle='#eb91df';
   ctx.lineWidth=2;
   ctx.fill();
   ctx.stroke();
   ctx.restore();
  }
  const state=read();
  if(state.active&&hover&&hover.model===state.model&&hover.operation===state.operation){
   for(const [a,b] of hover.edges)line(a,b,hover.rejected?'#ff9f38':'#55ceff',3);
  }
  if(first){
   const [x,y]=project([...first,top]);
   ctx.save();
   ctx.beginPath();
   ctx.arc(x,y,6,0,Math.PI*2);
   ctx.fillStyle='#ff9eea';
   ctx.fill();
   ctx.lineWidth=2;
   ctx.strokeStyle='#132230';
   ctx.stroke();
   ctx.restore();
  }
  const live=first&&corner;
  if(!region&&!live)return;
  const [[x0,y0],[x1,y1]]=live?[first,corner]:region;
  const vertices=[[x0,y0,top],[x0,y1,top],[x1,y1,top],[x1,y0,top]];
  for(let i=0;i<4;i++)line(vertices[i],vertices[(i+1)%4],'#ffb6f2',2);
  if(!live)return;
  const label=displayLength(Math.abs(x1-x0))+' × '+displayLength(Math.abs(y1-y0));
  const [x,y]=project(vertices[2]);
  ctx.save();
  ctx.font='bold 13px sans-serif';
  const w=ctx.measureText(label).width+16,left=Math.max(3,Math.min(x+8,canvas.clientWidth-w-3)),base=Math.max(28,y-8);
  ctx.fillStyle='#172533';
  ctx.fillRect(left,base-23,w,25);
  ctx.fillStyle='#fff';
  ctx.fillText(label,left+8,base-6);
  ctx.restore();
 }
 canvas.addEventListener('pointermove',move);
 for(const event of ['pointerdown','pointerleave','wheel','pointercancel'])canvas.addEventListener(event,clear);
 function arrows(event,op,active,chamfer,profileAt){
  if(op!=='chamfer'&&op!=='profile2d'&&!canvas.dataset.lineArrow)return;
  const r=canvas.getBoundingClientRect();
  const x=event.clientX-r.left,y=event.clientY-r.top;
  if(active&&(op==='chamfer'?chamfer.hit(x,y):profileAt(x,y))){
   canvas.dataset.lineArrow='1';
   canvas.style.cursor='pointer';
  }else if(canvas.dataset.lineArrow){
   delete canvas.dataset.lineArrow;
   canvas.style.cursor='';
  }
 }
 return {paint,clear,arrows};
}
