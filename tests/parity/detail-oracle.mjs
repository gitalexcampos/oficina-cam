// @ts-check
// ARQ-FAB521FA2229 · fe9df17 tests/auto/assembly/assembly-simulation.test.mjs:12-71.
// Memory only. No change to the application, its fixtures, or the NC program.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assemblySimulationRegion} from '../../src/assembly/assembly-simulation.js';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';
import {createProgram,programGcode} from '../../src/postprocessors/program.js';
import {Simulation} from '../../src/simulation/simulation.js';
import {cutterProfile} from '../../src/tools/cutter.js';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function fixture(){
  const p={operation:'parallel',tool:'flat',diameter:4,step:1,resolution:2,feed:1000,plunge:333,rpm:12000,
    safe:5,depth:1,flute:12,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'stock',
    originPoint:4,originAxis:'x-',originZ:'stock-top'};
  const modelSize=[400,200,20];
  const parts=[
    {id:'first',name:'Peça 1',min:[0,0,-20],max:[20,20,0]},
    {id:'second',name:'Peça 2',min:[251,81,-20],max:[271,101,-1]}
  ];
  const model={size:modelSize,assemblyParts:parts};
  const crossing={modelSize,p:{...p,assemblyIds:['first','second']},paths:[
    [[30,88.011,-1],[360,88.011,-1]],[[240,78.011,-2],[280,78.011,-2]],[[1,10,-3],[19,10,-3]]
  ]};
  const finish={modelSize,p:{...p,assemblyIds:['second'],tool:'ball',diameter:2,step:.2},paths:[
    [[252,95.011,-3],[269,95.011,-3]]
  ]};
  const program=createProgram([{id:1,result:crossing,name:'Rough',toolNumber:1},{id:2,result:finish,name:'Finish',toolNumber:2}]);
  const region=assemblySimulationRegion(model,program,'second');
  assert.deepEqual(region,{id:'second',x0:249,x1:273,y0:79,y1:103});
  return {program,region,size:modelSize};
}

function snapshot({heights,removed,revision}){
  const bytes=Buffer.from(heights.buffer,heights.byteOffset,heights.byteLength);
  return {hash:hash(bytes),removed,revision};
}

// Independent geometric expectation from the original assembly test, including
// the cutter whose centre stays outside the region but whose flank enters it.
function checkSurface({nx,ny,dx,dy,x0,y0,heights}){
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=x0+(i+.5)*dx,y=y0+(j+.5)*dy;
    const d=Math.hypot(Math.max(0,252-x,x-269),95.011-y);
    const expected=y<=80.011?-2:Math.abs(88.011-y)<=2?-1:d<=1?-2-Math.sqrt(1-d*d):0;
    const actual=heights[j*nx+i];
    if(!(Math.abs(actual-expected)<1e-7))assert.fail(JSON.stringify({i,j,actual,expected}));
  }
}

function trace(wasm){
  const {program,region,size}=fixture();
  const before=programGcode(program);
  const sim=new Simulation(program,{quality:'detail',machine:defaultMachineProfile(),region});
  const {stock}=sim;
  const {heights}=stock;
  assert.equal(stock.quality,'finish');
  assert.deepEqual([stock.nx,stock.ny],[900,900]);
  // As in simulation-kernel-parity.test.mjs, reject a silent fallback to JS.
  if(wasm)assert.ok(heights.buffer.byteLength>heights.byteLength,'expected a live Wasm stock');
  else assert.equal(heights.buffer.byteLength,heights.byteLength);
  const steps=[];
  function recordReset(){
    assert.deepEqual(stock.heights,stock.initialHeights);
    assert.equal(stock.removed,0);
    steps.push({reset:true,...snapshot(stock)});
  }
  function seek(target){
    // Ask the real playback cursor for one segment at a time. Keep empty
    // sweeps as well as the exact two halves of a cut split at the seek time.
    for(let n=0;n<=sim.plan.segmentCount;n++){
      const a=sim.position.slice();
      const start=sim.time;
      const kind=sim.currentSegment.kind;
      const done=sim.advance(target,1,Infinity);
      if(sim.time>start&&kind!=='rapid'&&kind!=='dwell'){
        const p=sim.currentParameters;
        const radius=cutterProfile(p).radius;
        steps.push({tool:p.tool,radius,a,b:sim.position.slice(),...snapshot(stock)});
      }
      if(done){
        assert.ok(Math.abs(sim.time-target)<1e-7);
        return;
      }
    }
    assert.fail('simulation did not reach target');
  }
  recordReset();
  seek(sim.plan.duration);
  assert.equal(steps.length,9);
  assert.equal(sim.operationIndex,1);
  assert.ok(stock.removed>0);
  checkSurface(stock);
  const saved=heights.slice();
  // Rewind via the public entry point, isolating its reset before replay.
  assert.ok(sim.advance(0,1,Infinity));
  recordReset();
  seek(sim.plan.duration*.33);
  assert.equal(steps.length,12);
  assert.equal(sim.kind,'cut');
  seek(sim.plan.duration);
  assert.equal(steps.length,19);
  assert.deepEqual(stock.heights,saved);
  assert.equal(programGcode(program),before);
  return {size,region,steps,ncHash:hash(before)};
}

export function detailOracle(){
  const flags=['OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS','OFICINA_SIMULATION_JS'];
  const saved=flags.map(key=>[key,process.env[key]]);
  try{
    for(const key of flags)delete process.env[key];
    process.env.OFICINA_SIMULATION_JS='1';
    const js=trace(false);
    delete process.env.OFICINA_SIMULATION_JS;
    const wasm=trace(true);
    assert.deepEqual(wasm,js);
    return js;
  }finally{
    for(const [key,value] of saved){
      if(value===undefined)delete process.env[key];
      else process.env[key]=value;
    }
  }
}
