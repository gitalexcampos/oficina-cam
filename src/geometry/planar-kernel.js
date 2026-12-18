import {roughingKernel} from '../cam/roughing-kernel.js';
import {orderSurfaceIds} from '../cam/3d/parallel-kernel.js';

// Runtime-only bindings. A saved contour contains ordinary model coordinates,
// never the search index or WebAssembly memory.
const bindings=new WeakMap();
const limit=150000000;
function kernel(){
 if(typeof process!=='undefined'&&process.env?.OFICINA_PLANAR_JS==='1')return null;
 const k=roughingKernel();
 return k?.planar_alloc&&k.planar_select&&k.planar_wall?k:null;
}

function loadIndex(k,records,triangles,split=false,walls=false){
 const n=records.length,ptr=k.planar_alloc(triangles,n);
 if(!ptr)return false;
 const coords=new Float64Array(k.memory.buffer,ptr,n*(triangles?6:4));
 const extents=new Float64Array(4*n);
 for(let i=0;i<n;i++){
  const r=records[i],j=4*i;
  if(triangles){
   for(let c=0;c<3;c++){
    coords[6*i+2*c]=r.points[c][0];coords[6*i+2*c+1]=r.points[c][1];
   }
  }else if(walls){
   coords[j]=r.minX;coords[j+1]=r.minY;coords[j+2]=r.maxX;coords[j+3]=r.maxY;
  }else{
   coords[j]=r.a[0];coords[j+1]=r.a[1];coords[j+2]=r.b[0];coords[j+3]=r.b[1];
  }
  extents[j]=split?r.min[0]:r.minX;extents[j+1]=split?r.max[0]:r.maxX;
  extents[j+2]=split?r.min[1]:r.minY;extents[j+3]=split?r.max[1]:r.maxY;
 }
 // Use the engine's stable sort, including its subtraction order at ties.
 orderSurfaceIds(extents,new Uint32Array(k.memory.buffer,k.planar_order(triangles),n),split?12:8);
 k.planar_build(triangles,split);
 return true;
}

function result(k,n){return new Float64Array(k.memory.buffer,k.planar_output(),n);}

// One operation can contain thousands of separate DXF loops. Keep a
// single Wasm heap for its indexes and reuse offset scratch space.
function indexed(records,triangles,batch,walls=false){
 const k=batch?(batch.kernel??=kernel()):kernel();
 if(!k)return null;
 const id=batch?(batch.count??0):0;
 if(batch)batch.count=id+1;
 const activate=()=>{
  if(batch&&batch.current!==id){k.planar_select(id);batch.current=id;}
 };
 activate();
 if(!loadIndex(k,records,triangles,false,walls))return null;
 const ptr=k.planar_info();
 let scratch;
 const info=()=>scratch?.buffer===k.memory.buffer?scratch:(scratch=new Float64Array(k.memory.buffer,ptr,3));
 return {k,activate,info};
}

export function createPlanarWallIndex(rectangles,batch,budget){
 const index=indexed(rectangles,false,batch,true);
 if(!index)return null;
 const {k,activate,info}=index;
 return {
  query(x,y){
   activate();
   const distance=k.planar_wall(false,x,y,x,y),hit=info();
   budget(hit[2]);
   return {distance,nearest:[hit[0],hit[1]]};
  },
  segmentClearance(a,b){
   activate();
   const distance=k.planar_wall(true,a[0],a[1],b[0],b[1]);
   budget(info()[2]);
   return distance;
  }
 };
}

