export const STL_EXPORT_MAX_TRIANGLES=250000;

// The caller supplies the project's embedded originalModel. Coordinates are
// already normalized by the importer; this writer neither rotates them nor
// applies stock margins, the work origin, toolpaths or simulation geometry.
export function exportBinarySTL(model){
 const triangles=model?.triangles;
 if(!Array.isArray(triangles)||!triangles.length)throw Error('Não há malha STL para exportar.');
 if(triangles.length>STL_EXPORT_MAX_TRIANGLES)throw Error('STL excede o limite de 250 mil triângulos do aplicativo.');
 for(let index=0;index<triangles.length;index++){
  const triangle=triangles[index];
  if((!Array.isArray(triangle)&&!ArrayBuffer.isView(triangle))||triangle?.length!==9)throw Error('Triângulo '+(index+1)+' inválido: são necessárias nove coordenadas.');
  for(let axis=0;axis<9;axis++)if(!Number.isFinite(triangle[axis])||!Number.isFinite(Math.fround(triangle[axis])))throw Error('Coordenada inválida no triângulo '+(index+1)+': o STL exige números finitos em precisão de 32 bits.');
 }
 const buffer=new ArrayBuffer(84+triangles.length*50),view=new DataView(buffer),header='Oficina CAM | Binary STL | mm | Embedded model before CAM orientation';
 for(let i=0;i<header.length;i++)view.setUint8(i,header.charCodeAt(i));view.setUint32(80,triangles.length,true);
 const vertex=new Float32Array(9);
 for(let index=0;index<triangles.length;index++){
  vertex.set(triangles[index]);const offset=84+index*50;
  // Compute the normal from the Float32 vertices actually written, keeping
  // winding and avoiding a fictitious normal for a rounded/degenerate face.
  const ux=vertex[3]-vertex[0],uy=vertex[4]-vertex[1],uz=vertex[5]-vertex[2],vx=vertex[6]-vertex[0],vy=vertex[7]-vertex[1],vz=vertex[8]-vertex[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,length=Math.hypot(nx,ny,nz);
  view.setFloat32(offset,length?nx/length:0,true);view.setFloat32(offset+4,length?ny/length:0,true);view.setFloat32(offset+8,length?nz/length:0,true);
  for(let coordinate=0;coordinate<9;coordinate++)view.setFloat32(offset+12+coordinate*4,vertex[coordinate],true);
  view.setUint16(offset+48,0,true);
 }
 return buffer;
}

export function stlExportFilename(modelName){
 let stem=(typeof modelName==='string'?modelName:'modelo').split(/[\\/]/).pop().replace(/[.\s]+$/g,'').replace(/(?:\.stl)+$/i,'').replace(/[<>:"|?*\u0000-\u001f\u007f]+/g,'-').replace(/[\u202a-\u202e\u2066-\u2069]/g,'').replace(/^[.\s]+|[.\s]+$/g,'');
 if(!stem)stem='modelo';if(/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(stem))stem='modelo-'+stem;
 stem=stem.slice(0,180).replace(/[\uD800-\uDBFF]$/,'').replace(/[.\s]+$/g,'');return stem+'.stl';
}
