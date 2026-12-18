import assert from 'node:assert/strict';
import {simulationStockClearance as inspect} from '../../../src/safety/simulation-stock-clearance.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';

const base={tool:'flat',diameter:2,flute:4,reach:7,shankDiameter:2,holderDiameter:6,holderLength:8};
const tool=p=>createFixtureCollisionQuery({...base,...p},[]).components;
const parts=tool(),near=(actual,expected,tol=1e-6)=>assert(Math.abs(actual-expected)<=tol,`${actual} != ${expected}`);
const stock=createStock({modelSize:[24,20,15],p:{...base,operation:'face',top:0,resolution:.25}},{quality:'standard'});
const at=(p,opts,cs=parts)=>inspect(stock,cs,p,p,1,opts);
const x=12.125,y=10.125;
assert.equal(at([x,y,-2]),null);
assert.deepEqual(at([x,y,-3.5]),{component:'shank',obstacle:'stock',collision:false,gap:.5,fraction:0});
assert.equal(at([x,y,-4]).collision,false); // touching at full flute depth
assert.equal(at([x,y,-4.1]).collision,true);
assert.equal(at([x,y,-4.1],{},tool({shankDiameter:null})),null);
assert.equal(at([x,y,-7.2],{},tool({reach:null})),null);
// A vertical feed clears its own bore. A larger shank above that bore does not fit.
assert.equal(inspect(stock,parts,[x,y,1],[x,y,-5],0),null);
assert.equal(inspect(stock,tool({shankDiameter:3}),[x,y,1],[x,y,-5],0).component,'shank');
assert.equal(inspect(stock,parts,[x,y,-2],[x,y,3],1,{rapid:true}),null);
assert.equal(inspect(stock,parts,[x,y,3],[x,y,0],1,{rapid:true}),null);
const plunge=inspect(stock,parts,[x,y,1],[x,y,-1],1,{rapid:true});
assert.equal(plunge.component,'cutter');near(plunge.fraction,.5);
assert.equal(inspect(stock,parts,[x,y,1],[x,y,-1],1),null);
removeSweep(stock,[x,y,1],[x,y,-9],{...base,diameter:10,flute:10});
assert.equal(at([x,y,-8]),null); // a real pocket, not a collision with the original top

// A single narrow pillar between two safe endpoints. First swept contact,
// including a signed diagonal and a return move. No material below bottom.
stock.heights.fill(stock.bottom);
const column=40*stock.nx+48;
stock.heights[column]=0;
const l=[x-10,y,-8],r=[x+10,y,-8];
for(const [a,b] of [[l,r],[r,l]]){
 assert.equal(at(a),null);assert.equal(at(b),null);
 const hit=inspect(stock,parts,a,b);
 assert.equal(hit.component,'holder');assert(hit.collision);near(hit.fraction,.35);
}
const diagonal=inspect(stock,parts,[x-10,y-10,-8],[x+10,y+10,-8]);
near(diagonal.fraction,(10-3/Math.SQRT2)/20);
assert.equal(inspect(stock,parts,[x-5,y,-8],[x,y+5,-8],0),null);
const nearCorner=at([x+3.3,y,-6.6]);
assert(!nearCorner.collision);near(nearCorner.gap,.5);
assert.equal(at([x+2,y,-32]),null); // material above the holder's upper face
assert.equal(at([x+2,y,-33]),null);
stock.heights[column]=stock.bottom;
assert.equal(inspect(stock,parts,l,r),null);
stock.heights[column]=0;

// The cylindrical outer bound of a ball / drill / V-bit at its pointed
// end would produce false rapid collisions. Check the true profile.
for(const [cs,depth] of [[tool({tool:'ball'}),.4],[tool({tool:'vbit',tipDiameter:0,vAngle:90}),.8],
 [tool({tool:'drill',drillAngle:90}),.8],[tool({tool:'tapered-ball',taperAngle:4}),.4]]){
 const start=[x+.8,y,.2],safe=[x+.8,y,-depth+.01],end=[x+.8,y,-depth-.01];
 assert.equal(inspect(stock,cs,start,safe,1,{rapid:true}),null);
 const hit=inspect(stock,cs,start,end,1,{rapid:true});
 assert(hit.collision);near(hit.fraction,(depth+.2)/(depth+.21),1e-5);
}

