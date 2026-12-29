// @ts-check
// Static, self-contained glTF 2.0. A mesh occurrence, not a shared mesh definition,
// is the smallest part that can be assigned to a moving group.
export const glbLimits=Object.freeze({bytes:64*1024*1024,json:4*1024*1024,nodes:4096,parts:2048,triangles:800000});

function requireGLB(ok,why='invalid'){
 if(!ok) throw Error(why);
}
const integer=n=>Number.isSafeInteger(n)&&n>=0;
function at(list,n){
 requireGLB(Array.isArray(list)&&integer(n)&&n<list.length&&list[n]&&typeof list[n]==='object');
 return list[n];
}
function vector(a,len){
 requireGLB(Array.isArray(a)&&a.length===len&&a.every(Number.isFinite));
 return a;
}
function chunks(buffer){
 requireGLB(buffer instanceof ArrayBuffer&&buffer.byteLength>=28);
 requireGLB(buffer.byteLength<=glbLimits.bytes,'limit');
 const bytes=new DataView(buffer);
 const read=i=>bytes.getUint32(i,true);
 requireGLB(read(0)===0x46546c67&&read(4)===2&&read(8)===buffer.byteLength);
 const len=read(12),off=20+len;
 requireGLB(len<=glbLimits.json,'limit');
 requireGLB(len>0&&len%4===0&&off+8<=buffer.byteLength&&read(16)===0x4e4f534a);
 requireGLB(read(off+4)===0x004e4942&&read(off)%4===0&&off+8+read(off)===buffer.byteLength);
 const json=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(buffer,20,len)));
 requireGLB(json.asset?.version==='2.0'&&(!json.asset.minVersion||json.asset.minVersion==='2.0'));
 const bin=at(json.buffers,0);
 requireGLB(json.buffers.length===1&&bin.uri===undefined&&!json.images?.some(i=>i.uri!==undefined),'external');
 requireGLB(!json.extensionsRequired?.length&&!json.animations?.length&&!json.skins?.length,'unsupported');
 requireGLB(integer(bin.byteLength)&&bin.byteLength>0&&bin.byteLength<=read(off)&&read(off)-bin.byteLength<4);
 requireGLB(Array.isArray(json.nodes)&&json.nodes.length<=glbLimits.nodes,'limit');
 const data=new DataView(buffer,off+8,bin.byteLength);
 return {json,data};
}
function accessor(json,data,index){
 const a=at(json.accessors,index),v=at(json.bufferViews,a.bufferView);
 requireGLB(!a.sparse&&!v.extensions?.EXT_meshopt_compression,'unsupported');
 const bytes=({5121:1,5123:2,5125:4,5126:4})[a.componentType];
 const components=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4})[a.type];
 requireGLB(integer(bytes)&&integer(components)&&integer(a.componentType));
 const size=bytes*components,stride=v.byteStride??size,start=v.byteOffset??0,offset=a.byteOffset??0;
 requireGLB(v.buffer===0&&integer(start)&&integer(v.byteLength)&&start+v.byteLength<=data.byteLength);
 requireGLB(integer(offset)&&offset%bytes===0&&(start+offset)%bytes===0&&integer(a.count)&&a.count>0);
 requireGLB(integer(stride)&&stride>=size&&(!('byteStride' in v)||stride%4===0&&stride<=252));
 requireGLB(offset+stride*(a.count-1)+size<=v.byteLength);
 const get=(i,c=0)=>{
  const x=start+offset+i*stride+c*bytes;
  if(bytes===1) return data.getUint8(x);
  if(bytes===2) return data.getUint16(x,true);
  return a.componentType===5126?data.getFloat32(x,true):data.getUint32(x,true);
 };
 return {get,count:a.count,type:a.componentType,components,normalized:a.normalized===true,stride};
}

