import {normalize} from '../cam/engine.js';
import {OBJ_UNITS,readOBJ} from './obj-import.js';

export const CAD_TOLERANCE_MM = 0.05;
export const MODEL_ACCEPT = '.stl,.step,.stp,.ste,.igs,.iges,.obj,.png,.jpg,.jpeg';
export const MODEL_MAX_BYTES = 25*1024*1024;

export function modelFileFormat(name) {
 const extension=name.slice(name.lastIndexOf('.')+1).toLowerCase();
 if(!name.includes('.')||!MODEL_ACCEPT.split(',').includes('.'+extension))throw Error('Formato não suportado. Escolha STL, STEP, IGES, OBJ, PNG ou JPEG.');
 if(['png','jpg','jpeg'].includes(extension))return 'image';
 if(['step','stp','ste'].includes(extension))return 'step';
 if(['igs','iges'].includes(extension))return 'iges';
 return extension;
}

export function normalizeImportedMesh(triangles, factor=1, recordTriangle) {
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 const scaled=[];
 for(const [index,triangle] of triangles.entries()){
  const t=triangle.map(value=>value*factor);
  if(t.length!==9||t.some(value=>!Number.isFinite(value)||Math.abs(value)>1e8))throw Error('Coordenadas inválidas no modelo.');
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=t;
  const u=[bx-ax,by-ay,bz-az],v=[cx-ax,cy-ay,cz-az];
  if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])===0)continue;
  for(let i=0;i<9;i++){const axis=i%3;low[axis]=Math.min(low[axis],t[i]);high[axis]=Math.max(high[axis],t[i]);}
  recordTriangle?.(index,scaled.length);
  scaled.push(t);
 }
 const size=high.map((value,i)=>value-low[i]);
 if(!scaled.length||size.some(value=>value<.001||value>2000))throw Error('Dimensões do modelo inválidas: use entre 0,001 e 2000 mm em cada eixo.');
 return {model:normalize(scaled),translationMM:[-low[0],-low[1],-high[2]]};
}

export function convertImportedOBJ(buffer, unit) {
 return convertOBJTriangles(readOBJ(new TextDecoder().decode(buffer)),unit);
}

export function convertOBJTriangles(triangles,unit) {
 if(!Object.hasOwn(OBJ_UNITS,unit))throw Error('Escolha a unidade de origem do OBJ.');
 return normalizeImportedMesh(triangles,OBJ_UNITS[unit]);
}

// Winding and triangle order can change within the same CAD face. Hash
// canonical vertices in the STEP's original coordinate frame.
function cadFaceId(triangles,first,last,translation){
 const vertexKey=(triangle,offset)=>[0,1,2].map(axis=>Math.round((triangle[offset+axis]-translation[axis])*1e6)).join(',');
 const keys=[];
 for(let i=first;i<=last;i++){
  const triangle=triangles[i];
  keys.push([0,3,6].map(offset=>vertexKey(triangle,offset)).sort().join('/'));
 }
 keys.sort();
 let low=2166136261,high=2246822519;
 for(const key of keys){
  for(let i=0;i<key.length;i++){
   const c=key.charCodeAt(i);
   low=Math.imul(low^c,16777619);
   high=Math.imul(high^c,1597334677);
  }
  low=Math.imul(low^255,16777619);
  high=Math.imul(high^255,1597334677);
 }
 const hex=value=>(value>>>0).toString(16).padStart(8,'0');
 return 'occt:'+hex(high)+hex(low);
}

function importedFaceRanges(source,triangleCount){
 if(!Array.isArray(source)||!source.length||source.length>250000)return null;
 if(source.some(range=>!Number.isInteger(range?.first)||!Number.isInteger(range.last)
  ||range.first<0||range.last<range.first-1||range.last>=triangleCount))return null;
 // OCCT can enumerate a face without triangles. There is nothing to pick.
 const ranges=source.filter(range=>range.last>=range.first).sort((a,b)=>a.first-b.first);
 return ranges.some((range,i)=>i>0&&range.first<=ranges[i-1].last)?null:ranges;
}

