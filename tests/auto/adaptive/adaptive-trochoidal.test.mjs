import assert from 'node:assert/strict';
import {trochoidalPasses} from '../../../src/cam/adaptive/adaptive-trochoidal.js';
import {generate,validatedHybridStops} from '../../../src/cam/engine.js';
import {certifyTransferEngagement,sweptStock,sweepAlreadyClear} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear} from '../../../src/cam/adaptive/adaptive-2d-links.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
const params={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',
 diameter:4,flute:18,step:1,meshMode:'adaptive',meshTolerance:.2,resolution:.3,
 feed:800,plunge:120,rpm:12000,safe:8,depth:2,allowance:.2,marginX:0,marginY:0,
 top:0,direction:'x',areaMode:'faces',adaptiveLoad:1.8,adaptiveFineStep:0,
 adaptiveHelixDiameter:3,adaptiveRampAngle:5};

// The bottom faces are selected. The walls and a raised cylindrical boss
// below the first cutting plane are protected by the projected model.
function channel(w,h,depth,boss=false){
 const bottom=[[0,0,-depth],[w,0,-depth],[w,h,-depth],[0,h,-depth]];
 const [a,b,c,d]=bottom,triangles=[[...a,...b,...c],[...a,...c,...d]];
 const wall=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 for(let i=0;i<4;i++){
  const a=bottom[i],b=bottom[(i+1)%4];
  wall(a,b,[b[0],b[1],0],[a[0],a[1],0]);
 }
 if(boss){
  const center=[13,4.5,-2.5],radius=1.15;
  const point=i=>[center[0]+radius*Math.cos(i*Math.PI/12),center[1]+radius*Math.sin(i*Math.PI/12),center[2]];
  for(let i=0;i<24;i++){
   const a=point(i),b=point(i+1);
   triangles.push([...center,...a,...b]);
   wall(a,[a[0],a[1],-depth],[b[0],b[1],-depth],b);
  }
 }
 return {size:[w,h,depth],triangles};
}
function calc(model,adaptiveStrategy,adaptiveMotion){
 const parameters={...params,areaFaces:[0,1],adaptiveStrategy,adaptiveMotion};
 const entry={parameters,toolNumber:1},state={originalModel:model,tools:[],draft:{...entry,pending:true},operations:[{...entry,id:1,name:'Channel'}]};
 const raw=serializeProject(state),loaded=parseProject(raw);
 assert.equal(JSON.parse(raw).version,19);
 assert.equal(loaded.operations[0].parameters.adaptiveStrategy,adaptiveStrategy);
 assert.equal(loaded.operations[0].parameters.adaptiveMotion,adaptiveMotion);
 return generate(loaded.originalModel,loaded.operations[0].parameters);
}

const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function gapToBoss(a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
 const t=q?Math.max(0,Math.min(1,((13-a[0])*dx+(4.5-a[1])*dy)/q)):0;
 return Math.hypot(a[0]+t*dx-13,a[1]+t*dy-4.5);
}

// A link can have a disk inside the union of earlier sweeps even when no
// individual tool axis passes through it. Check both disks and the strip.
function clear(stock,a,b,r){
 const witness={...stock,coversAxis:(x,y)=>stock.coversAxis(x,y)||x===y&&sweepAlreadyClear(stock,x,x,r)};
 return adaptiveLinkSweepIsClear(witness,a,b,r);
}

// Decode complete translating orbits from the actual rounded path, ignoring
// any approach link in the same row. The test's helix has 24 chords per turn.
function orbitAdvance(row,j,orbit){
 const n=24,a=row[j],b=row[j+n];
 if(!b||b[0]<=a[0]||Math.abs(b[1]-a[1])>.001)return 0;
 for(let k=1;k<n;k++){
  const t=k/n,theta=t*2*Math.PI;
  const expected=[a[0]+t*(b[0]-a[0])+orbit*(Math.cos(theta)-1),a[1]-orbit*Math.sin(theta)];
  if(length(expected,row[j+k])>.0015)return 0;
 }
 return b[0]-a[0];
}

