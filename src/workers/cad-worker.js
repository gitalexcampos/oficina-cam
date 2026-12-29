/* The generated OCCT JavaScript and WebAssembly are served locally. */
importScripts('occt-import-js.js');

self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data:{buffer,format,tolerance}}=event;
 try{
  const occt=await occtimportjs();
  const options={linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:tolerance,angularDeflection:0.25};
  const reader=format==='step'?occt.ReadStepFile:occt.ReadIgesFile;
  const result=reader(new Uint8Array(buffer),options);
  const count=result.meshes?.reduce((total,mesh)=>total+mesh.index.array.length/3,0)??0;
  if(count>250000){postMessage({error:'Limite: 250 mil triângulos.'});return;}
  // Retain STEP face membership, alongside geometry and the hierarchy.
  const stepMetadata=format==='step'?{cadTessellationToleranceMM:tolerance}:{};
  const meshes=result.meshes?.map(mesh=>({attributes:{position:mesh.attributes.position},index:mesh.index,
   ...(format==='step'&&mesh.brep_faces?{brep_faces:mesh.brep_faces.map(({first,last})=>({first,last}))}:{})}));
  postMessage({mesh:{success:result.success,root:result.root,meshes,...stepMetadata}});
 }catch{
  postMessage({error:'Arquivo CAD inválido ou leitor local indisponível.'});
 }
};
