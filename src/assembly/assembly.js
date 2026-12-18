import {MODEL_MIN_DIMENSION_MM,MODEL_MAX_DIMENSION_MM} from '../geometry/model-dimensions.js';
import {assemblyKernelBounds} from './assembly-kernel.js';
import {createFootprintXY,footprintsConflict} from './assembly-clearance.js';

// Coordinates are in the stock, independent of G54. An instance's position
// is the lower corner of its *oriented* bounds. Source meshes are immutable
// and retain their original normalization (min X/Y, max Z at zero).
const limit=256,epsilon=1e-7;
const cache=new WeakMap();
const fail=reason=>{const code='assembly.'+reason;throw Object.assign(Error(code),{code});};
const validId=id=>typeof id==='string'&&/^[-a-zA-Z0-9_]{1,80}$/.test(id);
const validName=name=>typeof name==='string'&&name.trim()&&name.length<=255&&!/[\u0000-\u001f\u007f]/.test(name);
const vector=(v,min,max)=>Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>Number.isFinite(v[i])&&v[i]>=min&&v[i]<=max);
function checkSize(size){if(!vector(size,MODEL_MIN_DIMENSION_MM,100000))fail('size');}
function checkPosition(position){if(!vector(position,-100000,100000))fail('position');}
function checkSource(model,source){
 if(model?.dxf||model?.photo||source?.vectorEditor||source?.photo||['dxf','photo'].includes(source?.format))fail('unsupported');
 if(source!=null&&(typeof source!=='object'||Array.isArray(source)))fail('invalid');
 if(!vector(model?.size,MODEL_MIN_DIMENSION_MM,MODEL_MAX_DIMENSION_MM)||!Array.isArray(model.triangles)||!model.triangles.length||model.triangles.length>250000)fail('model');
}

