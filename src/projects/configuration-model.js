// CAM geometry is replaced on import, rotation and editor updates. The large
// coordinate tables can therefore be shared, unlike the model descriptor or
// its placement. Keep them ordinary arrays for workers and structuredClone.
const sharedTables=new WeakSet();

function shareTable(table){
 if(sharedTables.has(table))return table;
 for(const row of table){
  // Mesh rows are flat number arrays. A CAD range or vector path contains
  // scalars, while a DXF line or arc also owns point arrays (a, b and c).
  if(!Array.isArray(row)){
   for(const value of Object.values(row))if(Array.isArray(value))Object.freeze(value);
  }
  Object.freeze(row);
 }
 Object.freeze(table);
 sharedTables.add(table);
 return table;
}

export function shareConfigurationModel(model){
 const {triangles,cadFaceRanges,dxf,...metadata}=model;
 const copy=structuredClone(metadata);
 copy.triangles=shareTable(triangles);
 if(cadFaceRanges)copy.cadFaceRanges=shareTable(cadFaceRanges);
 if(dxf){
  const {segments,vectorPaths,...drawing}=dxf;
  copy.dxf={...structuredClone(drawing),segments:shareTable(segments)};
  if(vectorPaths)copy.dxf.vectorPaths=shareTable(vectorPaths);
 }
 return copy;
}

// Source metadata is plain project data. Keep the immutable STEP and image
// strings by value instead of serializing megabytes through structuredClone.
export function copyConfigurationSource(value){
 if(value===null||typeof value!=='object')return value;
 if(Array.isArray(value))return value.map(copyConfigurationSource);
 return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,copyConfigurationSource(v)]));
}

export function copyConfigurationDocument(state,empty=false){
 const {originalModel,source,assembly,...inputs}=state;
 const copy=structuredClone(empty?{...inputs,drafts:[],operations:[]}:inputs);
 copy.originalModel=shareConfigurationModel(originalModel);
 if(source!==undefined)copy.source=copyConfigurationSource(source);
 if(assembly){
  const {sources,...layout}=assembly;
  copy.assembly=structuredClone(layout);
  // The first source must refer to this configuration's own model and
  // metadata. All placements, including repeated instances, remain local.
  copy.assembly.sources=sources.map(({model,source:link,...part})=>({
   ...structuredClone(part),
   model:model===originalModel?copy.originalModel:shareConfigurationModel(model),
   source:link===source?copy.source:copyConfigurationSource(link)
  }));
 }
 return copy;
}

// Only a unique source can be shared. The first assembly source uses the
// top-level payload on disk. Instance IDs and part positions are never keys.
export function configurationCADSources(state){
 if(!state||state.rotary||state.workbench==='continuous'||state.assembly&&!Array.isArray(state.assembly.sources))return [];
 const root={id:state.assembly?.sources[0]?.id??null,source:state.source,model:state.originalModel??state.model};
 const parts=[root,...(state.assembly?.sources.slice(1)??[])],counts=new Map();
 if(parts.length>256||parts.some(p=>!p))return [];
 for(const {source} of parts)if(source?.key)counts.set(source.key,(counts.get(source.key)??0)+1);
 return parts.filter(({source})=>source?.key&&counts.get(source.key)===1&&
  (source.solidcraft||!source.solidcraftOrigin&&['step','iges'].includes(source.format)));
}
