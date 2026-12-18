import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {resolveOrigin} from '../../src/cam/engine.js';
import {createProgram} from '../../src/postprocessors/program.js';
import {simulationMotionSegments} from '../../src/simulation/simulation.js';
import {PATH_COLORS,motionDisplayParts,toolpathDisplay} from '../../src/ui/path-display.js';

const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)[1];
new vm.Script(script);
const marker='const workerURL=URL.createObjectURL(new Blob([',end=script.indexOf(marker);
assert.ok(end>0,'portable app must contain its embedded worker');
const portable=new Function(script.slice(0,end)+'return {PATH_COLORS,motionDisplayParts,toolpathDisplay,simulationMotionSegments};')();
assert.deepEqual(portable.PATH_COLORS,PATH_COLORS);
const p={operation:'adaptive3d',tool:'flat',diameter:2,flute:10,step:1,resolution:.5,feed:333,plunge:333,rpm:12000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const result={p,modelSize:[10,10,5],origin:resolveOrigin([10,10,5],p),paths:[[[3,3,0],[4,3,-1],[4,4,-2],[3,4,-2],[3,3,-2]],[[3,3,-2],[5,3,-2]],[[-4,5,-2],[14,5,-2]]],pathRampEnds:[2,0,0],pathContinuations:[false,true,false]};
const program=createProgram([{result,toolNumber:1},{result:{...result,pathRampEnds:[0,0,0]},toolNumber:1}]);
for(const item of [result,program]){
 assert.deepEqual([...portable.simulationMotionSegments(item)],[...simulationMotionSegments(item)]);
 for(const cap of [0,3,9,100000])assert.deepEqual(portable.toolpathDisplay(item,cap),toolpathDisplay(item,cap));
 for(const move of simulationMotionSegments(item))assert.deepEqual(portable.motionDisplayParts(move,item),motionDisplayParts(move,item));
}
console.log('PASS: portable HTML syntax, colors, ramp metadata, G54/combined streamed moves, exterior splitting and capped drawing match source.');