// Body-fixed voxels. The same material can reach the holder at A90,
// but not at A0 or A-90. Use a non-zero G54 displacement.
const config={shape:'box',length:24,width:20,height:20};
const volume=createRotaryVolume(config,'detail');
const origin=[12,10,-10],index={config,origin,rotation:Math.PI/2};
const cell=(x,y,z)=>Math.floor((x-volume.x0)/volume.dx)+volume.nx*(Math.floor((y-volume.y0)/volume.dy)+volume.ny*Math.floor((z-volume.z0)/volume.dz));
volume.cells.fill(0);
const id=cell(.125,5.125,3.125);
volume.cells[id]=1;
const tip=[14.125,6.875,-12.125];
const indexed=opts=>inspect(volume,parts,tip,tip,1,{...index,...opts});
assert.equal(indexed({rotation:0}),null);
assert.equal(indexed({rotation:-Math.PI/2}),null);
assert.equal(indexed().component,'holder');
const field=createStock({modelSize:[24,20,20],p:{...base,top:0,resolution:.25}},{quality:'standard'});
volume.begin(90,origin,field);
removeSweep(field,[12.125,6.875,2],[12.125,6.875,-6],base);
assert.equal(indexed({field}),null); // pending XY removals are visible now
assert.equal(volume.cells[id],1);
volume.apply(field);
assert.equal(indexed(),null);
assert.equal(volume.cells[id],0);

// A surviving point crosses the holder between frames while A indexes.
// Reversing the direction reaches the same point on a different turn.
const cylinder={...config,shape:'cylinder'};
const rot=createRotaryVolume(cylinder,'detail');
rot.cells.fill(0);rot.cells[cell(.125,9.875,.125)]=1;
const rt=[.125,0,2.5];
const spin=(rotation,endRotation,tip=rt,rapid=false,cs=parts)=>inspect(rot,cs,tip,tip,0,{rotation,endRotation,config:cylinder,rapid});
assert.equal(spin(0,0),null);assert.equal(spin(Math.PI,Math.PI),null);
const turning=spin(0,Math.PI),theta=Math.asin(9.5/Math.hypot(9.875,.125))-Math.atan2(.125,9.875);
assert.equal(turning.component,'holder');near(turning.fraction,theta/Math.PI,2e-5);
near(spin(0,2*Math.PI).fraction,theta/(2*Math.PI),2e-5);
assert.equal(spin(0,-Math.PI),null);
assert.equal(spin(0,Math.PI,[.125,0,9],false),null);
assert.equal(spin(0,Math.PI,[.125,0,9],true).component,'cutter');
const sync=inspect(rot,parts,[-6,0,2.5],[6,0,2.5],1,{rotation:0,endRotation:Math.PI,config:cylinder});
assert(sync.collision);assert(sync.fraction>0&&sync.fraction<1);
rot.cells.fill(0);
assert.equal(spin(0,Math.PI),null);
// Small deterministic differential test. A dense reference can miss a
// fleeting contact, so only use it as an upper bound on first penetration.
// Independently check the exact separation at every reported contact.
let seed=43;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
rot.cells[cell(.125,5.125,.125)]=1;
const holder=parts.slice(2);
let verified=0;
for(let n=0;n<100;n++){
 const angle=2*Math.PI*random(),turn=(random()-.5)*4*Math.PI;
 const point=()=>[10*random()-5,10*random()-5,-16*random()];
 const a=point(),b=point();
 const gap=f=>{
  const theta=angle+f*turn,c=Math.cos(theta),s=Math.sin(theta);
  const x=a[0]+(b[0]-a[0])*f-.125;
  const y=a[1]+(b[1]-a[1])*f-(5.125*c-.125*s);
  const z=a[2]+(b[2]-a[2])*f-(5.125*s+.125*c);
  return Math.max(Math.hypot(x,y)-3,z+7,-z-15);
 };
 const hit=inspect(rot,holder,a,b,0,{rotation:angle,endRotation:angle+turn,config:cylinder});
 if(hit){assert(gap(hit.fraction)<=1e-5);verified++;}
 for(let i=0;i<=256;i++)if(gap(i/256)<-1e-4){
  assert(hit?.collision&&hit.fraction<=i/256+1e-6);break;
 }
}
assert(verified>20);
console.log('Simulation stock clearance: XYZ, indexed, rotating, G0 profiles, swept contacts and live material OK');
