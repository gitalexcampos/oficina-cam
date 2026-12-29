// @ts-check
import {chain,relative} from './machine-chain.js';
import {machineAxes} from './machine-motion-view.js';

export const machineGroups=machineAxes().map(p=>p.id);
const gantryMotion=chain(machineAxes());
const tableMotion=chain(machineAxes(true));
const crossedMotion=chain(machineAxes(true,true));
export function previewAxes(groups,axis,distance){
 const tableY=axis==='tableY'||[...groups.values()].includes('tableY');
 const xy=axis==='tableX'||[...groups.values()].includes('tableX');
 const values=new Map([['tableX',0],['tableY',0],['carriage',0],['head',0],[tableY?'tableY':'gantry',0]]);
 values.set(axis,distance);
 const poses=(xy?crossedMotion:tableY?tableMotion:gantryMotion)(values);
 const world=new Map([['piece',poses.get('base')]]);
 for(const [id,group] of groups) world.set(id,poses.get(group));
 return world;
}

export function machineLimits(ranges){
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(const part of ranges){
  for(let j=0;j<3;j++){
   low[j]=Math.min(low[j],part.min[j]);
   high[j]=Math.max(high[j],part.max[j]);
  }
 }
 const size=high.map((v,j)=>v-low[j]);
 return {low,high,size,center:size.map((s,j)=>low[j]+s/2)};
}

// Use the connected, coplanar surface containing the clicked triangle. A second pad
// at the same height on the same body must not shift the mounting reference.
export function machineFace(model,ref){
 return mountingSurface(model,ref).center;
}

export function mountingSurface(model,ref){
 const part=model.ranges.find(r=>r.id===ref?.id);
 if(!part||!Number.isInteger(ref.tri)||ref.tri<0||ref.tri>=part.count/3)throw Error('plane');
 const a=model.vertices,first=part.first*9,end=first+part.count*9,target=first+ref.tri*27;
 const z=a[target+2];
 const plane=i=>Math.abs(a[i+5])>.999999&&Math.abs(a[i+2]-z)<.001&&Math.abs(a[i+11]-z)<.001&&Math.abs(a[i+20]-z)<.001;
 if(!plane(target))throw Error('plane');
 const edges=new Map(),parent=new Int32Array(part.count/3);
 const root=i=>{
  while(i!==parent[i]){
   parent[i]=parent[parent[i]];
   i=parent[i];
  }
  return i;
 };
 let count=0;
 for(let i=first;i<end;i+=27){
  if(!plane(i))continue;
  if(++count>90000)throw Error('limit');
  const t=(i-first)/27;
  parent[t]=t;
  let v=a[i+18]+','+a[i+19];
  for(let j=i;j<i+27;j+=9){
   const w=a[j]+','+a[j+1];
   const key=v<w?v+'|'+w:w+'|'+v;
   if(edges.has(key))parent[root(t)]=root(edges.get(key));
   else edges.set(key,t);
   v=w;
  }
 }
 const group=root(ref.tri);
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(let i=first;i<end;i+=27){
  if(!plane(i)||root((i-first)/27)!==group)continue;
  for(let j=i;j<i+27;j+=9){
   x0=Math.min(x0,a[j]);
   x1=Math.max(x1,a[j]);
   y0=Math.min(y0,a[j+1]);
   y1=Math.max(y1,a[j+1]);
  }
 }
 const width=x1-x0,depth=y1-y0;
 if(!(width>0&&depth>0))throw Error('plane');
 return {center:[(x0+x1)/2,(y0+y1)/2,z],width,depth};
}

export function machineBinding(model,groups,table,nose){
 const tableY=[...groups.values()].includes('tableY');
 const xy=[...groups.values()].includes('tableX');
 const parts=machineAxes(tableY,xy);
 if(!table||groups.get(table.id)!==(tableY?'tableY':'base'))throw Error('table');
 if(!nose||groups.get(nose.id)!=='head')throw Error('nose');
 const nodes=parts.map(p=>({...p,meshes:model.ranges.filter(r=>groups.get(r.id)===p.id).map(r=>r.id)}));
 if(nodes.some(p=>!p.meshes.length)||nodes.flatMap(p=>p.meshes).length!==model.ranges.length)throw Error('groups');
 if(machineFace(model,nose)[2]<=machineFace(model,table)[2])throw Error('height');
 return {version:xy?3:tableY?2:1,nodes,table:{id:table.id,tri:table.tri},nose:{id:nose.id,tri:nose.tri}};
}

