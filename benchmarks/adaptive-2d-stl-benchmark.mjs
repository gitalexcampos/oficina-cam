import fs from 'node:fs';
import { parseSTL,generate } from '../src/cam/engine.js';
import { detectCavity } from '../src/cam/3d/cavity.js';
import { defaultMachineProfile } from '../src/machines/machine-profile.js';
import { motionPlan } from '../src/simulation/simulation.js';
import { fixture } from '../tests/helpers/adaptive-2d-benchmark-fixtures.mjs';

const [file,...requested]=process.argv.slice(2);
if(!file)throw Error('Usage: node benchmarks/adaptive-2d-stl-benchmark.mjs <STL path> [--comparison-layer|--fusion-load] [--full-depth] [ordinary|ordinary-exact|shortened|transfers|circular|fronts|flow ...]');
const fusionLoad=requested.includes('--fusion-load');
const comparisonLayer=!requested.includes('--full-depth')&&(fusionLoad||requested.includes('--comparison-layer'));
const strategies=requested.filter(argument=>!argument.startsWith('--'));

const bytes=fs.readFileSync(file);
const model=parseSTL(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
// The lower-right entry of the left pocket in the reference top-view screenshot.
const cavity=detectCavity(model,{x:162,y:98});
const p={
 ...fixture(false).p,
 diameter:8,step:2,meshTolerance:.55,resolution:1.2,
 depth:10,flute:42,reach:50,
 limitTopRef:'model-top',limitTopOffset:-20,
 limitBottomRef:'model-top',limitBottomOffset:-40,
 areaCavities:[cavity],contourMultiLayer:true,
 ...(fusionLoad||comparisonLayer?{diameter:4,step:1,meshTolerance:.24,resolution:.15}:{}),
 ...(comparisonLayer?{depth:1,limitBottomOffset:-21}:{}),
 ...(fusionLoad?{step:1.6,feed:1000,plunge:333,rpm:13000}:{})
};
const machine=defaultMachineProfile();
console.log(JSON.stringify({
 modelSizeMm:model.size,triangles:model.triangles.length,
 cavityBoundsMm:cavity.bounds,entrancePointMm:cavity.seed,openingZMm:cavity.planeZ,islands:cavity.loops.length-1,
 depthMm:p.depth,allowanceMm:p.allowance,toolMm:p.diameter,stepMm:p.step,toleranceMm:p.meshTolerance,
 feedMmMin:p.feed,entryFeedMmMin:p.plunge,engagementTargetDegrees:Math.acos(1-2*p.step/p.diameter)*180/Math.PI,machine
}));
for(const strategy of strategies.length?strategies:['ordinary','ordinary-exact','shortened','transfers']){
 const ordinary=strategy.startsWith('ordinary'),started=performance.now();
 const phases=[];
 const progress=({message,current,total})=>{
  if(phases.at(-1)?.message===message&&current===undefined)return;
  phases.push({message,current,total,seconds:(performance.now()-started)/1000});
 };
 try{
  const result=generate(model,{...p,operation:ordinary?'contours2d':'adaptive2d',pathControl:strategy==='ordinary-exact'?'exact':'continuous'},progress,{adaptive2dStrategy:strategy});
  const calculationSeconds=(performance.now()-started)/1000;
  const motion=motionPlan(result,machine);
  const totals={cuttingSeconds:0,rapidSeconds:0,dwellSeconds:0,cuttingMm:0,rapidMm:0};
  for(const move of motion.segments){
   const seconds=move.end-move.start,length=move.motion.length;
   if(move.kind==='dwell')totals.dwellSeconds+=seconds;
   else if(move.kind==='rapid'){totals.rapidSeconds+=seconds;totals.rapidMm+=length;}
   else{totals.cuttingSeconds+=seconds;totals.cuttingMm+=length;}
  }
  console.log(JSON.stringify({
   strategy,calculationSeconds,estimatedSeconds:motion.duration,
   simulatedMoves:motion.segments.length,pathControl:result.p.pathControl??'continuous',
   zLayers:result.adaptive2d?.layers??result.contours.layers.map(layer=>layer.z),
   clearedLinks:result.adaptive2d?.clearedLinks.length,cuttingTransfers:result.adaptive2d?.cuttingTransfers,
   circularCuts:result.adaptive2d?.circularCuts,circularLength:result.adaptive2d?.circularLength,
   frontCuts:result.adaptive2d?.frontCuts,frontLength:result.adaptive2d?.frontLength,
   flowCuts:result.adaptive2d?.flowCuts,flowLength:result.adaptive2d?.flowLength,phases,...totals
  }));
 }catch(error){
  console.log(JSON.stringify({strategy,calculationSeconds:(performance.now()-started)/1000,blocked:error.message,phases}));
  process.exitCode=1;
 }
}