function replay(result,boss=false){
 const {paths,p,modelSize:[w,h],adaptive3d:{levels,trochoidal:stats}}=result;
 const r=p.diameter/2,ae=p.adaptiveLoad,limit=Math.acos(1-ae/r)*180/Math.PI;
 const bounds={min:[0,0],max:[w,h]},links=new Set(result.hybridLinks?.map(x=>x.join(',')));
 const clearance=r+p.allowance+.004;
 const counts=[];
 let stock,cycles=0,advance=0,checkedLinks=0;
 for(const {pathStart,pathEnd,z} of levels){
  const upper=stock,before=cycles;
  stock=sweptStock(r,{stockBounds:bounds},bounds);
  for(let i=pathStart;i<pathEnd;i++){
   const row=paths[i],ramp=result.pathRampEnds[i]>0;
   if(!ramp)for(let j=0;j+24<row.length;j++){
    const step=orbitAdvance(row,j,p.adaptiveHelixDiameter/2);
    if(!step)continue;
    assert.ok(step<=ae);
    advance+=step;cycles++;j+=23;
   }
   for(let j=1;j<row.length;j++){
    const a=row[j-1].slice(0,2),b=row[j].slice(0,2);
    for(const [x,y] of [a,b])assert.ok(Math.min(x,y,w-x,h-y)>=clearance-1e-8);
    if(boss&&z<-2.5)assert.ok(gapToBoss(a,b)>=clearance+1.15*Math.cos(Math.PI/24)-1e-8);
    // Retracing an already verified move at this Z also proves clearance
    // above it. Otherwise the whole swept cylinder needs the upper plane.
    if(upper)assert.ok(clear(upper,a,b,r)||clear(stock,a,b,r),'uncleared upper layer');
    if(row[j-1][2]!==z||row[j][2]!==z){
     assert.ok(ramp);
     continue;
    }
    if(links.has(i+','+j)){
     assert.ok(clear(stock,a,b,r),'replacement transfer crosses material');
     checkedLinks++;
     continue;
    }
    if(!ramp)assert.ok(certifyTransferEngagement(stock,a,b,r,limit,ae)||clear(stock,a,b,r),'overloaded stroke');
    // Only completed horizontal strokes, including the final level helix
    // orbit, become evidence for the next motion.
    stock.accept(a,b);
   }
  }
  counts.push(cycles-before);
 }
 assert.equal(checkedLinks,links.size);
 assert.equal(cycles,stats.cycles);
 assert.ok(Math.abs(advance-stats.advance)<.003);
 assert.equal(stats.bounded,false);
 return counts;
}

// A late failure must discard even the already-proved portion of the turn.
{
 let probes=0;
 const noCommit=()=>assert.fail('incomplete cycle reached the live stock');
 const ring=Array.from({length:24},(_,j)=>[Math.cos(j*Math.PI/12),-Math.sin(j*Math.PI/12)]);
 const stats={lanes:0,cycles:0,advance:0,cutLength:0,returnLength:0};
 trochoidalPasses({automatic:false,center:[0,0],ring,stock:{clear:()=>false},radius:2,orbit:1,
  radialEngagement:.8,clearance:2.1,room:(x,y)=>Math.hypot(x,y)<6?8:0,safe:()=>true,
  check:()=>++probes%24!==0,snap:x=>x,certifiedAir:()=>false,accept:noCommit,finish:noCommit,
  complete:()=>false,stats});
 assert.ok(probes>=24);
 assert.equal(stats.cycles,0);
}
// A free stock edge allows a lateral entry. The first tool disk must be
// entirely clear of the stock before the trochoidal lane reaches material.
{
 const part=channel(14,9,2);part.triangles.length=2;
 const result=generate(part,{...params,areaMode:'stock',adaptiveStrategy:'trochoidal',adaptiveMotion:'continuous'});
 assert.ok(result.adaptive3d.trochoidal.cycles>0);
 const [x,y]=result.paths[0][0];
 assert.ok(x<-params.diameter/2||y<-params.diameter/2);
 assert.equal(result.pathRampEnds[0],0);
}
const model=channel(17,9,4,true);
const forced=calc(model,'trochoidal','continuous');
const [upper,lower]=replay(forced,true);
assert.ok(upper>lower&&lower>0,'the lower boss must shorten the lane');
assert.ok(forced.adaptive3d.trochoidal.advance>9);
assert.ok(forced.adaptive3d.trochoidal.returnLength>0);
const automatic=calc(channel(17,9,2),'auto','hybrid');
assert.ok(validatedHybridStops(automatic)&&automatic.hybridLinks.length>0);
assert.ok(replay(automatic)[0]>5);
assert.ok(automatic.adaptive3d.trochoidal.advance>6);
const wide=calc(channel(14,14,2),'auto','continuous');
assert.deepEqual(replay(wide),[0]);
assert.ok(wide.adaptive3d.cuts>0);
for(const invalid of [null,false,'trochoid','AUTO','engagement']){
 assert.throws(()=>generate(model,{...params,areaFaces:[0,1],adaptiveStrategy:invalid}),/Adaptativo 3D/);
}
assert.throws(()=>generate(model,{...params,areaFaces:[0,1],adaptiveEngagement:false,adaptiveStrategy:'auto'}),/Adaptativo 3D/);
console.log('PASS: verified trochoidal advance, auto channel selection, protected boss, stock replay and v19 projects.');
