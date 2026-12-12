/* The generated OCCT JavaScript and WebAssembly are served locally. */
importScripts('occt-import-js.js');

self.onmessage=async ({data:{buffer,format,tolerance}})=>{
 try{
  const occt=await occtimportjs();
  const options={linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:tolerance,angularDeflection:0.25};
  const reader=format==='step'?occt.ReadStepFile:occt.ReadIgesFile;
  const result=reader(new Uint8Array(buffer),options);
  const count=result.meshes?.reduce((total,mesh)=>total+mesh.index.array.length/3,0)??0;
  if(count>250000){postMessage({error:'Limite: 250 mil triângulos.'});return;}
  // Keep only geometry and the assembly hierarchy across the worker boundary.
  const meshes=result.meshes?.map(mesh=>({attributes:{position:mesh.attributes.position},index:mesh.index}));
  postMessage({mesh:{success:result.success,root:result.root,meshes}});
 }catch{
  postMessage({error:'Arquivo CAD inválido ou leitor local indisponível.'});
 }
};
