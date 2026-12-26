import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {runtimeSource} from '../../../scripts/build/sources.mjs';
import {defaultProjectMachine} from '../../../src/machines/machine-profile.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {plateChecks} from '../../../src/simulation/plate-checks.js';
import {createPlateStock,measurePlateStock} from '../../../src/simulation/plate-stock.js';
import {simulatePlate} from '../../../src/simulation/plate-report.js';
import {publishEvidence} from '../../../src/application/plate-evidence.js';
import {calculateReference,plateProject} from '../../helpers/cam-reference.mjs';
import profile from '../../fixtures/p01-resources.json' with {type:'json'};

const {originalModel:model,operations}=await plateProject();
const program=calculateReference({model,operations});
const machine=defaultProjectMachine(),support={...profile.support,confirmed:true};
const input={entries:program.operations,machine,support,fixtures:[]};
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,[a,b].join(' vs '));

test('Desktop input worker resolves the flattened simulation graph before inspecting a rejected stream',async()=>{
 // Exercise the same bytes used by desktop:prepare, without rebuilding or
 // writing to the shared archive. A lazy ../simulation/ import cannot resolve.
 const root='oficina-test:///runtime/',prior=globalThis.self;
 const hooks=registerHooks({
  resolve(specifier,context,next){
   if(!specifier.startsWith(root)&&!context.parentURL?.startsWith(root))return next(specifier,context);
   const url=new URL(specifier,context.parentURL).href;
   assert.ok(url.startsWith(root),url);
   return {url,shortCircuit:true};
  },
  load(url,context,next){
   if(!url.startsWith(root))return next(url,context);
   return {format:'module',source:runtimeSource(url.slice(root.length)),shortCircuit:true};
  }
 });
 try{
  let response;
  globalThis.self={postMessage:value=>{response=value;}};
  await import(root+'input-worker.js');
  await self.onmessage({data:{task:'simulate',input:{entries:[]}}});
  assert.equal(response.code,'SIMULATION_FAILED');
 }finally{
  hooks.deregister();
  if(prior===undefined)delete globalThis.self;else globalThis.self=prior;
 }
});

test('P01 independent pocket and hole volumes, deficient stock, overcut and protected stock',()=>{
 const grid=createPlateStock(),measure=()=>measurePlateStock(grid,[false,false]);
 const pocket=4*(44*24-36*(4-Math.PI)),hole=10*Math.PI*2.5**2;
 const blank=measure();
 near(blank.regions[0].remainingMm3,pocket,.5);
 for(const r of blank.regions.slice(1))near(r.remainingMm3,hole,.3);
 near(blank.total.remainingMm3,pocket+4*hole,1);
 assert.equal(blank.total.coveragePct,0);
 grid.stock.heights.set(grid.target.heights);
 const ideal=measure();
 assert.equal(ideal.total.remainingMm3,0);
 assert.equal(ideal.total.gougeMm3,0);
 assert.equal(ideal.total.coveragePct,100);
 // Equally sized patches above and below the floor never cancel. A third
 // patch lies entirely outside the five regions and must also be charged.
 const {nx}=grid.stock;
 for(let y=0;y<20;y++)for(let x=0;x<20;x++){
  grid.stock.heights[nx*(500+y)+700+x]=-3;
  grid.stock.heights[nx*(500+y)+800+x]=-5;
  grid.stock.heights[nx*y+x]=-2;
 }
 const {total,regions}=measure();
 near(total.remainingMm3,1);near(total.gougeMm3,3);near(total.outsideGougeMm3,2);
 near(regions[0].remainingMm3,1);near(regions[0].gougeMm3,1);
 assert.deepEqual(total.maxGougeAt,[.025,.025,-2]);
 assert.equal(total.maxRemainingMm,1);
 assert.ok(total.unknownAreaMm2>0&&total.coveragePct<100&&total.boundaryUncertaintyMm3>0);
 grid.stock.heights[0]=NaN;
 assert.throws(measure);
});

