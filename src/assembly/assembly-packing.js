import {instanceGeometry,instanceFootprint,validateAssembly} from './assembly.js';
import {footprintsConflict} from './assembly-clearance.js';

// Search in the common stock frame. Only the Z angle and XY position may
// change. A candidate is never accepted on the basis of sampled vertices:
// every candidate has to pass the complete projected triangle test.
const eps=1e-7,capacity=1000000,partLimit=256;
const fail=key=>{throw Error('assembly.'+key);};
const gapOf=(a,b,space)=>space+(a.padding||0)+(b.padding||0);
const inside=(x,w,limit,margin)=>x>=margin-eps&&x+w<=limit-margin+eps;
const near=(x,y,w,h,b,g)=>x+w+g>b.x+eps&&x<b.x+b.w+g-eps&&y+h+g>b.y+eps&&y<b.y+b.h+g-eps;
const rectangle=([w,h])=>[[0,0],[w,0],[w,h],[0,h]];
const keyOf=(x,y)=>Math.round(x*1e7)+':'+Math.round(y*1e7);

// Respect clamps from the start. Reserve even the corners of a cylinder's
// bounding square and the full column of a rotated clamp, including clearance.
export function packingObstacles(fixtures){
 return fixtures.map(f=>{
  const a=f.rotation*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  const w=(f.type==='cylinder'?f.diameter:f.width*c+f.depth*s)+2*f.clearance;
  const h=(f.type==='cylinder'?f.diameter:f.depth*c+f.width*s)+2*f.clearance;
  if(![w,h,f.x,f.y].every(Number.isFinite)||w<=0||h<=0)fail('invalid');
  return {x:f.x-w/2,y:f.y-h/2,w,h,fixed:true,shape:{size:[w,h],solidBox:true}};
 });
}

function checkOptions(layout,options){
 validateAssembly(layout);
 const {mode,gap,margin,turn}=options;
 if(!['fill','nest'].includes(mode)||![0,90,180].includes(turn)||
    ![margin,gap].every(v=>Number.isFinite(v)&&v>=0&&v<=100000))fail('packOptions');
 if(layout.size.slice(0,2).some(v=>v<=margin*2))fail('packFit');
 const sizes=new Map(layout.sources.map(s=>[s.id,s.model.triangles.length]));
 const n=layout.instances.reduce((sum,p)=>sum+sizes.get(p.sourceId),0);
 if(n>capacity)fail('capacity');
 const selected=layout.instances.find(p=>p.id===layout.selectedId);
 const extra=Math.min(partLimit-layout.instances.length,Math.floor((capacity-n)/sizes.get(selected.sourceId)));
 return {selected,extra};
}

function shapeFor(layout,item,delta){
 const rotation=item.rotation.slice();
 if(delta)rotation[2]=((rotation[2]+delta)%360+360)%360;
 const part={...item,rotation},shape=instanceFootprint(layout,part);
 const [w,h,d]=instanceGeometry(layout,part).size;
 if(item.position[2]<-eps||item.position[2]+d>layout.size[2]+eps)fail('packHeight');
 return {shape,w,h,delta};
}
function conflict(piece,others,gap){
 const {shape:a,x,y,w,h}=piece;
 for(const b of others){
  const g=gapOf(a,b.shape,gap);
  if(!near(x,y,w,h,b,g))continue;
  if(b.fixed||a.solidBox&&b.shape.solidBox||
     footprintsConflict(a,[x,y],b.shape,[b.x,b.y],gap))return true;
 }
 return false;
}
function fixedPieces(layout,options,fixtures){
 const list=packingObstacles(fixtures);
 if(options.mode==='fill')for(const p of layout.instances){
  if(p.id===layout.selectedId)continue;
  const piece=shapeFor(layout,p,0),[x,y]=p.position;
  // The spacing preference is for newly placed parts. A pre-existing
  // fixed pair may be closer, but may never intersect or overhang.
  if(!inside(x,piece.w,layout.size[0],0)||!inside(y,piece.h,layout.size[1],0)||
     conflict({...piece,x,y},list,0))fail('packFixed');
  list.push({...piece,x,y});
 }
 return list;
}

