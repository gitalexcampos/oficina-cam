import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generate} from '../../../src/cam/engine.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {Simulation,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {dovetailSection,syncDovetailSection} from '../../../src/simulation/simulation-tool-view.js';
import {componentGeometry} from '../../../src/safety/fixtures.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';

const params={tool:'t-slot',diameter:10,flute:3,neckDiameter:4,neckLength:10,shankDiameter:8,reach:23,
 jointType:'female',slotMode:'side',operation:'trace',top:0,depth:8,resolution:.1,marginX:0,marginY:0,bottomMargin:0};
const modelSize=[48,36,15];
const machine={...defaultMachineProfile(),holderDiameter:26,holderLength:37};

test('generated DXF slots play to the end without false neck contact, then rewind identically',()=>{
 for(const mode of [
  {tool:'keyhole',slotMode:'hanger',keyholePlunge:true,neckCutting:true,slotReverse:true},
  {tool:'t-slot',neckCutting:true},
  {tool:'keyhole',neckCutting:false,slotWidth:5,slotPrepared:true},
  {tool:'t-slot',jointType:'male',jointRoughing:'none',neckCutting:false,slotWidth:5,slotPrepared:true}
 ]){
  const p={...params,...mode,areaMode:'dxf-profile',dxfProfileIds:[0],feed:700,plunge:150,rpm:12000,safe:5,
   allowance:0,step:1,direction:'x',limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
  const lines=[p.slotMode==='hanger'?[10,18,38,18]:[0,18,48,18],[0,0,48,0],[0,36,48,36]];
  const raw=[0,'SECTION',2,'ENTITIES',...lines.flatMap(([x,y,u,v])=>[0,'LINE',10,x,20,y,11,u,21,v]),
   0,'ENDSEC',0,'EOF'].join('\n')+'\n';
  const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:15,name:'slots.dxf'}));
  const result=generate(model,p),sim=new Simulation(result,{quality:'detail',machine});
  const safety=monitorSimulation(sim,machine,[]);
  assert.ok(sim.advance(sim.plan.duration,500,Infinity));
  assert.equal(safety.paused,false);
  if(p.slotMode==='hanger'){
   assert.equal(at(sim.stock,38,22),-8);
   assert.equal(at(sim.stock,10,22),0);
  }
  const final=sim.stock.heights.slice();
  sim.reset();
  for(let i=1;i<=11;i++)assert.ok(sim.advance(sim.plan.duration*i/11,500,Infinity));
  assert.deepEqual(sim.stock.heights,final);
 }
});
const at=(s,x,y)=>s.heights[Math.floor((y-s.y0)/s.dy)*s.nx+Math.floor((x-s.x0)/s.dx)];
function sectionDisplay(result){
 const title={},note={},panel={querySelector:key=>key==='strong'?title:note};
 const strokes=[],text=[];
 let points;
 const ctx={clearRect(){},fillRect(){},beginPath(){points=[];},moveTo(...v){points.push(v);},lineTo(...v){points.push(v);},
  stroke(){strokes.push(points);},fill(){},fillText(v){text.push(v);}};
 const canvas={getContext:()=>ctx};
 const doc={documentElement:{lang:'pt-BR'},getElementById:id=>id==='sim-dovetail'?panel:canvas};
 syncDovetailSection(doc,{result,operationIndex:0});
 assert.equal(panel.hidden,false);
 // Every side of the stepped section must be horizontal or vertical.
 const outline=strokes[0];
 for(let i=1;i<outline.length;i++)assert.ok(outline[i][0]===outline[i-1][0]||outline[i][1]===outline[i-1][1]);
 return {title:title.textContent,note:note.textContent,text};
}

