import assert from 'node:assert/strict';
import {gcode,gcodeLines,ncTextChunks,resolveOrigin,fromWork} from '../../../src/cam/engine.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';

const prior=process.env.OFICINA_NC_JS,globalPrior=process.env.OFICINA_ROUGHING_JS;
const Native=WebAssembly.Instance;
let calls=0,records=0;
WebAssembly.Instance=new Proxy(Native,{construct(target,args){
 const instance=Reflect.construct(target,args),k=instance.exports;
 if(!k.nc_init)return instance;
 return {exports:{...k,nc_write(n){
  assert(n<=1024);
  const length=k.nc_write(n);
  if(++calls%7===0)k.memory.grow(1);
  records+=n;
  return length;
 }}};
}});
function reference(fn){
 const before=calls;
 process.env.OFICINA_NC_JS='1';
 try{return fn();}finally{delete process.env.OFICINA_NC_JS;assert.equal(calls,before);}
}
const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500.0625,plunge:500.03125,rpm:12000,safe:10,
 depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,originAxis:'x+'};
const modelSize=[30,30,10],origin=resolveOrigin(modelSize,p);
const points=Array.from({length:6300},(_,i)=>[i/16,i%2?-.00025:0,-(i%40+.5)/1000]);
points[998]=points[997].slice();
points[999]=points[998].slice();
points[1000]=[.0625,-.0625,-.0005];
const feeds=points.map((_,i)=>[.00009,1.0055,1000.0625,1400.125][i%4]);
const paths=[points],pathArcs=[[]];
for(const [plane,[a,b,c]] of Object.entries({G17:[0,1,2],G18:[2,0,1],G19:[1,2,0]})){
 const row=Array.from({length:130},(_,i)=>{
  const angle=i/35,q=[];
  q[a]=11.000411+5*Math.cos(angle);q[b]=9.9999+5*Math.sin(angle);q[c]=1;
  return fromWork(q,origin);
 });
 const arcs=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
 assert(arcs.length);paths.push(row);pathArcs.push(arcs);
}
const result={p,modelSize,origin,paths,pathArcs,pathSegmentFeeds:[feeds]};
try{
 delete process.env.OFICINA_NC_JS;delete process.env.OFICINA_ROUGHING_JS;
 const expected=[];
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const options={postProcessor},before=calls;
  const baseline=reference(()=>gcode(result,options));
  const output=gcode(result,options);
  assert(calls>before);assert.equal(output,baseline);
  assert.equal([...ncTextChunks(gcodeLines(result,options),137)].join(''),baseline);
  assert.match(output,/X0\.063 Y-0\.063 Z-0\.001/);
  assert.match(output,/F0\.001/);assert.match(output,/Y-0\.000/);
  for(const plane of ['G18','G19'])assert(output.includes('\n'+plane+'\n'));
  const entry={result,name:'Mixed',toolNumber:1},program=createProgram([entry,{...entry,name:'Again'}]);
  assert.equal(programGcode(program,options),reference(()=>programGcode(program,options)));
  expected.push(baseline);
 }
 // An abandoned or interleaved export must never change another iterator.
 const other={...result,p:{...p,feed:2800},origin:{...origin,position:[14.125,-10,3.5]}};
 const iterator=gcodeLines(result),second=gcodeLines(other,{postProcessor:'linuxcnc'}),a=[],b=[];
 for(let i=0;i<2400;i++){a.push(iterator.next().value);b.push(second.next().value);}
 assert.equal([...a,...iterator].join('\n'),expected[0]);
 assert.equal([...b,...second].join('\n'),reference(()=>gcode(other,{postProcessor:'linuxcnc'})));
 for(const postProcessor of ['linuxcnc','grbl']){
  const invalid={...result,paths:[[...points,[1e50,2,3]]]};
  assert.throws(()=>gcodeLines(invalid,{postProcessor}).next(),/comando ou valor/);
 }
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  for(const invalid of [
   {...result,origin:{...origin,axes:[[1,0,0,0],[0,1,0],[0,0,1]]}},
   {...result,origin:{...origin,axes:[[1,0,0],[1,0,0],[0,0,1]]}},
   {...result,origin:{...origin,position:[0,,0]}},
   {...result,p:{...p,safe:NaN}},
   {...result,p:{...p,safe:1e22}},
   {...result,paths:[[[1,2,0],[,2,0]]]}
  ])assert.throws(()=>gcodeLines(invalid,{postProcessor}).next(),/comando ou valor/);
 }
 // The fallback and native writers must agree at the ends of adjacent
 // representable intervals, especially halfway to the next decimal tick.
 const special=Array.from({length:2100},(_,i)=>{
  const x=(i+.5)/1000;
  return [x,x*(1-Number.EPSILON),-x*(1+Number.EPSILON)];
 });
 const rounded={...result,paths:[special],pathArcs:[]};
 assert.equal(gcode(rounded),reference(()=>gcode(rounded)));
 console.log('PASS: streamed NC parity for three controllers, mixed planes, rounding, program boundaries and concurrent iterators.',{calls,records});
}finally{
 WebAssembly.Instance=Native;
 for(const [name,value] of [['OFICINA_NC_JS',prior],['OFICINA_ROUGHING_JS',globalPrior]]){
  if(value===undefined)delete process.env[name];else process.env[name]=value;
 }
}
