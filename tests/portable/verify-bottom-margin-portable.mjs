import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {normalize,generate,gcode,resolveOrigin} from '../../src/cam/engine.js';
import {stockBottom} from '../../src/geometry/stock.js';
import {createStock,Simulation} from '../../src/simulation/simulation.js';
import {createProgram} from '../../src/postprocessors/program.js';

const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)[1];
new vm.Script(script);
const marker='const workerURL=URL.createObjectURL(new Blob([',start=script.indexOf(marker),workerStart=start+marker.length,workerEnd=script.indexOf('],{type:"text/javascript"}));',workerStart);
assert.ok(start>0&&workerEnd>workerStart);
const portable=new Function(script.slice(0,start)+'return {generate,gcode,resolveOrigin,stockBottom,createStock,Simulation,createProgram};')();
let computed;const workerSelf={postMessage(message){if(message.error)throw Error(message.error);if(message.result)computed=message.result;}};
new Function('self',JSON.parse(script.slice(workerStart,workerEnd)))(workerSelf);
const model=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]);
const base={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1,resolution:.5,feed:800,plunge:150,rpm:10000,safe:10,depth:1,allowance:.1,marginX:0,marginY:0,top:1,direction:'x',originRef:'stock',originPoint:4,originZ:'stock-bottom',originAxis:'y-',faceZ:0,faceExtension:1,facePattern:'zigzag',meshTolerance:.1};
let comparisons=0,last;
for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face'])for(const bottomMargin of [0,2.5]){
 const p={...base,meshMode,operation,bottomMargin},source=generate(model,p);computed=null;workerSelf.onmessage({data:{model,p}});
 assert.deepEqual(computed,source,'worker/source parity for '+operation+'/'+meshMode+'/'+bottomMargin);
 assert.deepEqual(portable.generate(model,p),source);assert.equal(portable.gcode(source),gcode(source));assert.deepEqual(portable.resolveOrigin(model.size,p),resolveOrigin(model.size,p));assert.equal(portable.stockBottom(model.size,p),stockBottom(model.size,p));
 assert.deepEqual(portable.createStock(source),createStock(source));last=source;comparisons++;
}
const program=createProgram([{result:last,toolNumber:1},{result:last,toolNumber:1}]);assert.deepEqual(portable.createProgram(program.operations),createProgram(program.operations));
const a=new Simulation(program),b=new portable.Simulation(program);while(!a.advance(a.plan.duration,100000,Infinity)){}while(!b.advance(b.plan.duration,100000,Infinity)){}assert.deepEqual(a.stock,b.stock);
for(const id of ['marginX','marginY','top','bottomMargin']){const input=html.match(new RegExp('<input[^>]*id="'+id+'"[^>]*>'))?.[0];assert.ok(input,'portable contains '+id);assert.match(input,/\bvalue="0"/,'portable default is zero for '+id);}
console.log('PASS: portable syntax, zero margin defaults, lower stock, separate stock-base G54, '+comparisons+' worker/source operation results, full NC and cumulative simulation match source.');
