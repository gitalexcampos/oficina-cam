import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Simulation,removeSweep} from '../../../src/simulation/simulation.js';
import {drawSimulationTool,simulationToolBounds,syncDovetailSection} from '../../../src/simulation/simulation-tool-view.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {generate} from '../../../src/cam/engine.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';

const formProfile={reference:'center',allowUndercut:true,points:[
 {r:5,z:0},{r:5,z:2},{r:2,z:2},{r:2,z:6}],neck:{diameter:4,height:3}};
const tool={tool:'form',diameter:10,flute:6,reach:23,shankDiameter:6,formProfile};
const guide={...tool,formProfile:{...formProfile,reference:'bearing',bearing:{position:'lower',diameter:6,height:2}}};
const cell=y=>({x0:-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[0],top:0,bottom:-12,removed:0});
const pass=(stock,p,z)=>removeSweep(stock,[-8,0,z],[8,0,z],p);

test('Lateral form · a hidden cut keeps the roof; retracing or later opening it counts each volume once',()=>{
 const centre=cell(1),lip=cell(4);
 pass(centre,tool,-5);pass(lip,tool,-5);
 assert.equal(centre.heights[0],-5);
 assert.equal(lip.heights[0],0);
 assert.equal(lip.removed,2);
 assert.deepEqual(lip.formVoids.get(0),[-5,-3]);
 removeSweep(lip,[8,0,-5],[-8,0,-5],tool);
 assert.equal(lip.removed,2);
 pass(lip,{tool:'flat',diameter:10},-4);
 assert.equal(lip.heights[0],-5);
 assert.equal(lip.removed,5);
 assert.equal(lip.formVoids.size,0);
});

test('Lateral form · multiple cut bands and overlapping passes keep intermediate webs',()=>{
 const p={...tool,formProfile:{...formProfile,points:[
  {r:5,z:0},{r:5,z:1},{r:2,z:1},{r:2,z:3},{r:5,z:3},{r:5,z:4},{r:2,z:4},{r:2,z:6}]}};
 const s=cell(4);
 pass(s,p,-5);pass(s,p,-5.5);
 assert.deepEqual(s.formVoids.get(0),[-5.5,-4,-2.5,-1]);
 assert.equal(s.removed,3);
 pass(s,{tool:'flat',diameter:10},-5);
 assert.equal(s.removed,5.5);
 assert.equal(s.heights[0],-5.5);
});

test('Lateral form · the bearing sets physical zero; the neck, bearing and Z moves never cut',()=>{
 const s=cell(4);
 pass(s,guide,-7);
 assert.deepEqual(s.formVoids.get(0),[-5,-3]);
 const c=cell(1);
 pass(c,guide,-9);
 assert.deepEqual(c.formVoids.get(0),[-7,-1]);
 assert.equal(c.removed,6);
 assert.equal(c.heights[0],0);
 for(const [a,b] of [[[0,0,-9],[0,0,2]],[[0,0,2],[0,0,-9]],[[0,0,-3],[0,0,-3]]])removeSweep(c,a,b,guide);
 assert.equal(c.removed,6);
 assert.equal(c.heights[0],0);
});

test('Lateral form · generated channels and exterior guide play without a collision; rewind clears hidden bands',()=>{
 const machine={...defaultMachineProfile(),holderDiameter:26,holderLength:37};
 for(const [p,line,depth] of [[tool,[0,18,48,18],5],[tool,[0,18,20,18],5],[guide,[0,0,48,0],7]]){
  const lines=[line,[0,32,48,36],[1,0,46,2]];
  const raw=[0,'SECTION',2,'ENTITIES',...lines.flatMap(([x,y,u,v])=>[0,'LINE',10,x,20,y,11,u,21,v]),
   0,'ENDSEC',0,'EOF'].join('\n')+'\n';
  const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:15,name:'bands.dxf'}));
  const result=generate(model,{...p,operation:'trace',top:0,depth,resolution:.1,marginX:0,marginY:0,bottomMargin:0,
   areaMode:'dxf-profile',dxfProfileIds:[0],feed:700,plunge:150,rpm:12000,safe:5,
   allowance:0,step:1,direction:'x',limitTopRef:'stock-top',limitBottomRef:'stock-bottom'});
  const sim=new Simulation(result,{quality:'detail',machine}),safety=monitorSimulation(sim,machine,[]);
  assert.ok(sim.advance(sim.plan.duration,500,Infinity));
  assert.equal(safety.paused,false);
  assert.ok(sim.stock.formVoids.size>0);
  const volume=sim.stock.removed,final=sim.stock.heights.slice();
  if(p===guide)assert.ok(final.every(z=>z===0));
  sim.reset();
  assert.equal(sim.stock.formVoids.size,0);
  for(let i=1;i<=9;i++)assert.ok(sim.advance(sim.plan.duration*i/9,500,Infinity));
  assert.deepEqual(sim.stock.heights,final);
  assert.ok(Math.abs(volume-sim.stock.removed)<1e-6);
 }
});

test('Lateral form · the view shows the lower guide, head, neck and cross-section and updates on guide edits',()=>{
 const p=structuredClone(guide);
 let vertices=[];
 const ctx={save(){},restore(){},translate(){},rotate(){},closePath(){},stroke(){},ellipse(){},clearRect(){},
  beginPath(){},moveTo(){},lineTo(x,y){vertices.push([x,-y]);},fill(){},fillRect(){},fillText(){},
  createLinearGradient(){return {addColorStop(){}};}};
 const draw=()=>drawSimulationTool(ctx,([x,y,z])=>[x,-z,y],[0,0,0],p);
 draw();
 assert.ok(vertices.some(([x,h])=>x===3&&h===0));
 assert.ok(vertices.some(([x,h])=>x===5&&h===2));
 assert.ok(vertices.some(([x,h])=>x===2&&h===11));
 p.formProfile.bearing.height=3;vertices=[];draw();
 assert.ok(vertices.some(([x,h])=>x===5&&h===3));
 p.formProfile.bearing.diameter=13;
 assert.equal(simulationToolBounds(p).radius,6.5);
 const note={},title={},panel={querySelector:s=>s==='strong'?title:note},canvas={getContext:()=>ctx};
 const doc={documentElement:{lang:'pt-BR'},getElementById:id=>id==='sim-dovetail'?panel:canvas};
 syncDovetailSection(doc,{result:{p:{...guide,top:0},modelSize:[48,36,15],paths:[[[0,-3.002,-7],[48,-3.002,-7]]],
  formLateral:{channels:[[[0,0],[48,0]]],shifts:[[0,-3.002]]}}});
 assert.equal(panel.hidden,false);
 assert.match(title.textContent,/perfil/);
 assert.match(note.textContent,/rebaixos internos/);
});
