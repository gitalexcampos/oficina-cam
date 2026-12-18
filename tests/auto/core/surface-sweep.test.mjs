import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {cutterProfile} from '../../../src/tools/cutter.js';

// Exercise the actual internal continuous-edge certificate. The independent
// oracle below samples the two motion parameters directly and computes the
// cutter's radial surface, without using surfaceSweep/contact from the engine.
const source=fs.readFileSync('src/cam/3d/surface-resolution.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const context={cutterProfile,Math,Number,Infinity};vm.createContext(context);vm.runInContext(source,context);
const edge=(a,b,c,d,p)=>context.surfaceEdgeViolation(a,b,c,d,p,cutterProfile(p));
const tools=['flat','ball','tapered-ball'].map(tool=>({tool,diameter:1,flute:20,taperAngle:4.18}));
function independentProfile(p){
 const r=p.diameter/2,angle=p.taperAngle*Math.PI/180,joinRadius=r*Math.cos(angle),joinZ=r*(1-Math.sin(angle));
 const radius=p.tool==='tapered-ball'?joinRadius+(p.flute-joinZ)*Math.tan(angle):r;
 return {radius,joinRadius,joinZ,height(distance){
  if(distance>radius)return Infinity;
  if(p.tool==='flat')return 0;
  if(p.tool==='ball'||distance<=joinRadius)return r-Math.sqrt(Math.max(0,r*r-distance*distance));
  return joinZ+(distance-joinRadius)/Math.tan(angle);
 }};
}
function sampledLowerBound(a,b,c,d,p,steps=36){
 const profile=independentProfile(p);let best=-Infinity;
 for(let i=0;i<=steps;i++){
  const u=i/steps,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,z=a[2]+(b[2]-a[2])*u;
  for(let j=0;j<=steps;j++){
   const t=j/steps,dx=x-c[0]-(d[0]-c[0])*t,dy=y-c[1]-(d[1]-c[1])*t;
   best=Math.max(best,z-c[2]-(d[2]-c[2])*t-profile.height(Math.hypot(dx,dy)));
  }
 }
 return best;
}

// Exact interior maxima of an affine height plane over the cutter footprint.
// Place the known support point at u=t=1/2 of two perpendicular XY edges.
// This detects omission of interior contacts, including the cone rim where
// no unconstrained differentiable stationary point exists.
for(const p of tools){
 const profile=independentProfile(p),r=p.diameter/2,k=1/Math.tan(p.taperAngle*Math.PI/180);
 for(const magnitude of [.5,k*.99,k,k*1.01,k*2]){
  const gx=magnitude*.6,gy=magnitude*.8;
  let supportRadius=p.tool==='flat'?profile.radius:r*magnitude/Math.sqrt(1+magnitude*magnitude);
  if(p.tool==='tapered-ball'&&magnitude>k)supportRadius=profile.radius;
  const sx=supportRadius*.6,sy=supportRadius*.8,L=20;
  const a=[0,0,-3],b=[L,0,-3+gx*L],c=[L/2-sx,-L/2-sy,2],d=[L/2-sx,L/2-sy,2+gy*L];
  const expected=-5+(gx-gy)*L/2-profile.height(supportRadius),actual=edge(a,b,c,d,p);
  assert.ok(actual>=expected-2e-7&&actual<=expected+2e-6,p.tool+' exact interior support '+magnitude+': '+actual+' vs '+expected);
  assert.ok(Math.abs(actual-edge(b,a,c,d,p))<2e-6,'source winding does not change contact');
  assert.ok(Math.abs(actual-edge(a,b,d,c,p))<2e-6,'path direction does not change swept geometry');
 }
}

for(const p of tools){
 const vertical=edge([0,0,-4],[0,0,2],[-1,0,0],[1,0,0],p);
 assert.ok(vertical>=2&&vertical<2.000001,p.tool+' projected-degenerate vertical wall');
 assert.equal(edge([0,0,0],[1,0,0],[50,50,-5],[51,50,-5],p),-Infinity,'nonoverlapping footprints have no contact');
 const lower=sampledLowerBound([0,0,-2],[2,0,1],[1,0,-3],[1,0,-3],p,100);
 assert.ok(edge([0,0,-2],[2,0,1],[1,0,-3],[1,0,-3],p)>=lower-2e-7,'stationary tool path still covers the complete source edge');
}
assert.ok(Math.abs(edge([0,0,0],[1e-10,0,1],[0,0,-2],[0,1e-10,-1],tools[0])-3)<2e-6,'short flat-cutter edges preserve the endpoint maximum');

// Deterministic adversarial geometry: random slopes, reversed directions,
// almost parallel lines, short edges, and large translated coordinates.
let seed=3761251,checks=0,finiteSamples=0;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(const p of tools)for(let i=0;i<240;i++){
 const translation=i%4===0?10000:1800,ox=translation*random(),oy=translation*random();
 const length=i%9===0?.001+.01*random():.01+40*random(),angle=random()*2*Math.PI;
 const delta=[1e-12,1e-9,1.01e-8,.03,1,-1][i%6],profile=independentProfile(p);
 const a=[ox,oy,-20*random()],b=[ox+length*Math.cos(angle),oy+length*Math.sin(angle),-20*random()];
 const c=[ox+profile.radius*(random()-.5),oy+profile.radius*(random()-.5),-20*random()];
 const d=[c[0]+length*Math.cos(angle+delta),c[1]+length*Math.sin(angle+delta),-20*random()];
 const actual=edge(a,b,c,d,p),lower=sampledLowerBound(a,b,c,d,p);
 assert.ok(!Number.isNaN(actual),'certificate cannot return NaN');
 if(Number.isFinite(lower)){finiteSamples++;assert.ok(actual>=lower-2e-7,p.tool+' independent swept point is protected in case '+i+': '+actual+' < '+lower);}
 checks++;
}
assert.ok(finiteSamples>600,'adversarial set contains substantial actual contact');
console.log('PASS: analytic continuous edge support, sphere/cone join and rim, degenerate walls, short edges, direction invariance, and independent sampled safety. '+JSON.stringify({checks,finiteSamples}));
