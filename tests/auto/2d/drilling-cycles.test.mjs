import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generate,demo,gcode,toWork} from '../../../src/cam/engine.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {ncMotionRecords,expandModalNC} from '../../helpers/nc-test-parser.mjs';

const model=demo(),holes=[[10,10],[30,20]].map(xy=>({kind:'manual',xy}));
const base={operation:'drill',drillPeck:4,drillRetract:2,top:0,safe:10,areaMode:'stock',originRef:'stock',
 limitBottomRef:'custom',limitBottomOffset:-10,resolution:.5,step:1,feed:300,rpm:3000,drillHoles:holes};
const cycles={
 simple:{},peck:{},chipBreak:{drillChipLift:.25},dwell:{drillDwell:.125,drillDwellUnit:'milliseconds'},
 center:{limitBottomOffset:-4},
 ream:{pilotDiameter:5.8,drillPilotDepth:12,blankConfirmed:true},
 countersink:{limitBottomOffset:-3,pilotDiameter:5,drillPilotDepth:12,blankConfirmed:true}
};
function params(cycle,overrides={}){
 const kind=({center:'center',ream:'reamer',countersink:'countersink'})[cycle]??'twist';
 return {...base,...defaultToolForOperation([],'drill',kind),drillCycle:cycle,...cycles[cycle],...overrides};
}
const plan=(cycle,overrides)=>generate(model,params(cycle,overrides));
const levels=result=>result.paths.map(row=>row.map(point=>point[2]));
function finish(sim){
 for(let i=0;i<1000;i++)if(sim.advance(sim.plan.duration))return;
 assert.fail('Simulation did not finish');
}

test('simple and full-retract peck retain their legacy paths and NC',()=>{
 for(const cycle of ['simple','peck']){
  const old=plan(cycle),current=plan(cycle,{drillKind:'twist'});
  const perHole=cycle==='peck'?[[2,-4],[2,-8],[2,-10]]:[[2,-10]];
  assert.deepEqual(levels(old),[...perHole,...perHole]);
  assert.deepEqual(old.pathRetractHeights,cycle==='peck'?[10,2,2,10,2,2]:[10,10]);
  for(const {id:postProcessor} of postProcessors)assert.equal(gcode(old,{postProcessor}),gcode(current,{postProcessor}));
 }
});

test('chip breaking feeds both the short lift and the next descent, with no extra lift at the bottom',()=>{
 const r=plan('chipBreak'),row=[2,-4,-3.75,-8,-7.75,-10];
 assert.deepEqual(levels(r),[row,row]);
 assert.deepEqual(r.pathRetractHeights,[10,10]);assert.equal(r.drilling.plunges,6);
 for(const s of motionPlan(r).segments.filter(s=>Math.min(s.a[2],s.b[2])<0&&s.b[2]<=0)){
  assert.equal(s.kind,'cut');assert.equal(s.feed,base.feed);
 }
 assert.deepEqual(levels(plan('chipBreak',{drillPeck:12})),[[2,-10],[2,-10]]);
 const short=plan('chipBreak',{limitBottomOffset:-8.001,drillChipLift:.001});
 assert.deepEqual(levels(short)[0],[2,-4,-3.999,-8,-7.999,-8.001]);
 const sim=new Simulation(r),simple=new Simulation(plan('simple'));
 finish(sim);finish(simple);assert.deepEqual(sim.stock.heights,simple.stock.heights);
});

test('all posts match simulation endpoints, retract between holes and never rapid into stock',()=>{
 for(const cycle of Object.keys(cycles)){
  const result=plan(cycle),motion=motionPlan(result);
  const expected=motion.segments.filter(s=>s.kind!=='dwell').map(s=>[s.kind==='rapid'?'G0':'G1',...toWork(s.b,result.origin),s.feed]);
  for(const {id:postProcessor} of postProcessors){
   const exportCode=()=>gcode(result,{postProcessor});
   if(cycle==='dwell'&&postProcessor==='estlcam'){assert.throws(exportCode,/pós-processador/);continue;}
   const code=exportCode();assert.doesNotMatch(code,/\bG(?:73|8[12359])\b/);
   const {start,moves}=ncMotionRecords(code.split('\n'));
   assert.deepEqual(start,[10,10,10]);
   assert.deepEqual(moves,expected,postProcessor+' / '+cycle);
   let previous=start;
   for(const [mode,x,y,z] of moves){
    if(x!==previous[0]||y!==previous[1])assert.deepEqual([mode,previous[2],z],['G0',10,10]);
    if(mode==='G0'&&z<previous[2])assert.ok(z>0);
    previous=[x,y,z];
   }
   assert.deepEqual(previous,[30,20,10]);
  }
 }
});

