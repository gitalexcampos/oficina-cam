import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {Simulation,createStock} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {assemblySimulationRegion,syncAssemblySimulation} from '../../../src/assembly/assembly-simulation.js';
import {assemblyText} from '../../../src/assembly/assembly-i18n.js';
import {setLanguage} from '../../../src/i18n/i18n.js';

const p={operation:'parallel',tool:'flat',diameter:4,step:1,resolution:2,feed:1000,plunge:333,rpm:12000,
 safe:5,depth:1,flute:12,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'stock',
 originPoint:4,originAxis:'x-',originZ:'stock-top'};
const modelSize=[400,200,20];
const parts=[
 {id:'first',name:'Peça 1',min:[0,0,-20],max:[20,20,0]},
 {id:'second',name:'Peça 2',min:[251,81,-20],max:[271,101,-1]}
];
const model={size:modelSize,assemblyParts:parts};
// Both cutter centres of the first sweep lie outside the focus region. Another
// pass stays outside it, but its flank still removes material at the edge.
const crossing={modelSize,p:{...p,assemblyIds:['first','second']},paths:[
 [[30,88.011,-1],[360,88.011,-1]],[[240,78.011,-2],[280,78.011,-2]],[[1,10,-3],[19,10,-3]]
]};
const finish={modelSize,p:{...p,assemblyIds:['second'],tool:'ball',diameter:2,step:.2},paths:[
 [[252,95.011,-3],[269,95.011,-3]]
]};
const program=createProgram([{id:1,result:crossing,name:'Rough',toolNumber:1},{id:2,result:finish,name:'Finish',toolNumber:2}]);
const before=programGcode(program),machine=defaultMachineProfile();
const region=assemblySimulationRegion(model,program,'second');
assert.deepEqual(region,{id:'second',x0:249,x1:273,y0:79,y1:103});
assert.equal(assemblySimulationRegion(model,program,'first').x0,0);
assert.equal(assemblySimulationRegion(model,program,''),null);
assert.throws(()=>assemblySimulationRegion(model,program,'missing'));
assert.throws(()=>assemblySimulationRegion({...model,size:[401,200,20]},program,'second'));
for(const invalid of [{x0:300},{x1:401},{y0:-1},{y1:NaN}])assert.throws(()=>createStock(program,{region:{...region,...invalid}}));
function seek(sim,t=sim.plan.duration){
 let limit=100;
 while(!sim.advance(t,100000,Infinity))assert(--limit>0);
 return sim;
}
const whole=seek(new Simulation(program,{quality:'detail',machine}));
const detail=seek(new Simulation(program,{quality:'detail',machine,region}));
assert.equal(detail.stock.quality,'finish');
assert(detail.stock.effectiveSpacing<whole.stock.effectiveSpacing/10);
assert(detail.stock.sampleCount<=900*900);
assert.equal(detail.plan.duration,whole.plan.duration);
assert.equal(detail.plan.segmentCount,whole.plan.segmentCount);
assert.deepEqual(detail.position,whole.position);
assert.deepEqual(detail.result.origin,whole.result.origin);
assert.equal(detail.operationIndex,1);
assert(detail.stock.removed>0&&detail.stock.removed<whole.stock.removed);
const {nx,ny,dx,dy,x0,y0,heights}=detail.stock;
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
 const x=x0+(i+.5)*dx,y=y0+(j+.5)*dy;
 const d=Math.hypot(Math.max(0,252-x,x-269),95.011-y);
 const expected=y<=80.011?-2:Math.abs(88.011-y)<=2?-1:d<=1?-2-Math.sqrt(1-d*d):0;
 if(Math.abs(heights[j*nx+i]-expected)>=1e-7)assert.fail(JSON.stringify({i,j,x,y,dx,dy,actual:heights[j*nx+i],expected}));
}
const saved=heights.slice();
seek(detail,detail.plan.duration*.33);seek(detail);
assert.deepEqual(detail.stock.heights,saved);
const reference=new Simulation(program,{quality:'detail',machine,region});
const prev=process.env.OFICINA_SIMULATION_JS;
try{
 process.env.OFICINA_SIMULATION_JS='1';
 const js=seek(new Simulation(program,{quality:'detail',machine,region}));
 assert.deepEqual(js.stock.heights,seek(reference).stock.heights);
}finally{if(prev===undefined)delete process.env.OFICINA_SIMULATION_JS;else process.env.OFICINA_SIMULATION_JS=prev;}
assert.equal(programGcode(program),before);
const seed={x0:0,y0:0,nx:400,ny:200,h:1,heights:new Float64Array(400*200).fill(-1)};
seed.heights[79*400+249]=-4;
const rest=createStock({...finish,restStock:seed},{region});
assert.equal(rest.heights[0],-4);assert.equal(rest.heights.at(-1),-1);
const envelope=createStock({...finish,limits:{stockTop:-5},stockEnvelope:{...seed,cells:seed.heights}},{region});
assert.equal(envelope.heights[0],-4);assert.equal(envelope.heights.at(-1),-1);