export function createPlanarIndex(records,triangles=false,batch=null){
 const index=indexed(records,triangles,batch);
 if(!index)return null;
 const {k,activate,info}=index;
 return {
  validate(record,tick){
   activate();
   const {id,index,size}=record;
   const n=k.planar_validate(id,index===size-1?id-size+1:id+1,index?id-1:id+size-1);
   for(let i=0;i<Math.abs(n);i++)tick();
   if(n<0)throw Error('Contornos da cavidade se cruzam ou se tocam. Selecione outra altura.');
  },
  exposed(id,side,stats){
   const n=k.planar_exposed(id,side,25000000-stats.edgeCoverageChecks);
   if(n<0)throw Error('União da seleção atingiu o limite de cálculo. Reduza a região ou simplifique o STL.');
   stats.edgeCoverageChecks+=info()[2];
   const data=result(k,n),intervals=[];
   for(let i=0;i<n;i+=2)intervals.push([data[i],data[i+1]]);
   return intervals;
  },
  boundary:segments=>loadIndex(k,segments,false),
  inside(x,y){activate();return !!k.planar_inside(x,y);},
  attach(object,outside=false){
   const stats=object.stats;
   const check=count=>{
    stats.boundaryChecks+=count;
    if(stats.boundaryChecks>limit){
     stats.boundaryChecks=limit+1;
     throw Error(triangles?'Consultas da seleção excedem o limite. Aumente a tolerância ou reduza a região.':'Consultas da cavidade excedem o limite geométrico. Aumente a tolerância ou reduza a região.');
    }
   };
   object.query=(x,y)=>{
    if(!Number.isFinite(x)||!Number.isFinite(y))throw Error(triangles?'Ponto da seleção inválido.':'Ponto da cavidade inválido.');
    activate();stats.queries++;
    const distance=k.planar_query(0,x,y,x,y,outside),hit=info();
    check(hit[2]);
    return {distance,nearest:[hit[0],hit[1]]};
   };
   object.segmentClearance=(a,b)=>{
    if(!a||!b||![a[0],a[1],b[0],b[1]].every(Number.isFinite))throw Error(triangles?'Segmento da seleção inválido.':'Segmento da cavidade inválido.');
    activate();stats.segmentQueries++;
    const distance=k.planar_query(2,a[0],a[1],b[0],b[1],outside);
    check(info()[2]);return distance;
   };
   if(triangles)object.cellClearance=(x,y,u,v)=>{
    if(![x,y,u,v].every(Number.isFinite)||x>=u||y>=v)throw Error('Célula da seleção inválida.');
    stats.cellQueries++;
    const distance=k.planar_query(1,x,y,u,v,false);
    check(info()[2]);return distance;
   };
   bindings.set(object,{k,activate,stats,check,info,outside,shift:[0,0]});
   return object;
  }
 };
}

export function shiftPlanarIndex(geometry,source,shift){
 const bound=bindings.get(source);
 if(bound)bindings.set(geometry,{...bound,shift});
 return geometry;
}

// kind 0 samples the profile offset field, 1 certifies full selection
// cells, and 2 measures distance at cavity cell centers.
export function samplePlanarField(geometry,kind,nx,ny,h,x0=0,y0=0,report){
 const binding=bindings.get(geometry);
 if(!binding||nx*ny>180000)return null;
 const {k,stats,check,info,outside,shift}=binding;
 const key=kind===1?'cellQueries':'queries';
 for(let first=0;first<ny;first+=40){
  report?.(first);
  binding.activate();
  const end=Math.min(first+40,ny);
  const checks=k.planar_sample(nx,ny,first,end,x0,y0,h,shift[0],shift[1],kind,outside,limit-stats.boundaryChecks);
  if(checks<0){stats[key]+=info()[0];check(limit+1);}
  stats[key]+=(end-first)*nx;
  check(checks);
 }
 const ptr=k.planar_field(nx*ny);
 return new Float64Array(k.memory.buffer,ptr,nx*ny);
}

export function planarOffsets(geometry,field,nx,ny,h,level){
 const k=bindings.get(geometry)?.k??kernel();
 if(!k||field.length!==nx*ny||field.length>180000)return null;
 const ptr=k.planar_field(field.length);
 if(!ptr)return null;
 if(field.buffer!==k.memory.buffer||ptr!==field.byteOffset)new Float64Array(k.memory.buffer,ptr,field.length).set(field);
 const n=k.planar_offsets(nx,ny,h,level);
 if(n<0)throw Error('Contorno aberto na aproximação XY. Ajuste a resolução ou selecione outra face.');
 const data=result(k,n),loops=[];
 for(let i=0;i<n;){
  const points=[],count=data[i++];
  for(let j=0;j<count;j++)points.push([data[i++],data[i++]]);
  loops.push(points);
 }
 return loops;
}

// Keep the two parameter lists independent. A collinear intersection adds
// both limits to each edge and never joins separated pieces across a gap.
export function splitPlanarBoundaries(source,blockers,epsilon){
 const k=kernel();
 if(!k||!loadIndex(k,blockers,false,true))return false;
 let checks=0;
 for(const {a,b,cuts} of source){
  const n=k.planar_split(a[0],a[1],b[0],b[1],epsilon,25000000-checks);
  if(n<0)throw Error('O recorte da seleção excede o limite geométrico. Reduza a área selecionada.');
  checks+=new Float64Array(k.memory.buffer,k.planar_info(),3)[2];
  const data=result(k,n);
  for(let i=0;i<n;i+=3){
   cuts.push(data[i+1]);
   blockers[data[i]].cuts.push(data[i+2]);
  }
 }
 return true;
}
