import assert from 'node:assert/strict';
import {photoEnvelope,paintPhotoMask} from './dist/photo-view.js';
import {photoEncode,photoMachiningPaths} from './dist/photo-vcarve.js';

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
