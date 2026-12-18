import assert from 'node:assert/strict';
import {expandModalNC,ncDuration} from '../helpers/nc-test-parser.mjs';
import fs from 'node:fs';
import {parseSTL,generate,gcodeLines,toWork,fromWork} from '../../src/cam/engine.js';
import {Simulation,sweptHeight,simulationMotionSegments} from '../../src/simulation/simulation.js';
import {createProgram,programGcodeLines} from '../../src/postprocessors/program.js';

// The user's STL is intentionally not bundled with the source archive.
// Run: node tests/external/coletor-adaptive.test.mjs "path/to/Suporte Coletor 60mm.stl"
// Optional second argument: a JSON file overriding the machining parameters.
const file=process.argv[2];
if(!file)throw Error('Informe o caminho do STL Suporte Coletor 60mm para executar esta regressão.');
const bytes=fs.readFileSync(file),model=parseSTL(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
assert.equal(model.triangles.length,8700,'this regression targets the supplied collector mesh');
assert.ok(Math.abs(model.size[0]-145.487499237)<1e-5&&Math.abs(model.size[1]-79.990135193)<1e-5);
assert.equal(model.size[2],45);
const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:10,allowance:.2,marginX:3,marginY:3,top:1,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,...(process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):{})};
const before=structuredClone(p),started=performance.now();
let lastProgress='';
const result=generate(model,p,progress=>{lastProgress=progress.message;if(lastProgress.includes('camada principal'))console.log(lastProgress);});
const generationMs=performance.now()-started;
assert.deepEqual(p,before,'the planner must not alter cutting settings to avoid its work limit');
assert.deepEqual(result.p,before);
const points=result.paths.reduce((sum,row)=>sum+row.length,0);
assert.ok(points>0&&points<=1500000,'complete operation must fit its documented point budget');
assert.equal(result.pathFeeds.length,result.paths.length);
assert.ok(result.adaptive3d.entries>0,'the closed cavities require helical entries');
assert.equal(result.adaptive3d.strategy,'contour','the operation now uses layered offset contours, without an engagement-control claim');

// Independently reconstruct the requested schedule; empty fine levels may be
// valid, but every main depth must actually contain material-removing passes.
const roundUp=z=>Math.ceil(z*1000-1e-8)/1000,target=roundUp(-model.size[2]+p.allowance+.002),expected=[];
let upper=p.top;
while(upper>target+1e-8){
 const z=roundUp(Math.max(target,upper-p.depth));expected.push({z,kind:'main'});
 if(p.adaptiveFineStep>0)for(let n=1;z+n*p.adaptiveFineStep<upper-.001;n++)expected.push({z:roundUp(z+n*p.adaptiveFineStep),kind:'fine'});
 upper=z;
}
assert.equal(result.adaptive3d.levels.length,expected.length,'no requested height can disappear to avoid a resource limit');
let pathEnd=0;
for(const [index,level] of result.adaptive3d.levels.entries()){
 assert.ok(Math.abs(level.z-expected[index].z)<1e-8);assert.equal(level.kind,expected[index].kind);
 assert.equal(level.pathStart,pathEnd);assert.ok(level.pathEnd>=level.pathStart);pathEnd=level.pathEnd;
 if(level.kind==='main')assert.ok(level.pathCount>0&&level.removedVolume>0,'every primary height must remove material');
}
assert.equal(pathEnd,result.paths.length);

