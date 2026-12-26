import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {demo,generate,gcode} from '../../src/cam/engine.js';
import {demoContours2D} from '../../src/cam/2d/contours-2d.js';
import {drillHoleFromProfile} from '../../src/cam/2d/drilling.js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../src/importers/model-import.js';
import {stepHolesForModel,stepPocketFloorAt,stepPocketFloorsForModel} from '../../src/importers/step-profiles.js';
import {createProgram,programGcode} from '../../src/postprocessors/program.js';
import {simulationMotionSegments} from '../../src/simulation/simulation.js';

export const referenceIds=['face','p01','2d','3d','heavy'];
const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+'};

// Deliberately independent of the operation editor, library and MCP defaults.
export function manualFacing(){
 return {model:demo(),p:{...setup,marginX:1,marginY:2,top:1.5,operation:'face',areaMode:'stock',
  libraryToolId:'default-flat-4-15',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,
  step:2,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:10,depth:.5,allowance:0,
  direction:'x',faceExtension:2,facePattern:'zigzag',faceMarginX:0,faceMarginY:0,faceMultiPass:true,faceExtraPasses:3,
  meshMode:'adaptive',meshTolerance:.1,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0},context:{}};
}

export async function plateProject(){
 const {default:initializeOCCT}=await import('occt-import-js');
 const occt=await initializeOCCT();
 const step=readFileSync(new URL('../fixtures/p01.step',import.meta.url),'utf8').replaceAll('\r\n','\n');
 const bytes=new TextEncoder().encode(step);
 const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={key:'P01',name:'p01.step',format:'step',size:bytes.length,lastModified:0,step:encodeSTEPSource(bytes.buffer,translationMM)};
 const floors=stepPocketFloorsForModel(source,model,model),holes=stepHolesForModel(source,model,model);
 const cadPocket=stepPocketFloorAt(floors,model,[40,25]);
 const common={...setup,safe:8,flutes:2,flute:20,reach:30,resolution:.2,allowance:0,meshMode:'adaptive',meshTolerance:.05,pathControl:'continuous',
  limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
 const operations=[
  {id:1,name:'Pocket',toolNumber:1,parameters:{...common,operation:'contours2d',areaMode:'cad-pocket',cadPocket,
   tool:'flat',diameter:6,feed:1100,plunge:250,rpm:15000,direction:'x',step:1.5,depth:2,contourMultiLayer:true,contourOrder:'cavity'}},
  {id:2,name:'Through holes',toolNumber:2,parameters:{...common,operation:'drill',areaMode:'stock',drillCycle:'simple',
   tool:'drill',diameter:5,drillAngle:118,drillRetract:2,step:1,feed:300,rpm:3000,limitBottomRef:'custom',limitBottomOffset:-11.7,
   drillHoles:holes.map(h=>drillHoleFromProfile('step',h))}}
 ];
 return {name:'P01',modelName:source.name,source,originalModel:model,rotation:[0,0,0],setup:{...setup},tools:[],draft:operations[0],operations};
}

// Preserve the measured PoC's key order as well as the values for its input digest.
export async function referenceCase(id){
 if(id==='face')return manualFacing();
 if(id==='p01'){
  const {originalModel:model,operations}=await plateProject();
  return {model,operations};
 }
 if(id==='2d')return {model:demoContours2D(),p:{operation:'contours2d',tool:'flat',diameter:4,flute:20,reach:40,step:.14,resolution:.2,
  feed:1800,plunge:300,rpm:15000,safe:10,depth:1.5,allowance:0,marginX:8,marginY:8,top:1,direction:'x',
  areaMode:'silhouette',meshMode:'fixed',meshTolerance:.03,originRef:'custom',originX:.1234,originY:-.2345,
  originZ:'custom',originZValue:.4567,originAxis:'x-',contourHeight:'surface'},context:{}};
 if(id!=='3d'&&id!=='heavy')throw Error('Unknown reference case: '+id);
 return {model:demo(),p:{operation:'parallel',tool:'ball',diameter:id==='heavy'?2.6:5,flute:20,reach:30,taperAngle:4.18,
  step:id==='heavy' ? .2 : .7,resolution:.18,feed:1000,plunge:200,rpm:12000,safe:8,depth:2,allowance:.05,
  marginX:.5,marginY:.5,top:1,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.09,
  originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'model-top',limitTopOffset:0,
  limitBottomRef:'model-bottom',limitBottomOffset:0,parallelAngle:37},context:{}};
}

export function calculateReference({model,p,context,operations}){
 if(!operations)return generate(model,p,()=>{},context);
 return createProgram(operations.map(entry=>({...entry,result:generate(model,entry.parameters)})));
}

export function postReference(result){
 return (result.operations?programGcode:gcode)(result,{postProcessor:'mach3'});
}

const sha256=value=>createHash('sha256').update(value).digest('hex');
const hash=value=>sha256(JSON.stringify(value));
export {hash as referenceHash};
const links=r=>[r.pathArcs,r.pathDirectLinks,r.pathEntryHeights,r.pathRetractHeights,r.links];

export function fingerprint(input,result,nc,display){
 // Include every simulated move, even those omitted by the display budget.
 const motion=createHash('sha256');
 for(const {a,b,kind,feed,operationIndex} of simulationMotionSegments(result)){
  motion.update(JSON.stringify([a,b,kind,feed,operationIndex])+'\n');
 }
 return {
  paths:result.paths.length,points:result.paths.reduce((n,row)=>n+row.length,0),ncBytes:Buffer.byteLength(nc),
  segments:display.segments.length,segmentTotal:display.count,
  sha256:{input:hash(input),paths:hash(result.paths),links:hash(result.operations?.map(e=>links(e.result))??links(result)),
   motion:motion.digest('hex'),mach3:sha256(nc),display:hash(display.segments)}
 };
}
