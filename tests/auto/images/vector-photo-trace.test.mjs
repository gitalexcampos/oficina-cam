import assert from 'node:assert/strict';
import {photoTrace} from '../../../src/images/vector-photo-trace.js';
import {skeletonizeInk} from '../../../src/images/raster-centerline.js';
import {rasterInkMask} from '../../../src/images/raster-vector.js';
import {prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {generate} from '../../../src/cam/engine.js';

const w=160,h=92,W=80,H=46;
function image(tone,opacity=()=>255){
 const plane=read=>Uint8Array.from({length:w*h},(_,i)=>read(i%w,Math.floor(i/w)));
 return {width:w,height:h,tones:plane(tone),alpha:plane(opacity)};
}
const ink=raster=>rasterInkMask(raster,W,H,{threshold:128,invert:false,minArea:0});
const drawing=parsed=>prepareDXFDrawing(parsed,{unit:'mm',name:'trace.png',thickness:4});
const limits=parsed=>parsed.vectorPaths.map(p=>[parsed.segments[p.first].a,parsed.segments[p.first+p.count-1].b]);
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b);
const tool={tool:'vbit',diameter:6,flute:6,vAngle:60,tipDiameter:0,feed:600,plunge:120,rpm:12000,step:1,top:0,depth:.4,safe:5,allowance:0,direction:'x',areaMode:'dxf-profile',operation:'trace',resolution:.1,marginX:0,marginY:0,originRef:'stock',originPoint:0,originZ:'stock-top'};
function checkCAM({parsed,length,entries}){
 const doc=drawing(parsed),paths=dxfPaths(doc);
 assert.equal(paths.length,entries);
 assert.equal(doc.sourceFormat,'bitmap');
 assert.equal(doc.unit,'mm');
 assert.ok(parsed.vectorPaths.every(p=>p.group===p.first&&p.rule==='none'));
 near(parsed.segments.reduce((n,{a,b})=>n+Math.hypot(a[0]-b[0],a[1]-b[1]),0),length);
 const result=generate(dxfStockModel(doc),{...tool,dxfProfileIds:paths.map(p=>p.id)});
 assert.equal(result.paths.length,entries);
 for(const path of result.paths)for(const [, ,z] of path)near(z,-.4);
}

// Two real contrast transitions stay distinct. A single step gives just
// one path; outlining a thresholded edge mask would give a double line.
const step=image(x=>x<80?0:255),band=image((_,y)=>y>=21&&y<51?0:255);
const disk=image((x,y)=>Math.hypot(x-80,y-41)>22?255:0);
for(const method of ['light','balanced','detail']){
 const single=photoTrace(step,W,H,{method});
 assert.equal(single.entries,1);assert.equal(single.parsed.segments.length,1);
 near(single.parsed.segments[0].a[0],40);near(single.parsed.segments[0].b[0],40);
 assert.equal(single.parsed.vectorPaths[0].closed,false);
 assert.equal(single.parsed.junctions,undefined);
 const pair=photoTrace(band,W,H,{method});
 assert.equal(pair.entries,2);
 near(pair.parsed.segments[0].a[1],35.5);near(pair.parsed.segments[1].a[1],20.5);
 const ring=photoTrace(disk,W,H,{method});
 assert.equal(ring.entries,1);assert.equal(ring.parsed.vectorPaths[0].closed,true);
 assert.deepEqual(ring.parsed.segments[0].a,ring.parsed.segments.at(-1).b);
 near(ring.length,Math.PI*22,1.5);
 checkCAM(ring);checkCAM(pair);
}

