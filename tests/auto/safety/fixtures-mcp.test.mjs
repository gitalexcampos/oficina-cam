import assert from 'node:assert/strict';
import {createMCPApplication} from '../../../src/desktop/mcp-app.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';

const model={size:[20,20,4],triangles:[[0,0,-4,20,0,0,0,20,0]]};
const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+'};
const p={...setup,operation:'parallel',tool:'flat',diameter:4,flute:10,reach:20,shankDiameter:4,holderDiameter:20,holderLength:20,flutes:2,step:1,resolution:1,feed:1800,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,direction:'x',parallelAngle:0,pathControl:'continuous'};
function operation(id,points){return {id,name:'Pass '+id,selected:true,toolNumber:1,parameters:{...p},result:{paths:[points],p:{...p},modelSize:model.size.slice(),origin:resolveOrigin(model.size,p)}};}
const fixture={id:'clamp',name:'External clamp',type:'box',x:10,y:0,z:-2,width:2,depth:2,height:4,diameter:2,rotation:0,clearance:0};
function harness(entries,fixtures){
 if(fixtures?.length)for(const entry of entries){entry.result.fixtureAvoidance={version:1};entry.result.fixtureFingerprint=JSON.stringify(validateFixtures(fixtures));}
 let serial=0;const calls=[],s={id:'project',revision:0,active:true,name:'Fixture test',modelName:'Synthetic.stl',model,setup,rotation:[0,0,0],machine:{...defaultMachineProfile(),holderDiameter:p.holderDiameter,holderLength:p.holderLength},source:null,entries,pendingEdits:false,fixtures};
 const ports={state:id=>id===s.id?s:null,busy:()=>null,simulation:(open,play)=>calls.push({open,play})};
 const app=createMCPApplication(ports,{uuid:()=>String(++serial),now:()=>1000});
 const call=(name,args={},allowChanges=false)=>app.call(name,{projectId:s.id,...args},{allowChanges,isCurrent:()=>true});
 return {s,calls,app,call};
}
function success(result){assert.notEqual(result.isError,true,JSON.stringify(result.structuredContent));return result.structuredContent;}
async function artifactText(h,artifactId){return success(await h.app.call('read_artifact',{artifactId},{allowChanges:false,isCurrent:()=>true})).text;}

// Legacy exports retain their exact programmed motion and text for every post.
for(const postProcessor of ['mach3','grbl','linuxcnc']){
 const entries=[operation(1,[[0,0,-1],[20,0,-1]])],h=harness(entries,undefined);
 const output=success(await h.call('export_gcode',{postProcessor}));
 assert.equal(await artifactText(h,output.artifactId),programGcode(createProgram(entries),{postProcessor}));
 assert.equal(output.fixtureCheck,undefined);
}

// Fixture checks are applied to export, while playback remains available for
// inspecting the offending motion; MCP cannot bypass this via another post.
for(const postProcessor of ['mach3','grbl','linuxcnc']){
 const h=harness([operation(1,[[0,0,-1],[20,0,-1]])],[fixture]);
 const denied=await h.call('export_gcode',{postProcessor});
 assert.equal(denied.isError,true,'colliding fixtures prevent artifact creation');
 assert.match(denied.structuredContent.error.message,/fixador|clamp|colis|fixture/i);
 assert.equal(denied.structuredContent.artifactId,undefined);
 success(await h.call('show_simulation',{expectedRevision:0,play:false},true));
 assert.deepEqual(h.calls,[{open:true,play:false}]);
}

// A safe, independently positioned fixture is carried in inspection results.
{
 const h=harness([operation(1,[[0,0,-1],[20,0,-1]])],[{...fixture,x:100}]);
 const described=success(await h.call('get_project'));
 assert.equal(described.fixtures[0].x,100);described.fixtures[0].x=0;
 assert.equal(h.s.fixtures[0].x,100,'read-only MCP data cannot mutate setup geometry');
 const output=success(await h.call('export_gcode'));
 assert.ok(output.fixtureCheck,'export reports the check performed for this selection');
 assert.match(await artifactText(h,output.artifactId),/G54/);
 const before=structuredClone(h.s);
 const invalid=await h.call('update_setup',{expectedRevision:0,setup:{fixtures:[]}},true);
 assert.equal(invalid.isError,true);assert.equal(invalid.structuredContent.error.code,'INVALID_ARGUMENT');
 assert.deepEqual(h.s,before,'unsupported MCP patches cannot erase fixtures');
}

// Individually safe operations can collide during their shared rapid transfer.
{
 const entries=[operation(1,[[0,0,-1],[4,0,-1]]),operation(2,[[16,0,-1],[20,0,-1]])];
 const h=harness(entries,[{...fixture,z:4,height:2}]);
 success(await h.call('export_gcode',{operationIds:[1]}));
 success(await h.call('export_gcode',{operationIds:[2]}));
 const denied=await h.call('export_gcode');assert.equal(denied.isError,true,'the actual combined sequence is checked, including its between-operation rapid');
 const moved=h.s.fixtures[0];moved.y=30;
 const stale=await h.call('export_gcode');assert.equal(stale.isError,true);assert.equal(stale.structuredContent.error.code,'STALE_FIXTURE_PATH','even a collision-free moved fixture requires regenerating its omitted machining area');
 for(const entry of h.s.entries)entry.result.fixtureFingerprint=JSON.stringify(validateFixtures(h.s.fixtures));
 success(await h.call('export_gcode'));
 moved.y=0;
 assert.equal((await h.call('export_gcode')).isError,true,'fixture updates cannot reuse a stale successful export check');
}
// The first stage checked conflicts but never changed paths; its metadata
// cannot certify that a path was calculated with fixture exclusions enabled.
{
 const h=harness([operation(1,[[0,0,-1],[20,0,-1]])],[{...fixture,x:100}]);
 delete h.s.entries[0].result.fixtureAvoidance;
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const denied=await h.call('export_gcode',{postProcessor});assert.equal(denied.isError,true);assert.equal(denied.structuredContent.error.code,'STALE_FIXTURE_PATH');
 }
 h.s.entries[0].result.fixtureAvoidance={version:1};h.s.fixtures=[];
 const removed=await h.call('export_gcode');assert.equal(removed.isError,true);assert.equal(removed.structuredContent.error.code,'STALE_FIXTURE_PATH','removing the last fixture also changes the machining region');
}
console.log('PASS: MCP fixture inspection, immutable snapshots, all-post export guard, combined rapid transfer checking, no stale check reuse and simulation availability.');

// Changing only the machine holder makes the final assembly certificate stale,
// even when the fixture position is unchanged and the NC text is still valid.
{
 const h=harness([operation(1,[[0,0,-1],[20,0,-1]])],[{...fixture,x:100}]);
 success(await h.call('export_gcode'));
 h.s.machine.holderDiameter=30;
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const output=await h.call('export_gcode',{postProcessor});
  assert.equal(output.isError,true);assert.equal(output.structuredContent.error.code,'STALE_MACHINE_HOLDER');
 }
}
