import assert from 'node:assert/strict';
import {generate,gcodeLines,toWork} from '../../../src/cam/engine.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const base={operation:'adaptive3d',tool:'flat',diameter:6,flute:20,reach:40,step:1,resolution:.25,feed:1000,plunge:300,rpm:15000,safe:8,depth:2,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.5,adaptiveFineStep:0,adaptiveHelixDiameter:2,adaptiveRampAngle:4,meshMode:'adaptive',meshTolerance:.05};
const small=p=>({...p,diameter:2,adaptiveLoad:.5,adaptiveHelixDiameter:.8});
const rectangle=(x,y,w,h,z)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
const at=(stock,x,y)=>stock.heights[Math.floor((y-stock.y0)/stock.h)*stock.nx+Math.floor((x-stock.x0)/stock.h)];
function lengths(result){let cut=0,entry=0,rapid=0;for(const segment of motionPlan(result).segments){const length=(segment.end-segment.start)*segment.feed/60;if(segment.kind==='rapid')rapid+=length;else if(segment.kind==='plunge')entry+=length;else cut+=length;}return {cut,entry,rapid};}
function parity(result){const lines=[...gcodeLines(result)],nc=ncMotionRecords(lines),plan=motionPlan(result);assert.equal(nc.moves.length,plan.segments.length);assert(Math.abs(ncDuration(lines)-plan.duration)<1e-7);for(let i=0;i<nc.moves.length;i++){const segment=plan.segments[i],work=toWork(segment.b,result.origin);assert(work.every((value,k)=>Math.abs(value-nc.moves[i][k+1])<1e-8));assert.equal(segment.feed,nc.moves[i][4]);}}
function replay(stock,result){for(const segment of motionPlan(result).segments){const before=stock.removed;removeSweep(stock,segment.a,segment.b,result.p);if(segment.kind==='rapid')assert(stock.removed-before<1e-7,'rounded rapid cannot enter stock left by the earlier operations');}}
function evaluate(name,model,priorP,nextP,ratio){
 const original=structuredClone(model),previous=generate(model,priorP),plain=generate(model,nextP),priorCopy=structuredClone(previous),rest=generate(model,{...nextP,restMachining:true},undefined,{previousOperations:[{id:name,name,result:previous}]}),fullLength=lengths(plain),restLength=lengths(rest);
 assert.deepEqual(model,original);assert.deepEqual(previous,priorCopy,'stock reconstruction never edits the previous operation');assert.deepEqual(rest.restMachining.sourceOperationIds,[name]);assert.deepEqual(rest.restMachining.sourceNames,[name]);assert.equal(rest.restMachining.resolution,rest.restStock.h);assert(rest.restStock.heights.every(Number.isFinite));
 assert(rest.restMachining.stats.omittedSegments>0);assert(restLength.cut<fullLength.cut*ratio,'REST must reduce actual cutting length with the same Ø2 parameters');
 assert(rest.restStock.h<=Math.min(nextP.resolution,nextP.adaptiveLoad/3,nextP.diameter/16)+1e-9,'residual detail must not silently use a coarser support grid');
 parity(rest);const stock=createStock({...rest,restStock:undefined},{quality:'finish'});replay(stock,previous);replay(stock,rest);
 return {previous,plain,rest,stock,metrics:{name,fullCutMm:fullLength.cut,restCutMm:restLength.cut,fullEntryMm:fullLength.entry,restEntryMm:restLength.entry,retainedSegments:rest.restMachining.stats.retainedSegments,omittedSegments:rest.restMachining.stats.omittedSegments}};
}

const reliefP={...base,marginX:1,marginY:1},relief=evaluate('Relevo aberto Ø6 → Ø2',demoAdaptive3D(),reliefP,small(reliefP),.25);
const flatRestCuts=motionPlan(relief.rest).segments.filter(segment=>segment.kind==='cut'&&Math.min(segment.a[0],segment.b[0])>=2&&Math.max(segment.a[0],segment.b[0])<=5&&Math.min(segment.a[1],segment.b[1])>=2&&Math.max(segment.a[1],segment.b[1])<=5);
assert.equal(flatRestCuts.length,0,'the already cleared open flat area must not receive another raster/contour');

