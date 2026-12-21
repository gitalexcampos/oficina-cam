import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,sweptIndex} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
import {adaptivePocketProject} from '../../helpers/adaptive-lead-model.mjs';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {generate,gcode,validatedHybridStops} from '../../../src/cam/engine.js';
import {parseProject} from '../../../src/projects/project.js';
import {adaptive2DSTEPFloor,adaptive2DSTEPFootprint} from '../../../src/cam/adaptive/adaptive-2d-cad.js';
import {sweptStock,certifyTransferEngagement} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear} from '../../../src/cam/adaptive/adaptive-2d-links.js';
import {adaptiveDepartureClear} from '../../../src/cam/leads/adaptive-leads.js';
import {leadErrors} from '../../../src/cam/leads/options.js';
import {createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';

const {model,p:base}=fixture(true);
const p={...base,adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2};
const leads={enabled:true,match:false,in:{radius:2,angle:90,length:1,vertical:.5},out:{radius:1,angle:60,length:.75,vertical:.25}};
const bounds={min:[0,0],max:[25,20]};
const eachChord=(row,check)=>{for(let j=1;j<row.length;j++)check(row[j-1],row[j]);};

function assertOriginalCuts(before,after){
 const layers=before.adaptive2d.layers,n=before.paths.length/layers.length;
 if(after.p.adaptive2dStrategy==='trochoidal'){
  assert.ok(before.adaptive2d.trochoidal?.cycles>0,'This fixture must exercise real trochoidal cycles');
  assert.deepEqual(after.adaptive2d.trochoidal,before.adaptive2d.trochoidal);
 }
 for(const key of ['layers','entryCenter','entryOrbitDiameter','engagementTargetDegrees','cuts','remainingBeyondTolerance','remainingArea','reachableArea'])
  assert.deepEqual(after.adaptive2d[key],before.adaptive2d[key],key);
 for(let i=0;i<layers.length;i++){
  const j=i*(n+2);
  for(const key of ['paths','pathRampEnds','pathFeeds','pathSegmentFeeds','pathExactStops']){
   if(before[key])assert.deepEqual(after[key].slice(j+1,j+1+n),before[key].slice(i*n,i*n+n),key);
  }
  assert.equal(after.pathContinuations[j],false);
  assert.ok(after.pathContinuations[j+1]&&after.pathContinuations[j+n+1]);
  assert.deepEqual(after.paths[j].at(-1),after.paths[j+1][0]);
  assert.deepEqual(after.paths[j+n].at(-1),after.paths[j+n+1][0]);
  assert.equal(after.pathFeeds[j],after.p.plunge);
  assert.equal(after.pathFeeds[j+n+1],after.p.feed);
 }
}
function assertPosts(result){
 const segments=motionPlan(result).segments.filter(s=>s.kind!=='dwell');
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const {moves}=ncMotionRecords(gcode(result,{postProcessor}).split(/\r?\n/));
  assert.equal(moves.length,segments.length,postProcessor);
  for(const [i,s] of segments.entries()){
   assert.ok(s.b.every((v,k)=>Math.abs(v-moves[i][k+1])<1e-7),postProcessor+' #'+i);
   assert.equal(moves[i][0],s.kind==='rapid'?'G0':'G1');
   if(s.kind!=='rapid')assert.ok(Math.abs(moves[i][4]-s.feed)<.001);
   if(s.kind==='rapid'&&Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1])>.0001)assert.equal(s.b[2],result.p.safe);
  }
 }
}

