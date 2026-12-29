// @ts-check
import {machineIssue,initMachineView} from '../../../src/simulation/machine-view.js';
import {machineViewLabel} from '../../../src/simulation/machine-view-labels.js';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/browser-language.js';
import {fixtureMesh} from '../../../src/safety/fixtures.js';
import {simulationAlertStyle} from '../../../src/safety/simulation-alerts.js';
import {Simulation} from '../../../src/simulation/simulation.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {createRouterScene} from '../../../src/simulation/machine-scene.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chain,point,relative,checkPose} from '../../../src/simulation/machine-chain.js';
import {readFrame,router} from '../../../src/simulation/machine-motion-view.js';
import {playback,machine,modelSize,deck} from '../../helpers/machine-program.mjs';
import {programGcodeLines} from '../../../src/postprocessors/program.js';
import {toWork} from '../../../src/cam/engine.js';
import {resolveOutputUnit,setProjectUnit} from '../../../src/ui/units.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const axes = ['x+','y+','x-','y-'];
const distance = (a,b) => Math.hypot(...a.map((x,i)=>x-b[i]));
function near(a,b,eps=1e-8) {
  const e = distance(a,b);
  assert.ok(e<=eps, JSON.stringify({a,b,e,eps}));
  return e;
}
const local = (p,o) => {
  const [x,y,z] = p.map((v,i)=>v-o.position[i]);
  return {'x+':[x,y,z],'x-':[-x,-y,z],'y+':[y,-x,z],'y-':[-y,x,z]}[o.axisX];
};
const nc = (file,outputUnit) => [...programGcodeLines(file,{postProcessor:'mach3',outputUnit})];
const go = (sim,t) => assert.ok(sim.advance(t,Infinity,Infinity));

test('4 · quatro orientações, unidades independentes e zero deslocado × Mach3', t=>{
  let count=0, samples=0, max=0;
  try {
    for (const axis of axes) for (const display of ['mm','in']) for (const output of ['project','mm','in']) {
      setProjectUnit(display);
      const {sim,program,pose} = playback(axis,true);
      const unit = resolveOutputUnit({display,output});
      assert.equal(unit,output==='project'?display:output);
      const lines = nc(program,unit), text = lines.join('\n').replace(/\([^)]*\)/g,'');
      const factor = unit==='mm'?1:25.4;
      assert.match(text,unit==='mm'?/\bG21\b/:/\bG20\b/);
      assert.doesNotMatch(text,unit==='mm'?/\bG20\b/:/\bG21\b/);
      assert.ok(text.search(/\bG2[01]\b/)<text.search(/\b[XYZ][-+.\d]/));
      const {start,moves} = ncMotionRecords(lines);
      function verify(target) {
        const {work,world} = pose();
        const expected = local(sim.position,program.origin);
        near(work,expected);
        const [a,b,c] = local(sim.position,{axisX:axis,position:[126,78,-38]});
        near(point(world.get('gantry')),[0,b,0]);
        near(point(world.get('carriage')),[a,b,0]);
        near(point(world.get('tool')),[a,b,deck+c]);
        for (const id of ['stock','fixtures','surface']) {
          near(point(world.get(id),sim.position),[a,b,deck+c]);
        }
        max = Math.max(max,near(work,target.map(x=>x*factor),3.2e-7));
        samples++;
      }
      verify(start);
      let i=0;
      while(sim.index<sim.plan.segmentCount) {
        const s=sim.currentSegment;
        go(sim,s.end);
        if(s.kind==='dwell')continue;
        const [mode,x,y,z]=moves[i++];
        assert.equal(mode,s.kind==='rapid'?'G0':'G1');
        verify([x,y,z]);
      }
      assert.equal(i,moves.length);
      assert.deepEqual(nc(program,unit),lines);
      count++;
    }
  } finally { setProjectUnit('mm'); }
  assert.equal(count,24);
  t.diagnostic(JSON.stringify({count,samples,maxMM:max}));
});

