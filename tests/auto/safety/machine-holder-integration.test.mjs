import assert from 'node:assert/strict';
import {defaultMachineProfile,machineHolderKey} from '../../../src/machines/machine-profile.js';
import {withMachineHolder,machineHolderResultMatches,migrateLegacyMachineHolder} from '../../../src/machines/machine-tool.js';
import {generate,gcode} from '../../../src/cam/engine.js';
import {validateFixtures,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const small={...defaultMachineProfile(),holderDiameter:2,holderLength:5},large={...small,holderDiameter:12},unknown={...small,holderDiameter:null,holderLength:null};
const p={operation:'face',tool:'flat',diameter:2,flute:4,reach:10,shankDiameter:2,holderDiameter:99,holderLength:99,feed:1200,plunge:300,rpm:15000,safe:5,depth:1,step:1,resolution:.5,top:0,marginX:0,marginY:0,allowance:0,direction:'x',faceZRef:'stock-top',faceExtension:1,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top'};
const tool=withMachineHolder(p,small);assert.equal(tool.holderDiameter,2);assert.equal(tool.holderLength,5);assert.equal(p.holderDiameter,99);assert.equal(tool.reach,10);assert.equal(tool.shankDiameter,2);
for(const machine of [defaultMachineProfile(),unknown]){const actual=withMachineHolder(p,machine);assert.equal(actual.holderDiameter,null);assert.equal(actual.holderLength,null,'unknown machine geometry never inherits an old tool-local holder');}
const model={size:[20,12,4],triangles:[]},fixtures=validateFixtures([{id:'tall',name:'Holder-only clamp',type:'box',x:25,y:6,z:10,width:2,depth:4,height:2,clearance:.5}]);
const narrow=generate(model,p,undefined,{machine:small,fixtures});
assert.equal(narrow.fixtureReport.status,'clear');assert.equal(narrow.p.holderDiameter,2);assert.equal(narrow.machineHolderFingerprint,machineHolderKey(small));
const asWide={...narrow,p:withMachineHolder(narrow.p,large)},oldMotion=analyzeFixtureCollisions(asWide,fixtures,{segments:simulationMotionSegments(asWide)});
assert(oldMotion.collisions.some(hit=>hit.component==='holder'),'enlarging the machine holder alone invalidates a previously clear route');
assert(!oldMotion.collisions.some(hit=>hit.component==='cutter'||hit.component==='shank'),'fixture is outside cutting/shank geometry');
const wide=generate(model,p,undefined,{machine:large,fixtures});
assert.equal(wide.fixtureReport.status,'clear');assert(wide.fixtureAvoidance.omittedLength>narrow.fixtureAvoidance.omittedLength);assert.notEqual(gcode(wide),gcode(narrow),'machine holder geometry changes generated avoidance, not just a display field');
const noHolder=generate(model,p,undefined,{machine:unknown,fixtures});assert.equal(noHolder.p.holderDiameter,null);assert.equal(noHolder.fixtureReport.status,'incomplete');assert(noHolder.fixtureReport.missingComponents.some(item=>item.component==='holder'));
assert(machineHolderResultMatches(narrow,small));assert(!machineHolderResultMatches(narrow,large));assert(machineHolderResultMatches({operations:[{result:narrow},{result:narrow}]},small));assert(!machineHolderResultMatches({operations:[{result:narrow},{result:wide}]},small));
assert(machineHolderResultMatches({p:{holderDiameter:2,holderLength:5}},small),'legacy exact geometry can match without the new fingerprint');assert(!machineHolderResultMatches({p:{holderDiameter:99,holderLength:99}},small));

const adaptive={...p,operation:'adaptive3d',diameter:2,flute:10,reach:20,adaptiveLoad:.5,adaptiveFineStep:0,adaptiveHelixDiameter:1,adaptiveRampAngle:3,restMachining:true,meshMode:'adaptive',meshTolerance:.05,areaMode:'stock'};
for(const operation of ['adaptive3d','contours2d'])assert.throws(()=>generate(model,{...adaptive,operation,restMachining:operation==='adaptive3d'},undefined,{machine:large,previousOperations:[{id:'prior',name:'Earlier cut',result:narrow}]}),/Porta-ferramenta da máquina alterado.*Earlier cut/,'stock-dependent planning requires predecessor geometry matching this machine');
assert.equal(machineHolderResultMatches(narrow,{...small,maxFeed:2000,acceleration:80}),true,'timing changes do not invalidate holder geometry');

const migrated=migrateLegacyMachineHolder(defaultMachineProfile(),[{holderDiameter:20,holderLength:70},{holderDiameter:55,holderLength:40},{holderDiameter:null}]);assert.equal(migrated.holderDiameter,55);assert.equal(migrated.holderLength,70,'mixed legacy records use the conservative dimensions of their envelopes');
assert.equal(migrateLegacyMachineHolder(unknown,[p]).holderDiameter,null,'explicit unknown in a machine blocks later legacy fallback');assert.equal(migrateLegacyMachineHolder({...defaultMachineProfile(),holderDiameter:null},[p]).holderLength,undefined,'a partial explicit machine holder is not supplemented silently');
const state={name:'Old holders',modelName:'Synthetic.stl',originalModel:{size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},rotation:[0,0,0],setup:{top:0,marginX:0,marginY:0},draft:{parameters:{...p,holderDiameter:30,holderLength:80},name:'Draft',toolNumber:1,editingId:null,pending:false},operations:[{id:1,name:'One',toolNumber:1,parameters:{...p,holderDiameter:60,holderLength:20},selected:true,needsAreaReview:false},{id:2,name:'Two',toolNumber:2,parameters:{...p,holderDiameter:25,holderLength:65},selected:true,needsAreaReview:false}],tools:[],machine:defaultMachineProfile()};
const opened=parseProject(serializeProject(state));assert.equal(opened.machine.holderDiameter,60);assert.equal(opened.machine.holderLength,80);assert.equal(Object.hasOwn(state.machine,'holderDiameter'),false,'migration does not mutate the original project machine');
const legacyFile=JSON.parse(serializeProject(state));delete legacyFile.machine.holderDiameter;delete legacyFile.machine.holderLength;const legacyOpened=parseProject(JSON.stringify(legacyFile));assert.equal(legacyOpened.machine.holderDiameter,60);assert.equal(legacyOpened.machine.holderLength,80,'the reader itself migrates old files whose machine lacks holder fields');
delete legacyFile.machine;assert.equal(parseProject(JSON.stringify(legacyFile)).machine.holderDiameter,60,'pre-machine-registration projects also retain their known legacy holder envelope');
const explicit=parseProject(serializeProject({...state,machine:unknown}));assert.equal(explicit.machine.holderDiameter,null);assert.equal(explicit.machine.holderLength,null);
const known=parseProject(serializeProject({...state,machine:small}));assert.equal(known.machine.holderDiameter,2);assert.equal(known.machine.holderLength,5,'explicit machine dimensions win over every legacy operation holder');
console.log('PASS: actual holder-only avoidance changes, unknown override, geometry fingerprint/predecessor checks and conservative legacy-project migration.');