// Independent sampling of the whole disc on the added chords, using only
// horizontal cuts already made. Never credit the leads themselves as removal.
function assertCleared(row,index){
 eachChord(row,(a,b)=>{
  const count=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.06));
  for(let j=0;j<=count;j++){
   const x=a[0]+(b[0]-a[0])*j/count,y=a[1]+(b[1]-a[1])*j/count;
   for(const r of [0,1,2])for(let i=0;i<72;i++)
    assert.ok(index.has(x+r*Math.cos(i*Math.PI/36),y+r*Math.sin(i*Math.PI/36)),[x,y,r,i].join(','));
  }
 });
}
for(const adaptive2dStrategy of ['engagement','trochoidal','auto']){
test(adaptive2dStrategy+' leads preserve helix, load, island, cuts and certified stops on a shortened last layer',()=>{
 const settings={...p,adaptive2dStrategy};
 const before=generate(model,settings),after=generate(model,{...settings,leads});
 assert.equal(gcode(generate(model,{...settings,leads:{enabled:false}})),gcode(before));
 assertOriginalCuts(before,after);
 assert.equal(validatedHybridStops(after),after.pathExactStops);
 assertPosts(after);
 const cavity=createCavityGeometry(model,settings);
 const n=after.paths.length/2;
 let previous;
 for(const [k,z] of after.adaptive2d.layers.entries()){
  const rows=after.paths.slice(k*n,k*n+n);
  assert.ok(after.pathEntryHeights[k*n]>0);
  assert.ok(rows[0][0][2]>rows[0].at(-1)[2]);
  assert.ok(rows.at(-1).at(-1)[2]>z);
  for(const row of rows)eachChord(row,(a,b)=>assert.ok(cavity.segmentClearance(a,b)>=2.204-1e-9));
  if(previous)assertCleared(rows[0],previous);
  else assert.ok(rows[0].every(q=>q[2]>=0));
  const stock=sweptStock(2,{stockBounds:bounds},bounds),index=sweptIndex();
  for(const [i,row] of rows.slice(1,-1).entries())eachChord(row,(a,b)=>{
   if(a[2]!==z||b[2]!==z){assert.equal(i,0);return;}
   if(i)assert.ok(adaptiveLinkSweepIsClear(stock,a,b,2)||certifyTransferEngagement(stock,a,b,2,60,1));
   stock.accept(a,b);index.add(a,b);
  });
  assertCleared(rows.at(-1),index);
  previous=index;
 }
 const broken=structuredClone(after);
 broken.pathSegmentFeeds[0][1]++;
 assert.throws(()=>gcode(broken),{message:leadErrors.changed});
 assert.throws(()=>motionPlan(broken),{message:leadErrors.changed});
});
}
test('Full-width departure proof rejects a free center with uncut stock at the cutting edge',()=>{
 const stock=sweptStock(2,{stockBounds:bounds},bounds);
 stock.accept([5,5],[9,5]);
 assert.ok(stock.clear(5,6));
 assert.equal(adaptiveDepartureClear(stock,[5,5],[5,6],2),false);
});
test('Adaptive rejects unsafe dimensions, manual overrides, legacy layouts and fixture conflicts',()=>{
 const plan=changes=>generate(model,{...p,leads:{...leads,...changes}});
 assert.throws(()=>plan({out:{length:150}}),/área livre/);
 assert.throws(()=>plan({in:{vertical:6}}),/Z seguro/);
 const trochoidal=changes=>generate(model,{...p,adaptive2dStrategy:'trochoidal',leads:{...leads,...changes}});
 assert.throws(()=>trochoidal({out:{length:150}}),/Trocoidal.*área livre/);
 assert.throws(()=>trochoidal({in:{vertical:6}}),/Trocoidal.*Z seguro/);
 const automatic=changes=>generate(model,{...p,adaptive2dStrategy:'auto',leads:{...leads,...changes}});
 assert.throws(()=>automatic({out:{length:150}}),/modo automático.*área livre/);
 assert.throws(()=>automatic({in:{vertical:6}}),/modo automático.*Z seguro/);
 assert.throws(()=>plan({reverse:true}),{message:leadErrors.unsupported});
 assert.throws(()=>plan({entry:{mode:'required',x:5,y:4}}),{message:leadErrors.unsupported});
 assert.throws(()=>generate(model,{...base,leads}),{message:leadErrors.unsupported});
 const fixtures=[{id:'a',name:'clamp',type:'cylinder',x:7,y:8,z:-2,height:6,diameter:3,clearance:.5}];
 assert.throws(()=>generate(model,{...p,leads},()=>{},{fixtures}),/fixador|fixação|clamp/i);
});
for(const [adaptive2dStrategy,adaptive2dMotion] of [['auto','exact'],['auto','continuous'],['trochoidal','continuous'],['trochoidal','exact']]){
 test('Adaptive leads preserve '+adaptive2dStrategy+' and '+adaptive2dMotion+' cuts',()=>{
  const settings={...p,adaptive2dStrategy,adaptive2dMotion};
  const before=generate(model,settings),after=generate(model,{...settings,leads});
  assertOriginalCuts(before,after);
  assert.equal(after.p.pathControl,adaptive2dMotion);
  assertPosts(after);
 });
}
test('Adaptive STEP floor with island keeps the chosen layout and coverage',async()=>{
 const raw=parseProject(await adaptivePocketProject());
 const {originalModel:model,source}=raw,params=raw.operations[0].parameters;
 const floor=adaptive2DSTEPFloor(source,model,model,params.cadPocket);
 const obstacleTriangles=adaptive2DSTEPFootprint(source,model,model,floor.planeZ).triangles;
 const plan=changes=>generate(model,{...params,...changes},()=>{},{adaptiveCAD:{floor,obstacleTriangles}});
 const before=plan({}),after=plan({leads});
 assertOriginalCuts(before,after);
 assertPosts(after);
 assert.equal(after.adaptive2d.remainingBeyondTolerance,0);
});
test('Adaptive DXF handles separate approach and withdrawal on each of two pockets',()=>{
 const raw=[0,'SECTION',2,'ENTITIES',...[10,510].flatMap(x=>[0,'CIRCLE',10,x,20,10,40,10]),0,'ENDSEC',0,'EOF',''].join('\n');
 const m=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:12,name:'twin.dxf'}));
 const params={...p,areaMode:'dxf-profile',dxfProfileIds:dxfPaths(m.dxf).map(q=>q.id),contourDepthMode:'fixed',contourDepth:2};
 delete params.areaCavities;
 const result=generate(m,{...params,leads:{...leads,match:true,in:{length:.4,radius:.5,vertical:.1}}});
 assert.equal(result.adaptive2d.regionCount,2);
 assert.equal(result.leadMarkers.length,4);
 assert.equal(validatedHybridStops(result),result.pathExactStops);
 assertPosts(result);
});
