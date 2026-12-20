import {resolveOrigin,rotateModel,workAxes} from '../cam/engine.js';
import {createRestStock} from '../cam/3d/rest-stock.js';
import {stockMargins} from '../geometry/stock.js';
import {machineHolderKey} from '../machines/machine-profile.js';
import {machineHolderResultMatches} from '../machines/machine-tool.js';
import {fixtureResultMatches} from '../safety/fixture-manager.js';
import {isLateralForm,isSpecialMill,isUndercutTool} from '../tools/cutter.js';

function stockError(code,setup,operation){
 return Object.assign(new Error(code),{code,setupName:setup?.name??'',operationName:operation?.name??''});
}

function sameNumbers(a,b){
 return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&v===b[i]);
}

function sameOrigin(a,b){
 return a&&b&&sameNumbers(a.position,b.position)&&workAxes(a).length===3&&workAxes(a).every((axis,i)=>sameNumbers(axis,workAxes(b)[i]));
}

function sameBlock(a,b){
 return a&&b&&sameNumbers([...stockMargins(a),a.top,a.bottomMargin??0],[...stockMargins(b),b.top,b.bottomMargin??0]);
}

// Geometry is shared in live duplicates, but independently decoded after a
// reopen. Equal bounding boxes are not proof of the same part or placement.
function sameModel(a,b){
 if(!a||!b||!sameNumbers(a.size,b.size))return false;
 if(a.dxf||b.dxf)return !!a.dxf&&!!b.dxf&&(a.dxf.segments===b.dxf.segments||JSON.stringify(a.dxf.segments)===JSON.stringify(b.dxf.segments));
 const x=a.triangles,y=b.triangles;
 return !!x?.length&&x.length===y?.length&&(x===y||x.every((row,i)=>sameNumbers(row,y[i])));
}

function samePlacement(a,b){
 if(!a.assembly&&!b.assembly)return sameNumbers(a.rotation,b.rotation)&&sameModel(a.originalModel,b.originalModel);
 const x=a.assembly,y=b.assembly;
 if(!x||!y||!sameNumbers(x.size,y.size)||!x.instances.length||x.instances.length!==y.instances.length)return false;
 const matched=new Map();
 return x.instances.every((part,i)=>{
  const other=y.instances[i];
  if(!sameNumbers(part.position,other.position)||!sameNumbers(part.rotation,other.rotation))return false;
  if(matched.has(part.sourceId))return matched.get(part.sourceId)===other.sourceId;
  matched.set(part.sourceId,other.sourceId);
  return sameModel(x.sources.find(s=>s.id===part.sourceId)?.model,y.sources.find(s=>s.id===other.sourceId)?.model);
 });
}

function checkSetup(setup){
 const doc=setup?.document;
 if(!setup?.id||!doc?.originalModel||!doc.setup||doc.draft?.rotationPending)throw stockError('stockIncompatible',setup);
 if(doc.rotary||doc.rotaryStock||doc.workbench==='continuous')throw stockError('stockUnsupported',setup);
 return doc;
}

// XYZ paths are stored in model coordinates. Align only the metadata used by
// the target planner. Keep the source WCS for replay of the actual rounded
// machine coordinates, including arc centres and the approach/retract moves.
// There is no inference of flips, stock relocation or indexed machining.
export function previousSetupOperations(sources,target){
 if(!sources?.length)return [];
 const doc=checkSetup(target),used=new Set([target.id]),previous=[];
 const model=doc.assembly??(doc.rotation?.some(v=>v!==0)?rotateModel(doc.originalModel,doc.rotation):doc.originalModel);
 const orientation=doc.assembly?[0,0,0]:model.orientation??[0,0,0];
 const origin=resolveOrigin(model.size,doc.setup);
 for(const source of sources){
  const other=checkSetup(source);
  if(used.has(source.id)||!sameBlock(other.setup,doc.setup)||!samePlacement(other,doc)||
     JSON.stringify(other.fixtures??[])!==JSON.stringify(doc.fixtures??[])||
     machineHolderKey(other.machine)!==machineHolderKey(doc.machine))throw stockError('stockIncompatible',source);
  used.add(source.id);
  const sourceOrigin=resolveOrigin(model.size,other.setup);
  const entries=source.entries,expected=other.operations,ids=new Set();
  if(!entries?.length||expected&&expected.length!==entries.length)throw stockError('stockRecalculate',source);
  for(const [index,entry] of entries.entries()){
   const result=entry.result,p=result?.p,saved=expected?.[index];
   if(entry.id==null||ids.has(String(entry.id))||saved&&(saved.id!==entry.id||saved.needsAreaReview)||
      entry.needsAreaReview||!p||!result.paths?.some(row=>row.length>1))throw stockError('stockRecalculate',source,entry);
   ids.add(String(entry.id));
   if(result.operations||result.formProgram||result.sourceSetupOrigin||p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace||
      isUndercutTool(p)||isLateralForm(p)||!isSpecialMill(p)&&!['flat','ball','tapered-ball','drill','vbit'].includes(p.tool))throw stockError('stockUnsupported',source,entry);
   if(!sameNumbers(result.modelSize,model.size)||!sameNumbers(result.orientation??[0,0,0],orientation)||
      !sameBlock(p,other.setup)||!sameOrigin(result.origin,sourceOrigin)||!sameOrigin(resolveOrigin(model.size,p),sourceOrigin)||
      !fixtureResultMatches(result,other.fixtures??[])||!machineHolderResultMatches(result,other.machine)||
      ![p.diameter,p.flute].every(v=>Number.isFinite(v)&&v>0))throw stockError('stockRecalculate',source,entry);
   const replay={...result,origin,sourceSetupOrigin:result.origin};
   // Do not copy earlier height maps into every subsequent worker message.
   delete replay.restStock;
   delete replay.stockEnvelope;
   previous.push({id:'setup/'+source.id+'/'+entry.id,name:source.name+' · '+entry.name,result:replay});
  }
 }
 return previous;
}

// This bounded grid is only a conservative simulation seed. The planner
// rebuilds stock at its own machining resolution from the same operations.
export function setupStockSeed(targetResult,previousOperations){
 if(!previousOperations?.length)return null;
 const first=targetResult.operations?.[0]?.result??targetResult;
 const {p,modelSize:size,orientation}=first,[mx,my]=stockMargins(p);
 if(!sameOrigin(first.origin,resolveOrigin(size,p)))throw stockError('stockRecalculate');
 const width=size[0]+2*mx,depth=size[1]+2*my;
 const diameter=previousOperations.reduce((d,entry)=>Math.min(d,entry.result.p.diameter),Infinity);
 const h=Math.max(.025,Math.min(.2,diameter/12),Math.sqrt(width*depth/1000000));
 const nx=Math.ceil(width/h),ny=Math.ceil(depth/h);
 if(!Number.isSafeInteger(nx*ny)||nx<1||ny<1||nx*ny>1200000||h*Math.SQRT2+.008>=diameter)throw stockError('stockResolution');
 return createRestStock({size,orientation},p,previousOperations,{x0:-mx,y0:-my,h,nx,ny});
}