const triangles=[],xs=[0,3,21,24],ys=[0,3,17,20];
for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++)triangles.push(...rectangle(xs[i],ys[j],xs[i+1]-xs[i],ys[j+1]-ys[j],i===1&&j===1?-4:0));
const cornerModel={size:[24,20,4],triangles},cornerP={...base,allowance:0},corner=evaluate('Canto interno Ø6 → Ø2',cornerModel,cornerP,small(cornerP),.75);
assert(at(corner.rest.restStock,3.7,3.7)>-1,'the large tool leaves stock in the tight corner');
const ix=Math.floor((3.7-corner.stock.x0)/corner.stock.dx),iy=Math.floor((3.7-corner.stock.y0)/corner.stock.dy);assert(corner.stock.heights[iy*corner.stock.nx+ix]<-3.9,'the small tool actually reaches the residual corner');

const halfModel={size:[20,16,4],triangles:[...rectangle(0,0,10,16,-4),...rectangle(10,0,10,16,-4)]},half=evaluate('Faixa omitida na primeira operação',halfModel,{...base,areaMode:'faces',areaFaces:[0,1]},small(base),.9);
assert.equal(at(half.rest.restStock,17,8),0,'outside the previous selection the full original block remains');assert(at(half.rest.restStock,5,8)<-3.7,'only the actually cut half starts below the stock top');
const rightX=Math.floor((17-half.stock.x0)/half.stock.dx),rightY=Math.floor((8-half.stock.y0)/half.stock.dy);assert(half.stock.heights[rightY*half.stock.nx+rightX]<-3.7,'REST removes the omitted half instead of inferring it from the earlier diameter');
assert(half.rest.restMachining.stats.fragments>0&&half.rest.restMachining.stats.entriesFromPrevious>0,'trimmed fragments obtain new certified entries from cleared stock');

const flat={size:[20,16,4],triangles:rectangle(0,0,20,16,-4)},face=generate(flat,{...base,operation:'face',faceExtension:2,facePattern:'zigzag',faceMultiPass:true,faceExtraPasses:1,depth:4,step:2});
assert.throws(()=>generate(flat,{...small(base),restMachining:true},undefined,{previousOperations:[{id:'face',name:'Face até o piso',result:face}]}),/Nenhum material remanescente acessível/,'an entirely cleared target produces an explicit empty-result message');
assert.throws(()=>generate(flat,{...small(base),restMachining:true}),/operação anterior/);
assert.throws(()=>generate(halfModel,{...small(base),restMachining:true,bottomMargin:.1},undefined,{previousOperations:[{id:'half',result:half.previous}]}),/incompatível/);
assert.throws(()=>generate(halfModel,{...small(base),restMachining:true,limitTopRef:'custom',limitTopOffset:-1},undefined,{previousOperations:[{id:'half',result:half.previous}]}),/acima do limite superior/,'a lower upper limit cannot assume uncut stock has already disappeared');
assert.throws(()=>generate({size:[200,200,4],triangles:flat.triangles},{...small(base),restMachining:true},undefined,{previousOperations:[{id:'half',result:half.previous}]}),/grade detalhada/,'large jobs fail explicitly instead of erasing small residual details with a coarser grid');
assert.throws(()=>generate(flat,{...base,restMachining:'yes'}),/resíduos inválida/);
console.log('PASS: REST replays previous actual cuts, preserves omitted stock, trims independently scheduled residual layers, safely re-enters, reduces Ø2 cutting length after Ø6, protects the full block and rejects incompatible/empty/coarsened inputs.');
console.log(JSON.stringify([relief.metrics,corner.metrics,half.metrics]));
