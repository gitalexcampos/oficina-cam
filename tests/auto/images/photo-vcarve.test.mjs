import assert from 'node:assert/strict';
import {photoBlock,photoEncode,photoPaths,PHOTO_TOLERANCE} from '../../../src/images/photo-vcarve.js';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const stock=photoBlock(20,10,4);
const base={tool:'vbit',diameter:6,vAngle:60,tipDiameter:0,flute:4,flutes:2,operation:'photo',areaMode:'stock',
 direction:'x',safe:5,depth:1,feed:500,plunge:100,rpm:12000,resolution:.2,allowance:0,marginX:0,marginY:0,top:0,step:1,limitTopRef:'stock-top',limitBottomRef:'model-bottom'};
function raster(color,settings={}){
 const cols=20,rows=10,bytes=new Uint8Array(cols*rows*2);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)bytes.set(color(x,y),(y*cols+x)*2);
 return {sourceWidth:cols,sourceHeight:rows,crop:{x:0,y:0,w:cols,h:rows},widthMM:20,cols,rows,pixels:photoEncode(bytes),angle:0,spacing:2,contrast:1,invert:false,...settings};
}
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} <> ${b}`);
const halfAlpha=raster(()=>[0,128]);near(-photoPaths({...base,photo:halfAlpha}).paths[0][0][2],128/255);
const gradient=raster(x=>[x*10,255]);
for(const invert of [false,true]){
 const p={...base,photo:{...gradient,invert}},plan=photoPaths(p);
 for(const row of plan.paths){assert.equal(row.length,2);for(const [x,y,z] of row){const tone=x/20*190/255;near(-z,invert?tone:1-tone);near((y-5)/2,Math.round((y-5)/2));}}
}
const diagonal=raster((x,y)=>[(x*y)%2*240,255],{angle:37});
for(const row of photoPaths({...base,photo:diagonal}).paths){
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i];near((b[1]-a[1])/(b[0]-a[0]),Math.tan(37*Math.PI/180),1e-7);
  for(const t of [.2,.5,.8]){
   const u=(a[0]+t*(b[0]-a[0]))*19/20,v=(1-(a[1]+t*(b[1]-a[1]))/10)*9,j=Math.floor(u),k=Math.floor(v);
   const fx=u-j,fy=v-k;
   const expected=(1-fx)*(1-fy)*(1-(j*k)%2)+fx*(1-fy)*(1-((j+1)*k)%2)+(1-fx)*fy*(1-(j*(k+1))%2)+fx*fy*(1-((j+1)*(k+1))%2);
   near(-a[2]-t*(b[2]-a[2]),1-(1-expected)*240/255,PHOTO_TOLERANCE+1e-8);
  }
 }
}
const split=raster(x=>[0,x>=7&&x<=12?0:255]);
for(const tipDiameter of [0,.4]){
 const p={...base,tipDiameter,photo:split},plan=photoPaths(p),radius=cutterProfile(p).radiusAtHeight(1);
 near(plan.maxWidth,tipDiameter+2*Math.tan(Math.PI/6));assert.equal(plan.paths.length,10);
 for(const row of plan.paths)for(const [x,y,z] of row){assert.ok(x>=radius&&20-x>=radius&&y>=radius&&10-y>=radius);assert.ok(z<=0&&z>=-1);assert.ok(x<8||x>12);}
 const r=generate(stock,p),motion=motionPlan(r),moves=ncMotionRecords(gcode(r).split('\n')).moves;
 assert.equal(motion.segments.length,moves.length);
 for(const [i,s] of motion.segments.entries()){
  assert.equal(moves[i][0]==='G0',s.kind==='rapid');
  fromWork(moves[i].slice(1,4),r.origin).forEach((v,j)=>near(v,s.b[j],.00051));
  if(s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1]))near(Math.min(s.a[2],s.b[2]),p.safe);
 }
 const sim=new Simulation(r,{quality:'finish'});while(!sim.advance(sim.plan.duration,100000,Infinity)){}
 const {x0,y0,nx,ny,dx,dy,heights}=sim.stock,index=x=>Math.floor((x-x0)/dx);
 const strip=Array.from({length:ny},(_,i)=>[y0+(i+.5)*dy,heights[i*nx+index(3.5)]]);
 near(strip.filter(([y,z])=>Math.abs(y-5)<1&&z<0).length*dy,plan.maxWidth,dy+.001);
 for(let j=0;j<ny;j++)near(heights[j*nx+index(10)],0);
}
for(const gap of [[0,0],[255,255]]){
 const single=raster(x=>x===10?gap:[0,255]);
 const rows=photoPaths({...base,photo:single}).paths;
 assert.equal(rows.length,10);
 for(const row of rows)assert.ok(row.every(q=>q[0]<=10+1e-8)||row.every(q=>q[0]>=10.5*20/19-1e-8));
}
const uniform=raster(()=>[0,255]);assert.equal(photoPaths({...base,photo:{...uniform,invert:true}}).paths.length,0);
assert.ok(photoPaths({...base,photo:{...uniform,spacing:.5}}).maxWidth>.5);
for(const change of [{flute:.5},{vAngle:160},{tool:'flat'},{depth:0},{photo:{...uniform,spacing:.0001}},{photo:{...uniform,crop:{x:0,y:0,w:21,h:10}}}])assert.throws(()=>generate(stock,{...base,photo:uniform,...change}));
console.log('PASS Photo V-Carve: grayscale, inversion, oblique interpolation tolerance, disconnected transparency, tool limits, margins, overlap, sharp/flat widths, simulation and Mach3 motion parity.');
