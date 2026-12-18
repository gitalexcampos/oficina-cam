import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {detectCavity} from '../../src/cam/3d/cavity.js';
import {generate,gcode} from '../../src/cam/engine.js';

const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(script);
const marker='const workerURL=URL.createObjectURL(new Blob([',start=script.indexOf(marker),workerStart=start+marker.length,workerEnd=script.indexOf('],{type:"text/javascript"}));',workerStart);
assert.ok(start>0&&workerEnd>workerStart);
const portable=new Function(script.slice(0,start)+'return {detectCavity,createCavityGeometry,generate,gcode,snapshotOperationResult};')();
let selection,result;const target={postMessage(message){if(message.error)throw Error(message.error);if(message.cavity)selection=message.cavity;if(message.result)result=message.result;}};
new Function('self',JSON.parse(script.slice(workerStart,workerEnd)))(target);
// Reuse the independently defined analytic models, without executing tests.
const fixture=fs.readFileSync(new URL('../auto/3d/cavity-selection.test.mjs',import.meta.url),'utf8'),setup=fixture.slice(fixture.indexOf('function heightSolid'),fixture.indexOf('const boundsNear'));
const {pocket,twoLevelPockets}=new Function(setup+'return {pocket,twoLevelPockets};')();
const levels=twoLevelPockets();
for(const seed of [{x:7,y:10},{x:24,y:10},{x:24,y:10,z:-5}]){
 selection=null;target.onmessage({data:{task:'select-cavity',model:levels,seed}});const reference=detectCavity(levels,seed);
 assert.deepEqual(selection,reference,'portable selection worker must preserve the whole cavity chain');assert.deepEqual(portable.detectCavity(levels,seed),reference);
}
const model=pocket(),areaCavity=detectCavity(model,{x:7,y:7}),base={tool:'flat',diameter:1,flute:12,step:.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:5,depth:3,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',areaMode:'cavity',areaCavity,areaFaces:[],meshTolerance:.1,faceZ:-2,faceExtension:1,facePattern:'zigzag',contourPasses:2,contourHeight:'surface',adaptiveLoad:.4,adaptiveFineStep:0,adaptiveHelixDiameter:.6,adaptiveRampAngle:3,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];
for(const [operation,meshMode] of cases){
 const p={...base,operation,meshMode},source=generate(model,p);result=null;target.onmessage({data:{model,p}});
 assert.deepEqual(result,source,'embedded calculation worker parity for '+operation);assert.equal(portable.gcode(result),gcode(source));
 assert.deepEqual(portable.snapshotOperationResult(result).p.areaCavity,areaCavity);
 counts.push({operation,points:result.paths.reduce((n,row)=>n+row.length,0)});
}
assert.match(html,/<option value="cavity">/);assert.ok(script.includes('select-cavity'));
console.log('PASS: portable cavity selection worker, automatic/lower/manual openings, all five calculation strategies, preserved selection and full NC match source. '+JSON.stringify(counts));
