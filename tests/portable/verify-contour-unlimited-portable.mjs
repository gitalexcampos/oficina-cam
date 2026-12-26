import fs from 'node:fs';
import vm from 'node:vm';
import {readPortableWorkers} from '../helpers/portable-workers.mjs';
import {createHash} from 'node:crypto';
import {generate,validate} from '../../src/cam/engine.js';
import {plungeReview} from '../../src/application/plunge-review.js';
import {manualFacing} from '../helpers/cam-reference.mjs';
import assert from 'node:assert/strict';

const {script,calculationSource:worker}=await readPortableWorkers(process.argv[2]);
const source=fs.readFileSync(new URL('../auto/2d/contour-unlimited.test.mjs',import.meta.url),'utf8');
const fixture=source.slice(source.indexOf('function pocket('),source.indexOf('const countPoints='));
const {pocket,parameters}=new Function(fixture+'return {pocket,parameters};')();
// Compare every coordinate before releasing each large trajectory. Keep only
// row boundaries, the digest of raw XYZ doubles and machining metadata.
function geometry(result){
 const hash=createHash('sha256'),buffer=new Float64Array(3*4096);
 let used=0;
 for(const row of result.paths)for(const point of row){
  assert.equal(point.length,3);
  for(const value of point){
   assert.ok(Number.isFinite(value));
   buffer[used++]=value;
   if(used===buffer.length){hash.update(buffer);used=0;}
  }
 }
 hash.update(buffer.subarray(0,used));
 const {pathFeeds,pathRampEnds,pathEntryHeights,pathContinuations,adaptive3d:{levels}}=result;
 return {rows:result.paths.map(row=>row.length),xyz:hash.digest('hex'),pathFeeds,pathRampEnds,pathEntryHeights,pathContinuations,levels};
}
let result,progress=[];
const self={postMessage(data){if(data.error)throw Error(data.error);if(data.result)result=data.result;if(data.progress)progress.push(data.progress);}};
new Function('self',worker)(self);
const begun=performance.now();
const layered={...parameters,depth:.1},stress={...parameters,depth:.2,adaptiveRampAngle:.00007};
const expectedLayers=geometry(generate(pocket(),layered));
self.onmessage({data:{model:pocket(),p:layered}});
assert.ok(result);assert.equal(result.adaptive3d.levels.length,160);assert.equal(result.adaptive3d.mainLayers,160);
assert.equal(result.adaptive3d.levels.at(-1).z,-15.998);
assert.deepEqual(geometry(result),expectedLayers,'embedded worker retains every source point, feed and layer beyond 150 heights');
assert.ok(progress.some(event=>event.message.includes('160/160')));
result=null;progress=[];
const expectedStress=geometry(generate(pocket(.2),stress));
self.onmessage({data:{model:pocket(.2),p:stress}});
const points=result.paths.reduce((n,row)=>n+row.length,0);
assert.ok(points>1500000,'embedded worker generates the complete real >1.5m-point stress fixture');
assert.deepEqual(geometry(result),expectedStress,'the stress trajectory must match the modular engine point for point');
assert.equal(result.adaptive3d.levels[0].z,-.198);assert.ok(result.pathRampEnds[0]>1500000);

