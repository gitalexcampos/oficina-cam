import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {defaultMachineProfile,validateMachineProfile} from './dist/machine-profile.js';
import {generate,normalize,gcode} from './dist/engine.js';
import {Simulation} from './dist/simulation.js';
import {operationTimeEstimate} from './dist/time-estimate.js';
const source=fs.readFileSync('dist/app.js','utf8');
function appFunction(name){const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);const start=match.index+(source[match.index]==='\n'?1:0);for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){const text=source.slice(start,end);try{new vm.Script(text);return text;}catch{}}throw Error('Cannot isolate '+name);}
const nodes=new Map(),constructed=[],events=[],path={p:{feed:1800},paths:[[[0,0,0],[10,0,0]]]},entry={id:1,result:path,parameters:{feed:1800},selected:true},draft={parameters:{operation:'parallel',feed:1800},name:'Acabamento'};
const c={selectedPostProcessor:'mach3',selectedMachine:defaultMachineProfile(),validateMachineProfile,structuredClone,entries:[entry],result:path,sim:null,simActive:false,simulationPanelOpen:false,simTarget:0,simPlaying:false,
 $(id){if(!nodes.has(id))nodes.set(id,{value:'0',textContent:'',checked:false,disabled:false});return nodes.get(id);},
 Simulation:class{constructor(result,options){if(result.fail)throw Error('Plano inválido');this.result=result;this.options=options;this.time=0;this.plan={duration:50};constructed.push(this);}},
 clearSimulation(){events.push('clear');c.sim=null;c.simPlaying=false;c.simTarget=0;},describeSimulation(){events.push('describe');},updateSimulationUI(){},markProjectChanged(){events.push('dirty');},renderProgram(){events.push('render');},draw(){events.push('draw');},invalidate(){throw Error('Machine changes must not invalidate toolpaths');},
 captureProjectDraft:()=>draft,originalModel:{size:[10,10,2],triangles:[]},appliedRotation:[0,0,0],setupIds:[],operationParameters:e=>e.parameters,collectProjectTools:()=>[],projectSource:null,yaw:0,pitch:0,roll:0,zoom:1,panX:0,panY:0,
};
vm.createContext(c);vm.runInContext(['applyProjectMachine','prepareSimulation','captureProjectState'].map(appFunction).join('\n'),c);c.$('sim-quality').value='detail';
const plain=value=>JSON.parse(JSON.stringify(value)),original=plain({entries:c.entries,draft,result:c.result});
c.prepareSimulation(path);assert.equal(constructed.at(-1).options.machine,c.selectedMachine);assert.equal(constructed.at(-1).options.quality,'detail');
c.sim.time=17;c.simTarget=25;c.simActive=true;c.simPlaying=true;const old=c.sim,next={...defaultMachineProfile(),name:'Router oficina',acceleration:50,axes:{z:{maxFeed:900}}};events.length=0;c.applyProjectMachine(next);
assert.notEqual(c.sim,old);assert.equal(c.sim.result,path);assert.equal(c.sim.time,0);assert.equal(c.simTarget,0);assert.equal(c.simPlaying,false);assert.equal(c.simActive,true);assert.equal(constructed.at(-1).options.machine,c.selectedMachine);assert.deepEqual(c.selectedMachine,next);assert.deepEqual(events,['clear','describe','dirty','render','draw']);
assert.deepEqual(plain({entries:c.entries,draft,result:c.result}),original,'changing a machine never changes operation geometry, parameters or NC inputs');next.axes.z.maxFeed=123;assert.equal(c.selectedMachine.axes.z.maxFeed,900,'machine snapshot does not retain editor aliases');
const saved=c.captureProjectState();assert.deepEqual(saved.machine,c.selectedMachine);saved.machine.axes.z.maxFeed=999;assert.equal(c.selectedMachine.axes.z.maxFeed,900,'autosave gets an independent machine snapshot');
events.length=0;const before=c.selectedMachine,simulation=c.sim;assert.throws(()=>c.applyProjectMachine({...defaultMachineProfile(),acceleration:0}),/Aceleração/);assert.equal(c.selectedMachine,before);assert.equal(c.sim,simulation);assert.deepEqual(events,[]);
c.sim.result={fail:true};assert.throws(()=>c.applyProjectMachine(defaultMachineProfile()),/Plano inválido/);assert.equal(c.selectedMachine,before);assert.equal(c.sim,simulation,'failed timing cannot replace a valid current snapshot');c.sim=null;c.applyProjectMachine(defaultMachineProfile());assert.equal(c.sim,null,'machine editing does not create a simulation without a preview');
assert.match(appFunction('renderProgram'),/machiningTimeSummary\(entries,\{machine:selectedMachine\}\)/);assert.match(appFunction('renderProgram'),/machineTiming\.perOperation/);assert.match(appFunction('renderProgram'),/renderMachiningEstimate\([^\n]+machine:selectedMachine/);assert.match(appFunction('rebuildSimulationQuality'),/machine:selectedMachine/);
assert.match(appFunction('updateSimulationUI'),/dwell:'Pausa programada'/);assert.match(appFunction('describeSimulation'),/limites e aceleração da máquina/);assert.doesNotMatch(appFunction('describeSimulation'),/Tempo ideal/);
{
 const model=normalize([[0,0,0,8,0,0,8,6,-2],[0,0,0,8,6,-2,0,6,-2]]),p={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:2,flute:10,reach:20,step:1,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,areaMode:'stock',areaFaces:[]};
 const result=generate(model,p),nc=gcode(result);c.Simulation=Simulation;c.result=result;c.sim=null;c.selectedMachine=defaultMachineProfile();c.prepareSimulation(result);const duration=c.sim.plan.duration;
 assert.equal(duration,operationTimeEstimate(result,undefined,c.selectedMachine).duration,'the app preview and tree estimator use the same real motion model');
 c.applyProjectMachine({...defaultMachineProfile(),name:'Máquina lenta',maxFeed:600,rapidFeed:600,acceleration:10});assert.ok(c.sim.plan.duration>duration);assert.equal(c.sim.plan.duration,operationTimeEstimate(result,undefined,c.selectedMachine).duration);assert.equal(gcode(result),nc,'changing actual simulation kinematics leaves exported NC byte-identical');
}
console.log('PASS: machine application refreshes timing/playback and project snapshots without mutating CAM, tools, operations or cached paths; validation failures are atomic.');