// Origin is the machine reading of the spindle seat at the selected table centre.
// An optional rotary centre is a separate transform on that table, never a work offset.
export function calibrateMount(mapping,reference){
 if(!reference)return mapping;
 const clean={};
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1000000);
 if(reference.zero||reference.low||reference.high){
  const {zero,low,high}=reference;
  if(![zero,low,high].every(valid)||low.some((v,i)=>v>=high[i]))throw Error('calibrate');
  Object.assign(clean,{zero,low,high});
 }
 if(reference.pivot){
  if(!valid(reference.pivot)||reference.pivot[2]<=0)throw Error('calibrate');
  Object.assign(clean,{pivot:reference.pivot});
 }
 if(!Object.keys(clean).length)throw Error('calibrate');
 return {...mapping,reference:clean};
}

export function checkedMount(model,mapping){
 if(![1,2,3].includes(mapping?.version)||mapping.nodes?.length!==4)throw Error('invalid');
 const groups=new Map();
 for(const node of mapping.nodes){
  if(!Array.isArray(node.meshes)||node.meshes.length>model.ranges.length)throw Error('invalid');
  for(const id of node.meshes)groups.set(id,node.id);
 }
 const {table,nose}=mapping;
 const clean=calibrateMount(machineBinding(model,groups,table,nose),mapping.reference);
 if(JSON.stringify(clean)!==JSON.stringify(mapping))throw Error('invalid');
 return {groups,table,nose,tableY:clean.version>=2,xy:clean.version===3};
}

// Rebase a freshly decoded assembly once. All frames then share the GPU buffer.
// The machine's spindle reference is the holder seat, not the cutter tip.
export function machineFrames(model,mapping){
 const {groups,table,nose,tableY,xy}=checkedMount(model,mapping);
 const a=machineFace(model,table),b=machineFace(model,nose);
 // Preserve the CAD offset between the bed center and the spindle axis.
 const bridge=[a[0],b[1],a[2]];
 const origins={base:xy?[b[0],b[1],a[2]]:tableY?bridge:a,tableX:bridge,tableY:a,gantry:bridge,carriage:[b[0],b[1],a[2]],head:b};
 return {groups,origins,tableY,xy,home:b.map((v,i)=>v-a[i])};
}
export function mountMachine(model,mapping,piece,reaches){
 const {groups,origins,tableY,xy}=machineFrames(model,mapping);
 const {vertices}=model;
 const bounds=[];
 const ranges=[];
 for(const r of model.ranges){
  const id=groups.get(r.id);
  const offset=origins[id];
  for(let i=r.first*9;i<(r.first+r.count)*9;i+=9){
   for(let j=0;j<3;j++)vertices[i+j]-=offset[j];
  }
  const travel=[xy?id==='tableX'||id==='tableY':id==='carriage'||id==='head',tableY?id==='tableY':id!=='base',id==='head'];
  const span=j=>[r.min[j]-offset[j]-(travel[j]?reaches[j][0]:0),r.max[j]-offset[j]+(travel[j]?reaches[j][1]:0)];
  const x=span(0),y=span(1),z=span(2);
  for(const u of x)for(const v of y)for(const w of z)bounds.push(relative(piece,[u,v,w]));
  // Collapse adjacent draw calls only after validation and face picking.
  const last=ranges.at(-1);
  if(last&&last.id===id&&last.first+last.count===r.first)last.count+=r.count;
  else ranges.push({id,first:r.first,count:r.count});
 }
 const {low,high}=machineLimits(bounds.map(p=>({min:p,max:p})));
 const corners=[];
 for(const x of [low[0],high[0]])for(const y of [low[1],high[1]])for(const z of [low[2],high[2]])corners.push([x,y,z]);
 return {vertices,ranges,bounds:corners};
}
