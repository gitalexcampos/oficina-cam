import assert from 'node:assert/strict';
import {fitVectorContours,vectorTopology} from '../../../src/images/vector-fit.js';
import {rasterInkMask,outlineInkMask} from '../../../src/images/raster-vector.js';
import {dxfPaths,validateDXFDrawing} from '../../../src/importers/dxf.js';
import {vcarveRegions,VCARVE_EDGE_LIMIT} from '../../../src/cam/2d/vector-vcarve.js';

function image(width,height,ink,pitch=.1,threshold=128){
 const tones=Uint8ClampedArray.from({length:width*height},(_,k)=>255-ink(k%width,Math.floor(k/width)));
 const alpha=new Uint8Array(tones.length).fill(255);
 return rasterInkMask({width,height,tones,alpha},width*pitch,height*pitch,{invert:false,minArea:0,threshold});
}

const nested=image(64,64,(x,y)=>255*(y<8||y>=56||x<8||x>=56||x>=24&&x<40&&y>=18&&y<46));
const saved=nested.field.slice();
for(const quality of ['original','faithful','compact']){
 const {parsed,drawing,topology}=fitVectorContours(nested,quality);
 assert.deepEqual(nested.field,saved,'Neither fitting nor topology inspection may change the input mask');
 if(quality==='original')assert.deepEqual(parsed,outlineInkMask(nested));
 assert.equal(topology.verified,true);
 assert.deepEqual([topology.components,topology.holes,topology.islands],[2,1,1]);
 assert.equal(topology.signature,'-1,0,1');
 const reopened=validateDXFDrawing(JSON.parse(JSON.stringify(drawing)));
 assert.deepEqual(vectorTopology(reopened),topology);
 assert.equal(vcarveRegions(reopened,[0])[0].holes.length,1);
 assert.equal(vcarveRegions(reopened,[0])[0].islands.length,1);
 for(const {closed,first,count,group,rule} of parsed.vectorPaths){
  assert.ok(closed&&group===0&&rule==='evenodd');
  assert.deepEqual(parsed.segments[first].a,parsed.segments[first+count-1].b);
 }
}

for(const sign of [0,1]){
 const diagonal=image(2,2,(x,y)=>255*((x^y)===sign));
 const fit=fitVectorContours(diagonal);
 assert.equal(fit.topology.components,2,'Both saddle cases must retain four-connected ink');
 assert.equal(fit.topology.holes,0);
 assert.equal(fit.rawCount,8);
}
const circle=image(110,110,(x,y)=>255*(30.5-Math.hypot(x-54.5,y-54.5)));
const fit=fitVectorContours(circle);
assert.equal(fit.parsed.segments.length,1);
assert.equal(fitVectorContours(circle,'original').rawCount,fit.rawCount);
assert.ok(fit.parsed.segments[0].full);
assert.ok(Math.abs(fit.parsed.segments[0].r-3)<.002);
assert.deepEqual(fit.parsed.segments[0].c.map(v=>+v.toFixed(5)),[5.5,5.5]);
assert.ok(fit.topology.edges>60,'A circle counts as one entity, but many effective V-Carve edges');
assert.equal(fit.topology.edges,dxfPaths(fit.drawing)[0].chains[0].length-1);

// A 20 mm letter O tangent to all four sides of the raster. Correcting
// subpixel samples before fitting used to turn the outside into 124 lines.
const letterO=image(256,256,(x,y)=>{
 const r=Math.hypot(x-127.5,y-127.5);
 return 255*Math.min(128.5-r,r-89.1);
},20/256);
const originalO=outlineInkMask(letterO);
assert.equal(originalO.segments.length,2);
for(const quality of ['faithful','compact']){
 const {drawing,parsed}=fitVectorContours(letterO,quality);
 assert.deepEqual(parsed.segments,originalO.segments);
 const annulus=vcarveRegions(drawing,[0])[0].circular;
 assert.ok(annulus&&Math.abs(annulus.inner-7)<.001&&Math.abs(annulus.outer-10)<.001);
}

const ellipse=image(150,100,(x,y)=>255*(35.5-Math.hypot((x-74.5)/1.75,y-49.5)));
const precise=fitVectorContours(ellipse),compact=fitVectorContours(ellipse,'compact',.105);
assert.equal(precise.binary,false);
assert.equal(precise.epsilon,.1*.082);
assert.equal(compact.epsilon,.1*.23);
assert.equal(compact.rawCount,384);
assert.ok(precise.adjusted>0);
assert.equal(fitVectorContours({...ellipse,level:127.25}).adjusted,0);
assert.ok(compact.topology.edges<precise.topology.edges&&precise.topology.edges<outlineInkMask(ellipse).segments.length);
assert.ok(compact.parsed.segments.every(s=>!s.c));
assert.equal(fitVectorContours(ellipse,'compact',.004).epsilon,.004);

const stroke=image(20,20,(x,y)=>255*(x>=4&&x<=14&&y===4));
const thin=fitVectorContours(stroke,'compact');
assert.equal(thin.binary,true);
assert.equal(thin.restored,1,'An excessive area shift must restore the narrow stroke');
assert.equal(thin.parsed.segments.length,thin.rawCount);
assert.ok(thin.warning&&thin.topology.verified);
const many=image(90,90,(x,y)=>255*(x%2===0&&y%2===0));
for(const mode of ['original','compact']){
 const result=fitVectorContours(many,mode);
 assert.ok(result.warning);
 assert.ok(result.topology.edges>VCARVE_EDGE_LIMIT);
 assert.equal(result.topology.verified,false);
 assert.equal(result.topology.islands,null);
 assert.equal(result.topology.components,null);
 assert.equal(result.drawing.vectorPaths.length,2025);
}
const bow=[[0,0],[2,2],[0,2],[2,0]];
const crossed=vectorTopology({segments:bow.map((a,i)=>({a,b:bow[(i+1)%4]})),vectorPaths:[{first:0,count:4,closed:true,group:0,rule:'evenodd'}]});
assert.equal(crossed.verified,false);
assert.equal(crossed.signature,null);
assert.throws(()=>fitVectorContours(stroke,'compact',NaN),/tolerância/);
assert.throws(()=>fitVectorContours({...stroke,pitchX:0}),/máscara/);
assert.throws(()=>fitVectorContours(image(6,6,()=>0)),/Nenhum contorno/);
assert.throws(()=>fitVectorContours(image(255,255,(x,y)=>255*((x+y)%2))),/limite de segmentos/);
console.log('PASS: subpixel fitting, native circles, nested regions, saddle cells, area rollback, V-Carve limits and drawing round-trip.');