// Independent vertical triangle intersection: identifies two through holes and
// protected islands, without reusing the planner's height-grid approximation.
function meshHeight(x,y){
 let height=-model.size[2];
 for(const triangle of model.triangles){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=triangle,det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(det)<1e-10)continue;
  const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,c=1-a-b;
  if(a>=-1e-10&&b>=-1e-10&&c>=-1e-10)height=Math.max(height,a*az+b*bz+c*cz);
 }
 return height;
}
const witnesses=[
 {name:'large through cavity',x:45,y:40,through:true},
 {name:'small through cavity',x:115,y:40,through:true},
 {name:'separator',x:85,y:40},
 {name:'small cavity wall',x:95,y:40},
 {name:'right outer rim',x:135,y:40},
];
for(const witness of witnesses){witness.surface=meshHeight(witness.x,witness.y);witness.cut=Infinity;if(witness.through)assert.equal(witness.surface,-45);}
const rounded=point=>fromWork(toWork(point,result.origin).map(n=>+n.toFixed(3)),result.origin),radius=p.diameter/2;
let minZ=Infinity,helices=0;
for(const [pathIndex,row] of result.paths.entries()){
 assert.ok(row.length>1);let previous=rounded(row[0]),descending=false,xyMovement=false;
 for(const point of row){assert.equal(point.length,3);assert.ok(point.every(Number.isFinite));minZ=Math.min(minZ,point[2]);assert.ok(point[2]>=target-1e-8&&point[2]<=p.top+1e-8);}
 for(let i=1;i<row.length;i++){
  const next=rounded(row[i]);if(next[2]<previous[2]-.0001)descending=true;if(Math.hypot(next[0]-previous[0],next[1]-previous[1])>1e-5)xyMovement=true;
  for(const witness of witnesses)witness.cut=Math.min(witness.cut,sweptHeight(witness.x,witness.y,previous,next,radius,false));
  previous=next;
 }
 if(result.pathFeeds[pathIndex]===p.plunge&&descending&&xyMovement)helices++;
}
assert.ok(helices>=2,'both disconnected through cavities need descending XY entries');
assert.ok(Math.abs(minZ-target)<1e-8);
for(const witness of witnesses){
 if(witness.through)assert.ok(witness.cut<=target+.003,`${witness.name} must be cleared through the full programmed depth`);
 else assert.ok(witness.cut>=witness.surface+p.allowance-.003,`${witness.name} must remain protected`);
}

// Count actual exported commands without allocating a full NC string. Independently
// accumulate motion durations and compare with the streamed simulation summary.
function inspectNC(lines,r){
 const position=toWork([r.paths[0][0][0],r.paths[0][0][1],r.p.safe],r.origin).map(n=>+n.toFixed(3));
 let feed=0,duration=0,moves=0,cuts=0,ends=0,last='';
 for(const line of expandModalNC(lines)){
  last=line;if(line==='M30')ends++;if(line.startsWith('G1 X'))cuts++;
  if(!/^G[01] /.test(line))continue;
  const next=position.slice();
  for(const [,axis,text] of line.matchAll(/\b([XYZF])(-?\d+(?:\.\d+)?)/g)){const n=Number(text);assert.ok(Number.isFinite(n));if(axis==='F')feed=n;else next['XYZ'.indexOf(axis)]=n;}
  const distance=Math.hypot(...next.map((n,i)=>n-position[i]));if(distance>1e-9){moves++;duration+=distance/(line.startsWith('G0 ')?3000:feed)*60;}
  position.splice(0,3,...next);
 }
 let expectedCuts=0;for(const move of simulationMotionSegments(r))if(move.kind==='cut')expectedCuts++;
 assert.equal(ends,1);assert.equal(last,'M30');assert.equal(cuts,expectedCuts);
 duration=ncDuration(r.operations?programGcodeLines(r):gcodeLines(r));
 return {duration,moves,position};
}
const nc=inspectNC(gcodeLines(result),result),program=createProgram([{result,toolNumber:1,name:'Suporte Coletor'}]),combined=inspectNC(programGcodeLines(program),program);
assert.equal(nc.moves,combined.moves);assert.ok(Math.abs(nc.duration-combined.duration)<1e-7);
const sim=new Simulation(program);
assert.equal(sim.plan.segmentCount,nc.moves);assert.ok(Math.abs(sim.plan.duration-nc.duration)<1e-6);
assert.equal(typeof Object.getOwnPropertyDescriptor(sim.plan,'segments').get,'function');
sim.advance(sim.plan.duration,1000,Infinity);assert.ok(sim.position.every(Number.isFinite)&&sim.stock.heights.every(Number.isFinite));
sim.reset();assert.equal(sim.time,0);assert.deepEqual(sim.stock.heights,sim.stock.initialHeights);
console.log('PASS: supplied collector STL, complete primary/fine schedule, helical entries, both through cavities, protected mesh witnesses, NC and streaming simulation. '+JSON.stringify({generationMs,elapsedMs:performance.now()-started,points,helices,mainLayers:result.adaptive3d.mainLayers,fineLayers:result.adaptive3d.fineLayers,residualPercent:result.adaptive3d.residualPercent,workChecks:result.adaptive3d.workChecks}));