test('5 · tempo real do simulador, reconstrução da ponta, pausa, salto e retorno', t=>{
  const seen = {};
  let max=0, gpuMax=0, samples=0;
  for (const axis of axes) {
    const {sim,pose,program} = playback(axis);
    const emitted = nc(program,'mm');
    assert.equal(emitted.filter(s=>/^G0?[23] /.test(s)).length,5);
    function verify(kind) {
      const {world,work,pose:reconstructed}=pose();
      max = Math.max(max,near(reconstructed.position,sim.position,.01));
      const gpu = id=>Array.from(new Float32Array(world.get(id)));
      gpuMax = Math.max(gpuMax,near(relative(gpu('piece'),point(gpu('tool'))),sim.position,.01));
      near(reconstructed.axis,[0,0,1]);
      near(work,local(sim.position,program.origin));
      seen[kind]=(seen[kind]||0)+1;
      ++samples;
    }
    const before = sim.plan.duration;
    for (const s of sim.plan.segments) {
      const kind=s.arc?(s.a[2]===s.b[2]?'arc':'helix'):s.kind;
      go(sim,(s.start+s.end)/2);
      verify(kind);
      const p=sim.position.slice(), time=sim.time;
      go(sim,time);
      verify('pause');
      assert.deepEqual(sim.position,p);
      go(sim,s.end);
      verify(kind);
    }
    assert.equal(sim.kind,'done');
    assert.ok(sim.stock.removed>0);
    const final=sim.stock.heights.slice();
    for (const fraction of [.08,.93,.15,.62,0,1]) {
      const dest=before*fraction, kind=dest<sim.time?'back':'jump';
      go(sim,dest);
      verify(kind);
      const ref=playback(axis).sim;
      go(ref,dest);
      near(sim.position,ref.position,.01);
      near([sim.time],[dest]);
    }
    const other=playback(axis).sim;
    for (const s of other.plan.segments) {
      go(other,(s.start+s.end)/2);go(other,other.time);go(other,s.end);
    }
    assert.deepEqual(final,other.stock.heights);
    assert.equal(sim.plan.duration,before);
    assert.deepEqual(emitted,nc(program,'mm'));
  }
  for (const k of ['rapid','plunge','arc','helix','dwell','pause','jump','back']) assert.ok(seen[k],k);
  t.diagnostic(JSON.stringify({samples,seen,maxMM:max,float32MM:gpuMax}));
});

test('6 · troca instantânea com a ponta parada, comprimentos ausentes e modos incompatíveis',t=>{
  const {sim,program,pose} = playback();
  const swap=sim.plan.segments.find(s=>s.pauseReason==='tool-change');
  go(sim,swap.start);
  const short = pose().world;
  assert.equal(sim.currentParameters.reach,36);
  go(sim,swap.start+.001);
  const long=pose().world;
  assert.equal(sim.currentParameters.reach,62);
  near(point(short.get('tool')),point(long.get('tool')));
  for(const [mat,len] of [[short,36],[long,62]]) {
    const tip=point(mat.get('tool'));
    near(point(mat.get('head')),[tip[0],tip[1],tip[2]+len+35]);
  }
  go(sim,swap.end);
  near(point(pose().world.get('head')),point(long.get('head')));
  go(sim,swap.start-.01);
  assert.equal(sim.currentParameters.reach,36);
  const options={size:modelSize,origin:program.origin,deck,bottom:sim.stock.bottom,toWork};
  const frame=readFrame(sim);
  for (const v of [undefined,null,0,-1,NaN,Infinity]) {
    assert.throws(()=>router({...options,holderLength:machine.holderLength})({...frame,reach:v}),/reach/);
    assert.throws(()=>router({...options,holderLength:v})(frame),/holder/);
  }
  assert.throws(()=>readFrame({currentParameters:{rotaryAngle:0}}),/xyz/);
  assert.throws(()=>readFrame({currentParameters:{},machinePoint:()=>{}}),/xyz/);
  t.diagnostic('Mesma ponta, cabeçote deslocado em 26 mm.');
});

