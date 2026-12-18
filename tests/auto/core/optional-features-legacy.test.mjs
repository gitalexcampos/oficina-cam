import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {generate,gcode} from '../../../src/cam/engine.js';

// Golden NC produced by the published 0.83 engine, main 12f1bf2252358f16,
// before optional REST, smoothing and reach-analysis work. No private model.
const model={size:[16,12,3],triangles:[[0,0,-3,16,0,-3,16,12,-3],[0,0,-3,16,12,-3,0,12,-3]]};
const base={tool:'flat',diameter:2,flute:12,reach:40,flutes:2,step:.5,resolution:.4,feed:1800,plunge:300,rpm:15000,safe:6,depth:1,allowance:.2,marginX:1,marginY:1,top:0,bottomMargin:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.05,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+',adaptiveLoad:.5,adaptiveFineStep:0,adaptiveHelixDiameter:.5,adaptiveRampAngle:3,contourHeight:'lower',faceExtension:0,profilePassMode:'multiple',profileWidth:0,profileRampAngle:2,profileTabs:false};
const expected={face:'5aa7917502c6197fc0f68db230b96d1e06e743957cb0cc45af6a91042c6cf3c3',rough:'44598799143254602b945a0daed1ab6c60e85f873682b6fcf34075890e7c86f9',adaptive3d:'9a430c8a5829f63b6b36d95e2d5fe769626ef49374bccd916c63a84355162eae',contours2d:'92ec2de4c0ab78d55a88ac5cf831cc58c39377d231c5591ca9c9d8ca1c3a840a',profile2d:'ccbc48947c787a5c0f83d8c751212148566fb915bada4fd1fd789683c6cf2020',parallel:'94215e0547a6b8505f66ce54b9acee4d2552cee6dd2bd7f10a294cbce48f5305'};
for(const [operation,hash] of Object.entries(expected)){
 const p={...base,operation,...(operation==='parallel'?{tool:'ball',direction:'y',allowance:0}:{}),...(['profile2d','contours2d'].includes(operation)?{areaMode:'silhouette',silhouetteSide:operation==='profile2d'?'outside':'inside'}:{})};
 const result=generate(model,p),code=gcode(result);
 assert.equal(createHash('sha256').update(code).digest('hex'),hash,operation+' retains published NC byte for byte');
 const disabled=generate(model,{...p,restMachining:false,smoothPath:false,smoothingTolerance:.01});
 assert.deepEqual(disabled.paths,result.paths);assert.equal(gcode(disabled),code,'explicitly disabled options preserve NC');
}
console.log('PASS: all six strategies retain byte-identical published 0.83 G-code with new options absent or disabled, including legacy parallel Y passes.');