// Run the actual UI handler, including the return to full-stock quality,
// without touching any production DOM or user storage.
const nodes=new Map();
const $=id=>{
 if(!nodes.has(id))nodes.set(id,{replaceChildren(...options){this.options=options;}});
 return nodes.get(id);
};
const doc={getElementById:$,createElement:()=>({})};
for(const language of ['en','pt','es','fr','de','it','ru','tr']){
 setLanguage(language,{persist:false});
 syncAssemblySimulation(doc,model,detail);
 assert.equal($('sim-region').value,'second');
 assert.equal($('sim-region').options[0].textContent,assemblyText('simEntire'));
 assert.equal($('sim-region').options[2].textContent,'2 · Peça 2');
 assert(!$('sim-region-field').hidden&&$('sim-quality-field').hidden);
 assert.equal($('sim-region-hint').textContent,assemblyText('simRegionHint'));
 assert.notEqual(assemblyText('simRegionHint'),assemblyText('invalid'));
}
$('sim-view').value='stock';$('sim-quality').value='detail';
const app=fs.readFileSync(new URL('../../../src/app/app.js',import.meta.url),'utf8');
const noop=()=>{};
const c={$,model,Simulation,fixtureManager:null,monitorSimulation,assemblySimulationRegion,selectedMachine:machine,sim:whole,simTarget:whole.plan.duration,
 simFrame:0,simActive:true,simPlaying:false,zoom:2,panX:40,panY:-8,draw:noop,scheduleSimulation:noop,updateSimulationUI:noop,
 describeSimulation(){syncAssemblySimulation(doc,model,c.sim);},cancelAnimationFrame:noop,status(m){throw Error(m);}};
vm.runInNewContext(app.slice(app.indexOf('function watchSimulation('),app.indexOf('function prepareSimulation(')),c);
vm.runInNewContext(app.slice(app.indexOf('function rebuildSimulationQuality('),app.indexOf('function timeText(')),c);
c.rebuildSimulationQuality(false,'second');
assert(c.sim.safety&&c.sim.safety.tool(c.sim.currentParameters).missing.includes('holder'));
assert.equal(c.simTarget,whole.plan.duration);assert.equal(c.zoom,1);assert.equal(c.panX,0);
assert.deepEqual(seek(c.sim).stock.heights,saved);
c.rebuildSimulationQuality(false,'');
assert.equal(c.simTarget,whole.plan.duration);assert.equal(c.zoom,2);assert.equal(c.panX,40);assert.equal(c.panY,-8);
assert.equal(c.sim.stock.quality,'detail');assert(!$('sim-quality-field').hidden);
assert.deepEqual(seek(c.sim).stock.heights,whole.stock.heights);
syncAssemblySimulation(doc,{size:modelSize},whole);assert($('sim-region-field').hidden);
console.log('PASS: high-resolution assembly stock regions, swept flanks, G54, multi-tool replay, rest/envelope, return to whole stock, timing/NC parity and localized controls.',{whole:whole.stock.effectiveSpacing,region:detail.stock.effectiveSpacing});