test('one bottom dwell per hole at final Z, distinct from spindle startup and synchronization',()=>{
 for(const unit of ['milliseconds','seconds']){
  const result=plan('dwell',{drillDwellUnit:unit});
  const motion=motionPlan(result),pauses=motion.segments.filter(s=>s.kind==='dwell');
  assert.deepEqual(pauses.map(s=>s.a),[[10,10,-10],[30,20,-10]]);
  for(const s of pauses){
   assert.deepEqual(s.b,s.a);assert.equal(s.pauseReason,'drill');assert.equal(s.pauseSeconds,.125);
  }
  assert.ok(Math.abs(motion.duration-motionPlan(plan('simple')).duration-.25)<1e-8);
  for(const {id:postProcessor,ddcs} of postProcessors){
   if(postProcessor==='estlcam')continue;
   const ms=postProcessor==='mach3'&&unit==='milliseconds',expected=ddcs||postProcessor==='masso'?'G04 P125':ms?'G4 P125':'G4 P0.125';
   const lines=[...expandModalNC(gcode(result,{postProcessor}).split('\n'))];
   assert.ok(lines.includes(ddcs||postProcessor==='masso'||ms?'G4 P3000':'G4 P3'));
   const positions=[];
   for(const line of lines){
    if(/^G[01] /.test(line))positions.push(line);
    if(line===expected){
     assert.match(positions.at(-1),/^G1 Z-10\.000\b/);
     positions.push('pause');
    }
   }
   assert.equal(positions.filter(line=>line==='pause').length,2,postProcessor+' / '+unit);
  }
 }
});

test('center drill cuts a pilot and a 60 degree shoulder, or a point alone at zero pilot diameter',()=>{
 const result=plan('center'),sim=new Simulation(result,{quality:'finish'});
 assert.deepEqual(levels(result),[[2,-4],[2,-4]]);
 finish(sim);
 const cone=1/Math.tan(Math.PI/6);
 assert.ok(Math.abs(result.drilling.pointLength-(2.5+2*cone))<1e-8);
 checkProfile(sim.stock,r=>r<=1?-4+r/Math.tan(59*Math.PI/180):Math.min(0,-1.5+(r-1)*cone));
 const spot=plan('center',{drillTipDiameter:0,drillPilotLength:undefined,drillPilotAngle:undefined});
 assert.ok(Math.abs(spot.drilling.pointLength-3*cone)<1e-8);
});

function checkProfile(stock,expected){
 const {nx,ny,x0,y0,dx,dy,heights}=stock;
 let checked=0;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const radius=Math.hypot(x0+(i+.5)*dx-10,y0+(j+.5)*dy-10);
  if(radius>4)continue;
  const target=expected(radius),actual=heights[j*nx+i];
  assert.ok(Math.abs(actual-target)<1e-5,'radius '+radius+' has Z '+actual+', expected '+target);
  checked++;
 }
 assert.ok(checked>500);
}

test('reamer feeds back out to the retract plane, preserving the pilot and the surrounding stock',()=>{
 const result=plan('ream'),sim=new Simulation(result,{quality:'finish'});
 assert.deepEqual(levels(result),[[2,-10,2],[2,-10,2]]);
 checkProfile(sim.stock,r=>r<=2.9?-12:0);
 finish(sim);
 checkProfile(sim.stock,r=>r<=2.9?-12:r<=3?-10+r-2.8:0);
 for(const segment of sim.plan.segments.filter(s=>s.a[2]<0&&s.a[2]<s.b[2])){
  assert.equal(segment.kind,'cut');assert.equal(segment.feed,base.feed);assert.equal(segment.b[2],2);
 }
});