export function convertCADMesh(data,{cadTessellationToleranceMM=data?.cadTessellationToleranceMM}={}) {
 if(!data?.success||!data.meshes?.length)throw Error('Arquivo CAD inválido ou sem superfícies usináveis.');
 // Accept one mesh leaf. Some CAD exporters use a single-child wrapper
 // hierarchy even for a single part.
 let node=data.root;
 while(node?.children?.length===1&&!node.meshes?.length)node=node.children[0];
 if(node?.children?.length||node?.meshes?.length!==1||data.meshes.length!==1)throw Error('Importe apenas uma peça. Montagens e arquivos com múltiplas peças não são suportados.');
 const mesh=data.meshes[0],positions=mesh.attributes.position.array,indices=mesh.index.array;
 if(indices.length%3||indices.length>750000)throw Error('Limite: 250 mil triângulos.');
 const triangles=[];
 for(let i=0;i<indices.length;i+=3){
  const triangle=[];
  for(let j=i;j<i+3;j++){
   const index=indices[j]*3;
   if(!Number.isSafeInteger(index)||index<0||index+2>=positions.length)throw Error('Malha CAD inválida.');
   triangle.push(positions[index],positions[index+1],positions[index+2]);
  }
  triangles.push(triangle);
 }
 const ranges=Number.isFinite(cadTessellationToleranceMM)&&cadTessellationToleranceMM>0
  ?importedFaceRanges(mesh.brep_faces,triangles.length):null;
 if(!ranges)return normalizeImportedMesh(triangles);
 const remapped=new Int32Array(triangles.length).fill(-1);
 const {model,translationMM}=normalizeImportedMesh(triangles,1,(original,normalized)=>{remapped[original]=normalized;});
 const cadFaceRanges=[];
 for(const range of ranges){
  let first,last;
  for(let i=range.first;i<=range.last;i++){
   const mapped=remapped[i];
   if(mapped<0)continue;
   first??=mapped;last=mapped;
  }
  if(first!==undefined)cadFaceRanges.push({first,last,id:cadFaceId(model.triangles,first,last,translationMM)});
 }
 return {model:cadFaceRanges.length?{...model,cadFaceRanges,cadTessellationToleranceMM}:model,translationMM};
}

// Older projects already contain the STEP and its original f64 mesh. Only
// attach reconstructed ranges when triangles still occupy the same positions.
export async function restoreSTEPFaceRanges(model,step,doc=document){
 if(!step||model.cadFaceRanges)return model;
 try{
  const bytes=Uint8Array.from(atob(step.data),char=>char.charCodeAt(0));
  const imported=convertCADMesh(await importCADInWorker(bytes.buffer,'step',doc,step.toleranceMM));
  const {cadFaceRanges,cadTessellationToleranceMM,triangles}=imported.model;
  const close=(a,b)=>Math.abs(a-b)<=1e-7;
  if(!cadFaceRanges||triangles.length!==model.triangles.length
    ||!imported.translationMM.every((v,i)=>close(v,step.translationMM[i]))
    ||!imported.model.size.every((v,i)=>close(v,model.size[i]))
    ||!triangles.every((triangle,i)=>triangle.every((v,j)=>close(v,model.triangles[i][j]))))return model;
  return {...model,cadFaceRanges,cadTessellationToleranceMM};
 }catch{return model;}
}

export function encodeSTEPSource(buffer,translationMM) {
 const bytes=new Uint8Array(buffer);
 const chunks=[];
 if(!bytes.toBase64)for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
 const data=bytes.toBase64?.()??btoa(chunks.join(''));
 return {encoding:'base64',data,translationMM,toleranceMM:CAD_TOLERANCE_MM};
}

export function importCADInWorker(buffer, format, doc=document, tolerance=CAD_TOLERANCE_MM, signal) {
 const embedded=doc.getElementById('portable-cad-worker');
 const cadWorkerURL=embedded?URL.createObjectURL(new Blob([embedded.textContent],{type:'text/javascript'})):new URL('cad-worker.js',doc.baseURI);
 let worker;
 try{worker=new Worker(cadWorkerURL);}catch(error){if(embedded)URL.revokeObjectURL(cadWorkerURL);throw error;}
 return new Promise((resolve,reject)=>{
  const abort=()=>end(Error('Import cancelled.'));
  const end=(error,mesh)=>{signal?.removeEventListener('abort',abort);clearTimeout(timer);worker.terminate();if(embedded)URL.revokeObjectURL(cadWorkerURL);if(error)reject(error);else resolve(mesh);};
  const timer=setTimeout(()=>end(Error('A leitura do arquivo CAD excedeu 90 segundos.')),90000);
  if(signal?.aborted)return abort();
  signal?.addEventListener('abort',abort,{once:true});
  worker.onmessage=event=>event.data.error?end(Error(event.data.error)):end(null,event.data.mesh);
  worker.onerror=()=>end(Error('Não foi possível iniciar o leitor CAD local.'));
  // The original STEP buffer remains available to embed in the project.
  try{worker.postMessage({buffer,format,tolerance});}catch(error){end(error);}
 });
}