const base={id:'b',parent:null,rest:[0,0,0],kind:'fixed'};
const table={id:'mesa',parent:'b',kind:'rotary',axis:[0,0,3],pivot:[10,20,5],rest:[12,23,6]};
const tilt={id:'cabeça',parent:'corrediça',kind:'rotary',axis:[0,2,0],pivot:[3,0,1],rest:[7,0,1]};
const solve=chain([
  {id:'tip',kind:'fixed',parent:'cabeça',rest:[0,0,-40]}, tilt, table, base,
  {id:'corrediça',parent:'b',kind:'linear',rest:[40,55,65],axis:[1,0,0]},
  {id:'peça',parent:'mesa',kind:'fixed',rest:[2,0,0]},
  ...['stock','fixtures','surface'].map(id=>({id,parent:'peça',kind:'fixed',rest:[1,2,3]}))
]);
test('9 · pivô deslocado e articulação da cabeça, dois ramos, 100 retornos',t=>{
  let max=0, drift=0, tests=0;
  function check(a,b) {
    const frame=solve(new Map([['mesa',a],['cabeça',b],['corrediça',9]]));
    const u=a*Math.PI/180, v=b*Math.PI/180;
    const C=Math.cos(u), S=Math.sin(u), c=Math.cos(v), s=Math.sin(v);
    // Solução escalar independente. Coordenadas absolutas e depois projeção nas bases giradas.
    const px=10+4*C-3*S, py=20+4*S+3*C, pz=6;
    const tx=52+4*c-40*s, ty=55, tz=66-4*s-40*c;
    const pos=[(tx-px)*C+(ty-py)*S,(ty-py)*C-(tx-px)*S,tz-pz];
    const dir=[s*C,-s*S,c];
    const tip=frame.get('tip'), piece=frame.get('peça');
    near(point(tip),[tx,ty,tz]);
    near(point(piece),[px,py,pz]);
    near(point(tip,[0,0,1],0),[s,0,c]);
    for(const id of ['stock','fixtures','surface']) near(point(frame.get(id)),[px+C-2*S,py+S+2*C,9]);
    const r=checkPose(tip,piece,pos,dir);
    max=Math.max(max,near(r.position,pos),near(r.axis,dir));
    tests++;
    return frame;
  }
  const home=check(0,0);
  const angles=[0,90,-90,37];
  for(const a of angles) for(const b of angles) check(a,b);
  for(let i=0;i<100;i++) {
    check(90,-90);check(-90,37);check(37,90);
    for(const [id,m] of check(0,0)) drift=Math.max(drift,near(m,home.get(id),.01));
  }
  t.diagnostic(JSON.stringify({tests,drift,max}));
});

test('9 · recusas sem pose aproximada',()=>{
  const bad = (patch,pattern)=>assert.throws(()=>chain([base,{...table,...patch}]),pattern);
  bad({parent:'mesa'},/machineGeometry/);
  bad({parent:'solto'},/machineGeometry/);
  bad({parent:null,kind:'fixed'},/machineGeometry/);
  bad({axis:[0,0,0]},/machineGeometry/);
  bad({rest:[Infinity,0,0]},/machineGeometry/);
  bad({pivot:[NaN,0,0]},/machineGeometry/);
  bad({pivot:undefined},/machineGeometry/);
  bad({axis:[1,NaN,0]},/machineGeometry/);
  bad({kind:'linear',axis:[0,0,0]},/machineGeometry/);
  bad({id:'b'},/machineGeometry/);
  bad({kind:'outro'},/machineGeometry/);
  for(const val of [NaN,Infinity,undefined]) assert.throws(()=>chain([base,table])(new Map([['mesa',val]])),/machineGeometry/);
  const m=chain([base])(new Map()).get('b');
  assert.throws(()=>checkPose(m,m,[0,0,0],[0,0,0]),/machineGeometry/);
  assert.throws(()=>checkPose(m,m,[NaN,0,0],[0,0,1]),/machineGeometry/);
  assert.throws(()=>checkPose(m,m,[1,0,0],[0,0,1]),/machineGeometry/);
  assert.throws(()=>checkPose(m,m,[0,0,0],[0,0,-1]),/machineGeometry/);
});

test('XYZ · dimensions, no inference, multiple tools, disabled modes and languages',()=>{
 const {sim}=playback();
 monitorSimulation(sim,machine,[]);
 assert.equal(machineIssue(sim),'');
 assert.equal(machineIssue(null),'idle');
 assert.equal(machineIssue({...sim,indexed:true}),'xyz');
 assert.equal(machineIssue({...sim,cylindrical:true}),'xyz');
 assert.equal(machineIssue({...sim,result:{...sim.result,rotaryNC:{}}}),'xyz');
 monitorSimulation(sim,{...machine,holderLength:null},[]);
 assert.equal(machineIssue(sim),'holder');
 monitorSimulation(sim,{...machine,holderDiameter:null},[]);
 assert.equal(machineIssue(sim),'diameter');
 sim.result.operations[1].result.p.reach=null;
 assert.equal(machineIssue(sim),'reach');
 for(const key of ['show','notice','xyz','graphics','reach','holder','diameter','machineGeometry']){
  const words=INTERFACE_LANGUAGES.map(lang=>machineViewLabel(key,lang));
  assert.ok(words.every(w=>typeof w==='string'&&w.trim().length>0));
  assert.equal(new Set(words).size,key==='show'?9:10); // Portuguese and Spanish share “Mostrar máquina”.
  if(key==='show') assert.deepEqual(words,['Mostrar máquina','Show machine','Mostrar máquina','Maschine anzeigen',
   'Mostra macchina','Afficher la machine','Показать станок','Makineyi göster','Pokaż maszynę','顯示機台']);
 }
});