function transform(node){
 if(node.matrix!==undefined){
  const a=vector(node.matrix,16);
  requireGLB(!node.rotation&&!node.scale&&!node.translation&&a[3]===0&&a[7]===0&&a[11]===0&&a[15]===1);
  return a;
 }
 const t=vector(node.translation??[0,0,0],3);
 const [x,y,z,w]=vector(node.rotation??[0,0,0,1],4);
 requireGLB(Math.abs(Math.hypot(x,y,z,w)-1)<1e-4);
 const [a,b,c]=vector(node.scale??[1,1,1],3);
 return [
  a*(1-2*(y*y+z*z)),a*2*(x*y+w*z),a*2*(x*z-w*y),0,
  b*2*(x*y-w*z),b*(1-2*(x*x+z*z)),b*2*(y*z+w*x),0,
  c*2*(x*z+w*y),c*2*(y*z-w*x),c*(1-2*(x*x+y*y)),0,...t,1
 ];
}
function combine(parent,m){
 const out=m.map((_,i)=>{
  const r=i%4,c=i-r;
  return parent[r]*m[c]+parent[r+4]*m[c+1]+parent[r+8]*m[c+2]+parent[r+12]*m[c+3];
 });
 requireGLB(out.every(Number.isFinite));
 return out;
}
function instances(json,data){
 const roots=at(json.scenes,json.scene??0).nodes;
 requireGLB(Array.isArray(roots)&&roots.length);
 const seen=new Set(),parts=[],cache=new Map();
 let triangles=0,descriptors=0;
 function resolveMesh(mesh){
  if(cache.has(mesh))return cache.get(mesh);
  descriptors+=mesh.primitives.length;
  requireGLB(descriptors<=16384,'limit');
  /** @type {{pos:ReturnType<typeof accessor>,ids:ReturnType<typeof accessor>|null,n:number,rgba:number[],color:ReturnType<typeof accessor>|null}[]} */
  const primitives=[];
  let count=0;
  for(const p of mesh.primitives){
   requireGLB((p.mode??4)===4&&!p.targets&&!p.extensions?.KHR_draco_mesh_compression,'unsupported');
   const pos=accessor(json,data,p.attributes.POSITION);
   requireGLB(pos.type===5126&&pos.components===3&&!pos.normalized);
   const ids=p.indices===undefined?null:accessor(json,data,p.indices);
   requireGLB(!ids||ids.components===1&&!ids.normalized&&[5121,5123,5125].includes(ids.type));
   const n=ids?.count??pos.count;
   requireGLB(n%3===0);
   count+=n/3;
   requireGLB(count<=glbLimits.triangles,'limit');
   const color=p.attributes.COLOR_0===undefined?null:accessor(json,data,p.attributes.COLOR_0);
   requireGLB(!color||color.count===pos.count&&color.components>=3&&
     (color.type===5126&&!color.normalized||color.normalized&&[5121,5123].includes(color.type)));
   const material=p.material===undefined?null:at(json.materials,p.material);
   const rgba=vector(material?.pbrMetallicRoughness?.baseColorFactor??(color?[1,1,1,1]:[.36,.48,.62,1]),4);
   requireGLB(rgba.every(x=>x>=0&&x<=1));
   primitives.push({pos,ids,n,rgba,color});
  }
  const result={primitives,count};
  cache.set(mesh,result);
  return result;
 }
 function visit(index,parent,label,depth,assembly){
  requireGLB(!seen.has(index)&&depth<=96);
  seen.add(index);
  const node=at(json.nodes,index);
  requireGLB(node.skin===undefined&&!node.extensions?.EXT_mesh_gpu_instancing&&!node.weights,'unsupported');
  const m=combine(parent,transform(node));
  const name=typeof node.name==='string'&&node.name.trim()?node.name:label;
  if(node.mesh!==undefined){
   const mesh=at(json.meshes,node.mesh);
   requireGLB(Array.isArray(mesh.primitives)&&mesh.primitives.length>0);
   requireGLB(parts.length<glbLimits.parts,'limit');
   const {primitives,count}=resolveMesh(mesh);
   triangles+=count;
   requireGLB(triangles<=glbLimits.triangles,'limit');
   parts.push({index,assembly,name:String(name||mesh.name||'#'+(index+1)).slice(0,120),m,primitives});
  }
  const children=node.children??[];
  requireGLB(Array.isArray(children));
  const group=typeof node.name==='string'&&node.name.trim()?{id:index,name:node.name.slice(0,120)}:null;
  for(const child of children)visit(child,m,name,depth+1,group);
 }
 const identity=transform({});
 for(const index of roots) visit(index,identity,'',0,null);
 requireGLB(triangles>0);
 return {parts,triangles};
}
function writePrimitive(m,p,vertices,first,from,to,low,high){
 const {pos,ids,color,rgba}=p;
 const r=color?.type===5121?255:color?.type===5123?65535:1;
 const base=rgba.map(c=>Math.pow(c,1/2.2));
 let cursor=first;
 for(let j=from;j<to;j+=3){
  for(let k=0;k<3;k++){
   const i=ids?ids.get(j+k):j+k;
   requireGLB(i<pos.count);
   const x=pos.get(i),y=pos.get(i,1),z=pos.get(i,2);
   const a=cursor+k*9;
   // Rotate the original Y-up basis into XYZ once, after composing the node hierarchy.
   vertices[a]=1000*(m[0]*x+m[4]*y+m[8]*z+m[12]);
   vertices[a+1]=-1000*(m[2]*x+m[6]*y+m[10]*z+m[14]);
   vertices[a+2]=1000*(m[1]*x+m[5]*y+m[9]*z+m[13]);
   for(let h=0;h<3;h++){
    const v=vertices[a+h];
    requireGLB(Number.isFinite(v)&&Math.abs(v)<=1000000);
    const value=color?color.get(i,h)/r:1;
    requireGLB(value>=0&&value<=1);
    vertices[a+6+h]=color?Math.pow(rgba[h]*value,1/2.2):base[h];
   }
  }
  const a=cursor,b=a+9,c=a+18;
  const ax=vertices[b]-vertices[a],ay=vertices[b+1]-vertices[a+1],az=vertices[b+2]-vertices[a+2];
  const bx=vertices[c]-vertices[a],by=vertices[c+1]-vertices[a+1],bz=vertices[c+2]-vertices[a+2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
  const norm=Math.hypot(nx,ny,nz);
  if(norm<1e-10)continue;
  for(let k=a;k<=c;k+=9){
   vertices[k+3]=nx/norm;
   vertices[k+4]=ny/norm;
   vertices[k+5]=nz/norm;
   for(let h=0;h<3;h++){
    low[h]=Math.min(low[h],vertices[k+h]);
    high[h]=Math.max(high[h],vertices[k+h]);
   }
  }
  cursor+=27;
 }
 return cursor;
}

export async function readMachineGLB(buffer,active=()=>true,drawGroups=/** @type {{meshes:number[]}[]|null} */(null)){
 try{
  requireGLB(active(),'cancel');
  const {json,data}=chunks(buffer);
  const {parts,triangles}=instances(json,data);
  requireGLB(active(),'cancel');
  // Only playback groups components. Stable sorting preserves the CAD order within
  // each slide and avoids allocating a second large GPU-sized CPU buffer.
  if(drawGroups){
   requireGLB(Array.isArray(drawGroups)&&drawGroups.length===4);
   const order=new Map();
   for(const [i,node] of drawGroups.entries()){
    requireGLB(Array.isArray(node.meshes)&&node.meshes.length<=parts.length);
    for(const id of node.meshes)order.set(id,i);
   }
   requireGLB(parts.every(p=>order.has(p.index)));
   parts.sort((a,b)=>order.get(a.index)-order.get(b.index));
  }
  const vertices=new Float32Array(triangles*27);
  let cursor=0,budget=0;
  const ranges=[];
  for(const part of parts){
   const first=cursor/9;
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(const p of part.primitives){
    for(let k=0;k<p.n;k+=36000){
     const end=Math.min(k+36000,p.n);
     cursor=writePrimitive(part.m,p,vertices,cursor,k,end,min,max);
     budget+=end-k;
     if(budget>=36000){
      budget=0;
      await new Promise(resolve=>setTimeout(resolve,0));
      requireGLB(active(),'cancel');
     }
    }
   }
   requireGLB(cursor/9>first);
   ranges.push({id:part.index,name:part.name,assembly:part.assembly,min,max,first,count:cursor/9-first});
  }
  return {vertices:vertices.subarray(0,cursor),ranges};
 }catch(error){
  if(error instanceof Error&&['external','limit','unsupported','cancel'].includes(error.message))throw error;
  throw Error('invalid');
 }
}
