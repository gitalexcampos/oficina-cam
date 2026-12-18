import {runtimeSource} from '../../../scripts/build/sources.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createRotaryRenderer} from '../../../src/cam/rotary/rotary-renderer.js';
import * as helpers from '../../../src/simulation/stock-materials.js';

// A mock Canvas 2D target exercises the same fallback used on WebGL loss.
const canvas=()=>({
 getContext(kind){
  if(kind==='webgl2')return null;
  return {
   createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
   putImageData:image=>this.image=image
  };
 }
});
const r=createRotaryRenderer({...helpers,makeCanvas:canvas});
const v={nx:24,ny:16,nz:12,dx:1,dy:1,dz:1,x0:-12,y0:-8,z0:-6,cells:new Uint8Array(24*16*12).fill(1),revision:0};
let pixel;
const ctx={drawImage({image},x,y){
 pixel=(i,j)=>Array.from(image.data.slice(4*((j-y)*image.width+i-x),4*((j-y)*image.width+i-x)+4));
}};
const top=([x,y,z])=>[24+x,24-y,z];
const side=([x,y,z])=>[24+x,24+z,y];
const bottom=([x,y,z])=>[24+x,24+y,-z];
const draw=(project,rotation=0,material='default')=>assert(r.draw(ctx,v,project,48,48,{rotation,material}));
draw(top);
assert.equal(r.getStats().backend,'cpu');
assert.equal(pixel(24,24)[3],255);
assert.equal(pixel(12,16)[3],255);
assert.equal(pixel(11,16)[3],0);
// A through slot, then a narrow lip on the far side.
for(let k=0;k<12;k++)for(let j=6;j<10;j++)for(let i=12;i<14;i++)v.cells[i+24*(j+16*k)]=0;
v.revision++;
const before=v.cells.slice();
for(const [project,angle] of [[top,0],[bottom,Math.PI]]){
 draw(project,angle);
 assert.equal(pixel(24,24)[3],0);
 assert.equal(pixel(23,24)[3],255);
}
draw(side,Math.PI/2);assert.equal(pixel(24,24)[3],255);
assert.equal(pixel(24,17)[3],0);
const gray=pixel(24,24);
draw(side,Math.PI/2,'walnut');
assert.notDeepEqual(pixel(24,24),gray);
assert.deepEqual(v.cells,before,'display cannot edit the solid');
v.cells[12+24*7]=1;v.revision++;
draw(top);assert.equal(pixel(24,24)[3],255,'one cell on the far wall still masks the ray');
r.clear();draw(top);assert.equal(pixel(25,24)[3],0);
assert.equal(r.draw(ctx,{...v,cells:new Uint8Array(1)},top,48,48),false);
console.log('PASS: volumetric Canvas fallback, underside, 90 degree silhouette, through slot, one-cell occluder, materials and reset.');

// Optional offline GPU integration: node tests/auto/rotary/rotary-renderer.test.mjs --edge
if(process.argv.includes('--edge')){
 const {chromium}=createRequire(import.meta.url)('playwright-core');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({offline:true});
  const files=['rotary-renderer','stock-materials','rotary-volume'].map(name=>runtimeSource(name+'.js'));
  const result=await page.evaluate(async sources=>{
   const [{createRotaryRenderer},materials,{createRotaryVolume}]=await Promise.all(sources.map(source=>
    import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})))));
   const canvas=document.createElement('canvas');canvas.width=400;canvas.height=300;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const v=createRotaryVolume({length:50,width:34,height:24,shape:'box'},'detail');
   const r=createRotaryRenderer(materials);
   const at=(u,v)=>[...ctx.getImageData(u,v,1,1).data];
   const draw=(rotation=0,material='default')=>{
    const s=Math.sin(rotation),c=Math.cos(rotation);
    ctx.clearRect(0,0,400,300);
    r.draw(ctx,v,([x,y,z])=>[200+x*5,150-(y*c-z*s)*5,y*s+z*c],400,300,{rotation,material});
    return at(200,150);
   };
   const before=draw();
   for(let k=0;k<v.nz;k++)for(let j=48;j<88;j++)for(let i=80;i<120;i++)v.cells[i+v.nx*(j+v.ny*k)]=0;
   v.dirty={x0:80,y0:48,z0:0,x1:120,y1:88,z1:v.nz};v.revision++;
   const front=draw(),back=draw(Math.PI),side=draw(Math.PI/2),wood=draw(.65,'walnut');
   const outside=at(0,0);
   v.reset();const reset=draw();
   return {stats:r.getStats(),before,front,back,side,wood,outside,reset};
  },files);
  assert.equal(result.stats.backend,'webgl2',result.stats.reason);
  for(const label of ['front','back','outside'])assert.equal(result[label][3],0,label);
  for(const label of ['before','side','wood','reset'])assert.equal(result[label][3],255,label);
  assert.notDeepEqual(result.wood,result.side);
  assert.deepEqual(result.before,result.reset);
  console.log('PASS: offline WebGL2 rays, dirty 3D texture upload, through hole from both sides, rotation, grain and reset.');
 }finally{await browser.close();}
}
