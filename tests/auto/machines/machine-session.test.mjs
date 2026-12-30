import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {defaultMachineProfile,validateMachineProfile,machineHolderKey,tappingMachineKey} from '../../../src/machines/machine-profile.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {generate,normalize,gcode} from '../../../src/cam/engine.js';
import {Simulation} from '../../../src/simulation/simulation.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {operationTimeEstimate} from '../../../src/cam/time-estimate.js';
import {limitZoom} from '../../../src/ui/spacemouse-camera.js';
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);const start=match.index+(source[match.index]==='\n'?1:0);for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){const text=source.slice(start,end);try{new vm.Script(text);return text;}catch{}}throw Error('Cannot isolate '+name);}
const nodes=new Map(),constructed=[],events=[],path={p:{feed:1800,tool:'flat',diameter:4,flute:10,safe:5},paths:[[[0,0,0],[10,0,0]]]},entry={id:1,result:path,parameters:{...path.p},selected:true},draft={parameters:{operation:'parallel',feed:1800},name:'Acabamento'};
const c={operation:'parallel',worker:null,recalculationRun:null,updateDrillingUI:()=>events.push('drilling'),fixtureManager:null,monitorSimulation,selectedPostProcessor:'mach3',selectedMachine:defaultMachineProfile(),validateMachineProfile,machineHolderKey,tappingMachineKey,updateSetupParameters,structuredClone,entries:[entry],result:path,sim:null,simActive:false,simulationPanelOpen:false,simTarget:0,simPlaying:false,
 $(id){if(!nodes.has(id))nodes.set(id,{value:'0',textContent:'',checked:false,disabled:false,dataset:{}});return nodes.get(id);},
 Simulation:class{constructor(result,options){if(result.fail)throw Error('Plano inválido');this.result=result;this.options=options;this.time=0;this.plan={duration:50};constructed.push(this);}},
 clearSimulation(){events.push('clear');c.sim=null;c.simPlaying=false;c.simTarget=0;},describeSimulation(){events.push('describe');},updateSimulationUI(){},markProjectChanged(){events.push('dirty');},renderProgram(){events.push('render');},draw(){events.push('draw');},invalidate(){if(!c.allowGeometryChange)throw Error('Timing-only machine changes must not invalidate toolpaths');events.push('invalidate');c.result=null;c.clearSimulation();c.markProjectChanged();},
 captureSharedSetup:()=>({}),status:message=>events.push(message),toolReachUI:{cancel:()=>events.push('cancel-reach')},allowGeometryChange:false,recalculationProgress:null,
 captureProjectDraft:()=>draft,originalModel:{size:[10,10,2],triangles:[]},appliedRotation:[0,0,0],setupIds:[],operationParameters:e=>e.parameters,collectProjectTools:()=>[],projectSource:null,yaw:0,pitch:0,roll:0,zoom:1,panX:0,panY:0,
};
c.limitZoom=limitZoom;vm.createContext(c);vm.runInContext(['applyProjectMachine','watchSimulation','prepareSimulation','currentModelName','captureProjectState','setupChanged'].map(appFunction).join('\n'),c);c.$('sim-quality').value='detail';
const plain=value=>JSON.parse(JSON.stringify(value)),original=plain({entries:c.entries,draft,result:c.result});
c.prepareSimulation(path);assert.equal(constructed.at(-1).options.machine,c.selectedMachine);assert.equal(constructed.at(-1).options.quality,'detail');
c.sim.time=17;c.simTarget=25;c.simActive=true;c.simPlaying=true;const old=c.sim,next={...defaultMachineProfile(),name:'Router oficina',acceleration:50,axes:{z:{maxFeed:900}}};events.length=0;c.applyProjectMachine(next);
assert.notEqual(c.sim,old);assert.equal(c.sim.result,path);assert.equal(c.sim.time,0);assert.equal(c.simTarget,0);assert.equal(c.simPlaying,false);assert.equal(c.simActive,true);assert.equal(constructed.at(-1).options.machine,c.selectedMachine);assert.deepEqual(c.selectedMachine,next);assert.deepEqual(events,['clear','describe','dirty','render','draw']);
assert.deepEqual(plain({entries:c.entries,draft,result:c.result}),original,'changing a machine never changes operation geometry, parameters or NC inputs');next.axes.z.maxFeed=123;assert.equal(c.selectedMachine.axes.z.maxFeed,900,'machine snapshot does not retain editor aliases');
const saved=c.captureProjectState();assert.deepEqual(plain(saved.machine),{...c.selectedMachine,holderDiameter:null,holderLength:null});saved.machine.axes.z.maxFeed=999;assert.equal(c.selectedMachine.axes.z.maxFeed,900,'autosave gets an independent machine snapshot');assert.equal(saved.machine.holderDiameter,null,'a new unknown machine snapshot cannot reacquire legacy tool-local holder geometry after opening');
events.length=0;const before=c.selectedMachine,simulation=c.sim;assert.throws(()=>c.applyProjectMachine({...defaultMachineProfile(),acceleration:0}),/Aceleração/);assert.equal(c.selectedMachine,before);assert.equal(c.sim,simulation);assert.deepEqual(events,[]);
c.sim.result={fail:true};assert.throws(()=>c.applyProjectMachine(defaultMachineProfile()),/Plano inválido/);assert.equal(c.selectedMachine,before);assert.equal(c.sim,simulation,'failed timing cannot replace a valid current snapshot');c.sim=null;c.applyProjectMachine(defaultMachineProfile());assert.equal(c.sim,null,'machine editing does not create a simulation without a preview');
assert.match(appFunction('renderProgram'),/const motionPost=typeof selectedPostProcessor==='undefined'\?'mach3':selectedPostProcessor/);
assert.match(appFunction('renderProgram'),/machiningTimeSummary\(entries,\{machine:selectedMachine,motionPost\}\)/);assert.match(appFunction('renderProgram'),/machineTiming\.perOperation/);assert.match(appFunction('renderProgram'),/renderMachiningEstimate\([^\n]+machine:selectedMachine,motionPost/);assert.match(appFunction('rebuildSimulationQuality'),/machine:selectedMachine/);
assert.match(appFunction('updateSimulationUI'),/dwell:'Pausa programada'/);assert.match(appFunction('describeSimulation'),/limites e aceleração da máquina/);assert.doesNotMatch(appFunction('describeSimulation'),/Tempo ideal/);
{
 const model=normalize([[0,0,0,8,0,0,8,6,-2],[0,0,0,8,6,-2,0,6,-2]]),p={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:2,flute:10,reach:20,step:1,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,areaMode:'stock',areaFaces:[]};
 const result=generate(model,p),nc=gcode(result);c.Simulation=Simulation;c.result=result;c.sim=null;c.selectedMachine=defaultMachineProfile();c.prepareSimulation(result);const duration=c.sim.plan.duration;
 assert.equal(duration,operationTimeEstimate(result,undefined,c.selectedMachine).duration,'the app preview and tree estimator use the same real motion model');
 c.applyProjectMachine({...defaultMachineProfile(),name:'Máquina lenta',maxFeed:600,rapidFeed:600,acceleration:10});assert.ok(c.sim.plan.duration>duration);assert.equal(c.sim.plan.duration,operationTimeEstimate(result,undefined,c.selectedMachine).duration);assert.equal(gcode(result),nc,'changing actual simulation kinematics leaves exported NC byte-identical');
}
{
 c.allowGeometryChange=true;c.selectedMachine=defaultMachineProfile();c.entries=[{...entry,result:path},{id:2,parameters:{operation:'adaptive3d',restMachining:true,feed:800},result:path,selected:false}];c.result=path;c.sim={result:path,time:11};c.simActive=true;c.simPlaying=true;c.recalculationProgress={done:1};events.length=0;
 const holder={...defaultMachineProfile(),holderDiameter:50,holderLength:60};c.applyProjectMachine(holder);
 assert.equal(c.selectedMachine.holderDiameter,50);assert.equal(c.selectedMachine.holderLength,60);
 assert(c.entries.every(e=>e.result===null&&e.staleReason==='Porta-ferramenta da máquina alterado'),'actual setup invalidation clears selected, unselected and stock-dependent operations');
 assert.equal(c.result,null);assert.equal(c.sim,null);assert.equal(c.simPlaying,false);assert.equal(c.recalculationProgress,null);assert(events.includes('cancel-reach'));assert(events.includes('dirty'));assert(events.some(event=>String(event).includes('Recalcular operações')));
 assert.deepEqual(plain(c.entries.map(e=>e.parameters.feed)),[1800,800],'geometry changes preserve cutting parameters');
 const before=plain({machine:c.selectedMachine,entries:c.entries,result:c.result,sim:c.sim});events.length=0;
 for(const patch of [{holderDiameter:0},{holderLength:-1},{holderDiameter:Infinity}])assert.throws(()=>c.applyProjectMachine({...holder,...patch}),/porta-ferramenta/);
 assert.deepEqual(plain({machine:c.selectedMachine,entries:c.entries,result:c.result,sim:c.sim}),before);assert.deepEqual(events,[],'invalid holder edits are atomic');
 c.entries=[{...entry,result:path}];c.result=path;events.length=0;c.applyProjectMachine({...holder,name:'Renamed',maxFeed:2000});assert.equal(c.result,path);assert.equal(c.entries[0].result,path);assert(!events.includes('invalidate'),'same holder with new speed/name retains geometry');
 events.length=0;c.applyProjectMachine({...holder,holderDiameter:null,holderLength:null});assert.equal(c.entries[0].result,null);assert.equal(c.result,null);assert.equal(c.selectedMachine.holderDiameter,null,'clearing holder geometry also invalidates paths rather than silently trusting old checks');
}
{
 const tapping={controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:600,overrun:.8};
 const machine={...defaultMachineProfile(),tapping};
 const tapped={...path,p:{...path.p,operation:'tap',tool:'tap',blankConfirmed:true},tapping:{machine}};
 const tapEntry={id:2,parameters:tapped.p,result:tapped,selected:false};
 c.selectedMachine=machine;c.operation='tap';c.$('tapConfirmed').checked=true;
 c.entries=[entry,tapEntry];c.result=tapped;c.sim=null;
 c.applyProjectMachine({...machine,rapidFeed:2700});
 assert.equal(c.entries[1].result,tapped);assert.equal(c.$('tapConfirmed').checked,true);
 const changed={...machine,tapping:{...tapping,overrun:1}};
 c.worker={};assert.throws(()=>c.applyProjectMachine(changed),/Aguarde/);c.worker=null;
 assert.equal(c.result,tapped);assert.equal(c.selectedMachine.tapping.overrun,.8);
 c.sim={result:tapped,time:2};events.length=0;c.applyProjectMachine(changed);
 assert.equal(c.result,null);assert.equal(c.sim,null);assert.equal(c.$('tapConfirmed').checked,false);
 assert.equal(c.entries[1].result,null);assert.equal(c.entries[1].parameters.blankConfirmed,false);assert.match(c.entries[1].staleReason,/macho/);
 assert.equal(c.entries[0],entry,'machine tapping edits keep unrelated milling operations');
 assert.equal(tapEntry.parameters.blankConfirmed,true,'previous snapshot remains immutable');
 assert.ok(events.includes('dirty'));assert.ok(events.includes('drilling'));
 c.entries=[entry,tapEntry];c.operation='parallel';c.result=path;
 c.applyProjectMachine(defaultMachineProfile());
 assert.equal(c.entries[1].result,null);assert.equal(c.result,path,'disabling synchronized tapping preserves a milling preview');
}
console.log('PASS: timing-only machine application preserves CAM; holder geometry invalidates all paths, reach and stock dependencies; snapshots and validation/timing failures are atomic.');
