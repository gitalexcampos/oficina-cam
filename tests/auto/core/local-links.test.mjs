import assert from 'node:assert/strict';
import {applyLocalLinks} from '../../../src/cam/local-links.js';
import {resolveOrigin,gcodeLines,fromWork,toWork} from '../../../src/cam/engine.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {createStock,removeSweep,motionPlan} from '../../../src/simulation/simulation.js';
import {createProgram} from '../../../src/postprocessors/program.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const model={size:[20,20,8],triangles:[[0,0,-8,20,0,-8,20,20,-8],[0,0,-8,20,20,-8,0,20,-8]]};
const base={operation:'parallel',tool:'flat',diameter:4,flute:20,step:.5,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
function result(paths,parameters={}){const p={...base,...parameters};return {paths:structuredClone(paths),p,modelSize:model.size,origin:resolveOrigin(model.size,p),limits:{stockTop:p.top,top:p.top,bottom:-8,enabled:false},orientation:[0,0,0]};}
function audit(op){
 const stock=createStock(op,{quality:'finish'}),raw=[...gcodeLines(op)],nc=ncMotionRecords(raw);let current=fromWork(nc.start,op.origin),low=0,rapids=0;
 for(const [mode,x,y,z] of nc.moves){const next=fromWork([x,y,z],op.origin),before=stock.removed;removeSweep(stock,current,next,op.p);if(mode==='G0'){rapids++;assert.ok(stock.removed-before<1e-7,'rapid intersects independently replayed stock '+JSON.stringify({current,next,removed:stock.removed-before}));if(next[2]<op.p.safe-.001)low++;}current=next;}
 const simulation=motionPlan(op),seconds=ncDuration(raw,toWork(simulation.start,op.origin));assert.ok(Math.abs(seconds-simulation.duration)<1e-7,'NC duration and simulation agree');
 assert.ok(rapids>0&&low>0);assert.equal(op.pathRetractHeights[0],op.p.safe);assert.equal(op.pathEntryHeights[0],op.p.safe);assert.ok(Math.abs(simulation.segments.at(-1).b[2]-(Number((op.p.safe-op.origin.position[2]).toFixed(3))+op.origin.position[2]))<1e-10,'final retract is global safe');
 return {rapidCount:rapids,lowerMoves:low,volume:stock.removed,seconds};
}
const paths=[];for(let i=0;i<=24;i++){const y=4+i*.5,row=[[3,y,-4],[17,y,-4]];paths.push(i%2?row.reverse():row);}paths.push([[8,8,-4],[12,8,-4]],[[12,9,-4],[8,9,-4]]);
const results=[];
for(const tool of ['flat','ball','tapered-ball']){
 const op=result(paths,{tool,...(tool==='tapered-ball'?{diameter:1,taperAngle:4.18}:{}),operation:tool==='flat'?'rough':'parallel'}),geometry=JSON.stringify(op.paths);applyLocalLinks(model,op);assert.equal(JSON.stringify(op.paths),geometry,'links never edit cutting geometry');assert.ok(op.links.localRetracts>0);assert.ok(op.pathRetractHeights.some(z=>z<op.p.top),'cleared regions permit transfers below the original top');results.push({tool,...op.links,...audit(op)});
}
// Two separated pockets have an untouched bridge despite equal cut heights.
const separated=result([[[3,4,-4],[7,4,-4],[7,8,-4],[3,8,-4],[3,4,-4]],[[13,4,-4],[17,4,-4],[17,8,-4],[13,8,-4],[13,4,-4]]],{operation:'contours2d'});
applyLocalLinks(model,separated);assert.ok(separated.pathRetractHeights[1]>=.5,'uncut bridge forces clearance above stock');audit(separated);
const face=result([[[0,0,0],[20,0,0]],[[20,2,0],[0,2,0]],[[0,4,0],[20,4,0]]],{operation:'face',originZValue:0});face.face={target:0};applyLocalLinks(model,face);const faceAudit=audit(face);assert.equal(faceAudit.volume,0,'top-only facing remains non-removing');
// The NC parser replays curves, never the polylines they replaced.
const circular=Array.from({length:129},(_,i)=>[10+5*Math.cos(i*Math.PI/64),10+5*Math.sin(i*Math.PI/64),-3]);
const arcOp=result([circular,[[10,10,-3],[10,12,-3]]]);arcOp.pathArcs=[fitMach3Arcs(circular,arcOp.origin,.1,()=>true),[]];assert.ok(arcOp.pathArcs[0].length>0);applyLocalLinks(model,arcOp);audit(arcOp);
for(const direction of ['x','y']){
 const curve=Array.from({length:65},(_,i)=>{const a=-Math.PI/2+Math.PI*i/64,u=10+3*Math.sin(a),z=-5+3*(1-Math.cos(a));return direction==='x'?[u,10,z]:[10,u,z];}),vertical=result([curve,curve.slice().reverse()],{tool:'ball'});
 vertical.pathArcs=vertical.paths.map(row=>fitMach3Arcs(row,vertical.origin,.1,()=>true,{planes:['G18','G19']}));assert.ok(vertical.pathArcs.every(arcs=>arcs.length>0),'fixture exercises vertical-plane circles');applyLocalLinks(model,vertical);audit(vertical);
}
const elevated={...model,triangles:model.triangles.concat([[7,7,0,13,7,0,13,13,0],[7,7,0,13,13,0,7,13,0]])};
const prepared=result(separated.paths);prepared.limits={stockTop:-3,top:-3,bottom:-8,enabled:true,assumesClearedAbove:true};applyLocalLinks(elevated,prepared);assert.ok(prepared.pathRetractHeights[1]>=.5,'prepared-stock flag never erases upper model peaks');
// A later operation starts at shared safe Z despite lower internal transfers.
const one=result(paths.slice(0,3)),two=result(paths.slice(4,7),{tool:'ball'});applyLocalLinks(model,one);applyLocalLinks(model,two);const program=createProgram([{id:1,name:'Plana',toolNumber:1,parameters:one.p,result:one},{id:2,name:'Esférica',toolNumber:2,parameters:two.p,result:two}]);const combined=motionPlan(program),firstSecond=combined.segments.find(s=>s.operationIndex===1);assert.ok(firstSecond&&Math.abs(firstSecond.a[2]-(Number((base.safe-one.origin.position[2]).toFixed(3))+one.origin.position[2]))<1e-10);
// Dense jobs keep a bounded certificate cost. Exhausting that optimization
// budget returns to the initial stock envelope, never to an unproven low Z.
const denseModel={size:[2000,2000,8],triangles:[[0,0,-8,2000,0,-8,2000,2000,-8],[0,0,-8,2000,2000,-8,0,2000,-8]]},dense=result(Array.from({length:60000},(_,i)=>i%2?[[1999,1+1998*i/59999,-4],[1,1+1998*i/59999,-4]]:[[1,1+1998*i/59999,-4],[1999,1+1998*i/59999,-4]]));dense.modelSize=denseModel.size;
applyLocalLinks(denseModel,dense);assert.equal(dense.links.replayLimited,true);assert.ok(dense.links.testedCells<=12000001);assert.ok(dense.pathRetractHeights.at(-1)>=.5);assert.equal(dense.paths.length,60000);
console.log('PASS: conservative whole-cell stock certificates, flat/ball/tapered profiles, cleared transfers, uncut bridges, prepared-stock peaks, XY/ZX/YZ arcs, safe first/final/operation planes and independent NC stock replay. '+JSON.stringify(results.map(({tool,localRetracts,localEntries,testedCells,rapidCount,lowerMoves})=>({tool,localRetracts,localEntries,testedCells,rapidCount,lowerMoves}))));