// Same absolute Rz * Ry * Rx as rotateModel. Rotating about the source
// centre adds a constant translation which cancels when subtracting min.
function rotationMatrix(angles){
 const trig=angle=>{
  const a=angle*Math.PI/180;
  const clean=v=>Math.abs(v)<1e-14?0:Math.abs(1-Math.abs(v))<1e-14?Math.sign(v):v;
  return [clean(Math.cos(a)),clean(Math.sin(a))];
 };
 const [[cx,sx],[cy,sy],[cz,sz]]=angles.map(trig);
 return [cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx,
         sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx,
         -sy,cy*sx,cy*cx].map(n=>n||0);
}
function meshBounds(model,rotation){
 if(!vector(rotation,-360000,360000))fail('rotation');
 const angles=rotation.map(a=>((a%360)+540)%360-180),key=angles.join(',');
 let record=cache.get(model);
 if(!record||record.mesh!==model.triangles||record.count!==model.triangles.length||record.dimensions!==model.size.join(',')){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const t of model.triangles){
   if(!Array.isArray(t)||t.length!==9)fail('model');
   for(let j=0;j<9;j++){
    const v=t[j],k=j%3;
    if(!Number.isFinite(v))fail('model');
    lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);
   }
  }
  if(Math.abs(lo[0])>epsilon||Math.abs(lo[1])>epsilon||Math.abs(hi[2])>epsilon||model.size.some((v,i)=>Math.abs(hi[i]-lo[i]-v)>epsilon))fail('model');
  record={mesh:model.triangles,count:model.triangles.length,dimensions:model.size.join(','),bounds:new Map()};
  record.bounds.set('0,0,0',{matrix:rotationMatrix([0,0,0]),lo,size:hi.map((v,i)=>v-lo[i])});
  cache.set(model,record);
 }
 if(record.bounds.has(key))return record.bounds.get(key);
 // Project the actual vertices, not the corners of the unrotated box.
 const m=rotationMatrix(angles),bounds=assemblyKernelBounds(model.triangles,m);
 const lo=bounds?.lo??[Infinity,Infinity,Infinity],hi=bounds?.hi??[-Infinity,-Infinity,-Infinity];
 if(!bounds)for(const t of model.triangles)for(let j=0;j<9;j+=3){
  const x=t[j],y=t[j+1],z=t[j+2];
  for(let i=0;i<3;i++){
   const k=i*3,v=m[k]*x+m[k+1]*y+m[k+2]*z;
   lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v);
  }
 }
 const result={matrix:m,lo,size:hi.map((v,i)=>v-lo[i])};
 if(record.bounds.size>=limit)record.bounds.delete(record.bounds.keys().next().value);
 record.bounds.set(key,result);
 return result;
}
function instanceById(a,id){
 const instance=a.instances.find(i=>i.id===id);
 if(!instance)fail('invalid');
 return instance;
}
export function instanceGeometry(a,instance){
 const src=a.sources.find(s=>s.id===instance?.sourceId);
 if(!src)fail('invalid');
 checkPosition(instance.position);checkSource(src.model,src.source);
 const {size,matrix,lo}=meshBounds(src.model,instance.rotation);
 return {size:size.slice(),matrix:matrix.slice(),offset:instance.position.map((v,i)=>v-lo[i])};
}
const projectionCache=new WeakMap();
function sourcePadding(src){
 return src.model.cadTessellationToleranceMM??src.source?.step?.toleranceMM??0;
}
// Shares a projected index among translated copies. Bound the number of
// retained rotations for heavy files and long interactive editing sessions.
export function instanceFootprint(layout,instance){
 const src=layout.sources.find(s=>s.id===instance?.sourceId);
 if(!src)fail('invalid');
 const bounds=meshBounds(src.model,instance.rotation),padding=sourcePadding(src);
 let cached=projectionCache.get(src.model);
 if(!cached){cached=new Map();projectionCache.set(src.model,cached);}
 const known=cached.get(bounds);
 if(known?.padding===padding)return known;
 const {matrix:m,lo,size}=bounds,triangles=src.model.triangles;
 const xy=new Float64Array(6*triangles.length);
 let k=0;
 for(const row of triangles)for(let j=0;j<9;j+=3){
  const x=row[j],y=row[j+1],z=row[j+2];
  xy[k++]=m[0]*x+m[1]*y+m[2]*z-lo[0];
  xy[k++]=m[3]*x+m[4]*y+m[5]*z-lo[1];
 }
 const projection=createFootprintXY(xy,size,padding);
 if(cached.size>=Math.min(24,Math.ceil(1000000/triangles.length)))cached.delete(cached.keys().next().value);
 cached.set(bounds,projection);
 return projection;
}
export function validateAssembly(a){
 if(!Array.isArray(a?.sources)||!a.sources.length||!Array.isArray(a.instances)||!a.instances.length)fail('invalid');
 if(a.instances.length>limit||a.sources.length>limit)fail('limit');
 checkSize(a.size);
 const sources=new Map(),ids=new Set(),used=new Set();
 for(const src of a.sources){
  if(!validId(src?.id)||!validName(src.name)||sources.has(src.id))fail('invalid');
  checkSource(src.model,src.source);
  sources.set(src.id,src);
 }
 for(const inst of a.instances){
  if(!validId(inst?.id)||!validName(inst.name)||ids.has(inst.id)||!sources.has(inst.sourceId))fail('invalid');
  checkPosition(inst.position);
  meshBounds(sources.get(inst.sourceId).model,inst.rotation);
  ids.add(inst.id);used.add(inst.sourceId);
 }
 if(!ids.has(a.selectedId)||used.size!==sources.size)fail('invalid');
 return a;
}
function boundsOf(a){
 return a.instances.map(inst=>{
  const {size}=instanceGeometry(a,inst),min=inst.position;
  return {id:inst.id,min,max:min.map((v,i)=>v+size[i])};
 });
}
function overlapXY(min,max,b,gap=0){
 return [0,1].every(i=>min[i]<b.max[i]+gap-epsilon&&max[i]>b.min[i]-gap+epsilon);
}
// XY access matters even for parts at different heights. AABB overlap is
// only a broad-phase test. Never certify cutter clearance in the layout.
export function assemblyWarnings(a){
 const outside=[],overlaps=[],boxes=boundsOf(a);
 const padding=new Map(a.sources.map(src=>[src.id,sourcePadding(src)]));
 const shape=i=>instanceFootprint(a,a.instances[i]);
 for(let i=0;i<boxes.length;i++){
  const b=boxes[i];
  if(b.min.some((v,j)=>v<-epsilon||b.max[j]>a.size[j]+epsilon))outside.push(b.id);
  for(let k=0;k<i;k++){
   const c=boxes[k],guard=padding.get(a.instances[i].sourceId)+padding.get(a.instances[k].sourceId);
   if(b.min[0]>=c.max[0]+guard-epsilon||b.max[0]<=c.min[0]-guard+epsilon||
      b.min[1]>=c.max[1]+guard-epsilon||b.max[1]<=c.min[1]-guard+epsilon)continue;
   if(footprintsConflict(shape(k),c.min,shape(i),b.min))overlaps.push([c.id,b.id]);
  }
 }
 return {outside,overlaps};
}
function nextId(items,prefix){
 const used=new Set(items.map(item=>item.id));
 let i=1;
 while(used.has(prefix+i))i++;
 return prefix+i;
}
function copyOf(inst,instances,position){
 const id=nextId(instances,'i'),name=inst.name.slice(0,246)+' ('+id.slice(1)+')';
 return {...inst,id,name,position,rotation:inst.rotation.slice()};
}
export function createAssembly({model,name,source=null,rotation=[0,0,0],size,position}){
 checkSource(model,source);
 const dims=meshBounds(model,rotation).size;
 if(size===undefined)size=dims;
 checkSize(size);
 if(position===undefined)position=[(size[0]-dims[0])/2,(size[1]-dims[1])/2,0];
 checkPosition(position);
 name=name??source?.name??'1';
 return validateAssembly({size:size.slice(),sources:[{id:'s1',name,model,source}],instances:[{id:'i1',sourceId:'s1',name,rotation:rotation.slice(),position:position.slice()}],selectedId:'i1'});
}