// Preserve recesses (including inner boundaries) as contact candidates.
// Bounded features prevent a dense STL from making the search quadratic in
// the number of triangles. This sampling affects packing quality only.
const anchorsByShape=new WeakMap();
function anchors(shape){
 let result=anchorsByShape.get(shape);
 if(result)return result;
 const [w,h]=shape.size;
 if(shape.solidBox)return rectangle(shape.size);
 const bins=new Map(),xy=shape.xy;
 for(let i=0;i<xy.length;i+=2){
  const x=xy[i],y=xy[i+1],key=Math.round(x*32/w)*33+Math.round(y*32/h);
  if(!bins.has(key))bins.set(key,[x,y]);
 }
 const verts=[...bins.values()];
 if(verts.length<=12)result=verts;
 else{
  const dist=verts.map(()=>Infinity);
  result=[];
  let chosen=verts.reduce((a,b)=>a[0]+a[1]<b[0]+b[1]?a:b);
  while(result.length<12){
   result.push(chosen);
   let next=0;
   for(let i=0;i<verts.length;i++){
    const dx=verts[i][0]-chosen[0],dy=verts[i][1]-chosen[1];
    dist[i]=Math.min(dist[i],dx*dx+dy*dy);
    if(dist[i]>dist[next])next=i;
   }
   chosen=verts[next];
  }
 }
 anchorsByShape.set(shape,result);
 return result;
}

// Relative positions of a moving silhouette around a fixed one. Include
// diagonal contacts along edge normals for sloping walls, and inside corners
// for interlocking L and U shapes. Cache across all copies of the same pair.
function offsets(a,b,g){
 const [w,h]=a.size,[u,v]=b.size;
 const pairs=new Map();
 function add(x,y){
  if(x>=-w-g-eps&&x<=u+g+eps&&y>=-h-g-eps&&y<=v+g+eps)pairs.set(keyOf(x,y),[x,y]);
 }
 for(const y of [0,v-h]){add(u+g,y);add(-w-g,y);}
 for(const x of [0,u-w]){add(x,v+g);add(x,-h-g);}
 if(!a.solidBox||!b.solidBox){
  const aa=anchors(a),bb=anchors(b);
  for(const [ax,ay] of aa)for(const [bx,by] of bb){
   const x=bx-ax,y=by-ay;
   for(const dx of [-g,0,g])for(const dy of [-g,0,g])if(!g||dx||dy)add(x+dx,y+dy);
  }
  if(g>0)for(const points of [aa,bb]){
   for(let i=0;i<points.length;i++){
    const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
    const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy);
    if(l<eps||Math.min(Math.abs(dx),Math.abs(dy))<eps)continue;
    for(const [qx,qy] of points===aa?bb:aa){
     const sign=points===aa?1:-1;
     for(const side of [-1,1])add((qx-ax)*sign+side*g*dy/l,(qy-ay)*sign-side*g*dx/l);
    }
   }
  }
 }
 return [...pairs.values()];
}

