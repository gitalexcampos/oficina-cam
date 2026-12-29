// @ts-check
import {validateMachineProfile} from './machine-profile.js';
import {glbLimits,readMachineGLB} from './machine-glb.js';
import {checkedMount} from '../simulation/machine-mount.js';
import {readSTLTriangles} from '../importers/stl-import.js';
import {decodeSolidCraftExport,importCADInWorker} from '../importers/model-import.js';

const metaLimit=512*1024;
const magic=0x314d464f; // OFM1, little endian, JSON header followed by the original GLB.
export const machineFileLimit=8+metaLimit+glbLimits.bytes+32;
function ensure(ok,key='invalid'){
 if(!ok)throw Error(key);
}
async function checksum(data){
 return new Uint8Array(await crypto.subtle.digest('SHA-256',data));
}
function identity(meta){
 const profile=validateMachineProfile(meta.profile);
 ensure(meta.format==='ofmachine'&&meta.version===1&&profile.id);
 ensure(typeof meta.revision==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(meta.revision));
 ensure(typeof meta.name==='string'&&meta.name.length>0&&meta.name.length<=255&&!/[\0-\x1f]/.test(meta.name));
 return profile;
}
export async function packMachine(profile,{name,mapping,revision,bytes}){
 const meta={format:'ofmachine',version:1,profile:validateMachineProfile(profile),name,mapping,revision};
 identity(meta);
 checkedMount(await readMachineGLB(bytes),mapping);
 const header=new TextEncoder().encode(JSON.stringify(meta));
 ensure(header.length<=metaLimit,'limit');
 const out=new Uint8Array(8+header.length+bytes.byteLength+32);
 const view=new DataView(out.buffer);
 view.setUint32(0,magic,true);
 view.setUint32(4,header.length,true);
 out.set(header,8);
 out.set(new Uint8Array(bytes),8+header.length);
 out.set(await checksum(out.subarray(0,-32)),out.length-32);
 return out.buffer;
}
export async function unpackMachine(buffer,active=()=>true){
 ensure(buffer.byteLength>40&&buffer.byteLength<=machineFileLimit,'limit');
 const view=new DataView(buffer),n=view.getUint32(4,true);
 ensure(view.getUint32(0,true)===magic&&n<=metaLimit&&n+40<buffer.byteLength);
 const digest=await checksum(new Uint8Array(buffer,0,buffer.byteLength-32));
 ensure(digest.every((v,i)=>view.getUint8(buffer.byteLength-32+i)===v));
 const meta=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(buffer,8,n)));
 const profile=identity(meta);
 const bytes=buffer.slice(8+n,-32);
 checkedMount(await readMachineGLB(bytes,active),meta.mapping);
 return {profile,record:{name:meta.name,mapping:meta.mapping,revision:meta.revision,bytes}};
}

