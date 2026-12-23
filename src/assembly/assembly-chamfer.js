import {assemblyCAD} from './assembly-cad.js';
import {assemblyChamferJobs} from './assembly-machining.js';
import {chamferSelections} from '../cam/2d/chamfer-geometry.js';
import {modelContourLines,resolveModelContourLine} from '../cam/2d/model-lines.js';

// Keep source IDs local to each instance. No nearest-neighbor matching, even
// for two instances of the same source, or after a change to the layout.
const edgeCache=new WeakMap();
const stale='A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.';
const edgeOptions=({args:[source,original]})=>({source,original,includeArcs:true});

export function assemblyChamferLines(layout,model,ids){
 if(!model?.assemblyParts||model.assemblyLimited||!ids?.length)return [];
 const cad=assemblyCAD(layout,model),key=JSON.stringify(ids);
 const previous=edgeCache.get(cad);
 if(previous?.key===key)return previous.lines;
 const lines=[];
 for(const id of ids){
  const view=cad.partView(id);
  for(const edge of modelContourLines(view.oriented,edgeOptions(view))){
   lines.push(Object.freeze({...edge,id:id+':'+edge.id}));
  }
 }
 edgeCache.set(cad,{key,lines:Object.freeze(lines)});
 return lines;
}

export function assemblyChamferSources(layout,model,ids,selected){
 if(!Array.isArray(selected)||!selected.length||model.assemblyLimited)throw Error(stale);
 const cad=assemblyCAD(layout,model),active=new Set(ids);
 return selected.map(saved=>{
  const at=saved.id.indexOf(':'),id=saved.id.slice(0,at);
  if(at<1||!active.has(id))throw Error(stale);
  const view=cad.partView(id);
  const edge=resolveModelContourLine(view.oriented,{...saved,id:saved.id.slice(at+1)},edgeOptions(view));
  if(!edge||!['a','b'].every(k=>edge[k].every((n,i)=>n===saved[k][i])))throw Error(stale);
  return {...edge,id:saved.id};
 });
}

// Recover originals against the already positioned scene. This is also used
// when an explicit region edit retires one rim without disturbing other parts.
export function assemblyChamferBindings(layout,model,p,limits){
 const job={};
 if(p.profileLines?.length)job.profileLineSources=assemblyChamferSources(layout,model,p.assemblyIds,p.profileLines);
 if(p.areaMode==='cad-profile')assemblyCAD(layout,model).validate(p);
 const ids=new Set();
 for(const child of assemblyChamferJobs(model,p,job)){
  for(const pick of chamferSelections(child.model,child.p,{limits,job:child.job})){
   const id=child.part.id+':'+pick.id;
   if(ids.has(id))throw Error(stale);
   ids.add(id);
  }
 }
 return ids;
}