const compare=(a,b)=>a.major-b.major||a.minor-b.minor||a.turnIndex-b.turnIndex;
// Each queue belongs to one source/orientation and sweep. Obstructed
// positions never become free during a sweep, so test them at most once.
function frontier(layout,variant,options,axis,turnIndex,pairCache){
 const {shape,w,h}=variant,{gap,margin}=options;
 const border=margin+(shape.padding||0),[width,height]=layout.size;
 const list=[],seen=new Set();
 let count=0;
 function add(x,y){
  if(!inside(x,w,width,border)||!inside(y,h,height,border))return;
  x=Math.max(border,x);y=Math.max(border,y);
  const key=keyOf(x,y);
  if(seen.has(key))return;
  seen.add(key);
  const point={...variant,x,y,major:axis?x+w:y+h,minor:axis?y+h:x+w,turnIndex};
  let i=list.length;
  while(i>0){
   const parent=(i-1)>>1;
   if(compare(list[parent],point)<=0)break;
   list[i]=list[parent];i=parent;
  }
  list[i]=point;
 }
 function drop(){
  const last=list.pop();
  if(!list.length)return;
  let i=0;
  while(i*2+1<list.length){
   let child=i*2+1;
   if(child+1<list.length&&compare(list[child+1],list[child])<0)child++;
   if(compare(last,list[child])<=0)break;
   list[i]=list[child];i=child;
  }
  list[i]=last;
 }
 for(const x of [border,width-border-w])for(const y of [border,height-border-h])add(x,y);
 return obstacles=>{
  for(;count<obstacles.length;count++){
   const b=obstacles[count],g=gapOf(shape,b.shape,gap);
   // Corner of stock against an obstacle, even when their sides do not align.
   for(const x of [b.x+b.w+g,b.x-w-g]){add(x,border);add(x,height-border-h);}
   for(const y of [b.y+b.h+g,b.y-h-g]){add(border,y);add(width-border-w,y);}
   let map=pairCache.shapes.get(shape);
   let candidates=map?.get(b.shape);
   if(!candidates){
    candidates=offsets(shape,b.shape,g);
    // Hundreds of distinct sources can have many more pairings than
    // copies. Cap cached offsets without skipping any clearance checks.
    if(pairCache.count+candidates.length>65536){
     pairCache.shapes=new WeakMap();pairCache.count=0;map=null;
    }
    if(!map){map=new WeakMap();pairCache.shapes.set(shape,map);}
    map.set(b.shape,candidates);pairCache.count+=candidates.length;
   }
   for(const [dx,dy] of candidates)add(b.x+dx,b.y+dy);
  }
  while(list.length&&conflict(list[0],obstacles,gap))drop();
  return list[0];
 };
}

function placed(item,choice){
 const rotation=item.rotation.slice();
 if(choice.delta)rotation[2]=((rotation[2]+choice.delta)%360+360)%360;
 return {...item,rotation,position:[choice.x,choice.y,item.position[2]]};
}
function copyItem(selected,number){
 return {...selected,id:'i'+number,name:selected.name.slice(0,246)+' ('+number+')'};
}
function sweep(layout,queue,variants,options,blockers,axis,firstTurn,pairs){
 const obstacles=blockers.slice(),spots=new Map(),placedParts=new Map();
 const uses=new Map();
 for(const item of queue)uses.set(item.key,(uses.get(item.key)||0)+1);
 let maxX=0,maxY=0,rotations=0;
 for(const {item,key} of queue){
  let front=spots.get(key);
  if(!front){
   front=variants.get(key).map((v,i)=>frontier(layout,v,options,axis,i,pairs));
   if(uses.get(key)>1)spots.set(key,front);
  }
  let best;
  if(!placedParts.size&&firstTurn<front.length)best=front[firstTurn](obstacles);
  if(!best)for(const next of front){
   const q=next(obstacles);
   if(q&&(!best||compare(q,best)<0))best=q;
  }
  if(!best)break;
  placedParts.set(item.id,placed(item,best));obstacles.push(best);
  maxX=Math.max(maxX,best.x+best.w);maxY=Math.max(maxY,best.y+best.h);
  if(best.delta)rotations++;
  if(uses.get(key)===1)spots.delete(key);
  else uses.set(key,uses.get(key)-1);
 }
 return {placedParts,area:maxX*maxY,rotations};
}

