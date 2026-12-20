import assert from 'node:assert/strict';
import {planDovetailMale} from '../../../src/cam/2d/dovetail-male.js';

const rough={tool:'flat',diameter:4,toolNumber:1,flute:15,reach:30,feed:1000,plunge:180,rpm:15000};
const p={operation:'trace',tool:'dovetail',jointType:'male',jointClearance:.05,jointFinishNumber:42,
 diameter:12,flute:8,reach:25,shankDiameter:8,neckLength:4,neckDiameter:6,dovetailAngle:14,
 top:0,marginX:0,marginY:0,jointRoughing:'full',jointBand:12,jointStepdown:2,jointStepover:1.2,jointRoughTool:rough};
const geometry=[[[0,26],[80,26]]],stock=[80,60,18];
const plan=(changes={},channels=geometry,size=stock,z=-6)=>planDovetailMale(channels,size,{...p,...changes},z);
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,a+' != '+b);
const full=plan(),limited=plan({jointRoughing:'limited'}),none=plan({jointRoughing:'none',jointRoughTool:null});
assert.deepEqual(limited.paths,full.paths);
assert.deepEqual(none.paths,full.paths);
assert.deepEqual(none.roughPaths,[]);
assert.deepEqual(limited.section,full.section);
assert.equal(full.paths.length,2);
assert.equal(full.axis,'x');
assert.equal(full.center,26);
assert.ok(limited.roughPaths.length<full.roughPaths.length);
near(full.section.height,6);
near(full.section.topWidth,11.9);
near(full.section.rootWidth,8.90806396588183,1e-6);
near(full.section.offset,10.454031982940915,1e-6);

// Compare the finished male against a female section flipped for assembly.
// Sample both walls at several heights independently of cutterProfile().
const slope=Math.tan(14*Math.PI/180);
for(const [a,b] of full.paths){
 assert.equal(a[2],-6);assert.equal(b[2],-6);
 assert.equal(a[1],b[1]);
 assert.deepEqual([a[0],b[0]].sort((x,y)=>x-y),[-8,88]);
 for(let k=0;k<=60;k++){
  const aboveRoot=k/10,headHere=6-aboveRoot*slope;
  const maleHalf=Math.abs(a[1]-26)-headHere;
  const femaleHalf=6-(6-aboveRoot)*slope;
  near(femaleHalf-maleHalf,.05);
 }
}

// Reconstruct every rough layer from the end mill's swept discs. Each
// shoulder must be contiguous up to the skin while the wide lip stays intact.
function inspectShoulders(result,params,width,band=Infinity){
 const cross=result.axis==='x'?1:0,axis=1-cross,rows=result.roughPaths;
 const layers=[...new Set(rows.map(row=>row[0][2]))];
 let last=params.top;
 for(const z of layers){
  assert.ok(z<last&&last-z<=params.jointStepdown+1e-8);last=z;
  for(const sign of [-1,1]){
   const lip=result.section.topWidth/2;
   const edge=sign<0?result.center:width-result.center;
   const passes=rows.filter(([a])=>a[2]===z&&(a[cross]-result.center)*sign>0);
   assert.ok(passes.length);
   const r=params.jointRoughTool.diameter/2;
   let covered=Math.min(edge,lip+band);
   for(const [a,b] of passes){
    assert.equal(a[2],b[2]);assert.equal(a[cross],b[cross]);
    assert.deepEqual([a[axis],b[axis]].sort((x,y)=>x-y),[-r-2,80+r+2]);
    const s=sign*(a[cross]-result.center);
    assert.ok(s-r>lip&&s-r<covered);
    if(covered<edge-1e-8)assert.ok(s+r>=covered-.0020001);
    if(lip+band<edge)assert.ok(s+r<=lip+band);
    covered=s-r;
   }
   near(covered,lip+.002);
  }
 }
 near(last,result.paths[0][0][2]);
}
inspectShoulders(full,p,60);
inspectShoulders(limited,p,60,12);
assert.deepEqual([...new Set(full.roughPaths.map(row=>row[0][2]))],[-2,-4,-6]);
const uneven={...p,top:.1403,jointStepdown:1.9478};
inspectShoulders(plan(uneven,geometry,stock,-5.9854),uneven,60);

// Vertical, reversed source. On an 18 mm board the side cutters' axes
// actually lie outside the blank. A limited band may end in free air.
const vertical=[[[9,80],[9,0]]],narrow=[18,80,19];
const y=plan({jointRoughing:'limited',jointBand:5},vertical,narrow);
assert.equal(y.axis,'y');assert.ok(y.paths[0][0][0]<0&&y.paths[1][0][0]>18);
assert.equal(y.paths[0][0][1],88);assert.equal(y.paths[1][0][1],-8);
inspectShoulders(y,p,18,5);
const margin=plan({marginY:9},[[[0,0],[80,0]]],[80,.001,18]);
assert.equal(margin.center,0);
assert.ok(margin.roughPaths.length>0);
assert.deepEqual(plan({jointClearance:undefined}).section.topWidth,12);

for(const changes of [
 {marginX:1},{jointRoughing:'invalid'},{jointRoughing:'limited',jointBand:9},
 {jointRoughing:'limited',jointBand:12,jointRoughTool:{...rough,diameter:14}},
 {jointClearance:-.01},{jointClearance:5},{jointClearance:NaN},{jointStepover:3.5},
 {jointStepover:0},{jointStepdown:0},{jointStepdown:16},{jointStepdown:.001,jointStepover:.001},
 {jointFinishNumber:1},{jointRoughTool:null},{jointRoughTool:{...rough,tool:'vbit'}},
 {jointRoughTool:{...rough,flute:4}},{jointRoughTool:{...rough,reach:5}},
 {jointRoughTool:{...rough,rpm:0}},{jointRoughTool:{...rough,feed:-1}}
])assert.throws(()=>plan(changes));
for(const channels of [[],[...geometry,...geometry],[[[0,26],[70,26]]],[[[0,26],[80,28]]],[[[0,3],[80,3]]]])
 assert.throws(()=>plan({},channels));
assert.throws(()=>plan({},geometry,[80,60,6]));
assert.throws(()=>plan({},geometry,stock,-9));
console.log('PASS: male tail mating section, full, limited and no roughing, lateral clearance, shoulder coverage, mixed depths, X/Y and invalid approaches.');
