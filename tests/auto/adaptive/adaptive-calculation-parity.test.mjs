import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {generate,gcode} from '../../../src/cam/engine.js';
import {sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';

// Compare the incremental boundary index to an exhaustive scan. Re-query
// previously empty tiles after every new segment, including hybrid insets.
{
 const bounds={min:[-20,-20],max:[20,20]},radius=2;
 const stock=sweptStock(radius,{stockBounds:bounds},bounds),cuts=[];
 const distanceSquared=(x,y,{a,b})=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
  const t=length2?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/length2)):0;
  return (x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2;
 };
 for(let i=0;i<96;i++){
  const a=[i*.025-1.2,Math.sin(i)*.25],b=i%10?[a[0]+.5,a[1]+.25]:a;
  const inset=i%3===1?.02:0;
  if(inset)stock.acceptInset(a,b,inset);
  else stock.accept(a,b);
  cuts.push({a,b,r:radius-inset});
  for(let j=0;j<160;j++){
   const x=j%4===0?2:4*Math.cos(j*5.3),y=2.6*Math.sin(j*.63);
   const m=[0,.001,.15,.8,2.01][j%5];
   const covers=c=>c.r>=m&&distanceSquared(x,y,c)<=(c.r-m)**2;
   assert.equal(stock.clear(x,y),cuts.some(c=>distanceSquared(x,y,c)<=c.r**2+1e-8));
   assert.equal(stock.certifies(x,y,m),cuts.some(covers));
   assert.equal(stock.diskWitness(x,y,m),cuts.findLast(covers)?.a??null);
  }
 }
 assert.ok(stock.clearDisk(0,0,1));
 assert.ok(!stock.clearDisk(0,0,3));
 assert.ok(stock.certifies(21,0,.9)&&!stock.certifies(21,0,1));
}

// At 0.25 mm per tile and 256 columns these two locations alias the
// same bounded cache slot. Alternating them must never share a witness.
{
 const bounds={min:[0,0],max:[59.75,100]};
 const stock=sweptStock(2,{stockBounds:bounds},bounds);
 for(let i=0;i<20;i++){
  stock.accept([8,8],[8.1,8]);
  stock.accept([7.9,72],[7.99,72]);
 }
 for(let i=0;i<3;i++){
  assert.equal(stock.clear(10.04,8),true);
  assert.equal(stock.clear(10.04,72),false);
  assert.equal(stock.certifies(10.04,8,.05),true);
  assert.equal(stock.certifies(10.04,72,.05),false);
 }
 stock.accept([7.9,72],[8.1,72]);
 assert.equal(stock.certifies(10.04,72,.05),true);
}

// The last main depth is partial. The narrow channel repeats the
// same XY section. An optional raised floor changes only the lower section.
function pocket(length,width,ledge){
 const depth=3.4,triangles=[];
 function face(a,b,c,d){triangles.push([...a,...b,...c],[...a,...c,...d]);}
 const base=[[0,0,-depth],[length,0,-depth],[length,width,-depth],[0,width,-depth]];
 face(...base);
 for(let i=0;i<4;i++){
  const a=base[i],b=base[(i+1)%4];
  face(a,b,[b[0],b[1],0],[a[0],a[1],0]);
 }
 if(ledge){
  const x=length-3;
  face([x,0,-2.5],[length,0,-2.5],[length,width,-2.5],[x,width,-2.5]);
  face([x,0,-depth],[x,width,-depth],[x,width,-2.5],[x,0,-2.5]);
 }
 return {size:[length,width,depth],triangles};
}

const params={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',
 diameter:4,flute:18,step:1,meshMode:'adaptive',meshTolerance:.2,resolution:.3,
 feed:800,plunge:120,rpm:12000,safe:8,depth:2,allowance:.2,marginX:0,marginY:0,
 top:0,direction:'x',areaMode:'faces',areaFaces:[0,1],adaptiveLoad:1.8,adaptiveFineStep:0,
 adaptiveHelixDiameter:3,adaptiveRampAngle:5};
