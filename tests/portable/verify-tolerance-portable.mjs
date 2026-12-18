import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {generate,gcodeLines} from '../../src/cam/engine.js';
import {demoContours2D} from '../../src/cam/2d/contours-2d.js';

const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(script);
const marker='const workerURL=URL.createObjectURL(new Blob([',start=script.indexOf(marker)+marker.length,end=script.indexOf('],{type:"text/javascript"}));',start),worker=JSON.parse(script.slice(start,end));
let embedded;const target={postMessage(data){if(data.error)throw Error(data.error);if(data.result)embedded=data.result;}};
new Function('self',worker)(target);
const triangles=[],height=x=>-4+4*Math.max(0,1-Math.abs(x-6)/4);
for(let x=0;x<12;x++){const a=[x,0,height(x)],b=[x+1,0,height(x+1)],c=[x+1,8,height(x+1)],d=[x,8,height(x)];triangles.push([...a,...b,...c],[...a,...c,...d]);}
const model={size:[12,8,4],triangles},base={operation:'parallel',tool:'flat',diameter:2,flute:20,taperAngle:5,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.1,marginX:1,marginY:1,top:1,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1};
const cases=[...['flat','ball','tapered-ball'].map(tool=>({model,p:{...base,tool}})),{model,p:{...base,operation:'rough'}},{model,p:{...base,operation:'face',faceZ:0,faceExtension:1,facePattern:'zigzag'}},{model,p:{...base,operation:'face',faceZ:0,faceExtension:1,facePattern:'zigzag',areaMode:'faces',areaFaces:triangles.map((_,i)=>i)}},{model:demoContours2D(),p:{...base,operation:'contours2d',areaMode:'silhouette',contourPasses:2,contourHeight:'surface'}}];
const rows=[];
for(const {model,p} of cases){embedded=null;target.onmessage({data:{model,p}});const source=generate(model,p);assert.ok(embedded?.paths?.length);assert.deepEqual(embedded,source,'portable/source parity for '+p.operation+'/'+p.tool+'/'+p.areaMode);assert.deepEqual([...gcodeLines(embedded)],[...gcodeLines(source)]);assert.equal(embedded.mesh.mode,'adaptive');rows.push({operation:p.operation,tool:p.tool,area:p.areaMode,points:embedded.paths.reduce((n,row)=>n+row.length,0)});}
const version=JSON.parse(fs.readFileSync(new URL('../../package.json',import.meta.url),'utf8')).version;
assert.equal(html.match(/<meta name="application-version" content="([^"]+)"/)?.[1],version,'the portable must identify the complete package version');
console.log('PASS: portable HTML syntax, all four new tolerance strategies, three cutter profiles, selected facing, metadata and full Mach3 export match source. '+JSON.stringify(rows));