test('countersinking only removes a conical annulus around the confirmed pilot',()=>{
 const result=plan('countersink'),sim=new Simulation(result,{quality:'finish'});
 assert.deepEqual(levels(result),[[2,-3],[2,-3]]);
 checkProfile(sim.stock,r=>r<=2.5?-12:0);
 finish(sim);
 checkProfile(sim.stock,r=>r<=2.5?-12:Math.min(0,-3+r-.5));
});

test('invalid cycles, dimensions, setups, pilot declarations and unsafe entries fail before export',()=>{
 for(const cycle of ['chipBreak','dwell','center','ream','countersink']){
  assert.throws(()=>plan(cycle,{drillKind:cycle==='center'?'twist':'boring'}));
  assert.throws(()=>plan(cycle,{rotaryAngle:45}),/3 eixos/);
  assert.throws(()=>plan(cycle,{safe:1}),/seguro/);
  assert.throws(()=>generate(model,params(cycle),undefined,{fixtures:[{id:'clamp',name:'Clamp',type:'box',x:10,y:10,z:0,width:4,depth:4,height:4}]}),/fixador|colis/i);
 }
 for(const cycle of ['ream','countersink']){
  for(const blankConfirmed of [undefined,false,1])assert.throws(()=>plan(cycle,{blankConfirmed}),/Confirme/);
  for(const pilotDiameter of [0,NaN,params(cycle).diameter,params(cycle).drillTipDiameter])assert.throws(()=>plan(cycle,{pilotDiameter}),/pré-furo/);
  for(const drillPilotDepth of [undefined,0,-params(cycle).limitBottomOffset])assert.throws(()=>plan(cycle,{drillPilotDepth}),/profundo/);
 }
 for(const cycle of ['center','ream','countersink']){
  assert.throws(()=>plan(cycle,{drillHoles:[{kind:'manual',xy:[.5,5]}]}),/borda/);
  assert.throws(()=>plan(cycle,{drillHoles:[holes[0],{kind:'manual',xy:[11,10]}]}),/sobrepõem/);
 }
 assert.throws(()=>plan('center',{limitBottomOffset:-6}),/cone/);
 assert.throws(()=>plan('countersink',{limitBottomOffset:-1.8}),/não toca/);
 assert.throws(()=>plan('countersink',{limitBottomOffset:-5.6}),/cone/);
 assert.throws(()=>plan('ream',{limitBottomOffset:-.1}),/alargador/);
 for(const drillChipLift of [0,-1,4,4.1,.0055,undefined,NaN])assert.throws(()=>plan('chipBreak',{drillChipLift}),/retração curta/);
 for(const drillPeck of [0,.0009,-1,undefined])assert.throws(()=>plan('chipBreak',{drillPeck}),/passo/);
 for(const drillDwell of [0,-1,1.0123,60.001,undefined])assert.throws(()=>plan('dwell',{drillDwell}),/Pausa/);
 const unset=plan('dwell',{drillDwellUnit:undefined});
 assert.throws(()=>gcode(unset,{postProcessor:'mach3'}),/Mach3/);
 assert.match(gcode(unset,{postProcessor:'linuxcnc'}),/G4 P0\.125/);
 assert.throws(()=>plan('dwell',{drillDwellUnit:'other'}),/Mach3/);
 assert.throws(()=>plan('not-a-cycle'),/Ciclo/);
});

test('stale drill plans cannot switch cycles or inject feeds, paths, dwell settings or unsafe links',()=>{
 for(const cycle of ['chipBreak','center','ream','countersink','dwell']){
  for(const change of [
   r=>{r.paths[0][1][2]=-60;},r=>{r.pathRetractHeights[1]=2;},r=>{r.pathEntryHeights[0]=-1;},
   r=>{r.pathFeeds=[9999];},r=>{r.pathContinuations=[false,true];},r=>{r.p.drillHoles[0].xy[0]+=.5;},
   r=>{r.p.drillCycle='simple';delete r.p.drillKind;r.paths[0][1][2]=-60;}
  ]){
   const changed=structuredClone(plan(cycle));
   change(changed);
   assert.throws(()=>gcode(changed),/alterado|Recalcule/,cycle+' / '+String(change));
  }
 }
 for(const fields of [{drillDwell:.5},{drillDwellUnit:'seconds'}]){
  const changed=plan('dwell');Object.assign(changed.p,fields);
  assert.throws(()=>gcode(changed),/alterado|Recalcule/);
 }
});