const digest=text=>createHash('sha256').update(text).digest('hex');
function signatures(result){
 const {paths,pathFeeds,pathSegmentFeeds,pathContinuations,pathRampEnds,pathEntryHeights,
  pathRetractHeights,pathArcs,pathMicroLifts,pathExactStops,hybridLinks}=result;
 return {
  points:digest(JSON.stringify(paths)),
  transitions:digest(JSON.stringify({pathFeeds,pathSegmentFeeds,pathContinuations,pathRampEnds,
   pathEntryHeights,pathRetractHeights,pathArcs,pathMicroLifts,pathExactStops,hybridLinks})),
  mach3:digest(gcode(result,{postProcessor:'mach3'}))
 };
}

// Frozen independently from d18cf7d. Keep raw array values, including those
// below the NC formatter's precision, and hash the complete Mach3 file.
const cases=[
 {name:'adaptive exact with a ledge and step-ups',geometry:[12,9,true],
  options:{adaptiveMotion:'exact',adaptiveFineStep:1},
  expected:{
   points:'9229cac0e73a6bf1e2b3913ab92bf599690ac47c61656d806ff18c5fdb55279d',
   transitions:'e23a9de336983bdb1f44110e76e1c08689fb7f973a2bc2e5d188717cca09009f',
   mach3:'26362639cb98aa18d3c8e13449974422a3c12ede949cf3f841ec75acc6592dea'
  }
 },
 {name:'adaptive hybrid with three identical sections',geometry:[12,9],
  options:{adaptiveMotion:'hybrid',depth:1.4},
  expected:{
   points:'afc49f32629f49f1c2566e2667bd79330ebce96bf65876a4c131b3aa96ef3887',
   transitions:'e9344ed3fd0d27304f619f540f6b51d4a3777ab9ff80fcbda723cbff246043c0',
   mach3:'ca5ee9cf936f7a4582b2b79ca7d9766900c46931349f1f53d162c5fbd80a46db'
  }
 },
 {name:'trochoidal continuous',geometry:[13,9],
  options:{adaptiveMotion:'continuous',adaptiveStrategy:'trochoidal'},
  expected:{
   points:'d58d1759a43a9bf7e784671a83d5201629bd33b1050e5982d453562d0a5aa65b',
   transitions:'fbcccec1c6a1a0ff0dc0630aca29485e35824167d0a2bbc5868e0ad307e244b5',
   mach3:'824245225c8aff58b92ec7ef974606f45722a27a30e9a3e769b4866a2bca8aa4'
  }
 },
 {name:'automatic hybrid in a channel',geometry:[13,9],
  options:{adaptiveMotion:'hybrid',adaptiveStrategy:'auto'},
  expected:{
   points:'6475d5b00c42d875cf7a0b6f407d7039afb980d9ad31213089cf6de4824c382c',
   transitions:'422d30c5e3fcbdecb28589b56d1172c3ba9409fb4167d9363b1b78a9ac88af4f',
   mach3:'c3beeb2c8583fe62a47e023d707665389a99dfbe92622ab8935dfaba3314cbad'
  }
 }
];
for(const {name,geometry,options,expected} of cases){
 const reports=[];
 const result=generate(pocket(...geometry),{...params,...options},event=>{
  if(event.fraction!==undefined)reports.push(event);
 });
 assert.equal(reports[0].fraction,0,name);
 assert.ok(reports.every(({fraction},i)=>fraction>=0&&fraction<=1&&(!i||fraction>=reports[i-1].fraction)),name);
 assert.ok(reports.some(e=>e.message.includes('contato da fresa')&&e.fraction>0&&e.fraction<1),name);
 assert.ok(reports.length<=201+3*result.adaptive3d.levels.length,'bounded progress messages');
 assert.equal(reports.some(e=>e.message.includes('junções')),options.adaptiveMotion==='hybrid',name);
 assert.ok(result.adaptive3d.mainLayers>1,name);
 if(options.adaptiveStrategy)assert.ok(result.adaptive3d.trochoidal.cycles>0,name);
 if(options.adaptiveMotion==='hybrid'){
  assert.ok(result.hybridLinks.length>0&&result.pathExactStops.some(row=>row.length>0),name);
 }
 assert.deepEqual(signatures(result),expected,name);
}
console.log('PASS: adaptive 3D paths, transitions and Mach3 output match d18cf7d.');
