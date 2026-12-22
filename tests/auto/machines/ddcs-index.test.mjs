import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defaultProjectMachine,validateMachineProfile,machineProfileKey} from '../../../src/machines/machine-profile.js';
import {saveLibraryMachine,readMachineLibrary,importMachineLibrary,serializeMachineLibrary} from '../../../src/machines/machine-library.js';
import {captureAppSettings,serializeAppSettings,parseAppSettings} from '../../../src/app/app-settings.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {installRotaryMachine} from '../../../src/cam/rotary/rotary-machine.js';

const base=defaultProjectMachine(),defaults={letter:'A',stopMs:0,settleMs:1};
const configured={letter:'B',stopMs:2400,settleMs:650};
const machine=ddcsIndex=>({...base,rotaryA:{...base.rotaryA,ddcsIndex}});
const store=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};

test('DDCS indexed settings validate aliases and integer waits without changing XYZ timing or default profiles',()=>{
 assert.ok(!Object.hasOwn(base.rotaryA,'ddcsIndex'));
 assert.deepEqual(validateMachineProfile(base),base);
 for(const value of [defaults,configured,{letter:'B',stopMs:60000,settleMs:60000}]){
  const p=validateMachineProfile(machine(value));
  assert.deepEqual(p,machine(value));
  assert.notEqual(p.rotaryA.ddcsIndex,value);
  assert.equal(machineProfileKey(p),machineProfileKey(base));
 }
 for(const v of [undefined,null,[],{},false,1,'A',{...defaults,reverse:true},{...defaults,letter:'C'},{...defaults,letter:'a'},{letter:'A',settleMs:1},{letter:'B',stopMs:0}]){
  assert.throws(()=>validateMachineProfile(machine(v)));
 }
 for(const k of ['stopMs','settleMs'])for(const n of [undefined,NaN,null,true,'1',Infinity,-1,2.5,60001,...(k==='settleMs'?[0]:[])]){
  assert.throws(()=>validateMachineProfile(machine({...defaults,[k]:n})));
 }
});

test('DDCS machine preferences persist independently in a project, machine library and settings backup',()=>{
 const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};
 const state={name:'XYZ',modelName:'stock.stl',originalModel:{size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},
  rotation:[0,0,0],setup:{top:0,marginX:0,marginY:0},draft:{parameters,name:'Finish',toolNumber:2},operations:[],tools:[],postProcessor:'ddcs41'};
 for(const profile of [base,machine(defaults),machine(configured)]){
  const storage=store(),restored=store(),saved=saveLibraryMachine(storage,profile);
  importMachineLibrary(restored,serializeMachineLibrary(readMachineLibrary(storage)));
  assert.deepEqual(readMachineLibrary(restored),[saved]);
  assert.deepEqual(parseAppSettings(serializeAppSettings(captureAppSettings(restored))).machines,[saved]);
  const raw=serializeProject({...state,machine:saved}),loaded=parseProject(raw);
  assert.deepEqual(loaded.machine,saved);
  assert.equal(serializeProject(loaded),raw);
  assert.equal(loaded.rotary,undefined);
  assert.equal(loaded.postProcessor,'ddcs41');
  const damaged=JSON.parse(raw);
  damaged.machine.rotaryA.ddcsIndex={...defaults,stopMs:-1};
  assert.throws(()=>parseProject(JSON.stringify(damaged)));
 }
});

test('DDCS rotary editor keeps legacy absence, restores explicit defaults and checks hidden input in all languages',()=>{
 let lang='en';
 const nodes=new Map(),labels=[];
 const panel={
  querySelector:s=>nodes.get(s.slice(1)),querySelectorAll:()=>labels,
  set innerHTML(html){
   for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))nodes.set(id,{
    parentElement:{},focus(){this.focused=true;},
    get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
   });
   for(const [,am] of html.matchAll(/data-am="([^"]+)"/g))labels.push({dataset:{am}});
  }
 };
 const ui=installRotaryMachine(panel,()=>lang),field=k=>nodes.get('machine-a-'+k);
 const legacy={maxFeed:800,acceleration:120,minAngle:-180,maxAngle:225,side:'x+'};
 for(const axis of [legacy,base.rotaryA,machine(configured).rotaryA,machine(defaults).rotaryA,legacy]){
  ui.fill(axis);
  assert.deepEqual(ui.read(),axis);
 }
 for(const [key,v] of Object.entries(configured))field('ddcs-'+key).value=String(v);
 assert.deepEqual(ui.read(),{...legacy,ddcsIndex:configured});
 const contents=new Set();
 for(lang of ['pt','en','es','de','it','fr','ru','tr']){
  ui.language();
  const help=labels.find(l=>l.dataset.am==='ddcsHint').textContent;
  assert.match(help,/X/);contents.add(help);
  for(const [key,bad] of [['stopMs',''],['stopMs','1.5'],['settleMs','0'],['settleMs','60001']]){
   field('ddcsIndex').open=false;
   field('ddcs-'+key).value=bad;
   assert.throws(()=>ui.read(),/60000 ms/);
   assert.ok(field('ddcsIndex').open&&field('ddcs-'+key).focused);
   field('ddcs-'+key).value=String(configured[key]);
  }
 }
 assert.equal(contents.size,8);
});
