import {toolpathDisplay} from './path-display.js';
import {paintPathSegments} from './path-renderer.js';

// View-only data. The projection, hit testing, tool and stock are always live.
function gridLines(w,d,z){
 const span=Math.max(w,d)*1.8,lines=[];
 for(let k=-10;k<=10;k++){
  const t=k*span/20;
  lines.push([[w/2+t,d/2-span/2,-z],[w/2+t,d/2+span/2,-z]]);
  lines.push([[w/2-span/2,d/2+t,-z],[w/2+span/2,d/2+t,-z]]);
 }
 return lines;
}
function stockEdges(w,d,mx,my,top,bottom,region){
 const {x0=-mx,x1=w+mx,y0=-my,y1=d+my}=region||{};
 const box=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
 const edges=[];
 for(let i=0;i<4;i++){
  const a=box[i],b=box[(i+1)%4];
  edges.push([[...a,top],[...b,top],'#a3b8ac65']);
  edges.push([[...a,bottom],[...b,bottom],'#a3b8ac65']);
  edges.push([[...a,bottom],[...a,top],'#a3b8ac45']);
 }
 return {box,edges};
}

function equalKeys(a,b){
 return a&&a.length===b.length&&b.every((value,i)=>value===a[i]);
}
export function createViewportLayers(doc,enabled=true){
 let owner,inputs,grid,stock;
 const invalidate=()=>{owner=inputs=null;};
 for(const event of ['input','change'])doc.addEventListener(event,invalidate,true);
 function clear(){
  invalidate();
  grid=stock=null;
 }
 function begin(cameraOnly,keys){
  const reused=!!(enabled&&cameraOnly&&equalKeys(owner,keys));
  if(!reused){
   owner=keys;
   inputs=new Map();
  }
  const saved=inputs;
  function read(name,get){
   if(!saved.has(name))saved.set(name,get());
   return saved.get(name);
  }
  return {read,reused};
 }
 function guides(size,mx,my,top,bottom,region){
  const [w,d,z]=size;
  if(!enabled||!equalKeys(grid?.key,size))grid={key:[...size],lines:gridLines(w,d,z)};
  const key=[w,d,mx,my,top,bottom,region?.x0,region?.x1,region?.y0,region?.y1];
  if(!enabled||!equalKeys(stock?.key,key))stock={key,...stockEdges(w,d,mx,my,top,bottom,region)};
  return {grid:grid.lines,box:stock.box,edges:stock.edges};
 }
 return {begin,clear,guides};
}

export function readViewportInputs(get,operation){
 const num=id=>Number(get(id).value)||0;
 const overrun=operation==='profile2d'?num('diameter')+num('profileWidth')
  :operation==='face'?num('diameter')/2+num('faceExtension')+.01:0;
 return {mx:num('marginX'),my:num('marginY'),top:num('top'),bottom:Math.max(0,num('bottomMargin')),
  overrun,showLimits:get('showlimits').checked,areaMode:get('areaMode').value};
}

export function syncViewportLegend(get,toolReachUI,simulation){
 toolReachUI?.sync(false);
 get('showpath').closest('label').hidden=simulation;
 const reach=toolReachUI?.getDisplayModel({simulation});
 const legend=reach?toolReachUI?.getMapLegend?.():null;
 const node=get('reach-map-legend');
 node.hidden=!reach;
 node.closest('.legend').classList.toggle('reach-map-active',!!reach);
 for(const [id,label] of [['reach-map-tool',legend?.toolLabel],['reach-map-coverage',legend?.coverageLabel]]){
  const field=get(id);
  if(field.textContent!==(label??''))field.textContent=label??'';
 }
 return reach;
}

export function viewportBounds({size,extent,bottom,upper,region,cylinder,limits,zero,axes,leads,fixtures,hardware}){
 const [w,d,z]=size,points=[];
 function addBox(xs,ys,zs){
  for(const x of xs)for(const y of ys)for(const v of zs)points.push([x,y,v]);
 }
 if(region){
  addBox([region.x0,region.x1],[region.y0,region.y1],[bottom,upper]);
  return points;
 }
 if(cylinder){
  const half=cylinder.length/2,r=cylinder.diameter/2;
  addBox([w/2-half,w/2+half],[d/2-r,d/2+r],[-z/2-r,-z/2+r]);
 }
 const xs=[-extent,w+extent],ys=[-extent,d+extent];
 if(limits)addBox(xs,ys,[limits.bottom,limits.top]);
 if(zero){
  points.push(zero.position);
  for(const axis of axes(zero))points.push(zero.position.map((v,i)=>v+axis[i]*Math.max(w,d)*.16));
 }
 for(const group of [leads,fixtures,hardware])if(group)for(const pt of group)points.push(pt);
 addBox(xs,ys,[bottom,upper]);
 return points;
}

export function paintViewportPaths(results,view){
 const {ctx,project,renderer,cache,model,width,height,preparation,hidden,highlight,showMissed,simulation,capture}=view;
 const {dataset}=view.canvas??ctx.canvas;
 if(!view.group&&!capture){
  if(results.length)renderer?.beginFrame?.(view.moving&&results.length===1&&!simulation);
  else renderer?.clear();
 }
 try{
  for(const result of results){
   if(!simulation&&result.rotaryExclusion)highlight(result);
   if(result.p?.cylinderTrace||result.p?.rotaryFinish)continue;
   if(!simulation&&result.scallop?.missed?.length){
    ctx.fillStyle='#f5a661';
    for(const point of result.scallop.missed){
     const [x,y]=project(point);
     ctx.fillRect(x-1,y-1,2,2);
    }
    showMissed();
   }
   let display=cache.get(result);
   if(preparation&&hidden)continue;
   if(!display&&preparation?.preparing(result)){
    dataset.pathPreparation='pending';
    continue;
   }
   if(!display){
    display=(view.sample??toolpathDisplay)(result);
    cache.set(result,display);
   }
   if(preparation)dataset.pathPreparation=display.source??'fallback';
   const backend=paintPathSegments(ctx,display,project,width,height,capture?null:renderer,model,view.opacity);
   if(renderer)dataset.pathRenderer=[undefined,backend].includes(dataset.pathRenderer)?backend:'mixed';
   if(display.simplified){
    ctx.fillStyle='#b4c6c1';
    ctx.font='11px sans-serif';
    ctx.fillText('Vista simplificada · simulação e exportação completas',14,height-50);
   }
  }
 }finally{if(!view.group&&!capture)renderer?.endFrame?.();}
}
