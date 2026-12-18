import assert from 'node:assert/strict';
import {createStock,Simulation} from '../../../src/simulation/simulation.js';
import {createProgram} from '../../../src/postprocessors/program.js';
import {resolveOrigin} from '../../../src/cam/engine.js';

const p={operation:'adaptive3d',restMachining:true,tool:'flat',diameter:.4,flute:10,flutes:2,reach:20,resolution:.5,step:.25,feed:1200,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:1,direction:'x',originAxis:'x+',originRef:'stock',originPoint:0,originZ:'stock-top'};
const size=[4,3,4];
const result=(seed,parameters=p,paths=[[[.25,.25,-3],[3.75,.25,-3]]])=>({p:{...parameters},modelSize:size,origin:resolveOrigin(size,parameters),paths,limits:{stockTop:-2,top:-2,bottom:-4},...(seed?{restStock:seed,restMachining:{enabled:true,sourceOperationIds:[1,2],sources:[{id:1,name:'Desbaste A'},{id:2,name:'Desbaste B'}]}}:{})});
function seed(x0,y0,h,nx,ny,value){return {x0,y0,h,nx,ny,heights:Float64Array.from({length:nx*ny},(_,k)=>typeof value==='function'?value(k%nx,Math.floor(k/nx)):value)};}

// Independent rectangle-overlap oracle: inspect every source cell's physical
// footprint rather than repeating createStock's index conversion formula.
function expectedHeight(stock,s,i,j){
 const xa=stock.x0+i*stock.dx,xb=xa+stock.dx,ya=stock.y0+j*stock.dy,yb=ya+stock.dy;
 if(xa<s.x0-1e-9||ya<s.y0-1e-9||xb>s.x0+s.nx*s.h+1e-9||yb>s.y0+s.ny*s.h+1e-9)return stock.top;
 const values=[];
 for(let y=0;y<s.ny;y++)for(let x=0;x<s.nx;x++){
  const left=s.x0+x*s.h,right=left+s.h,bottom=s.y0+y*s.h,top=bottom+s.h;
  if(Math.min(xb,right)-Math.max(xa,left)>1e-9&&Math.min(yb,top)-Math.max(ya,bottom)>1e-9){const v=s.heights[y*s.nx+x];values.push(Number.isFinite(v)?v:stock.top);}
 }
 return Math.max(stock.bottom,Math.min(stock.top,values.length?Math.max(...values):stock.top));
}
const seeds=[
 seed(0,0,.125,32,24,(x,y)=>x===9?.8:y===7?.4:-3), // thinner than a display cell
 seed(-1,-1,.5,12,10,(x,y)=>-3+(x+2*y)%4), // source extends past the block
 seed(0,0,2,2,2,(x,y)=>x===y?.6:-2), // source cells larger than display cells
 seed(-.1,-.1,.3,14,11,(x,y)=>x===5&&y===6?.9:-2.5), // misaligned boundaries
 seed(.5,.5,.5,6,4,-3), // unknown borders must remain full height
 seed(0,0,.5,8,6,(x,y)=>x===2&&y===2?NaN:x===3&&y===2?50:x===4&&y===2?-50:-1),
];
let checkedCells=0;
for(const [index,s] of seeds.entries()){
 const before=s.heights.slice(),stock=createStock(result(s));
 assert.equal(stock.initialState,'previous-operations');assert.equal(stock.sourceResolution,s.h);
 assert.equal(stock.top,p.top,'the selected machining top cannot flatten predecessor stock');
 assert.notEqual(stock.heights,s.heights);assert.notEqual(stock.initialHeights,stock.heights);
 for(let y=0;y<stock.ny;y++)for(let x=0;x<stock.nx;x++){assert.equal(stock.heights[y*stock.nx+x],expectedHeight(stock,s,x,y),'source '+index+', display cell '+x+','+y);checkedCells++;}
 assert.deepEqual(stock.heights,stock.initialHeights);assert.deepEqual(s.heights,before,'resampling never mutates the predecessor seed');
}
// A 0.125 mm strip inside a 0.5 mm display cell is preserved at its full height,
// even though neither its center nor the lowest source value represents it.
{
 const s=seeds[0],stock=createStock(result(s)),i=Math.floor((9*s.h-stock.x0)/stock.dx);
 for(let y=0;y<stock.ny;y++)assert.equal(stock.heights[y*stock.nx+i],.8);
 assert.ok(stock.heights.some(h=>h===-3),'preserving a thin strip does not refill unrelated cells');
}
// High-quality display samples may be much smaller than the source cells.
{
 const s=seeds[2],stock=createStock(result(s),{quality:'detail'});
 assert.ok(stock.dx<s.h/20);
 for(let y=0;y<stock.ny;y+=7)for(let x=0;x<stock.nx;x+=7){assert.equal(stock.heights[y*stock.nx+x],expectedHeight(stock,s,x,y));checkedCells++;}
}
for(const bad of [{...seeds[0],h:0},{...seeds[0],nx:1.5},{...seeds[0],heights:new Float64Array(1)},{...seeds[0],x0:NaN}])assert.throws(()=>createStock(result(bad)),/Estoque restante inválido/);