export function packAssembly(layout,options,fixtures=[]){
 const {selected,extra}=checkOptions(layout,options),fill=options.mode==='fill';
 if(fill&&!extra)fail(layout.instances.length>=partLimit?'limit':'capacity');
 const fixed=fixedPieces(layout,options,fixtures);
 const items=fill?[selected]:layout.instances.slice(),variants=new Map();
 if(fill){
  const used=new Set(layout.instances.map(p=>p.id));
  for(let n=1;items.length<=extra;n++)if(!used.has('i'+n))items.push(copyItem(selected,n));
 }
 const turns=options.turn===90?[0,90,180,270]:options.turn===180?[0,180]:[0];
 const queue=items.map(item=>{
  const key=item.sourceId+':'+item.rotation.join(',');
  if(!variants.has(key)){
   const optionsForPart=[];
   for(const angle of turns){
    const v=shapeFor(layout,item,angle);
    if(v.shape.solidBox&&optionsForPart.some(other=>other.shape.solidBox&&Math.abs(other.w-v.w)<eps&&Math.abs(other.h-v.h)<eps))continue;
    optionsForPart.push(v);
   }
   variants.set(key,optionsForPart);
  }
  const {w,h}=variants.get(key)[0];
  return {key,item,area:w*h,long:Math.max(w,h)};
 });
 const orders=[queue.slice().sort((a,b)=>b.area-a.area||b.long-a.long)];
 if(!fill){
  const longest=queue.slice().sort((a,b)=>b.long-a.long||b.area-a.area);
  if(longest.some((v,i)=>orders[0][i]!==v))orders.push(longest);
 }
 const pairCache={shapes:new WeakMap(),count:0};
 let best=null;
 search: for(const order of orders){
  const starts=variants.get(order[0].key);
  for(let first=0;first<starts.length;first++)for(const axis of [0,1]){
   const trial=sweep(layout,order,variants,options,fixed,axis,first,pairCache);
   const n=trial.placedParts.size;
   if(!n||!fill&&n<queue.length)continue;
   if(!best||n>best.placedParts.size||n===best.placedParts.size&&
     (trial.area<best.area-eps||Math.abs(trial.area-best.area)<=eps&&trial.rotations<best.rotations))best=trial;
   if(fill&&n===queue.length)break search;
  }
 }
 if(!best)fail('packFit');
 if(fill&&best.placedParts.size<2)fail('packFull');
 const instances=layout.instances.map(item=>best.placedParts.get(item.id)??item);
 if(fill)for(const item of items.slice(1)){
  const copy=best.placedParts.get(item.id);
  if(copy)instances.push(copy);
 }
 const added=instances.length-layout.instances.length;
 return {instances,added,rotations:best.rotations,capped:fill&&added===extra};
}

// The worker returns placements only. Revalidate the solution against the
// actual live sources before showing it or invalidating existing operations.
export function applyPacking(layout,options,fixtures,result){
 const {selected,extra}=checkOptions(layout,options);
 const {instances}=result,original=layout.instances,fill=options.mode==='fill';
 if(!Array.isArray(instances)||instances.length<original.length||instances.length>original.length+(fill?extra:0))fail('invalid');
 const next=validateAssembly({...layout,instances});
 const list=fixedPieces(layout,options,fixtures);
 for(const [i,p] of instances.entries()){
  const old=original[i]??selected;
  const turn=p.rotation[2]-old.rotation[2];
  if((original[i]&&(old.id!==p.id||old.name!==p.name))||old.sourceId!==p.sourceId||
     old.position[2]!==p.position[2]||old.rotation[0]!==p.rotation[0]||old.rotation[1]!==p.rotation[1]||
     (options.turn?Math.abs(turn/options.turn-Math.round(turn/options.turn))>1e-9:turn!==0))fail('invalid');
  const [x,y]=p.position;
  if(fill&&old!==selected){
   if(x!==old.position[0]||y!==old.position[1]||turn!==0)fail('invalid');
   continue;
  }
  const piece={...shapeFor(next,p,0),x,y},border=options.margin+(piece.shape.padding||0);
  if(!inside(x,piece.w,layout.size[0],border)||!inside(y,piece.h,layout.size[1],border)||conflict(piece,list,options.gap))fail('packFit');
  list.push(piece);
 }
 return next;
}
