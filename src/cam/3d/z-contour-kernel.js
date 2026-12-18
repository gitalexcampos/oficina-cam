import {roughingKernel} from '../roughing-kernel.js';

// Upload the selected geometry once. CAD records hold the offset center,
// original contact and Z normal at each corner. Mesh polygons retain all
// vertices introduced by XY clipping, not just the original STL triangle.
export function createZContourSections(patches,facets,radius,offset){
 if(typeof process!=='undefined'&&process.env?.OFICINA_Z_CONTOUR_JS==='1')return null;
 const k=roughingKernel();
 if(!k?.z_contour_start)return null;
 let words=patches.length*21;
 for(const f of facets)words+=4+3*f.vertices.length;
 if(!words||words>0x1fffffff)return null;
 const input=k.z_contour_start(words,patches.length,radius,offset);
 if(!input)return null;
 const buffer=new Float64Array(k.memory.buffer,input,words);
 let pos=0;
 for(const patch of patches)for(const v of patch.vertices){
  buffer.set(v.center,pos);buffer.set(v.contact,pos+3);buffer[pos+6]=v.normal[2];pos+=7;
 }
 for(const {normal,vertices} of facets){
  buffer[pos++]=vertices.length;buffer.set(normal,pos);pos+=3;
  for(const vertex of vertices){buffer.set(vertex,pos);pos+=3;}
 }
 if(!k.z_contour_append(patches.length+facets.length))return null;
 // A new plane may grow Wasm memory. Do not retain a view across calls.
 return function* sections(z){
  const ptr=k.z_contour_plane(z),raw=new Float64Array(k.memory.buffer,ptr,k.z_contour_count()*14);
  const point=i=>[raw[i],raw[i+1],raw[i+2]];
  for(let i=0;i<raw.length;i+=14){
   const id=raw[i],cad=id<patches.length,source=cad?patches[id]:facets[id-patches.length];
   yield {facet:cad?source.facet:source.index,vertices:cad?source.seam:source.vertices,side:raw[i+1],
    centers:[point(i+2),point(i+5)],contacts:[point(i+8),point(i+11)]};
  }
 };
}
