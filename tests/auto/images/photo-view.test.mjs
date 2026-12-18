import assert from 'node:assert/strict';
import {photoEnvelope,paintPhotoMask} from '../../../src/images/photo-view.js';
import {photoGrooveStock} from '../../../src/images/photo-wood.js';
import {removeSweep} from '../../../src/simulation/simulation.js';
import {photoEncode,photoMachiningPaths} from '../../../src/images/photo-vcarve.js';

const cutter={tool:'vbit',vAngle:90,diameter:6,tipDiameter:0,flute:6};
function sample(paths,u,v,pitch=1,tool=cutter,scale=100){
 const image={width:1,height:1,data:new Uint8ClampedArray(4)};
 paintPhotoMask(photoEnvelope({paths},tool),image,u-.5/scale,v-.5/scale,scale,pitch);
 return image.data[3]/255;
}
const near=(observed,expected)=>assert.ok(Math.abs(observed-expected)<=.5/255+1e-8,observed+' vs. '+expected);
const pass=(y,z=-.2)=>[[1,y,z],[9,y,z]];
const row=pass(3),reversed=row.slice().reverse();
near(sample([row],5,-3),.4);
near(sample([row,reversed,row],5,-3),.4);
near(sample([row,pass(3.1)],5,-3),.5);
near(sample([pass(2.8,-.05),pass(3.2,-.05),pass(3.3,-.6)],5,-3),.8);
near(sample([row],5,-3,0),1);
near(sample([row],5,-3.2,0),.5);
near(sample([row],5,-3.4,0),0);
near(sample([row],.88,-3),.32); // Rounded end cap.
near(sample([[[1,3,-.1],[2,3,-.5]]],1.5,-3),.6/Math.sqrt(1-.4**2));
near(sample([[[1,3,-.1],[1.1,3,-.5]]],1,-3),2*Math.sqrt(.5**2-.1**2));
near(sample([[[1,3,-.1],[2,3,-.1]],[[5,3,-.1],[6,3,-.1]]],3,-3),0);
near(sample([pass(3,0)],5,-3,1,{...cutter,tipDiameter:.4}),0);
near(sample([row],5,-3,1,{...cutter,tipDiameter:.4}),.8);

// Validate orientation and the exact active depth after NC rounding.
const angle=37*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
const diagonal=row.map(([x,y,z])=>[x*c-y*s,x*s+y*c,z]);
near(sample([diagonal],5,-3),.4);
near(sample([diagonal.slice().reverse()],5,-3),.4);
const photo={sourceWidth:2,sourceHeight:2,cols:2,rows:2,widthMM:10,crop:{x:0,y:0,w:2,h:2},
 pixels:photoEncode(Uint8Array.from([0,255,0,255,0,255,0,255])),contrast:1,invert:false,angle:0,spacing:1};
const plan=photoMachiningPaths({...cutter,depth:.00399,photo});
near(sample(plan.paths,5,-5,.02),.3);
assert.deepEqual(photoEnvelope({paths:[]},cutter).lines,[]);
console.log('PASS Photo viewport: disc tangents, round caps, opaque union, mask gaps, pass orientation and NC rounding.');

// Compare the overhead renderer's analytical V envelope to independent
// stock removal, including an off-centre crop, flat tips and reversing cuts.
let samples=0,maxError=0;
for(const degrees of [0,37,90,-61])for(const [tipDiameter,vAngle] of [[0,90],[.1,60],[.35,30]]){
 const tool={...cutter,tipDiameter,vAngle};
 const a=degrees*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
 const paths=[
  [[-1.2,0,-.5],[-.3,0,-.06],[.25,0,-.06],[.28,0,-.73],[1.3,0,-.2]],
  [[1.1,.46,-.1],[0,.46,-.6],[-.5,.46,-.05]],
  [[-.8,.46,-.15],[-1.1,.46,-.32]]
 ].map(row=>row.map(([x,y,z])=>[5+cs*x-sn*y,3+sn*x+cs*y,z]));
 const region={nx:73,ny:64,x0:3.53,y0:1.9,dx:.041,dy:.038,bottom:-3};
 const stock=photoGrooveStock(photoEnvelope({paths},tool),tool,region);
 const reference={...region,heights:new Float64Array(region.nx*region.ny),maxInitialHeight:0,removed:0};
 for(const row of paths)for(let i=1;i<row.length;i++)removeSweep(reference,row[i-1],row[i],tool);
 assert.ok(reference.removed>0);
 for(let i=0;i<stock.heights.length;i++){
  maxError=Math.max(maxError,Math.abs(stock.heights[i]-reference.heights[i]));
  samples++;
 }
}
assert.ok(maxError<.000001,'V preview vs simulation error in mm: '+maxError);
console.log('PASS Photo stock vs simulation:',samples,'samples, max error',maxError,'mm');