const finish=sim=>{while(!sim.advance(sim.plan.duration,10000,Infinity)){}return sim;};
{
 const s=seed(0,0,.25,16,12,-1),original=s.heights.slice(),sim=new Simulation(result(s)),initial=sim.stock.heights.slice();
 finish(sim);assert.ok(sim.stock.removed>0);assert.ok(sim.stock.heights.some((h,i)=>h<initial[i]));const finished=sim.stock.heights.slice();
 assert.deepEqual(sim.stock.initialHeights,initial);assert.deepEqual(s.heights,original);
 sim.reset();assert.deepEqual(sim.stock.heights,initial,'reset restores inherited stock, not a full block');assert.equal(sim.stock.removed,0);assert.equal(sim.time,0);
 finish(sim);assert.deepEqual(sim.stock.heights,finished,'replaying has identical removal');
 sim.advance(0,10000,Infinity);assert.deepEqual(sim.stock.heights,initial,'seeking backward to zero restores the inherited seed');
 finish(sim);assert.deepEqual(sim.stock.heights,finished);
}

const entry=(id,name,r)=>({id,name,toolNumber:1,result:r,parameters:r.p});
const ordinary={...p,restMachining:false};
const a=entry(1,'Desbaste A',result(null,ordinary,[[[.25,.25,-3],[3.75,.25,-3]]]));
const b=entry(2,'Desbaste B',result(null,ordinary,[[[.25,1.25,-2],[3.75,1.25,-2]]]));
const rest=entry(3,'Restante',result(seed(0,0,.25,16,12,-4),p,[[[.25,2.25,-1],[3.75,2.25,-1]]]));
assert.throws(()=>createProgram([a,rest]),/seleção omite uma operação anterior necessária/,'selecting A and REST cannot silently assume missing B halfway through');
assert.throws(()=>createProgram([b,rest]),/seleção omite uma operação anterior necessária/);
const isolated=createProgram([rest]),complete=createProgram([a,b,rest]);
assert.deepEqual(createStock(isolated).heights,createStock(rest.result).heights,'first selected REST starts from the same seed as isolated playback');
assert.equal(createStock(isolated).initialState,'previous-operations');
assert.equal(createStock(complete).initialState,undefined,'a normal first operation starts the complete sequence from its block');
assert.ok(createStock(complete).heights.every(h=>h===p.top));
{
 // The deliberately deeper later seed would erase all untouched stock if the
 // simulator applied it when reaching operation three. Compare an independent
 // sequence with identical motions but no later seed/REST metadata.
 const {restStock,restMachining,...noSeed}=rest.result;
 assert.throws(()=>createProgram([entry(3,'REST sem fontes',noSeed)]),/fontes de estoque indisponíveis/);
 const reference=createProgram([a,b,entry(3,'Mesmo corte sem seed',{...noSeed,p:{...noSeed.p,restMachining:false}})]);
 const actual=finish(new Simulation(complete)),expected=finish(new Simulation(reference));
 assert.deepEqual(actual.stock.heights,expected.stock.heights,'later REST never resets accumulated removal');
 assert.equal(actual.stock.removed,expected.stock.removed);
 assert.ok(actual.stock.heights.some(h=>h===p.top),'untouched stock survives the later operation');
 assert.ok(actual.stock.heights.some(h=>h===-3),'earlier cuts remain in the accumulated result');
 actual.reset();assert.ok(actual.stock.heights.every(h=>h===p.top),'complete sequence reset restores its original full block');
}
{
 const initial=entry(3,'REST inicial',result(seed(0,0,.25,16,12,-1),p));
 const laterResult=result(seed(0,0,.25,16,12,-4),p,[[[.25,2.25,-2],[3.75,2.25,-2]]]);laterResult.restMachining.sourceOperationIds=[1,2,3];
 const later=entry(4,'REST seguinte',laterResult),combined=createProgram([initial,later]);
 const {restStock,restMachining,...withoutSeed}=laterResult;
 const reference=createProgram([initial,entry(4,'Mesmo corte',{...withoutSeed,p:{...withoutSeed.p,restMachining:false}})]);
 assert.deepEqual(finish(new Simulation(combined)).stock.heights,finish(new Simulation(reference)).stock.heights,'initial seed authorizes its sources but a subsequent seed cannot overwrite simulation');
 const invalid={...later,result:{...laterResult,restMachining:{...laterResult.restMachining,sourceOperationIds:[1,2,3,99]}}};
 assert.throws(()=>createProgram([initial,invalid]),/seleção omite uma operação anterior necessária/,'the initial seed does not authorize unrelated missing operations');
}
console.log('PASS: REST simulation seed resampling ('+checkedCells+' checked cells), thin-strip preservation, reset/rewind, first-seed programs, missing-source rejection and no mid-program seed reset.');