// Run the exact packaged calculate/cancel/invalidate handlers with a worker
// stub. The test controls timers rather than waiting two minutes in real time.
function handler(from,to){
 const start=script.indexOf('\n'+from),end=script.indexOf('\n'+to,start+1);
 assert.ok(start>=0&&end>start,'packaged handler boundaries: '+from);
 return script.slice(start,end);
}
const invalidate=handler('function invalidate(','function setModel(');
const cancel=handler("$('cancel-calc').onclick=",'function rotationInputs(');
const calculateStart=script.indexOf("$('generate').onclick=()=>{"),calculateEnd=script.indexOf('function exportTarget()',calculateStart);
assert.ok(invalidate&&cancel&&calculateStart>=0&&calculateEnd>calculateStart);
const calculate=script.slice(calculateStart,calculateEnd);
// Use the packaged operation resolver, calculation jobs and their real axial
// checks. Vertical profile validation is bundled at script scope.
const profileChecks=handler('function isVerticalProfile(','function verticalProfileStamp(');
const modules=script.match(/^const \{[^}\n]*\b(?:createCalculationJobs|nativeOperationDescriptor|resolveNativeOperation|PlungeChoices|validateFlatDrillIntent)\b[^}\n]*\}=\(\(\)=>\{[\s\S]*?^\}\)\(\);/gm);
assert.equal(modules?.length,5);
const face=manualFacing();
const axial={
 drill:{...face.p,operation:'drill',feed:face.p.plunge,drillCycle:'simple',drillAngle:180,drillRetract:2,
  limitBottomRef:'custom',limitBottomOffset:-3,drillHoles:[{kind:'manual',xy:[5,6]}]},
 profile2d:{...face.p,operation:'profile2d',areaMode:'silhouette',profilePassMode:'vertical',profileWidth:0,
  limitBottomRef:'custom',limitBottomOffset:-3}
};
for(const operation of ['adaptive3d','parallel','rough','face','contours2d',...Object.keys(axial)]){
 const nodes=new Map(),timers=[],workers=[],messages=[];
 const context={operation,operationNames:{[operation]:operation},projectIOBusy:false,draftNeedsAreaReview:false,projectRestoring:false,
  projectDefaultParameters:null,fixtureManager:null,entries:[],selectedMachine:null,withPreviousPlanarHeight:p=>p,prepareMachiningContext:()=>({}),
  status:(message,kind)=>messages.push({message,kind}),version:0,worker:null,cavityWorker:null,result:null,calculationTimer:0,editingId:null,editingDirty:false,pickingZero:false,rotationPending:false,workerURL:'test-worker',model:{},
  $(id){if(!nodes.has(id))nodes.set(id,{hidden:true,disabled:false,textContent:'',scrollIntoView(){}});return nodes.get(id);},
  readParameters:()=>operation==='face'?{...face.p,allowance:1}:axial[operation]??{operation,areaMode:'stock'},
  setTimeout(callback,delay){timers.push({callback,delay,active:true});return timers.length;},
  clearTimeout(id){if(timers[id-1])timers[id-1].active=false;},
  Worker:class{constructor(){this.messages=[];this.terminated=false;workers.push(this);}postMessage(data){this.messages.push(data);}terminate(){this.terminated=true;}}
 };
 for(const name of ['cancelProgramRecalculation','markProjectChanged','cancelCavityDetection','updateMeshUI','updateToolUI','clearSimulation','updateOriginPreview','updateLimitsPreview','updateFacePreview','updateAreaUI','renderProgram','draw','validate','setAreaPicking','prepareSimulation'])context[name]=()=>{};
 if(operation==='face')Object.assign(context,{model:face.model,structuredClone,validate});
 vm.runInNewContext([profileChecks,...modules,'const calculationJobs=createCalculationJobs(),plungeChoices=new PlungeChoices();',invalidate,cancel,calculate].join('\n'),context);
 context.$('generate').onclick();
 if(axial[operation]){
  assert.equal(workers.length,0,'an unreviewed axial operation cannot reach the packaged worker');
  assert.equal(messages.at(-1).kind,'error');
  assert.ok(messages.at(-1).message.endsWith(plungeReview(axial[operation]).error),messages.at(-1).message);
  continue;
 }
 assert.equal(workers.length,1);assert.equal(workers[0].messages[0].p.operation,operation);
 if(operation==='face'){
  const {p}=workers[0].messages[0];
  assert.equal(p.allowance,0);assert.equal(p.faceZRef,'stock-top');assert.equal(p.faceExtraPasses,3);
 }
 assert.equal(context.$('cancel-calc').hidden,false);
 assert.equal(timers.length,1);assert.equal(timers[0].delay,120000);assert.ok(timers[0].active);
 timers[0].callback();
 assert.equal(messages.at(-1).kind,'busy');assert.match(messages.at(-1).message,/continua em andamento/);
 assert.equal(context.worker,workers[0]);assert.equal(workers[0].terminated,false,'two minutes must only trigger a reminder');
 assert.equal(context.$('generate').disabled,true);assert.equal(context.$('cancel-calc').hidden,false);
 context.$('cancel-calc').onclick();
 assert.ok(workers[0].terminated,'the packaged Cancel button terminates the active worker');assert.equal(context.worker,null);
 assert.equal(context.$('cancel-calc').hidden,true);assert.equal(context.$('generate').disabled,false);
 assert.ok(timers.every(timer=>!timer.active));
 const afterCancel=messages.length;
 timers[0].callback();workers[0].onmessage({data:{progress:{message:'stale'}}});
 assert.equal(messages.length,afterCancel,'a late timer or stale progress cannot supersede cancellation');
}
console.log('PASS: portable worker generates 160 heights and '+points+' points; packaged handlers allow continued calculation at 120 s and explicit cancellation for all five operations. '+JSON.stringify({elapsedMs:performance.now()-begun}));
