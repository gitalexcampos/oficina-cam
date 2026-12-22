import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defaultMachineProfile,defaultProjectMachine,machineProfileKey,validateMachineProfile,validateRetractReference} from '../../../src/machines/machine-profile.js';
import {saveLibraryMachine,readMachineLibrary,importMachineLibrary,serializeMachineLibrary} from '../../../src/machines/machine-library.js';
import {captureAppSettings,serializeAppSettings,parseAppSettings} from '../../../src/app/app-settings.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const limits={minZ:-155.025,maxZ:0};
const parkXY={minX:-550,maxX:0,minY:0,maxY:200,x:-500.123,y:55};
const complete={...limits,parkZ:-5,storedZ:0,parkXY};
const storage=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};};

test('Machine references are opt-in, preserve zero, and do not change motion estimates',()=>{
 for(const machine of [defaultMachineProfile(),defaultProjectMachine()]){
  assert.ok(!Object.hasOwn(validateMachineProfile(machine),'retractReference'));
  for(const reference of [{...limits,storedZ:0},{...limits,parkZ:-12.59},complete]){
   const saved=validateMachineProfile({...machine,retractReference:reference});
   assert.deepEqual(saved.retractReference,reference);
   assert.notEqual(saved.retractReference,reference);
   if(reference.parkXY)assert.notEqual(saved.retractReference.parkXY,reference.parkXY);
   assert.equal(machineProfileKey(saved),machineProfileKey(machine));
  }
 }
});

test('Machine references reject incomplete, ambiguous, out-of-travel and imprecise coordinates',()=>{
 const invalid=[undefined,null,[],{},limits,{...limits,parkZ:-156},{...limits,storedZ:1},
  {...limits,storedZ:0,parkXY},{...complete,minZ:0},{...complete,maxZ:-160},{...complete,home:0},
  {...complete,parkZ:NaN},{...complete,storedZ:Infinity},{...complete,storedZ:null},{...complete,storedZ:''},
  {...complete,parkZ:-4.0001},{...complete,parkZ:'-5'},{...complete,maxZ:1000001},{...complete,minZ:undefined}];
 for(const xy of [null,[],{},{...parkXY,x:1},{...parkXY,y:-.001},{...parkXY,maxX:-555},
   {...parkXY,y:10.1234},{...parkXY,offset:4},{...parkXY,minY:NaN}])invalid.push({...complete,parkXY:xy});
 for(const reference of invalid){
  assert.throws(()=>validateRetractReference(reference),/G53/);
  assert.throws(()=>validateMachineProfile({retractReference:reference}),/G53/);
 }
});

test('G53 and G28 coordinates round-trip in machine library, backup and setup without leaking into legacy projects',()=>{
 const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};
 const state={name:'XYZ',modelName:'stock.stl',originalModel:{size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},
  rotation:[0,0,0],setup:{top:0,marginX:0,marginY:0},draft:{parameters,name:'Finish',toolNumber:2},operations:[],tools:[],postProcessor:'grbl'};
 const source=storage(),copy=storage();
 const machine=saveLibraryMachine(source,{...defaultMachineProfile(),retractReference:complete});
 const backup=serializeMachineLibrary(readMachineLibrary(source));
 importMachineLibrary(copy,backup);
 assert.deepEqual(readMachineLibrary(copy),[machine]);
 assert.deepEqual(parseAppSettings(serializeAppSettings(captureAppSettings(copy))).machines,[machine]);
 const raw=serializeProject({...state,machine}),loaded=parseProject(raw);
 assert.deepEqual(loaded.machine,machine);
 assert.equal(serializeProject(loaded),raw);
 const damaged=JSON.parse(raw);
 damaged.machine.retractReference.parkXY.x=7;
 assert.throws(()=>parseProject(JSON.stringify(damaged)),/G53/);
 delete damaged.machine.retractReference;
 assert.ok(!Object.hasOwn(parseProject(JSON.stringify(damaged)).machine,'retractReference'));
});