// Prefer space next to the selected piece. Otherwise sweep candidate rows
// from front to back, testing only the right edges of occupied intervals.
// The initial 5 mm spacing is a convenience, not machining clearance.
function nextPosition(a,size,anchor,z){
 const boxes=boundsOf(a),base=boxes.find(b=>b.id===anchor),[w,d,h]=size;
 const fallback=[(a.size[0]-w)/2,(a.size[1]-d)/2,z];
 if(z<-epsilon||z+h>a.size[2]+epsilon)return fallback;
 // The lower piece of a stack would be unreachable from the spindle.
 const row=boxes.sort((b,c)=>b.min[0]-c.min[0]);
 for(const gap of [5,0]){
  const candidates=[[base.max[0]+gap,base.min[1]],[base.min[0],base.max[1]+gap],[base.min[0]-gap-w,base.min[1]],[base.min[0],base.min[1]-gap-d]];
  for(const [x,y] of candidates)if(x>=-epsilon&&y>=-epsilon&&x+w<=a.size[0]+epsilon&&y+d<=a.size[1]+epsilon&&!row.some(b=>overlapXY([x,y],[x+w,y+d],b,gap)))return [x,y,z];
  const ys=[0,...row.map(b=>b.max[1]+gap)].sort((p,q)=>p-q);
  for(const y of ys){
   if(y<-epsilon||y+d>a.size[1]+epsilon)continue;
   let x=0;
   for(const b of row){
    if(y>=b.max[1]+gap-epsilon||y+d<=b.min[1]-gap+epsilon)continue;
    if(x+w<=b.min[0]-gap+epsilon)break;
    x=Math.max(x,b.max[0]+gap);
   }
   if(x+w<=a.size[0]+epsilon)return [x,y,z];
  }
 }
 // A full block should leave the new item visible and movable.
 if(base.max[0]+5<=100000)return [base.max[0]+5,base.min[1],z];
 return fallback;
}
export function addAssemblyModel(a,{model,name,source=null}){
 validateAssembly(a);
 if(a.instances.length>=limit)fail('limit');
 checkSource(model,source);
 const sourceId=nextId(a.sources,'s'),id=nextId(a.instances,'i'),rotation=[0,0,0];
 const position=nextPosition(a,meshBounds(model,rotation).size,a.selectedId,0);
 name=name??source?.name??sourceId;
 return validateAssembly({...a,sources:[...a.sources,{id:sourceId,name,model,source}],instances:[...a.instances,{id,sourceId,name,position,rotation}],selectedId:id});
}
// Replace mesh and metadata together. Never associate a replacement mesh
// with stale CAD metadata or silently reposition a now oversized instance.
export function replaceAssemblySource(a,sourceId,{model,name,source=null}){
 validateAssembly(a);
 const current=a.sources.find(src=>src.id===sourceId);
 if(!current)fail('invalid');
 checkSource(model,source);
 name=name??source?.name??current.name;
 if(!validName(name))fail('invalid');
 const sources=a.sources.map(src=>src===current?{...src,model,name,source}:src);
 const instances=a.instances.map(inst=>{
  if(inst.sourceId!==sourceId||name===current.name)return inst;
  if(inst.name===current.name)return {...inst,name};
  const base=current.name.slice(0,246),suffix=inst.name.slice(base.length);
  if(!inst.name.startsWith(base)||!/^([ ]\(\d+\))+$/.test(suffix))return inst;
  return {...inst,name:name.slice(0,Math.min(246,255-suffix.length))+suffix};
 });
 return validateAssembly({...a,sources,instances});
}
export function duplicateInstance(a,id){
 validateAssembly(a);
 if(a.instances.length>=limit)fail('limit');
 const inst=instanceById(a,id),position=nextPosition(a,instanceGeometry(a,inst).size,id,inst.position[2]);
 const copy=copyOf(inst,a.instances,position);
 return validateAssembly({...a,instances:[...a.instances,copy],selectedId:copy.id});
}
export function patternInstances(a,id,{columns,rows,gapX=0,gapY=0,center=false}={}){
 validateAssembly(a);
 if(![columns,rows].every(n=>Number.isInteger(n)&&n>0)||![gapX,gapY].every(n=>Number.isFinite(n)&&n>=0)||typeof center!=='boolean')fail('pattern');
 if(a.instances.length+columns*rows-1>limit)fail('limit');
 const inst=instanceById(a,id),[w,d]=instanceGeometry(a,inst).size;
 const x=center?(a.size[0]-columns*w-(columns-1)*gapX)/2:inst.position[0];
 const y=center?(a.size[1]-rows*d-(rows-1)*gapY)/2:inst.position[1];
 const position=(i,j)=>[x+i*(w+gapX),y+j*(d+gapY),inst.position[2]];
 const instances=a.instances.map(item=>item===inst?{...item,position:position(0,0)}:item);
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)if(i||j)instances.push(copyOf(inst,instances,position(i,j)));
 return validateAssembly({...a,instances,selectedId:id});
}
export function rotateInstance(a,id,angles){
 validateAssembly(a);
 const inst=instanceById(a,id),before=instanceGeometry(a,inst).size,after=instanceGeometry(a,{...inst,rotation:angles}).size;
 const position=inst.position.map((v,i)=>i===2?v:v+(before[i]-after[i])/2);
 const instances=a.instances.map(item=>item===inst?{...item,position,rotation:angles.slice()}:item);
 return validateAssembly({...a,instances,selectedId:id});
}
export function removeInstance(a,id){
 validateAssembly(a);
 instanceById(a,id);
 if(a.instances.length===1)fail('last');
 const instances=a.instances.filter(inst=>inst.id!==id),used=new Set(instances.map(inst=>inst.sourceId));
 const sources=a.sources.filter(src=>used.has(src.id));
 return validateAssembly({...a,sources,instances,selectedId:a.selectedId===id?instances[0].id:a.selectedId});
}