test('XYZ · angle and stock replay with real safety, fixtures, both branches and camera reset',async()=>{
 const {sim,program}=playback('y-');
 const baseline=playback('y-').sim;
 const fixtures=[{type:'box',id:'f1',name:'Support',width:16,depth:29,height:24,x:-52,y:12,z:-38,rotation:45}];
 for(const s of [sim,baseline]) monitorSimulation(s,machine,fixtures);
 const original={zoom:2.7,panX:83,panY:-37,yaw:-.4,pitch:.5,roll:0};
 let camera={...original};
 const elements=new Map();
 function get(id) {
  if(!elements.has(id)) elements.set(id,{checked:id==='sim-show-tool'});
  return elements.get(id);
 }
 const ctrl=initMachineView({get,language:()=> 'en',redraw:()=>{},getCamera:()=>camera,setCamera:v=>{camera=v;},
  getFixtures:()=>fixtures.map(f=>fixtureMesh(f)),toWork,simulationAlertStyle});
 ctrl.bind(sim);
 const box=get('sim-machine');
 assert.equal(box.checked,false);
 assert.equal(ctrl.frame(sim),null);
 const before=nc(program,'mm');
 box.checked=true;
 box.onchange();
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(camera.zoom,1);
 assert.deepEqual(ctrl.saved(),original);
 const current=ctrl.frame(sim);
 assert.ok(current.frame.ranges.some(item=>item.id==='fixtures'&&item.count===36));
 const geometry=current.frame.vertices;
 const stack=current.tool;
 assert.ok(stack.ranges.some(r=>r.part==='holder'));
 for(const step of [.1,.28,.5,.1,.7,.95,1]){
  for(const s of [sim,baseline]) {
   s.safety.beginFrame();
   go(s,step*s.plan.duration);
  }
  const view=ctrl.frame(sim);
  assert.equal(view.frame.vertices,geometry);
  assert.equal(view.tool===stack,sim.operationIndex===0);
  near(relative(view.world.get('piece'),point(view.world.get('tool'))),sim.position);
  assert.deepEqual(sim.safety.event,baseline.safety.event);
  assert.deepEqual(sim.stock.heights,baseline.stock.heights);
  assert.equal(sim.stock.removed,baseline.stock.removed);
  assert.equal(sim.time,baseline.time);
 }
 assert.deepEqual(before,nc(program,'mm'));
 get('sim-show-tool').checked=false;
 assert.equal(ctrl.frame(sim).tool,null);
 // Rebuild for a detail region. Capture the whole-stock camera before the detail view is fitted.
 const region=new Simulation(program,{machine,quality:'detail',region:{id:'part-a',x0:20,x1:90,y0:24,y1:90}});
 monitorSimulation(region,machine,fixtures);
 assert.equal(region.stock.region.id,'part-a');
 ctrl.bind(region);
 const whole={...camera};
 assert.deepEqual(whole,original);
 camera={...camera,zoom:1,panX:0,panY:0};
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.ok(ctrl.frame(region));
 ctrl.bind(sim);
 camera=whole;
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.deepEqual(ctrl.saved(),original);
 camera={...camera,yaw:2};
 box.checked=false;
 box.onchange();
 assert.deepEqual(camera,original);
 assert.equal(ctrl.frame(sim),null);
 box.checked=true;
 box.onchange();
 ctrl.reset();
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(ctrl.frame(sim),null);
 assert.equal(box.checked,false);
 assert.deepEqual(camera,original);
});

test('XYZ · context or buffer failure falls back without changing simulation',()=>{
 const {sim}=playback();
 monitorSimulation(sim,machine,[]);
 const errors=[];
 const scene=createRouterScene({sim,toWork,fixtures:[],fail:why=>errors.push(why)});
 const tip=sim.position.slice();
 scene.draw({createProgram(){throw Error('GPU allocation refused');}});
 assert.deepEqual(errors,['graphics']);
 assert.deepEqual(sim.position,tip);
 assert.equal(sim.time,0);
});
