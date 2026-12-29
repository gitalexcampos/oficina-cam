// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {machine,playback} from '../../helpers/machine-program.mjs';
import {routerGLB} from '../../helpers/machine-glb.mjs';
import {readMachineGLB} from '../../../src/machines/machine-glb.js';
import {machineGroups,machineBinding,mountingSurface} from '../../../src/simulation/machine-mount.js';
import {createRouterScene} from '../../../src/simulation/machine-scene.js';
import {tableFootprint,placeOnTable,placementIssue} from '../../../src/simulation/table-placement.js';
import {point,relative} from '../../../src/simulation/machine-chain.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {programGcodeLines} from '../../../src/postprocessors/program.js';
import {resolveOrigin,toWork} from '../../../src/cam/engine.js';
import {parseProject,serializeProject,loadConfigurationState} from '../../../src/projects/project.js';
import {changeConfiguration,configurationDocument,createConfigurationBook} from '../../../src/projects/project-configurations.js';
import {referenceFile} from '../../helpers/unit-reference.mjs';
import {tableLabel} from '../../../src/simulation/table-labels.js';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/browser-language.js';

const placement={machineId:'router-1',revision:'rev-1',x:25,y:-16,board:15};
const table={id:0,tri:2},nose={id:3,tri:2};
const near=(a,b)=>assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.0001,JSON.stringify({a,b}));
const fixtures=[[[5,5,0,10,5,0,10,10,0],[10,10,0,5,5,0,5,10,0]]];

test('Stock envelope includes symmetric margins, uses work axes, never uses G54 as table zero',()=>{
 const size=[76,50,12];
 const bed={width:350,depth:300};
 for(const originAxis of ['x+','x-','y+','y-']){
  const p={...playback(originAxis).sim.result.p,marginX:2,marginY:3,originX:220,originY:-777,originAxis};
  const origin=resolveOrigin(size,p);
  const fp=tableFootprint({size,p,origin,toWork,fixtures});
  near([fp.width,fp.depth],originAxis[0]==='x'?[80,56]:[56,80]);
  assert.equal(fp.clamps[0].length,4);
  const state=placeOnTable(bed,fp,'router-1','rev-1',placement);
  assert.equal(state.issue,'');
  assert.equal(state.overhang,false);
  const {space}=state;
  assert.equal(placementIssue({...placement,x:space.x,y:-space.y},space),'');
  assert.equal(placementIssue({...placement,x:space.x+.001},space),'outside');
  assert.equal(placementIssue({...placement,board:-1},space),'invalid');
  assert.equal(placementIssue({...placement,y:Infinity},space),'invalid');
  for(const [id,rev] of [['router-1','rev-2'],['router-2','rev-1']]){
   const stale=placeOnTable(bed,fp,id,rev,placement);
   assert.equal(stale.issue,'stale');
   near([stale.value.x,stale.value.y,stale.value.board],[0,0,0]);
  }
  assert.equal(placeOnTable({...bed,width:49},fp,'router-1','rev-1',placement).issue,'oversize');
  const changed=placeOnTable({...bed,width:fp.width+1},fp,'router-1','rev-1',placement);
  assert.equal(changed.issue,'outside');
  assert.equal(changed.value.x,0);
  assert.equal(changed.value.board,15);
  const clamp={...fp,clamps:[[[175,0]]]};
  assert.equal(placeOnTable(bed,clamp,'router-1','rev-1',placement).overhang,true);
 }
});

test('Mounted GLB · fixed and moving tables, spoilboard, clamp and tool, rewind, stock and NC parity',async()=>{
 for(const moving of [false,true])for(const axis of ['x+','y-'])for(const board of [0,15]){
  const lift=board?5:0;
  const model=await readMachineGLB(routerGLB(j=>{j.nodes[0].scale=[2,1,2];}));
  const groups=new Map(machineGroups.map((k,i)=>[i,k]));
  if(moving)groups.set(0,'tableY').set(1,'base');
  const mapping=machineBinding(model,groups,table,nose);
  const bed=mountingSurface(model,table);
  near([bed.width,bed.depth],[516,480]);
  const {sim,program}=playback(axis);
  const baseline=playback(axis).sim;
  for(const s of [sim,baseline])monitorSimulation(s,machine,[]);
  const nc=()=>[...programGcodeLines(program,{postProcessor:'mach3',outputUnit:'mm'})];
  const before=nc();
  const custom={model,mapping,machineId:placement.machineId,revision:placement.revision};
  const scene=createRouterScene({sim,toWork,fixtures,fail:assert.fail,custom,placement:{...placement,board,support:lift}});
  const support=moving?'tableY':'base';
  assert.equal(scene.placementIssue,'');
  const group=scene.frame.ranges.at(-1);
  assert.equal(group.id,support);
  assert.equal(group.count,board?36:0);
  if(board){
   const points=scene.frame.vertices.slice(group.first*9);
   const z=points.filter((_,i)=>i%9===2);
   near([Math.min(...z),Math.max(...z)],[0,board]);
  }
  for(const step of [0,.21,.87,.13,1]){
   for(const s of [sim,baseline]){
    s.safety.beginFrame();
    assert.ok(s.advance(step*s.plan.duration,Infinity,Infinity));
   }
   const {world}=scene.update(true,{});
   const piece=world.get('piece');
   const [w,d,h]=sim.result.modelSize;
   near(relative(world.get(support),point(piece,[w/2,d/2,-h])),[25,-16,board+lift]);
   for(const id of ['fixtures','stock','surface'])near(point(world.get(id),[5,5,0]),point(piece,[5,5,0]));
   near(relative(piece,point(world.get('tool'))),sim.position);
   if(moving)assert.equal(point(world.get('head'))[1],0);
   assert.deepEqual(sim.stock.heights,baseline.stock.heights);
   assert.deepEqual([sim.time,sim.safety.event,sim.stock.removed],[baseline.time,baseline.safety.event,baseline.stock.removed]);
  }
  assert.deepEqual(nc(),before);
  scene.dispose();
 }
});

test('Visual placement · per-setup copy, saved project, lazy reopening and absent or invalid metadata',()=>{
 const raw=referenceFile('mm','mm');
 const state=parseProject(raw);
 assert.equal(state.view?.tablePlacement,undefined);
 state.view={...state.view,tablePlacement:{...placement,bytes:'ignored'}};
 const current=parseProject(serializeProject(state));
 assert.deepEqual(current.view.tablePlacement,placement);
 const book=createConfigurationBook(current);
 const {next,state:copy}=changeConfiguration(book,{action:'duplicate',id:book.activeId,name:'B'},{document:current},{},'A');
 copy.view.tablePlacement.x=-3;
 assert.equal(current.view.tablePlacement.x,25);
 const saved=serializeProject(configurationDocument(next,copy));
 const reopened=parseProject(saved,{lazyConfigurations:true});
 const positions=reopened.configurations.map(row=>loadConfigurationState(row.state).view.tablePlacement);
 assert.deepEqual(positions,[placement,{...placement,x:-3}]);
 for(const patch of [{machineId:'/'},{board:-1},{support:-1},{revision:''},{x:'100'},{y:1e15}]){
  state.view.tablePlacement={...placement,...patch};
  assert.equal(parseProject(serializeProject(state)).view.tablePlacement,undefined);
 }
});

test('Table labels for all app languages',()=>{
 for(const lang of INTERFACE_LANGUAGES){
  const keys=['title','center','board','left','right','front','back','hint','note','invalid','oversize','outside',
   'overhang','loading','missing','stale'];
  for(const key of keys)assert.ok(tableLabel(key,lang)?.length>0);
 }
});
