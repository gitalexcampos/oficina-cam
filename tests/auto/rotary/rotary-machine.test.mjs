import assert from 'node:assert/strict';
import {defaultMachineProfile,validateMachineProfile,machineProfileKey} from '../../../src/machines/machine-profile.js';
import {readMachineLibrary,saveLibraryMachine,serializeMachineLibrary,importMachineLibrary} from '../../../src/machines/machine-library.js';
import {initMachineLibraryUI} from '../../../src/machines/machine-library-ui.js';
import {captureAppSettings,serializeAppSettings,parseAppSettings} from '../../../src/app/app-settings.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {installRotaryMachine} from '../../../src/cam/rotary/rotary-machine.js';

const axis={maxFeed:720,acceleration:90,minAngle:-180,maxAngle:270,side:'x-',
 chuck:{diameter:80,length:35},
 jaws:{count:3,width:12,height:15,depth:7,gripDiameter:42,phase:90},
 tailstock:{diameter:45,length:90,tipDiameter:20,tipLength:25}};
const profile={...defaultMachineProfile(),name:'Rotary',holderDiameter:35,holderLength:60,rotaryA:axis};
const normalized=validateMachineProfile(profile);
assert.deepEqual(normalized,profile);
normalized.rotaryA.jaws.width=27;
assert.equal(profile.rotaryA.jaws.width,12);
assert.equal(machineProfileKey(profile),machineProfileKey(defaultMachineProfile()),'A does not change XYZ timing');
assert.equal(validateMachineProfile({...profile,rotaryA:{...axis,side:'x+'}}).rotaryA.side,'x+');
for(const value of [-.01,1000.001,NaN,Infinity,'1',null,true,undefined]){
 assert.throws(()=>validateMachineProfile({rotaryA:{...axis,safetyMargin:value}}),/A-axis/);
}
for(const value of [0,1,'false',null,undefined]){
 assert.throws(()=>validateMachineProfile({rotaryA:{...axis,autoAvoid:value}}),/A-axis/);
}
for(const [key,v] of [['side','y+'],['maxFeed',0],['minAngle',1],['minAngle',-361],['maxAngle',-1],['acceleration',NaN],['minAngle','-180'],['tailstock',null],['chuck',undefined],['jaws',{...axis.jaws,count:3.5}],['jaws',{...axis.jaws,phase:361}],['chuk',axis.chuck]]){
 assert.throws(()=>validateMachineProfile({...profile,rotaryA:{...axis,[key]:v}}),/A-axis/,key);
}
for(const part of ['chuck','jaws','tailstock'])for(const key of Object.keys(axis[part])){
 for(const bad of [undefined,Infinity,null,'5',...(key==='phase'?[]:[0])])
  assert.throws(()=>validateMachineProfile({rotaryA:{...axis,[part]:{...axis[part],[key]:bad}}}),/A-axis/,part+'.'+key);
}
assert.throws(()=>validateMachineProfile({rotaryA:{...axis,minAngle:0,maxAngle:0}}));
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};
const store=memory(),other=memory(),saved=saveLibraryMachine(store,profile);
const raw=serializeMachineLibrary(readMachineLibrary(store));
importMachineLibrary(other,raw);
assert.deepEqual(readMachineLibrary(other),[saved]);
assert.equal(importMachineLibrary(other,raw).skipped,1);
const altered=JSON.parse(raw);altered.machines[0].rotaryA.chuck.length=-1;
assert.throws(()=>importMachineLibrary(other,JSON.stringify(altered)));
assert.deepEqual(readMachineLibrary(other),[saved]);
assert.deepEqual(parseAppSettings(serializeAppSettings(captureAppSettings(other))).machines,[saved]);
saveLibraryMachine(store,{...saved,rotaryA:{...axis,side:'x+'}},saved);
assert.throws(()=>saveLibraryMachine(store,saved,saved),/outra aba/);

const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};
const xyz={modelName:'Part.stl',originalModel:{size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},rotation:[0,0,0],setup:{top:0,marginX:0,marginY:0},draft:{parameters,name:'Finish',toolNumber:2,editingId:null,pending:false},operations:[],tools:[],machine:saved};
const loaded=parseProject(serializeProject(xyz));
assert.deepEqual(loaded.machine,saved);assert.equal(loaded.rotary,undefined,'machine capability does not enable indexing');
for(const [safetyMargin,autoAvoid] of [[0,false],[1,true],[2.5,false]]){
 const machine={...saved,rotaryA:{...axis,safetyMargin,autoAvoid}};
 assert.deepEqual(parseProject(serializeProject({...xyz,machine})).machine,machine);
 const newStore=memory();
 importMachineLibrary(newStore,serializeMachineLibrary([machine]));
 assert.deepEqual(readMachineLibrary(newStore),[machine]);
}

