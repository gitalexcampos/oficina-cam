import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {detectCavity} from '../../src/cam/3d/cavity.js';
import {generate,gcode} from '../../src/cam/engine.js';

const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(script);
const marker='const workerURL=URL.createObjectURL(new Blob([',start=script.indexOf(marker),workerStart=start+marker.length,workerEnd=script.indexOf('],{type:"text/javascript"}));',workerStart);
assert.ok(start>0&&workerEnd>workerStart);
const portable=new Function(script.slice(0,start)+'return {detectCavity,createCavityGeometry,selectedCavities,generate,gcode,snapshotOperationResult};')();
let selection,result,error;const target={postMessage(message){if(message.error)error=message.error;if(message.cavity)selection=message.cavity;if(message.result)result=message.result;}};
new Function('self',JSON.parse(script.slice(workerStart,workerEnd)))(target);
const run=data=>{selection=result=error=null;target.onmessage({data});};
// Analytic source fixture is extracted without running the test suite again.
const fixture=fs.readFileSync(new URL('../auto/3d/multi-cavity.test.mjs',import.meta.url),'utf8'),setup=fixture.slice(fixture.indexOf('function multiHeightSolid'),fixture.indexOf('// Fixtures end.'));
const {multiPocketModel}=new Function(setup+'return {multiPocketModel};')(),model=multiPocketModel(),areaCavities=[];
for(const seed of [{x:4.5,y:5},{x:21.5,y:5}]){
 run({task:'select-cavity',model,seed});assert.equal(error,null);const expected=detectCavity(model,seed);assert.deepEqual(selection,expected);areaCavities.push(selection);
}
assert.deepEqual(portable.selectedCavities({areaCavities}),areaCavities);
assert.deepEqual(portable.selectedCavities({areaCavity:areaCavities[0]}),[areaCavities[0]]);
const geometry=portable.createCavityGeometry(model,{areaCavities});
assert.ok(geometry.query(4.5,5).distance>0&&geometry.query(21.5,5).distance>0);assert.ok(geometry.query(15,10).distance<0);assert.ok(geometry.query(7.5,10).distance<0);assert.ok(geometry.query(24.5,10).distance<0);
assert.ok(geometry.segmentClearance([5,5],[27,5])<=0);
const base={tool:'flat',diameter:1,flute:12,step:.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:5,depth:3,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',areaMode:'cavity',areaCavities,areaFaces:[],meshTolerance:.1,faceZ:-2,faceExtension:1,facePattern:'zigzag',contourPasses:2,contourHeight:'surface',adaptiveLoad:.4,adaptiveFineStep:0,adaptiveHelixDiameter:.6,adaptiveRampAngle:3,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];
for(const [operation,meshMode] of cases){
 const p={...base,operation,meshMode},source=generate(model,p);run({model,p});assert.equal(error,null);
 assert.deepEqual(result,source,'embedded worker parity for '+operation);assert.equal(portable.gcode(result),gcode(source));
 const saved=portable.snapshotOperationResult(result);assert.deepEqual(saved.p.areaCavities,areaCavities);assert.notEqual(saved.p.areaCavities,areaCavities);
 if(operation==='contours2d')assert.equal(result.contours.zs.length,2,'the two automatic opening heights survive packaging');
 counts.push({operation,points:result.paths.reduce((n,row)=>n+row.length,0)});
}
run({model,p:{...base,operation:'parallel',meshMode:'adaptive',areaCavities:[],areaCavity:areaCavities[0]}});
assert.equal(result,null);assert.match(error,/cavidade|selecion/i,'clearing all cavities does not restore the old single selection');
const openingFixture=fs.readFileSync(new URL('../auto/3d/cavity-openings.test.mjs',import.meta.url),'utf8'),openingSetup=openingFixture.slice(openingFixture.indexOf('function openingSolid'),openingFixture.indexOf('// Fixtures end.'));
const {openPocket}=new Function(openingSetup+'return {openPocket};')(),openModel=openPocket(true);
run({task:'select-cavity',model:openModel,seed:{x:25,y:15}});assert.equal(error,null);const openSelection=selection;
assert.deepEqual(openSelection,detectCavity(openModel,{x:25,y:15}));assert.equal(openSelection.clippedToModelBounds,true);assert.ok(Math.abs(openSelection.planeZ)<.0001);
for(const operation of ['contours2d','adaptive3d']){
 const p={...base,operation,meshMode:'adaptive',depth:2,areaCavities:[openSelection]},source=generate(openModel,p);run({model:openModel,p});assert.equal(error,null);assert.deepEqual(result,source);assert.equal(portable.gcode(result),gcode(source));
}
assert.ok(script.includes('areaCavities'));assert.match(html,/<option value="cavity">/);
console.log('PASS: portable multiple-cavity detection, preserved islands and disconnected union, all five calculation strategies/full NC parity, separate automatic contour Z values, snapshot isolation, empty-selection rejection and complete openings with exterior channels. '+JSON.stringify(counts));
