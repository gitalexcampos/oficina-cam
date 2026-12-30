// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {createStock,removeSweep,Simulation} from '../../../src/simulation/simulation.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';

function hole(w=1200,d=200,diameter=5,x=w/2+.2,y=d/2+.45){
 const p={operation:'drill',tool:'drill',diameter,drillCycle:'simple',drillAngle:180,resolution:.2,
  feed:500,plunge:100,rpm:9000,safe:5,depth:15,flute:20,reach:25,shankDiameter:diameter,allowance:0,top:0};
 return {modelSize:[w,d,30],p,paths:[[[x,y,-15]]]};
}
const modes=[['standard',100],['detail',400],['finish',900]];

test('5 mm on 1200 × 200 · finer visible samples, original safety grid and volume',()=>{
 for(const [quality,size] of modes){
  const part=hole(),sim=new Simulation(part,{quality});
  const view=sim.displayStock??sim.stock;
  sim.advance(sim.plan.duration,Infinity,Infinity);
  assert.ok(view.dx<={standard:5,detail:1.24,finish:.55}[quality],quality+' still limited by the longest edge');
  assert.equal(sim.stock.nx,size);
  assert.equal(sim.stock.heights.filter(v=>v<0).length,{standard:0,detail:2,finish:12}[quality]);
  assert.equal(view.heights.reduce((z,v)=>Math.min(z,v),0),-15);
  assert.ok(view.nx*view.ny<=size*size);
  sim.reset();
  assert.deepEqual(view.heights,view.initialHeights);
 }
});

test('Area budget keeps small, indexed and focused stock intact, in both orientations',()=>{
 for(const [quality,side] of modes){
  const small=hole(12,8,5,5,3);
  small.p.resolution=2;
  const unchanged=new Simulation(small,{quality});
  assert.equal(unchanged.displayStock,undefined);
  const part=hole();
  const indexed=createStock({...part,p:{...part.p,rotaryAngle:90}},{quality,indexedColumns:163});
  assert.equal(indexed.nx,163);
  assert.equal(indexed.ny,Math.ceil(side/6));
  const region=createStock(part,{quality,region:{x0:0,y0:0,x1:1200,y1:200}});
  assert.deepEqual([region.nx,region.ny],[900,150]);
  for(const [w,d] of [[100,60],[300,200],[1200,200],[2400,1200],[200,1200]]){
   for(const dia of [1,3,5,10]){
    const result=hole(w,d,dia),s=createStock(result,{quality});
    assert.ok(s.sampleCount<=side**2);
    assert.ok(s.effectiveSpacing<=Math.max(s.requestedSpacing,Math.max(w,d)/side)+1e-10);
    const [x,y,z]=result.paths[0][0];
    removeSweep(s,[x,y,0],[x,y,z],result.p);
    const r=dia/2;
    let cells=0;
    for(let i=0;i<s.nx;i++){
     const xx=(i+.5)*s.dx;
     if(Math.abs(xx-x)>r)continue;
     for(let j=0;j<s.ny;j++){
      const yy=(j+.5)*s.dy;
      if(Math.hypot(xx-x,yy-y)>r)continue;
      cells++;
      assert.equal(s.heights[i+j*s.nx],z);
     }
    }
    if(s.effectiveSpacing<=r)assert.ok(cells);
    assert.ok(Math.abs(s.removed-cells*s.dx*s.dy*-z)<1e-6);
   }
  }
 }
});

test('Edge holes, adjacent cuts, pointed bits, through holes and later milling use the same swept cells',()=>{
 const part=hole();
 const stock=createStock(part,{quality:'finish'});
 const feed=(x,y,z,p=part.p)=>removeSweep(stock,[x,y,0],[x,y,z],p);
 const at=(x,y)=>stock.heights[Math.floor(y/stock.dy)*stock.nx+Math.floor(x/stock.dx)];
 const x=stock.dx*200.5,y=stock.dy*100.5;
 const flat={...part.p,operation:'parallel',tool:'flat',diameter:8,step:1};
 removeSweep(stock,[x-8,y,-2],[x+8,y,-2],flat);
 feed(x,y,-10,{...part.p,drillAngle:118});
 assert.ok(Math.abs(at(x,y)+10)<1e-6);
 assert.ok(at(x+1,y)>-10&&at(x+1,y)<-2);
 feed(x+5,y,-12);
 assert.equal(at(x+5,y),-12);
 feed(x,y,-33);
 assert.equal(at(x,y),-30);
 feed(.1,.1,-6);
 assert.equal(at(.1,.1),-6);
 removeSweep(stock,[x-3,y,-14],[x+8,y,-14],flat);
 assert.equal(at(x+5,y),-14);
 assert.equal(at(x,y),-30);
});

test('Display samples cannot suppress a stock collision on the original grid',()=>{
 const part=hole(400,100,.5,.5,.5);
 const sim=new Simulation(part,{quality:'detail'});
 assert.equal(sim.displayStock.nx,800);
 const rapid=stock=>monitorSimulation({stock,result:part},defaultMachineProfile(),[],0)
  .check({...part.p,tool:'flat'},[-1,.5,-.1],[2,.5,-.1],'rapid');
 const hit=rapid(sim.stock);
 assert.ok(hit<.43&&hit>.41);
 assert.equal(rapid(sim.displayStock),1);
 assert.equal(monitorSimulation(sim,defaultMachineProfile(),[],0)
  .check({...part.p,tool:'flat'},[-1,.5,-.1],[2,.5,-.1],'rapid'),hit);
});