// A minimal DOM surface exercises the real form events, including a module
// fetch failure, read-before-load, switching machines and live relabelling.
const nodes=new Map();
function element(){
 return {children:[],dataset:{},parentElement:{},append(n){this.children.push(n);},replaceChildren(){this.children=[];},setAttribute(){},focus(){},
  querySelector:s=>nodes.get(s.slice(1)),querySelectorAll:()=>labels,get value(){return this.str??'';},set value(v){this.str=String(v);},
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);},
  set innerHTML(s){
   for(const [,id] of s.matchAll(/\bid="([^"]+)"/g))nodes.set(id,element());
   for(const [,am] of s.matchAll(/data-am="([^"]+)"/g))labels.push({dataset:{am}});
  }};
}
const labels=[],field=k=>nodes.get('machine-'+k),uiStore=memory();
let current=defaultMachineProfile(),lang='pt',attempts=0;
globalThis.document={createElement:element};
const ui=initMachineLibraryUI({storage:uiStore,getCurrent:()=>current,onApply:v=>{current=v;},getLanguage:()=>lang,
 loadRotary:async()=>{if(!attempts++)throw Error('Offline');return {installRotaryMachine};}});
assert.equal(attempts,0);
field('new').onclick();field('name').value='Rotary';
field('rotary').checked=true;await field('rotary').onchange();
assert.match(field('rotary-fields').textContent,/Desmarque/);
await field('save').onclick();
assert.equal(readMachineLibrary(uiStore).length,1,'missing editor cannot silently drop hardware');
field('rotary').checked=false;await field('rotary').onchange();
field('rotary').checked=true;const ready=field('rotary').onchange();
const early=field('save').onclick();await Promise.all([early,ready]);
assert.equal(readMachineLibrary(uiStore).length,1,'save blocked while loading');
assert.equal(field('a-jaws-group').hidden,true);
assert.equal(field('a-chuck-fields').disabled,true);
assert.equal(field('a-protection').disabled,true);
assert.equal(field('a-safetyMargin').value,'1');
assert.equal(field('a-autoAvoid').checked,true);
for(const [k,v] of Object.entries(axis)){
 if(typeof v!=='object'){field('a-'+k).value=v;continue;}
 field('a-'+k).checked=true;field('a-'+k).onchange();
 for(const [key,value] of Object.entries(v))field('a-'+k+'-'+key).value=value;
}
for(lang of ['pt','en','es','it','de','fr','ru','tr']){
 ui.language();
 assert.ok(labels.length>20&&labels.every(el=>el.textContent?.length));
 assert.equal(field('a-jaws-width').value,'12');
}
lang='pt';ui.language();
assert.equal(field('a-protection').disabled,false);
assert.match(field('a-autoAvoid').title,/sobrar material/);
field('a-safetyMargin').value=-1;await field('save').onclick();
assert.match(field('message').textContent,/Margem de segurança/);
field('a-safetyMargin').value=.75;
field('a-jaws-count').value='2.5';await field('save').onclick();
assert.match(field('message').textContent,/Quantidade/);
field('a-jaws-count').value=3;await field('save').onclick();
const protectedAxis={...axis,safetyMargin:.75,autoAvoid:true};
assert.deepEqual(readMachineLibrary(uiStore)[1].rotaryA,protectedAxis);
assert.equal(current.rotaryA,undefined);
const apply=async()=>{field('form').onsubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));};
await apply();assert.deepEqual(current.rotaryA,protectedAxis);
field('a-autoAvoid').checked=false;await apply();
assert.equal(current.rotaryA.autoAvoid,false);
field('a-chuck').checked=false;field('a-chuck').onchange();await apply();
assert.equal(current.rotaryA.chuck,undefined);assert.equal(current.rotaryA.jaws,undefined);
assert.deepEqual(current.rotaryA.tailstock,axis.tailstock);
assert.equal(field('a-protection').disabled,false,'the tailstock alone needs protection');
field('rotary').checked=false;await field('rotary').onchange();await apply();
assert.equal(current.rotaryA,undefined);assert.equal(field('rotary-fields').disabled,true);
field('list').value=readMachineLibrary(uiStore)[1].id;field('list').onchange();
assert.equal(field('a-jaws-width').value,'12');assert.equal(attempts,2);
// Merely having machines with A, or restoring an XYZ project which uses one,
// must not fetch any indexed code. A stale observation cannot open a later form.
let pending,calls=0,active=saved;
globalThis.IntersectionObserver=class {
 constructor(callback){this.callback=callback;pending=this;}
 observe(n){this.target=n;}
 disconnect(){this.disconnected=true;}
 visible(){this.callback([{isIntersecting:true}],this);}
};
const deferred=initMachineLibraryUI({storage:other,getCurrent:()=>active,onApply:v=>{active=v;},
 loadRotary:async()=>{calls++;return {installRotaryMachine};}});
assert.equal(calls,0);assert.ok(field('rotary').checked);
const old=pending;
field('new').onclick();old.visible();
assert.ok(old.disconnected);assert.equal(calls,0);
deferred.resetToProject();field('maxFeed').value=1200;
await apply();
assert.equal(active.maxFeed,1200);assert.deepEqual(active.rotaryA,axis);
assert.equal(calls,0);
pending.visible();await new Promise(r=>setImmediate(r));
assert.equal(calls,1);assert.equal(field('a-tailstock-tipLength').value,'25');
assert.equal(field('a-safetyMargin').value,'0','a legacy mounted machine must retain its geometry');
assert.equal(field('a-autoAvoid').checked,false);
await apply();assert.deepEqual(active.rotaryA,axis);
assert.equal(field('rotary-fields').hidden,false);
delete globalThis.IntersectionObserver;
console.log('PASS: A-axis machine profile, complete hardware, fail-closed backup validation, independent XYZ, lazy editor retries, localized UI and library/project snapshots.');