test('Native sequence, lookahead, tool exchange, measured bounds and forced JS give equivalent evidence',()=>{
 const before=process.env.OFICINA_CAM_CORE_JS;
 const data={...input,machine:{...machine,toolChangeSeconds:12}};
 const report=simulatePlate(data),[s]=report.summary;
 assert.equal(s.segments,689);
 near(s.rapidMm,299.023680);near(s.timeSeconds,100.920154);
 assert.equal(s.toolChangeSeconds,12);near(s.waitSeconds,6);
 assert.equal(s.grid.sweepBackend,'js');
 assert.ok(s.retractMm>0&&s.transferMm>0&&s.linkMm>s.transferMm&&s.airCutMm>0&&s.removingMm>0);
 near(s.removingMm+s.airCutMm+s.breakthroughFeedMm,s.feedMm);
 near(s.airCutMm,s.airApproachMm+s.airLinkMm+s.otherAirFeedMm);
 assert.ok(s.airApproachMm>0&&s.otherAirFeedMm>0);
 near(s.remainingMm3,23.345);near(s.gougeMm3,0);near(s.coveragePct,99.4708755);
 assert.ok(s.coverageUncertaintyPct>0&&s.maxRemainingMm===4);
 assert.equal(report.complete,false);
 assert.equal(report.contacts.length,0);
 assert.ok(['MACHINE_ZERO','MACHINE_TRAVEL','HOLDER_UNVERIFIED','MISSING_SHANK','GRID_UNCERTAINTY'].every(code=>report.pending.includes(code)));
 const [pocket,drill]=report.checks;
 near(pocket.clearanceMm,26);near(drill.clearanceMm,18.3);near(drill.supportMarginMm,.3);
 assert.equal(drill.clearanceWitness.component,'holder');
 assert.ok(drill.clearanceWitness.segmentIndex>pocket.segments);
 assert.equal(drill.clearanceWitness.basis,'top-plane-lower-bound');
 const features=report.regions.map((_,i)=>({featureId:i,kind:i?'through-hole':'pocket'}));
 assert.doesNotThrow(()=>publishEvidence(report,features,{}));
 for(const mutate of [
  r=>r.summary[0].grid.nx++,r=>r.operations[0].timeSeconds=-1,r=>r.regions[1].gougeMm3=-1,
  r=>r.summary[0].coveragePct=101,r=>r.summary[0].contactCount++,r=>r.summary[0].unexaminedSegments++,
  r=>r.summary[0].paths=[],r=>r.complete=true,r=>r.pending.push('local-file'),r=>r.contacts.push({name:'private'})
 ]){
  const bad=structuredClone(report);mutate(bad);
  assert.throws(()=>publishEvidence(bad,features,{}),{code:'SIMULATION_FAILED'});
 }
 try{
  process.env.OFICINA_CAM_CORE_JS='1';
  const js=simulatePlate(data),[other]=js.summary;
  for(const key of ['remainingMm3','gougeMm3','timeSeconds','coveragePct','airCutMm','removedMm3'])near(other[key],s[key]);
  for(const key of ['checks','contacts','regions','pending'])assert.deepEqual(js[key],report[key]);
 }finally{
  if(before===undefined)delete process.env.OFICINA_CAM_CORE_JS;else process.env.OFICINA_CAM_CORE_JS=before;
 }
});

test('Corrupt connector, short assembly, support, missing dimensions and axis spans identify bodies and segments',()=>{
 const grid=createPlateStock(),moves=[...simulationMotionSegments(program,machine)];
 const index=moves.findIndex(s=>s.motionGeometry?.commandId==='connector');
 const connector=moves[index];
 assert.ok(index>0);
 const mounted=structuredClone(program);
 Object.assign(mounted.operations[1].result.p,{flute:2,reach:3,shankDiameter:8});
 const limits={minZ:-6,maxZ:5,parkZ:4,parkXY:{minX:0,maxX:5,minY:0,maxY:5,x:0,y:0}};
 const clamp={id:'one',name:'private',type:'box',x:20,y:10,z:1,width:.1,depth:1,height:9,clearance:.5};
 const audit=plateChecks(mounted,{...input,support:{...support,maxPenetration:1},
  machine:{...machine,retractReference:limits},fixtures:[clamp]},grid);
 audit.inspect({...connector,a:[2,10,-4],b:[38,10,-4]},index);
 audit.inspect({...connector,kind:'cut',a:[10,10,2],b:[10,10,-11.7]},index+1);
 assert.ok(audit.pending.has('CUTTING_LENGTH'));
 const transfer=audit.contacts.filter(c=>c.segmentIndex===index);
 for(const [type,component] of [['rapid-stock','cutter'],['stock','shank'],['stock','holder'],['part','cutter'],
  ['fixture','holder'],['travel','cutter']]){
  const c=transfer.find(c=>c.type===type&&c.component===component);
  assert.ok(c&&c.transfer&&c.operationId===2&&c.position.every(Number.isFinite),type+' '+component);
 }
 assert.ok(audit.contacts.some(c=>c.segmentIndex===index+1&&c.type==='support'&&c.clearanceMm<0));
 assert.equal(audit.contacts.filter(c=>c.obstacle==='machine-X').length,1);
 assert.doesNotMatch(JSON.stringify(audit.contacts),/private/);
 const missing=plateChecks(program,{machine:{},fixtures:[]},grid);
 assert.ok(missing.pending.has('SUPPORT_REQUIRED')&&missing.pending.has('MISSING_HOLDER')&&missing.pending.has('MISSING_SHANK'));
 for(let i=0;i<300;i++)audit.inspect({...connector,a:[2,10,-4],b:[38,10,-4]},index);
 assert.equal(audit.contacts.length,256);
 assert.ok(audit.count()>256&&audit.pending.has('CONTACTS_TRUNCATED'));
});

test('A malformed, shifted, oversized or non-pilot stream cannot yield a report',()=>{
 for(const mutate of [
  r=>r.paths[0][0][0]=NaN,r=>r.p.tool='ball',r=>r.p.allowance=1,r=>r.modelSize[0]=79,
  r=>r.paths[0]=new Array(50001),r=>r.origin.position[0]=5
 ]){
  const bad=structuredClone(input);
  assert.throws(()=>{mutate(bad.entries[0].result);simulatePlate(bad);});
 }
});