// STL and STEP must retain the common design frame. Never call the part centering routine here.
export function assemblyGLB(parts){
 ensure(parts.length>0&&parts.length<=glbLimits.parts,'limit');
 const count=parts.reduce((n,p)=>n+p.positions.length,0);
 ensure(count>0&&count<=glbLimits.triangles*9,'limit');
 const data=new Float32Array(count),nodes=[],meshes=[],accessors=[],bufferViews=[];
 let at=0;
 for(const {name,positions} of parts){
  ensure(positions.length>0&&positions.length%9===0);
  const i=nodes.length;
  nodes.push({name:String(name).slice(0,120),mesh:i});
  meshes.push({primitives:[{attributes:{POSITION:i}}]});
  bufferViews.push({buffer:0,byteOffset:at*4,byteLength:positions.length*4});
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let j=0;j<positions.length;j+=3){
   data[at++]=positions[j]/1000;
   data[at++]=positions[j+2]/1000;
   data[at++]=-positions[j+1]/1000;
   for(let k=0;k<3;k++){
    const v=data[at-3+k];
    ensure(Number.isFinite(v)&&Math.abs(v)<=1000);
    min[k]=Math.min(min[k],v);
    max[k]=Math.max(max[k],v);
   }
  }
  accessors.push({bufferView:i,componentType:5126,count:positions.length/3,type:'VEC3',min,max});
 }
 const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,
  buffers:[{byteLength:data.byteLength}],bufferViews,accessors};
 const text=new TextEncoder().encode(JSON.stringify(doc));
 const padded=(text.length+3)&~3;
 const result=new ArrayBuffer(28+padded+data.byteLength);
 const view=new DataView(result);
 [0x46546c67,2,result.byteLength,padded,0x4e4f534a].forEach((n,i)=>view.setUint32(i*4,n,true));
 new Uint8Array(result,20,padded).fill(32).set(text);
 view.setUint32(20+padded,data.byteLength,true);
 view.setUint32(24+padded,0x004e4942,true);
 new Float32Array(result,28+padded).set(data);
 return result;
}
export function stepComponents(data){
 ensure(data?.success&&data.meshes?.length&&data.meshes.length<=glbLimits.parts);
 const names=new Map();
 function visit(node){
  for(const i of node.meshes??[]){
   ensure(!names.has(i),'unsupported');
   names.set(i,node.name||'STEP '+(i+1));
  }
  for(const child of node.children??[])visit(child);
 }
 visit(data.root);
 ensure(names.size===data.meshes.length);
 return data.meshes.map((mesh,i)=>{
  const points=mesh.attributes.position.array,index=mesh.index.array;
  ensure(names.has(i)&&index.length%3===0&&index.length<=750000);
  const positions=new Float32Array(index.length*3);
  for(let j=0;j<index.length;j++){
   const k=index[j]*3;
   ensure(Number.isInteger(index[j])&&k>=0&&k+2<points.length);
   for(let d=0;d<3;d++)positions[j*3+d]=points[k+d];
  }
  return {name:names.get(i),positions};
 });
}
function stlComponent(name,buffer,scale){
 const triangles=readSTLTriangles(buffer);
 const positions=new Float32Array(triangles.length*9);
 triangles.forEach((t,i)=>{for(let j=0;j<9;j++)positions[i*9+j]=t[j]*scale;});
 return {name,positions};
}
export async function machineFiles(files,scale,active=()=>true){
 ensure(files.length&&files.length<=glbLimits.parts&&files.reduce((s,f)=>s+f.size,0)<=glbLimits.bytes,'limit');
 const name=files[0].name;
 if(files.length===1&&/\.glb$/i.test(name))return files[0].arrayBuffer();
 if(files.length===1&&/\.(step|stp|ste)$/i.test(name)){
  const data=await importCADInWorker(await files[0].arrayBuffer(),'step',document,.25).catch(error=>{
   if(String(error).includes('250 mil'))throw Error('stepLimit');
   throw error;
  });
  ensure(active(),'conflict');
  return assemblyGLB(stepComponents(data));
 }
 ensure(files.every(f=>/\.stl$/i.test(f.name))&&[1,25.4].includes(scale),'unsupported');
 const parts=[];
 let total=0;
 for(const f of files){
  ensure(active(),'conflict');
  const p=stlComponent(f.name,await f.arrayBuffer(),scale);
  total+=p.positions.length;
  ensure(total<=glbLimits.triangles*9,'limit');
  parts.push(p);
 }
 return assemblyGLB(parts);
}

// A snapshot only. The parts link and its automatic refresh are deliberately independent.
export async function solidAssembly(host,doc,ids,active=()=>true){
 ensure(doc.active&&!doc.inProgress&&Number.isSafeInteger(doc.revision)&&ids.length&&new Set(ids).size===ids.length,'conflict');
 ensure(ids.length<=glbLimits.parts,'limit');
 const parts=[];
 let count=0;
 for(const bodyId of ids){
  const body=doc.bodies.find(b=>b.id===bodyId);
  ensure(active()&&body,'conflict');
  const result=await host.solidcraftExport({documentId:doc.id,documentKey:doc.documentKey,revision:doc.revision,bodyId,meshOnly:true});
  ensure(active()&&result.format==='stl'&&result.documentId===doc.id&&result.bodyId===bodyId&&
   result.revision===doc.revision&&(result.documentKey??null)===(doc.documentKey??null),'conflict');
  const part=stlComponent(body.name,decodeSolidCraftExport(result),1);
  count+=part.positions.length;
  ensure(count<=glbLimits.triangles*9,'limit');
  parts.push(part);
 }
 return assemblyGLB(parts);
}