const black=image(()=>0),white=image(()=>255),gray=image(()=>139);
const hatch=(raster,opts={})=>photoTrace(raster,W,H,{method:'hatch',angle:0,...opts});
const solid=hatch(black,{spacing:1});
assert.equal(solid.entries,47);near(solid.length,47*80);
assert.deepEqual(hatch(white,{spacing:1,invert:true}),solid);
assert.equal(hatch(gray,{spacing:1}).entries,23);
for(const [i,{a,b}] of solid.parsed.segments.entries()){
 near(a[1],46-i);near(a[1],b[1]);near(Math.abs(a[0]-b[0]),W);
 if(i)assert.equal(solid.parsed.segments[i-1].b[0],a[0]);
}
for(const angle of [0,27,90,-63]){
 const lines=hatch(black,{angle});
 for(const {a,b} of lines.parsed.segments){
  near((b[1]-a[1])*Math.cos(angle*Math.PI/180),(b[0]-a[0])*Math.sin(angle*Math.PI/180));
  for(const [x,y] of [a,b])assert.ok(x>=0&&x<=W&&y>=0&&y<=H);
 }
 checkCAM(lines);
}
const detailed=hatch(gray,{spacing:.3}),economy=hatch(gray,{spacing:.65});
assert.ok(detailed.entries>economy.entries&&detailed.length>economy.length);
const gap=hatch(image(()=>0,x=>x===80?0:255),{spacing:1});
assert.equal(gap.entries,solid.entries*2);
for(const {a,b} of gap.parsed.segments)assert.ok(Math.max(a[0],b[0])<=40||Math.min(a[0],b[0])>=40.5);
const diagonal=hatch(image(()=>0,x=>x===80?0:255),{spacing:1,angle:27});
for(const {a,b} of diagonal.parsed.segments)assert.ok(Math.max(a[0],b[0])<=40+1e-8||Math.min(a[0],b[0])>=40.5-1e-8);
const longGap=hatch(image(x=>x>55&&x<110?255:0));
assert.equal(longGap.entries,2*hatch(black).entries);
const alpha=image(()=>0,()=>0);
for(const options of [{spacing:0},{spacing:-1},{ratio:0},{angle:Infinity},{minLength:NaN},{minLength:-.01}])assert.throws(()=>hatch(black,options),/parâmetros/);
assert.throws(()=>hatch(black,{spacing:.00001}),/densa/);
assert.throws(()=>photoTrace(black,1,2000,{method:'hatch',spacing:.04,angle:0}),/segmentos/);
assert.throws(()=>hatch(alpha,{invert:true}),/Nenhum traço/);
assert.throws(()=>photoTrace(alpha,W,H),/Nenhum traço/);
assert.throws(()=>photoTrace({...step,width:5},W,H),/6 pixels/);
assert.throws(()=>photoTrace({...step,alpha:new Uint8Array(1)},W,H),/Pixels/);
assert.throws(()=>photoTrace(step,0,H),/parâmetros/);
assert.throws(()=>photoTrace(step,W,H,{method:'other'}),/parâmetros/);
const controller=new AbortController();controller.abort();
assert.throws(()=>photoTrace(step,W,H,{signal:controller.signal}),{name:'AbortError'});

// A ten-pixel stroke has its physical axis between two rows of samples.
// Preserve endpoint locations and the original output unless requested.
const bar=ink(image((x,y)=>y>=38&&y<48&&x>=6&&x<150?0:255));
const original=skeletonizeInk(bar,.2);
assert.deepEqual(original,skeletonizeInk(bar,.2,{adjusted:false}));
assert.deepEqual(original.segments,[{a:[5.75,24.75],b:[72.25,24.75]}]);
const recentered=skeletonizeInk(bar,.2,{adjusted:true});
assert.deepEqual(limits(recentered),limits(original));assert.equal(recentered.reverted,0);
near(recentered.segments[1].a[1],24.5);near(recentered.segments[1].b[1],24.5);
const cross=image((x,y)=>Math.abs(x-y)<4||Math.abs(96-x-y)<4?0:255);
const letter=image((x,y)=>Math.abs(x-25-y*.45)<3||Math.abs(x-80+y*.45)<3||x>40&&x<70&&y>30&&y<35?0:255);
const loop=image((x,y)=>Math.abs(Math.hypot(x-60,y-40)-26)<3?0:255);
const antialias=image((x,y)=>Math.max(0,Math.min(255,(Math.abs(Math.hypot(x-60,y-40)-26)-2)*255)));
for(const raster of [cross,letter,loop,antialias]){
 const mask=ink(raster),before=skeletonizeInk(mask,.2),after=skeletonizeInk(mask,.2,{adjusted:true});
 assert.equal(after.junctions,before.junctions);
 assert.deepEqual(after.vectorPaths.map(p=>p.closed),before.vectorPaths.map(p=>p.closed));
 for(const [i,[a,b]] of limits(after).entries()){
  if(after.vectorPaths[i].closed)assert.deepEqual(a,b);
  else assert.deepEqual([a,b],limits(before)[i]);
 }
 assert.equal(dxfPaths(drawing(after)).length,before.vectorPaths.length);
}
const disconnected=ink(image((x,y)=>x===y?0:255));
for(const adjusted of [false,true])assert.throws(()=>skeletonizeInk(disconnected,.2,{adjusted}),/Nenhuma linha central/);
console.log('PASS: native photo Trace, tonal hatch scale/density/gaps, fixed-depth CAM, limits, adjusted axes, endpoints, junctions, loops and original compatibility.');
