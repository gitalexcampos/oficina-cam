import assert from 'node:assert/strict';
import {test} from 'node:test';
import {installRotaryMachine} from '../../../src/cam/rotary/rotary-machine.js';
import {defaultProjectMachine,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {saveLibraryMachine,readMachineLibrary,serializeMachineLibrary,importMachineLibrary} from '../../../src/machines/machine-library.js';
import {captureAppSettings,serializeAppSettings,parseAppSettings} from '../../../src/app/app-settings.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';

const base=defaultProjectMachine();
const ddcsIndex={letter:'B',stopMs:830,settleMs:510};
const machine=fields=>({...base,rotaryA:{...base.rotaryA,...fields}});
const store=()=>{const db=new Map();return {getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};};

test('A/B · aliases do not imply a mounting and conflicting DDCS overrides fail closed',()=>{
 assert.deepEqual(validateMachineProfile(base),base);
 assert.deepEqual(validateMachineProfile(machine({ddcsIndex})),machine({ddcsIndex}));
 for(const key of ['orientation','outputAxis']){
  for(const value of [undefined,null,'','auto',1,'a','b','X','Y','C',{},['B']]){
   assert.throws(()=>validateMachineProfile(machine({[key]:value})));
  }
 }
 assert.throws(()=>validateMachineProfile(machine({orientation:'B',outputAxis:'A',ddcsIndex})),/B-axis/);
 assert.throws(()=>validateMachineProfile(machine({orientation:'B',side:'y+'})),/B-axis/);
});

test('A/B · axis orientation and NC letter survive machine backups and independent project snapshots',()=>{
 const state={modelName:'Plate.stl',originalModel:{size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},rotation:[0,0,0],
  setup:{top:0,marginX:0,marginY:0},operations:[],tools:[],draft:{name:'Finish',toolNumber:2,
   parameters:{operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01}}};
 for(const fields of [{},{ddcsIndex},{orientation:'A',outputAxis:'B'},{orientation:'B'},{orientation:'B',outputAxis:'A',side:'x+'},
   {orientation:'B',outputAxis:'B',ddcsIndex}]){
  const source=store(),target=store(),profile=machine(fields),saved=saveLibraryMachine(source,profile);
  assert.deepEqual(saved.rotaryA,profile.rotaryA);
  importMachineLibrary(target,serializeMachineLibrary(readMachineLibrary(source)));
  assert.deepEqual(readMachineLibrary(target),[saved]);
  assert.deepEqual(parseAppSettings(serializeAppSettings(captureAppSettings(target))).machines,[saved]);
  const raw=serializeProject({...state,machine:saved}),restored=parseProject(raw);
  assert.equal(restored.rotary,undefined);
  assert.deepEqual(restored.machine,saved);
  assert.equal(serializeProject(restored),raw);
 }
});

test('A/B · mounting, DDCS waits and orientation-specific labels in the hardware editor',()=>{
 const elements=new Map(),labels=[];
 const panel={
  querySelector:s=>elements.get(s.slice(1)),querySelectorAll:()=>labels,
  set innerHTML(html){
   for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))elements.set(id,{
    parentElement:{},get valueAsNumber(){return Number(this.value);}
   });
   for(const [,am] of html.matchAll(/data-am="([^"]+)"/g))labels.push({dataset:{am}});
  }
 };
 let language='en';
 const ui=installRotaryMachine(panel,()=>language);
 const field=k=>elements.get('machine-a-'+k);
 const choose=(k,v)=>{const f=field(k);f.value=v;f.onchange();};
 const label=k=>labels.find(n=>n.dataset.am===k).textContent;
 const old=machine({ddcsIndex:{...ddcsIndex,letter:'A'}}).rotaryA;
 ui.fill(old);
 assert.deepEqual(ui.read(),old);
 choose('orientation','B');
 assert.equal(field('outputAxis').value,'auto');
 assert.deepEqual(ui.read(),{...old,orientation:'B',ddcsIndex});
 assert.equal(field('side').value,'x-');
 for(language of ['pt','en','es','de','it','fr','ru','tr']){
  ui.language();
  assert.ok(labels.every(n=>n.textContent&&!n.textContent.includes('{')));
  assert.ok(label('limits').includes('B'));
  assert.ok(label('addressHint').includes('Y'));
  assert.match(label('grip'),/B0°.*−X.*\+Z/);
  assert.equal(field('negative').textContent,'Y−');
  assert.equal(field('positive').textContent,'Y+');
  assert.match(field('auto').textContent,/B$/);
 }
 choose('outputAxis','A');
 assert.equal(field('ddcs-letter').disabled,true);
 assert.equal(field('ddcs-letter').value,'A');
 assert.deepEqual(ui.read(),{...old,orientation:'B',outputAxis:'A'});
 choose('outputAxis','auto');
 assert.equal(field('ddcs-letter').disabled,false);
 assert.equal(field('ddcs-letter').value,'B');
 ui.fill(machine({ddcsIndex}).rotaryA);
 assert.equal(field('orientation').value,'A');
 assert.equal(field('outputAxis').value,'auto');
 assert.equal(field('ddcs-letter').value,'B');
 assert.equal(field('negative').textContent,'X−');
 assert.deepEqual(ui.read(),machine({ddcsIndex}).rotaryA);
 ui.fill(base.rotaryA);
 choose('orientation','B');
 assert.deepEqual(ui.read(),machine({orientation:'B'}).rotaryA);
 choose('orientation','A');
 assert.deepEqual(ui.read(),base.rotaryA);
});
