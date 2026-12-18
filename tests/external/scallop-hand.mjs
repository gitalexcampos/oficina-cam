import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../src/importers/model-import.js';
import {generate,gcode,fromWork,rotateModel,resolveMachiningLimits} from '../../src/cam/engine.js';
import {cadFaceSelection} from '../../src/geometry/selection-geometry.js';
import {zContourHighlight} from '../../src/cam/3d/z-contour.js';
import {stepParallelJob} from '../../src/importers/step-profiles.js';
import {createStock,removeSweep,simulationMotionSegments,simulationTimingSummary} from '../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../src/postprocessors/program.js';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';
import {scallopResidual} from '../../src/cam/3d/scallop.js';
import {parseProject,serializeProject} from '../../src/projects/project.js';
import {createSurfaceOracle} from '../../src/cam/3d/surface-resolution.js';
import {ncMotionRecords} from '../helpers/nc-test-parser.mjs';

const [file,folder]=process.argv.slice(2);
if(!file||!folder)throw Error('Uso: node tests/external/scallop-hand.mjs <modelo.step> <pasta de saída>');
const input=Uint8Array.from(fs.readFileSync(file)),occt=await initializeOCCT();
const {model:original,translationMM}=convertCADMesh(occt.ReadStepFile(input,{
 linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25
}),{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
const model=rotateModel(original,[-90,0,0]),source={format:'step',name:path.basename(file),key:'scallop-hand',
 size:input.length,lastModified:0,step:encodeSTEPSource(input.buffer,translationMM)};
const sides=[18,19,23,24,25,27,34,35,36,39,43,45].map(i=>model.cadFaceRanges[i].id);
const details=model.cadFaceRanges.slice(9,46).map(face=>face.id),machine=defaultMachineProfile();
const p={tool:'ball',diameter:2,flute:16,reach:40,step:.78,depth:.5,meshTolerance:.15,
 resolution:.25,meshMode:'adaptive',pathControl:'continuous',originRef:'model',originZ:'model-top',feed:1200,plunge:300,rpm:15000,
 safe:5,top:0,marginX:0,marginY:0,direction:'x',allowance:0,areaMode:'faces',
 limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:-14.2};
const zParameters={...p,operation:'zContour',zPrecleared:true,cadFaces:sides};
const steep=zContourHighlight(model,zParameters,resolveMachiningLimits(model.size,zParameters));
const polar=index=>{
 const t=model.triangles[index],u=t.slice(3,6).map((v,i)=>v-t[i]),v=t.slice(6).map((v,i)=>v-t[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 return Math.atan2(Math.hypot(n[0],n[1]),n[2])*180/Math.PI;
};
const detailIndices=cadFaceSelection(model,details).indices;
const areaFaces=detailIndices.filter(i=>!steep.has(i)&&polar(i)<=45);
const gentle={...p,areaFaces},scallopParameters={...gentle,operation:'scallop',zPrecleared:true,scallopHeight:.08,zSlopeMax:45};
const cad=stepParallelJob(source,original,model),measures={};
function run(name,settings,context={}){
 const started=performance.now(),result=generate(model,settings,undefined,{machine,...context});
 const compute=(performance.now()-started)/1000;
 measures[name]={compute,chains:result.paths.length,seconds:simulationTimingSummary(result,machine).duration};
 if(result.scallop){
  const {missed,...surface}=result.scallop;
  console.log(name,measures[name],surface);
 }else console.log(name,measures[name]);
 return result;
}
const zContour=run('Z comum',zParameters);
const trials=[0,30,45,60,90].map(angle=>({angle,result:run('Paralelo '+angle,{...gentle,operation:'parallel',parallelAngle:angle},{parallelCAD:cad})}));
trials.sort((a,b)=>measures['Paralelo '+a.angle].seconds-measures['Paralelo '+b.angle].seconds);
const {angle,result:parallel}=trials[0],baseline=run('Scallop original',scallopParameters,{scallopLocalLinks:false}),
 scallop=run('Scallop',scallopParameters);
assert.deepEqual(scallop.paths,baseline.paths);
assert.deepEqual(scallop.scallop,baseline.scallop);
const timedMoves=result=>[...simulationMotionSegments(result,machine)];
const cutMoves=result=>timedMoves(result).filter(move=>move.kind==='cut').map(({a,b,feed})=>({a,b,feed}));
assert.deepEqual(cutMoves(scallop),cutMoves(baseline));
const program=finish=>createProgram([{id:1,name:'Contorno em Z',toolNumber:2,result:zContour},{id:2,toolNumber:2,result:finish}]);
const audit=new Map();
const fingerPoints=[...steep].map(index=>{
 const t=model.triangles[index];
 return [(t[0]+t[3]+t[6])/3,(t[1]+t[4]+t[7])/3];
});
for(const index of detailIndices){
 const t=model.triangles[index],angle=polar(index);
 if(angle>=90||angle>52&&!steep.has(index))continue;
 const x=(t[0]+t[3]+t[6])/3,y=(t[1]+t[4]+t[7])/3;
 if(x<18.5||x>53.5||y<20||y>47)continue;
 const atFingerJoin=angle>=37&&angle<=52&&fingerPoints.some(([sx,sy])=>(x-sx)**2+(y-sy)**2<1.2**2);
 // Three interior samples per facet, avoiding duplicate vertices on the join.
 const zone=atFingerJoin?'transição':y>=31?'canais':'palma';
 if(!audit.has(zone))audit.set(zone,[]);
 for(const a of [0,1,2]){
  const point=[0,1,2].map(axis=>(t[axis]+t[axis+3]+t[axis+6]+t[axis+3*a])/4);
  audit.get(zone).push([...point,Math.cos(angle*Math.PI/180)]);
 }
}
const benchmark={model,steep:[...steep],areaFaces,angle,measures,paths:{z:zContour.paths,parallel:parallel.paths,scallop:scallop.paths},maps:{}};
const recorded=ncMotionRecords(gcode(scallop,{postProcessor:'mach3'}).split('\n'));
const planned=[...simulationMotionSegments(scallop)];
assert.equal(recorded.moves.length,planned.length);
const oracle=createSurfaceOracle(model,{...p,allowance:0});
// Independently replay the rounded NC, with exact ball sweeps at finer stock
// samples than the whole-cell clearance certificate used by the planner.
const replay=createStock(scallop,{quality:'finish'}),radius=p.diameter/2;
let previous=recorded.start,minGap=Infinity,checks=0,rapidChecks=0,minRapidGap=Infinity;
for(const [i,[mode,x,y,z]] of recorded.moves.entries()){
 const point=[x,y,z],a=fromWork(previous,scallop.origin),b=fromWork(point,scallop.origin);
 assert.ok(b.every((v,j)=>Math.abs(v-planned[i].b[j])<1e-8));
 if(mode==='G1'&&planned[i].kind==='cut'){
  const count=Math.max(1,Math.ceil(Math.hypot(...b.map((v,j)=>v-a[j]))/.06));
  for(let j=0;j<=count;j++){
   const sample=a.map((v,k)=>v+j/count*(b[k]-v));
   minGap=Math.min(minGap,sample[2]-oracle.height(sample[0],sample[1]));checks++;
  }
 }
 if(mode==='G1')removeSweep(replay,a,b,scallop.p);
 if(mode==='G0'&&b[2]<=a[2]&&b[2]<p.safe){
  const {x0,y0,nx,ny,dx,dy,heights}=replay;
  const [left,bottom]=a.slice(0,2).map((v,k)=>Math.min(v,b[k]));
  const [right,top]=a.slice(0,2).map((v,k)=>Math.max(v,b[k]));
  const lower=(edge,origin,step)=>Math.max(0,Math.ceil((edge-radius-origin)/step-.5));
  const upper=(edge,origin,step,n)=>Math.min(n-1,Math.floor((edge+radius-origin)/step-.5));
  for(let j=lower(bottom,y0,dy);j<=upper(top,y0,dy,ny);j++)for(let k=lower(left,x0,dx);k<=upper(right,x0,dx,nx);k++){
   const sx=x0+(k+.5)*dx,sy=y0+(j+.5)*dy,d2=Math.max(left-sx,sx-right,0)**2+Math.max(bottom-sy,sy-top,0)**2;
   if(d2>radius**2)continue;
   minRapidGap=Math.min(minRapidGap,b[2]+radius-Math.sqrt(radius**2-d2)-heights[j*nx+k]);
   rapidChecks++;
  }
 }
 previous=point;
}
assert.ok(checks>0&&minGap>=-1e-7);
assert.ok(rapidChecks>0&&minRapidGap>=.5-1e-7);
benchmark.audit={checks,minGap,rapidChecks,minRapidGap,replaySpacing:replay.effectiveSpacing};
console.log('Mach3 replay',benchmark.audit);
for(const [name,finish] of [['parallel',parallel],['baseline',baseline],['scallop',scallop]]){
 const assembled=program(finish),moves=[...simulationMotionSegments(assembled,machine)];
 const nc=programGcode(assembled,{postProcessor:'mach3'});
 assert.match(nc,/G54 G64/);
 const sampleMoves=moves.filter(move=>move.kind==='cut'||move.kind==='plunge');
 const mm={cut:0,travel:0};
 for(const {a,b,kind} of moves)mm[kind==='cut'?'cut':'travel']+=Math.hypot(...a.map((x,i)=>x-b[i]));
 const secondsByMotion={cut:0,rapidXY:0,rapidZ:0,plunge:0,dwell:0},mmByMotion={...secondsByMotion};
 for(const {a,b,kind,start,end} of timedMoves(finish)){
  const key=kind==='rapid'?(a[0]===b[0]&&a[1]===b[1]?'rapidZ':'rapidXY'):kind;
  secondsByMotion[key]+=end-start;
  mmByMotion[key]+=Math.hypot(...a.map((x,i)=>x-b[i]));
 }
 const summary={seconds:simulationTimingSummary(assembled,machine).duration,mm,secondsByMotion,mmByMotion,
  links:finish.links??null,blocks:nc.split('\n').length,compute:measures[name==='parallel'?'Paralelo '+angle:name==='baseline'?'Scallop original':'Scallop'].compute,zones:{}};
 benchmark.maps[name]=[];
 for(const [zone,samples] of audit){
  const {residuals,...metrics}=scallopResidual(samples,sampleMoves,p.diameter/2,p.allowance,scallopParameters.scallopHeight);
  summary.zones[zone]=metrics;
  samples.forEach(([x,y,z],i)=>benchmark.maps[name].push([x,y,z,residuals[i],zone]));
 }
 benchmark[name]=summary;
 console.log(name,JSON.stringify(summary));
}
assert.deepEqual(benchmark.maps.scallop,benchmark.maps.baseline);
assert.ok(benchmark.scallop.seconds<benchmark.baseline.seconds);
fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(path.join(folder,'maozinha-scallop.json'),JSON.stringify(benchmark));
const comparisonProject=serializeProject({
 name:'Mãozinha — Contorno em Z e Crista Constante',modelName:source.name,originalModel:original,source,rotation:[-90,0,0],setup:{},tools:[],
 draft:{parameters:scallopParameters,toolNumber:2},operations:[{id:1,name:'Contorno em Z',parameters:zParameters,toolNumber:2},
  {id:2,name:'Crista Constante',parameters:scallopParameters,toolNumber:2},
  {id:3,name:'Paralelo 3D',parameters:{...gentle,operation:'parallel',parallelAngle:angle},toolNumber:2,selected:false}]
});
const reopened=parseProject(comparisonProject);
assert.deepEqual(reopened.operations.map(entry=>entry.selected),[true,true,false]);
assert.deepEqual(reopened.operations[1].parameters.areaFaces,reopened.operations[2].parameters.areaFaces);
fs.writeFileSync(path.join(folder,'Maozinha-Scallop.ofcam'),comparisonProject);
