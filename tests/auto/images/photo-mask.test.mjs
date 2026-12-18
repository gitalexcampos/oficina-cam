import assert from 'node:assert/strict';
import {photoMaskLimits} from '../../../src/images/photo-mask.js';
import {photoEncode,photoMachiningPaths} from '../../../src/images/photo-vcarve.js';

const tool={tool:'vbit',flute:4,diameter:6,vAngle:60,tipDiameter:.44,depth:.6};
const slope=Math.tan(tool.vAngle*Math.PI/360);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`);
function pixels(cols,rows,alpha,tone=0){
 const bytes=new Uint8Array(2*cols*rows);
 for(let i=0;i<cols*rows;i++){
  bytes[2*i]=tone;
  bytes[2*i+1]=alpha(i%cols,Math.floor(i/cols));
 }
 return bytes;
}

// Luminance and nonzero opacity affect depth, never the hard mask.
for(const tone of [0,255]){
 const bytes=pixels(9,7,x=>[255,128,1][x%3],tone);
 assert.equal(photoMaskLimits(bytes,9,7,8,6,tool),null);
}
assert.deepEqual(photoMaskLimits(new Uint8Array(16),4,2,1,1,tool),new Float64Array(8));

// Compare the linear transform against exhaustive point-to-rectangle distances.
// Include empty rows, single masked corners, ties and unequal grid spacings.
const seeds=[[0,0],[4,0],[2,3],[7,5],[10,8],[3,8]];
for(const [dx,dy] of [[.37,1.12],[1.03,.21],[.79,.79]]){
 const bytes=pixels(11,9,(x,y)=>seeds.some(([a,b])=>a===x&&b===y)?0:x%2?1:255,255);
 const limits=photoMaskLimits(bytes,11,9,10*dx,8*dy,tool);
 const distance=(x,y)=>Math.min(...seeds.map(([a,b])=>Math.hypot(Math.max(0,Math.abs(x-a)-.5)*dx,Math.max(0,Math.abs(y-b)-.5)*dy)));
 assert.ok(limits instanceof Float64Array);
 for(let y=0;y<9;y++)for(let x=0;x<11;x++){
  const d=distance(x,y);
  near(limits[11*y+x],Math.max(0,(d-Math.hypot(dx,dy)/2-tool.tipDiameter/2-.001)/slope-.005));
 }
 // Probe the interiors too, including both sides of each half-cell boundary.
 for(let y=0;y<8;y++)for(let x=0;x<10;x++){
  const k=11*y+x;
  for(const u of [.15,.499999,.5,.86])for(const v of [.12,.49,.500001,.9]){
   if(!limits[k+Math.round(u)+11*Math.round(v)])continue;
   const z=(1-v)*((1-u)*limits[k]+u*limits[k+1])+v*((1-u)*limits[k+11]+u*limits[k+12]);
   assert.ok(tool.tipDiameter/2+(z+.005)*slope+.001<=distance(x+u,y+v)+1e-10);
  }
 }
}

// A one-pixel transparent stripe must survive the complete interpolated,
// simplified and NC-rounded path, including the flat at the end of a V-bit.
const cols=55,rows=31,widthMM=18.617,dx=widthMM/(cols-1);
const stripe=pixels(cols,rows,x=>x===27?0:255);
const height=widthMM*rows/cols;
const nominal=photoMaskLimits(stripe,cols,rows,widthMM,height,tool);
const errors={zError:.04,tipError:.02,protect:true};
const protectedLimits=photoMaskLimits(stripe,cols,rows,widthMM,height,{...tool,photo:{finish:errors}});
near(nominal[24]-protectedLimits[24],errors.zError+errors.tipError/(2*slope));
assert.equal(protectedLimits[26],0);
for(const mode of ['p1','p2'])for(const angle of [0,45])for(const tipDiameter of [0,.44]){
 const finish={version:1,mode,lock:'spacing',reserve:.1,...errors,minDepth:.06,filter:true};
 const photo={sourceWidth:cols,sourceHeight:rows,crop:{x:0,y:0,w:cols,h:rows},widthMM,cols,rows,
  pixels:photoEncode(stripe),angle,spacing:1.35,contrast:1,invert:false,finish};
 const plan=photoMachiningPaths({...tool,tipDiameter,photo});
 const sides=new Set();
 let nearest=Infinity;
 for(const path of plan.paths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  assert.ok((a[0]-widthMM/2)*(b[0]-widthMM/2)>0,'pass crosses the stripe');
  for(let k=0;k<=12;k++){
   const t=k/12,x=((1-t)*Math.round(1000*a[0])+t*Math.round(1000*b[0]))/1000;
   const depth=-((1-t)*a[2]+t*b[2]);
   if(depth<=0)continue;
   sides.add(Math.sign(x-widthMM/2));
   const clearance=Math.abs(x-widthMM/2)-dx/2;
   const radius=(tipDiameter+finish.tipError)/2+(depth+finish.zError)*slope;
   assert.ok(clearance>=radius,`${mode}, ${angle}°, tip ${tipDiameter}: ${clearance} < ${radius}`);
   nearest=Math.min(nearest,clearance);
  }
 }
 assert.equal(sides.size,2);
 assert.ok(nearest<1.5,'preserve cuts near both sides of the stripe');
}
console.log('PASS Photo mask: alpha, anisotropic cell edges, oblique and horizontal paths, NC rounding and V-bit clearance.');
