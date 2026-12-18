import assert from 'node:assert/strict';
import {rasterInkMask,outlineInkMask} from '../../../src/images/raster-vector.js';
import {skeletonizeInk} from '../../../src/images/raster-centerline.js';
import {simplifyPhotoTones,narrowInkPixels} from '../../../src/images/raster-simplify.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing} from '../../../src/importers/dxf.js';
import {generate} from '../../../src/cam/engine.js';
import {vcarveRegions} from '../../../src/cam/2d/vector-vcarve.js';

const width=160,height=92;
function sample(ink){
 const alpha=new Uint8Array(width*height),tones=new Uint8Array(alpha.length);
 for(let i=0;i<alpha.length;i++)alpha[i]=ink(i%width+.5,Math.floor(i/width)+.5)?255:0;
 return {width,height,alpha,tones};
}
function stroke(x,y,points,r){
 return points.slice(1).some(([u,v],i)=>{
  const [a,b]=points[i],dx=u-a,dy=v-b,t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-a-t*dx,y-b-t*dy)<=r;
 });
}
const signature=[[8,66],[20,50],[32,24],[38,21],[43,30],[37,45],[36,58],[47,52],[54,42],[56,41],[58,42],[60,47],[72,42],[77,48],[92,42]];
const curve=Array.from({length:101},(_,i)=>[20+i*1.2,46+22*Math.cos(i*Math.PI/100)]);
const fixtures={
 'Assinatura':sample((x,y)=>stroke(x,y,signature,2.6)||stroke(x,y,[[109,50],[125,44],[148,43]],2)),
 'Curva':sample((x,y)=>stroke(x,y,curve,5)),
 'Cruzamento':sample((x,y)=>Math.abs(x-80)<3&&y>10&&y<82||Math.abs(y-46)<3&&x>15&&x<145),
 'Circulo':sample((x,y)=>Math.abs(Math.hypot(x-80,y-46)-29)<4),
 'Logo':sample((x,y)=>x>=30&&x<130&&y>=12&&y<80&&!(x>=47&&x<113&&y>=26&&y<66))
};
const opts={threshold:128,invert:false,minArea:0},makeMask=r=>rasterInkMask(r,80,46,opts);
const model=p=>dxfStockModel(prepareDXFDrawing(p,{unit:'mm',thickness:4,name:'ink.png'}));
const tool={tool:'vbit',diameter:6,flute:6,vAngle:60,tipDiameter:0,feed:600,plunge:120,rpm:12000,step:1,top:0,depth:.4,safe:5,allowance:0,direction:'x',areaMode:'dxf-profile',operation:'trace',resolution:.1,marginX:0,marginY:0,originRef:'stock',originPoint:0,originZ:'stock-top'};
for(const [name,raster] of Object.entries(fixtures)){
 const mask=makeMask(raster),center=skeletonizeInk(mask,.2),m=model(center),paths=dxfPaths(m.dxf);
 const expected={Assinatura:2,Curva:1,Cruzamento:4,Circulo:1,Logo:1}[name];
 assert.equal(paths.length,expected,name);assert.ok(paths.every(p=>p.kind===(['Circulo','Logo'].includes(name)?'closed':'open')),name);
 const cut=generate(m,{...tool,dxfProfileIds:paths.map(p=>p.id)});
 assert.equal(cut.paths.length,expected,name);
 if(name==='Curva'){
  for(const edge of center.segments)assert.ok(stroke(edge.a[0]*2,height-edge.a[1]*2,curve,2.5),'center of curved stroke');
 }
 if(name==='Circulo')for(const {a} of center.segments)assert.ok(Math.abs(Math.hypot(a[0]-40,a[1]-23)-14.5)<.6);
 if(name==='Cruzamento'){
  assert.equal(skeletonizeInk(mask,20).vectorPaths.length,4,'crossings survive even a large pruning threshold');
  const ends=center.vectorPaths.flatMap(p=>[center.segments[p.first].a,center.segments[p.first+p.count-1].b]);
  assert.equal(ends.filter(([x,y])=>Math.hypot(x-40,y-23)<1).length,4);
 }
 if(['Logo','Circulo'].includes(name)){
  const outline=model(outlineInkMask(mask));
  assert.equal(vcarveRegions(outline.dxf,[0])[0].holes.length,1);
  assert.throws(()=>vcarveRegions(m.dxf,[0]),/Trace/);
 }
 console.log(name,expected,paths[0].kind,center.segments.length,'segments');
}
const noise=sample((x,y)=>x>10&&x<130&&Math.abs(y-50)<2||Math.abs(x-80)<1&&y>42&&y<50);
const uncut=skeletonizeInk(makeMask(noise),0),clean=skeletonizeInk(makeMask(noise),5);
assert.equal(uncut.pruned.length,0);assert.equal(clean.pruned.length,1);assert.equal(clean.vectorPaths.length,1);
const separated=sample((x,y)=>x>10&&x<40&&y>15&&y<19||x>40&&x<70&&y>19&&y<23);
assert.equal(skeletonizeInk(makeMask(separated)).vectorPaths.length,2,'diagonally touching ink retains distinct components');
const dotted=sample((x,y)=>x>15&&x<50&&y>43&&y<46||x>80&&x<82&&y>43&&y<45);
assert.equal(skeletonizeInk(makeMask(dotted)).dots,1);
const dark=fixtures.Logo,original=Uint8Array.from(dark.tones);
const bands=simplifyPhotoTones(dark,{levels:2,band:0,smoothing:4,contrast:1,pivot:128});
assert.deepEqual(dark.tones,original);assert.equal(bands.alpha,dark.alpha);
assert.equal(vcarveRegions(model(outlineInkMask(makeMask(bands))).dxf,[0])[0].holes.length,1);
const ramp={width:4,height:1,tones:Uint8Array.of(16,86,167,232),alpha:Uint8Array.of(255,255,255,255)};
for(let band=0;band<4;band++){
 const r=simplifyPhotoTones(ramp,{levels:4,band,smoothing:0,contrast:1,pivot:128});
 assert.deepEqual([...r.tones].map(n=>n===0),[0,1,2,3].map(i=>i===band));
}
const edge={width:5,height:1,tones:Uint8Array.of(8,8,220,220,0),alpha:Uint8Array.of(255,255,255,255,0)};
const settings={levels:2,band:0,smoothing:8,contrast:1,pivot:128};
assert.deepEqual([...simplifyPhotoTones(edge,settings).tones].slice(0,4),[0,0,255,255]);
const mid={width:1,height:1,tones:Uint8Array.of(120),alpha:Uint8Array.of(255)};
assert.notEqual(simplifyPhotoTones(mid,settings).tones[0],simplifyPhotoTones(mid,{...settings,contrast:2}).tones[0]);
assert.notEqual(simplifyPhotoTones(mid,settings).tones[0],simplifyPhotoTones(mid,{...settings,pivot:100}).tones[0]);
const narrow=makeMask(fixtures.Curva);
assert.ok(narrowInkPixels(narrow,8).reduce((s,x)=>s+x)>narrowInkPixels(narrow,.1).reduce((s,x)=>s+x));
console.log('PASS shared ink, transparent holes, selected tone, medial paths, crossings, separated strokes, spur pruning, physical tip estimate and Trace generation.');

if(process.argv[2]){
 // PNG examples use the same raster samples as the geometry assertions.
 const {deflateSync}=await import('node:zlib'),fs=await import('node:fs'),path=await import('node:path');
 const chunk=(name,data)=>{
  const type=Buffer.from(name),b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);type.copy(b,4);data.copy(b,8);
  let crc=0xffffffff;for(const v of b.subarray(4,-4)){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  b.writeUInt32BE((crc^0xffffffff)>>>0,b.length-4);return b;
 };
 fs.mkdirSync(process.argv[2],{recursive:true});
 for(const [name,r] of Object.entries(fixtures)){
  const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;
  const rows=Buffer.alloc(height*(1+4*width));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)rows[y*(1+4*width)+1+4*x+3]=r.alpha[y*width+x];
  fs.writeFileSync(path.join(process.argv[2],name+'.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]));
 }
}
