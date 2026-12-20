import assert from 'node:assert/strict';
import {drawSimulationTool,simulationToolBounds} from '../../../src/simulation/simulation-tool-view.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';

const base={tool:'flat',diameter:6,flute:15,reach:37,shankDiameter:8,holderDiameter:32,holderLength:43};
const dovetail={...base,tool:'dovetail',diameter:12,flute:7,dovetailAngle:14,neckDiameter:6,neckLength:5};
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' != '+expected);
function display(p,options={},pitch=0,roll=0){
 const coats=[],tip=[11,-19,7],project=point=>{
  const [x,y,z]=projectViewDirection(point,.71,pitch,roll);
  return [480+x*4,320+y*4,z];
 };
 let path,saves=0;
 const ctx={
  save(){saves++;},restore(){saves--;},
  translate(x,y){const center=project(tip);close(x,center[0]);close(y,center[1]);},
  rotate(a){assert.ok(Number.isFinite(a));},
  beginPath(){path=[];},closePath(){},lineTo(x,y){path.push([x,y]);},
  ellipse(x,y,rx,ry,angle,a,b){assert.ok([x,y,rx,ry,angle,a,b].every(Number.isFinite)&&rx>=0&&ry>=0);path.push([x,y,rx,ry]);},
  createLinearGradient(x0,y0,x1,y1){return {x0,x1,colors:[],addColorStop(t,color){this.colors.push(color);}};},
  fill(){if(path.length>1)coats.push({alpha:this.globalAlpha,paint:this.fillStyle,path});},stroke(){}
 };
 const label=drawSimulationTool(ctx,project,tip,p,options);
 assert.equal(saves,0);
 return {coats,label};
}

for(const p of [base,{...base,tool:'ball'},{...base,tool:'tapered-ball',taperAngle:8},
 {...base,tool:'drill',drillAngle:118},{...base,tool:'drill',drillAngle:180},
 {...base,tool:'drill',drillAngle:90,drillKind:'center',drillTipDiameter:2,drillPilotLength:3,drillPilotAngle:118},
 {...base,tool:'drill',drillAngle:90,drillKind:'countersink',drillTipDiameter:2},
 {...base,tool:'drill',drillAngle:90,drillKind:'reamer',drillTipDiameter:5.5},
 {...base,tool:'vbit',vAngle:60,tipDiameter:0},{...base,tool:'vbit',vAngle:15,tipDiameter:.7},
 dovetail,{...dovetail,neckLength:0},{...dovetail,neckDiameter:5},{...dovetail,dovetailAngle:20},
 {...base,reach:15},{...base,reach:null},{...base,shankDiameter:null},{...base,holderLength:null}]){
 const {components}=createFixtureCollisionQuery(p,[]);
 const {coats}=display(p);
 assert.equal(coats.length,components.length);
 assert.deepEqual(simulationToolBounds(p),{height:components.at(-1).high,radius:Math.max(...components.map(c=>c.radius))});
 coats.forEach(({path,paint},i)=>{
  const c=components[i];
  close(paint.x1,c.radius*4);close(paint.x0,-c.radius*4);
  close(Math.max(...path.map(v=>v[1])),-c.low*4);close(Math.min(...path.map(v=>v[1])),-c.high*4);
  for(const [x,y] of path)close(Math.abs(x),4*c.radiusAt(-y/4));
 });
 for(const [pitch,roll] of [[.8,.5],[Math.PI/2,0],[-.25,-.6],[-Math.PI/2,1.2]]){
  const oblique=display(p,{},pitch,roll);
  assert.equal(oblique.coats.length,components.length);
  const ordered=pitch<0?components.slice().reverse():components;
  oblique.coats.forEach(({paint},i)=>close(paint.x1,ordered[i].radius*4));
 }
}
const transparent=display(base,{transparent:true});
assert.deepEqual(transparent.coats.map(c=>c.alpha),[1,1,.3]);
const near=display(base,{level:'near',component:'holder'}),hit=display(base,{level:'collision',component:'shank'});
assert.equal(near.label,'#ffab36');assert.equal(hit.label,'#ff4856');
assert.ok(near.coats[2].paint.colors.includes(near.label)&&!near.coats[1].paint.colors.includes(near.label));
assert.ok(hit.coats[1].paint.colors.includes(hit.label)&&!hit.coats[0].paint.colors.includes(hit.label));
assert.notEqual(display({...base,reach:null}).label,display(base).label);
const changed={...base};assert.equal(simulationToolBounds(changed).height,80);
changed.holderLength=20;assert.equal(simulationToolBounds(changed).height,57);
console.log('PASS: scaled cutter, shank and holder match collision geometry, camera roll, alerts and transparency.');
