// FluidNC rotary programs may delegate a change to Tn M6. The planned motion
// must stay identical to the M0 program; only the change protocol differs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const engine={createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,
 validateControllerProgram,validateMach4Tools,cutterProfile,createFixtureCollisionQuery};
const kit={...guards,...collisions,sweptRadius};
const read=(plan,options)=>[...plan.lines(options)].filter(l=>!l.startsWith('('));
const motion=lines=>lines.filter(l=>/^(?:G0?[0-3]\b|[XYZAB])/.test(l));

const drawing=prepareDXFDrawing(readDXF(readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8')),
 {name:'trace.dxf',unit:'mm',thickness:3});
const traceParameters={top:1,marginX:0,marginY:0,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0,
 operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,tipDiameter:0,diameter:6,flute:6,reach:12,shankDiameter:6,
 feed:800,plunge:140,rpm:12000,step:1,depth:.5,safe:6,resolution:.2,allowance:0,direction:'x',
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom',dxfProfileIds:dxfPaths(drawing).map(p=>p.id),
 cylinderTrace:{diameter:40,length:60,offsetX:0,angle:0,reverse:false,clearance:3}};
function trace(tools,postProcessor='fluidnc',orientation){
 const machine={...defaultMachineProfile(),rotaryA:{side:'x-',minAngle:-360,maxAngle:360,maxFeed:300,acceleration:60,...orientation}};
 const model=dxfStockModel(drawing);
 const entries=tools.map((toolNumber,i)=>({id:i+1,name:'Trace '+i,toolNumber,selected:true,parameters:traceParameters,
  result:generate(model,traceParameters,undefined,{machine})}));
 return createCylindricalProgram(entries,machine,kit,engine,'en',postProcessor);
}
const model=demoFaces(),rotary={...indexedDefaults(model),width:38,height:24,length:50};
function indexed(tools,angles,postProcessor='fluidnc'){
 const geo=createIndexedGeometry(model,[0,0,0],rotary,rotateModel);
 const face={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:50,
  allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',pathControl:'continuous'};
 const entries=tools.map((toolNumber,i)=>{
  const parameters=geo.parameters({...face,rotaryAngle:angles[i]});
  return {id:i+1,name:'Side '+i,toolNumber,selected:true,parameters,angle:angles[i],result:generate(geo.pose(angles[i]).model,parameters)};
 });
 return createRotaryProgram(entries,{...rotary,sweepRadius:sweptRadius(rotary),postProcessor},engine);
}
// Every change is stopped, in G94, and never followed by a cancelled offset.
function checkChanges(nc,expected){
 assert.deepEqual(nc.filter(l=>/M6$/.test(l)),expected.map(t=>'T'+t+' M6'));
 assert(!nc.some(l=>/\bG49\b|\bM0\b/.test(l)));
 assert(!nc.some(l=>/^T\d+$/.test(l)));
 assert.equal(nc.at(-1),'M30');
 let inverse=false,spinning=false;
 for(const [i,l] of nc.entries()){
  if(l==='G93')inverse=true;
  if(/\bG94\b/.test(l))inverse=false;
  if(/ M3$/.test(l))spinning=true;
  if(l==='M5')spinning=false;
  if(!/ M6$/.test(l))continue;
  assert(!inverse&&!spinning,l);
  assert.equal(nc[i+1],'M5');
  const next=nc.slice(i+1).filter(x=>/^G[01] /.test(x));
  assert.match(next[0],/^G0 Z\d/,'lift before any other motion');
 }
 // The mounted tool is unknown, so nothing may move before the first M6.
 assert.equal(motion(nc.slice(0,nc.indexOf('T'+expected[0]+' M6'))).length,0);
}

test('simultaneous rotary changes tools with Tn M6',()=>{
 const plan=trace([7,8,8,7]),nc=read(plan,{controllerTools:true}),paused=read(plan,{manualPause:true});
 checkChanges(nc,[7,8,7]);
 assert.equal(paused.filter(l=>l==='M0').length,2);
 // Dropping the restated X/Y leaves exactly the motion of the M0 program.
 const restated=[],moves=[];
 for(const l of motion(nc))(/^G0 X-?[\d.]+ Y-?[\d.]+$/.test(l)&&moves.length>3?restated:moves).push(l);
 assert.equal(restated.length,2);
 assert.deepEqual(moves,motion(paused));
 for(const l of restated)assert.match(l,/ Y0\.000$/);
 // The position restated after a change is the one before it.
 const at=nc.indexOf('T8 M6'),before=motion(nc.slice(0,at)).filter(l=>/ X/.test(l)).at(-1).match(/X(-?[\d.]+)/)[1];
 assert.equal(motion(nc.slice(at))[1],'G0 X'+before+' Y0.000');
});

test('indexed rotary changes tools between and within angles',()=>{
 const plan=indexed([1,2,3],[90,90,-90]),nc=read(plan,{controllerTools:true});
 checkChanges(nc,[1,2,3]);
 assert.deepEqual(motion(nc),motion(read(plan,{manualPause:true})));
});

test('a B-axis program restates the travel along Y',()=>{
 const nc=read(trace([7,8],'fluidnc',{orientation:'B'}),{controllerTools:true});
 checkChanges(nc,[7,8]);
 assert.match(motion(nc.slice(nc.indexOf('T8 M6')))[1],/^G0 X0\.000 Y-?[\d.]+$/);
});

test('inch output and coolant keep the change protocol',()=>{
 const plan=trace([7,8]),inch=read(plan,{controllerTools:true,outputUnit:'in',language:'en'});
 checkChanges(inch,[7,8]);
 assert(inch.some(l=>l.startsWith('G20 '))&&!inch.some(l=>l.startsWith('G21')));
 const wet=read(plan,{controllerTools:true,coolant:'mist'});
 checkChanges(wet,[7,8]);
 let on=false;
 for(const l of wet){if(l==='M7')on=true;if(l==='M9')on=false;if(/ M6$/.test(l))assert(!on);}
});

test('the option stays explicit and other rules still apply',()=>{
 const plan=trace([7,8]);
 assert.throws(()=>plan.lines().next(),/ferramenta|tool/i);
 assert.throws(()=>plan.lines({controllerTools:true,manualPause:true}).next(),/M6/);
 assert.throws(()=>trace([7,8],'linuxcnc').lines({controllerTools:true}).next(),/M6.*XYZ/);
 const reused=indexed([1,1],[90,-90]);
 reused.groups[1].program.operations[0].result.p.diameter=8;
 assert.throws(()=>reused.lines({controllerTools:true}).next(),/ferramenta|tool|geometria/i);
 // The default single-tool export is unchanged by a previous M6 export.
 const one=trace([7]),before=read(one);
 checkChanges(read(one,{controllerTools:true}),[7]);
 assert.deepEqual(read(one),before);
 assert(before.some(l=>/\bG49\b/.test(l))&&!before.some(l=>/M6/.test(l)));
});
