import assert from 'node:assert/strict';
import {Simulation,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {dovetailSection,syncDovetailSection} from '../../../src/simulation/simulation-tool-view.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {generate} from '../../../src/cam/engine.js';

const p={operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0,1],
 tool:'dovetail',diameter:10,dovetailAngle:14,neckDiameter:5,neckLength:3,
 flute:6,reach:23,shankDiameter:8,depth:4.0004,feed:700,plunge:150,rpm:12000,safe:5,
 resolution:.1,top:0,marginX:0,marginY:0,bottomMargin:0,allowance:0,step:1,direction:'x',
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const machine={...defaultMachineProfile(),holderDiameter:26,holderLength:37};
// A through slot, then a blind slot with a feed return along the same line.
// Trace rounds toward the stock top, here to -4 mm.
const lines=[[0,6,48,6],[0,18,32,18],[12,0,24,0],[12,24,24,24]];
const raw=[0,'SECTION',2,'ENTITIES',...lines.flatMap(([x,y,u,v])=>[0,'LINE',10,x,20,y,11,u,21,v]),
 0,'ENDSEC',0,'EOF'].join('\n')+'\n';
const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:12,name:'slots.dxf'}));
const result=generate(model,p);
// A height map alone cannot detect a tool trapped beneath intact lips.
// Discard any stale trajectory that lost its exit or gained a Z move.
const trapped=structuredClone(result);
trapped.paths[1].pop();
assert.throws(()=>new Simulation(trapped,{machine}),/Saída lateral/);
const lifted=structuredClone(result);
lifted.paths[1][1][2]+=.1;
assert.throws(()=>new Simulation(lifted),/Saída lateral/);
const sim=new Simulation(result,{quality:'finish',machine});
const safety=monitorSimulation(sim,machine);
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<=tolerance,a+' != '+b);
const angle=p.dovetailAngle*Math.PI/180,width=10-8*Math.tan(angle);
const section=dovetailSection(result);
near(section.depth,4);
near(section.base,10);
near(section.mouth,width);
const cuts=sim.plan.segments.filter(s=>s.kind==='cut');
assert.equal(cuts.length,3);
for(const {a,b} of sim.plan.segments){
 if(a[2]!==b[2])assert.ok(a[0]<-5||a[0]>53);
}
assert.ok(sim.advance(cuts[0].start,100,Infinity));
assert.equal(sim.stock.removed,0);
assert.ok(sim.advance(cuts[1].end,100,Infinity));
const removed=sim.stock.removed;
assert.ok(removed>0);
assert.ok(sim.advance(sim.plan.duration,100,Infinity));
assert.equal(safety.paused,false);
near(sim.stock.removed,removed); // The return and safe retraction remove nothing.
const {nx,ny,dx,dy,heights}=sim.stock;
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
 const x=(i+.5)*dx,y=(j+.5)*dy;
 const inside=Math.min(Math.abs(y-6),Math.hypot(Math.max(0,x-32),y-18))<=width/2;
 near(heights[j*nx+i],inside?-4:0);
}
const actual=heights.slice();
sim.reset();
for(let t=.19;t<sim.plan.duration;t+=.19)assert.ok(sim.advance(t,100,Infinity));
assert.ok(sim.advance(sim.plan.duration,100,Infinity));
assert.deepEqual(sim.stock.heights,actual);

// A previously lowered top exposes a wider part of the same dovetail.
const stock=createStock(result,{quality:'finish'});
stock.heights.fill(-2);
removeSweep(stock,...result.paths[0],p);
const column=Array.from({length:ny},(_,j)=>stock.heights[j*nx+Math.floor(nx/2)]);
near(column.filter(z=>z===-4).length*dy,10-4*Math.tan(angle),dy);

// The diagram is nominal, and its dimensions follow the selected language.
const labels=[],ctx={clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},fill(){},stroke(){},
 fillText(value){labels.push(value);}};
const panel={},canvas={getContext:()=>ctx};
const doc={documentElement:{lang:'pt-BR'},getElementById:id=>id==='sim-dovetail'?panel:canvas};
syncDovetailSection(doc,sim);
assert.equal(panel.hidden,false);
assert.deepEqual(labels,[width.toFixed(3).replace('.',',')+' mm','10 mm','4 mm']);
syncDovetailSection(doc,sim);
assert.equal(labels.length,3);
doc.documentElement.lang='en';
syncDovetailSection(doc,sim);
assert.equal(labels[3],width.toFixed(3)+' mm');
const flat={result:{p:{tool:'flat'}}};
const program={result:{operations:[flat,{result},flat]},operationIndex:0};
syncDovetailSection(doc,program);
assert.equal(panel.hidden,true);
program.operationIndex=2;
syncDovetailSection(doc,program);
assert.equal(panel.hidden,false);
syncDovetailSection(doc,null);
assert.equal(panel.hidden,true);
console.log('PASS: through and blind dovetail simulation, visible lips, return, safety, rewind and nominal section.');
