import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {parseSTL,generate} from '../../src/cam/engine.js';

// Optional: STL path, HTML path, then a result/report from a separately
// validated source run. Reusing that reference avoids calculating it twice.
const html=fs.readFileSync(process.argv[3]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];
new vm.Script(script);
const marker='const workerURL=URL.createObjectURL(new Blob([';
const start=script.indexOf(marker)+marker.length;
const end=script.indexOf('],{type:"text/javascript"}));',start);
const worker=JSON.parse(script.slice(start,end));
const fixture=fs.readFileSync(new URL('../auto/adaptive/adaptive-capacity.test.mjs',import.meta.url),'utf8');
const setup=fixture.slice(fixture.indexOf('function largePyramid'),fixture.indexOf('const before='));
let {model,p}=new Function(setup+'return {model:largePyramid(),p};')();
if(process.argv[2]){
 const data=fs.readFileSync(process.argv[2]);model=parseSTL(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
 p={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:.2,marginX:3,marginY:3,top:1,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:3,adaptiveRampAngle:2};
}
if(process.argv.includes('--adaptive'))p={...p,meshMode:'adaptive',meshTolerance:.1};
let result;
const workerSelf={postMessage(data){if(data.error)throw Error(data.error);if(data.result)result=data.result;}};
new Function('self',worker)(workerSelf);
workerSelf.onmessage({data:{model,p}});
const saved=process.argv[4]&&!process.argv[4].startsWith('--')?JSON.parse(fs.readFileSync(process.argv[4],'utf8')):null;
const reference=saved?(saved.result??saved):generate(model,p),expectedPoints=reference.paths.reduce((n,row)=>n+row.length,0);
assert.deepEqual(reference.p,p,'saved comparison must use exactly the same machining settings');
assert.deepEqual(reference.modelSize,model.size);
assert.ok(expectedPoints>0);
assert.deepEqual(result.paths,reference.paths,'the portable worker must retain the complete source trajectory');
assert.deepEqual(result.pathFeeds,reference.pathFeeds);
assert.deepEqual(result.pathEntryHeights,reference.pathEntryHeights);
assert.deepEqual(result.pathContinuations,reference.pathContinuations);
assert.deepEqual(result.origin,reference.origin);
assert.deepEqual(result.adaptive3d.levels,reference.adaptive3d.levels);
assert.deepEqual(result.adaptive3d.mesh,reference.adaptive3d.mesh);
if(p.meshMode==='adaptive')assert.equal(result.adaptive3d.mesh.mode,'adaptive');
assert.equal(result.adaptive3d.strategy,'contour');
assert.equal(result.adaptive3d.mainLayers,process.argv[2]?5:3);
if(process.argv[2])assert.equal(result.adaptive3d.levels.length,46);
const version=JSON.parse(fs.readFileSync(new URL('../../package.json',import.meta.url),'utf8')).version;
assert.equal(html.match(/<meta name="application-version" content="([^"]+)"/)?.[1],version,'the portable must identify the complete package version');
assert.ok(script.includes('sim.currentSegment'));
assert.ok(!script.includes('sim.plan.segments['));
console.log('PASS: portable HTML syntax and embedded worker calculate all '+expectedPoints+' points / '+result.adaptive3d.levels.length+' scheduled heights.');