for(const reverse of [false,true]){
 test('Keyhole hanging slot exposes full entry only at the plunge point, reversed='+reverse,()=>{
  const p={...params,tool:'keyhole',neckCutting:true,keyholePlunge:true,slotMode:'hanger',slotReverse:reverse};
  const a=[reverse?38:10,18,-8],b=[reverse?10:38,18,-8];
  const result={p,paths:[[a,b,a]],modelSize};
  const s=createStock(result,{quality:'finish'});
  assert.ok(s.requestedSpacing<=p.neckDiameter/24);
  removeSweep(s,[a[0],18,1],[a[0],18,-2],p);
  assert.equal(at(s,a[0],22),-2);
  removeSweep(s,[a[0],18,-2],a,p);
  removeSweep(s,a,b,p);
  const after=s.heights.slice(),volume=s.removed;
  removeSweep(s,b,a,p);
  assert.deepEqual(s.heights,after);
  assert.equal(s.removed,volume);
  assert.equal(at(s,a[0],22),-8);
  assert.equal(at(s,b[0],22),0);
  assert.equal(at(s,24,19),-8);
  assert.equal(at(s,24,21),0);
  assert.deepEqual(dovetailSection(result),{depth:8,mouth:4,base:10,capHeight:5});
  const view=sectionDisplay(result);
  assert.match(view.title,/Keyhole/);
  assert.match(view.note,/entrada circular.*volume estimado inclui o rebaixo/);
  assert.deepEqual(view.text,['4 mm','10 mm','8 mm']);
 });
}

test('a smooth neck needs a pre-slot and cannot cut the top on its own',()=>{
 const p={...params,neckCutting:false,slotWidth:5,slotPrepared:true};
 const row=[[-7,18,-8],[55,18,-8]];
 const result={p,paths:[row],modelSize,dovetailTrace:{channels:[[[0,18],[48,18]]]}};
 const stock=createStock(result,{quality:'detail'});
 assert.equal(at(stock,24,20.25),-8);
 assert.equal(at(stock,24,21),0);
 assert.equal(simulationStockClearance(stock,componentGeometry(p).components,...row,0),null);
 removeSweep(stock,...row,p);
 // The smooth neck leaves the mouth untouched, but both shoulders lose
 // the head thickness. Material missing from the pilot isn't counted twice.
 assert.ok(Math.abs(stock.removed-48*(p.diameter-p.slotWidth)*p.flute)<=48*p.flute*2*stock.dy);
 assert.deepEqual(stock.formVoids.get(Math.floor(21/stock.dy)*stock.nx+Math.floor(24/stock.dx)),[-8,-5]);
 assert.deepEqual(stock.heights,stock.initialHeights);
 assert.equal(dovetailSection(result).mouth,5);
 assert.match(sectionDisplay(result).note,/pré-rasgo.*volume estimado inclui o rebaixo/);
 const untouched=createStock({...result,p:{...p,slotPrepared:false}},{quality:'detail'});
 removeSweep(untouched,...row,p);
 assert.equal(at(untouched,24,18),0);
 const cutting={...p,neckCutting:true};
 removeSweep(untouched,...row,cutting);
 assert.equal(at(untouched,24,19),-8);
 assert.equal(at(untouched,24,21),0);
});

test('several levels under the male cap preserve its width, prepared shoulders and nominal stepped root',()=>{
 const p={...params,jointType:'male',jointRoughing:'none',neckCutting:false,slotWidth:5,slotPrepared:true};
 const section={height:8,topWidth:10,rootWidth:5,offset:7.5,capHeight:3};
 const paths=[-6,-8].flatMap(z=>[10.5,25.5].map(y=>[[-7,y,z],[55,y,z]]));
 const result={p,paths,modelSize,dovetailTrace:{section,channels:[[[0,18],[48,18]]]}};
 const s=createStock(result,{quality:'detail'});
 assert.equal(at(s,24,24),-5);
 assert.equal(at(s,24,22),0);
 for(const row of paths)removeSweep(s,...row,p);
 assert.equal(at(s,24,22),0);
 assert.equal(at(s,24,24),-8);
 assert.equal(at(s,24,35),0);
 assert.deepEqual(dovetailSection(result),{depth:8,topWidth:10,rootWidth:5,capHeight:3});
 const view=sectionDisplay(result);
 assert.match(view.title,/macho em T/);
 assert.match(view.note,/ombros já abertos.*volume estimado inclui os rebaixos/);
 assert.deepEqual(view.text,['10 mm','5 mm','8 mm']);
});
