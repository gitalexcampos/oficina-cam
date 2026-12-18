import {assemblyText} from './assembly-i18n.js';
import {cutterProfile} from '../tools/cutter.js';

// A region is a window onto the stock, never an operation filter. A cut from
// another part, a facing pass or the flank of a large tool may enter it too.
export function assemblySimulationRegion(model,result,id){
 if(!id)return null;
 const part=model?.assemblyParts?.find(item=>item.id===id);
 if(!part||model.size.some((v,i)=>v!==result.modelSize[i]))throw Error(assemblyText('assembly.invalidLayout'));
 const entries=result.operations??[{result}];
 const padding=entries.reduce((r,item)=>Math.max(r,cutterProfile(item.result.p).radius),.5);
 const min=part.min.slice(0,2).map(v=>Math.max(0,v-padding));
 const max=part.max.slice(0,2).map((v,i)=>Math.min(model.size[i],v+padding));
 return {id,x0:min[0],x1:max[0],y0:min[1],y1:max[1]};
}

export function syncAssemblySimulation(doc,model,sim){
 const field=doc.getElementById('sim-region-field');
 if(!field)return;
 const region=sim?.stock?.region,parts=model?.assemblyParts;
 doc.getElementById('sim-quality-field').hidden=!!region;
 field.hidden=!sim||!parts?.length;
 if(field.hidden)return;
 const select=doc.getElementById('sim-region'),hint=doc.getElementById('sim-region-hint');
 doc.getElementById('sim-region-title').textContent=assemblyText('simRegion');
 hint.hidden=!region;
 hint.textContent=assemblyText('simRegionHint');
 const option=(id,name)=>{
  const row=doc.createElement('option');
  row.value=id;row.textContent=name;
  return row;
 };
 select.replaceChildren(option('',assemblyText('simEntire')),...parts.map((part,i)=>option(part.id,(i+1)+' · '+part.name)));
 select.value=region?.id??'';
}
