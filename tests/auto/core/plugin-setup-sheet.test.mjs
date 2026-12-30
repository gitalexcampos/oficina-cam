import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {captureSheet} from '../../../src/plugins/plugin-setup-report.js';
import {copySummary,copyReport,byteCount,checkAction} from '../../../src/plugins/plugin-protocol.js';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';
import {reviewedPackage} from '../../../src/plugins/plugin-official.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {pluginRegistry} from '../../../src/plugins/plugin-registry.js';
import {operationState} from '../../../src/ui/operation-state.js';
import {fixture} from '../../helpers/plugin-fixture.mjs';
import '../../helpers/plugin-harness.mjs';

const root=new URL('../../../plugins/official/setup-sheet/',import.meta.url);
const pkg=v=>readFileSync(new URL('Oficina-Setup-Sheet-'+v+'.ofplugin',root),'utf8');
const api=installedPlugins();
const id='io.github.gitalexcampos.plugins.preview.setup-sheet';
const context={tabId:'t',projectId:'p',setupId:'s',revision:2,authorization:'local'};
const vm=pluginSupervisor(()=>context);
function host(count=2){
 const entries=Array.from({length:count},(_,i)=>({
  id:i+1,name:'Private model '+i,toolNumber:i+1,
  result:{paths:[{secret:'secretToolpath'}],p:{diameter:4,tool:'flat',reach:24,operation:'face'}}
 }));
 return {
  entries,operationState,programReady:items=>items.length>0&&items.every(e=>!e.invalid),
  operationNames:{face:'Facing'},translateText:v=>v,cutterLabel:()=>'<Tool>',
  config:{name:'Private configuration'},unit:'in',offset:'G56',size:[32,24,8],origin:{position:[1,2,3],axisX:'y+'},
  parameters:{top:1,bottomMargin:2,marginX:4,marginY:1},
  fixtures:[{type:'box',name:'Private fixture',x:3,y:7,z:9,width:10,depth:5,height:6,rotation:30}],
  selectedMachine:{id:'custom'},selectedPostProcessor:'mach3',
  machiningTimeSummary:rows=>({duration:rows.length*4+2,perOperation:rows.map(e=>({id:e.id,duration:4}))})
 };
}
function report(m){
 m.sdk={min:2,max:2};
 m.capabilities=['js','setup.summary.read'];
 Object.assign(m.actions[0],{input:'setup-summary',output:'setup-report',scopes:['setup.summary.read'],requires:['js']});
}

test('setup summary uses actual saved results, fixture pose and host timing without leaking raw text',()=>{
 const h=host(),before=JSON.stringify(h);
 const {input}=captureSheet(h);
 assert.deepEqual(input.stock,[40,26,11]);
 assert.deepEqual(input.zero,[1,2,3]);
 assert.equal(input.offset,'G56');
 assert.deepEqual(input.fixtures,[[0,3,7,9,10,5,6,30,0]]);
 assert.equal(input.seconds,10);
 assert.equal(input.operations[0].seconds,4);
 assert.doesNotMatch(JSON.stringify(input),/Private|secret|Tool|paths|program|mach3/);
 assert.equal(JSON.stringify(h),before);
 assert.throws(()=>copySummary({...input,paths:[]}));
 assert.throws(()=>copySummary({...input,seconds:Infinity}));
 assert.throws(()=>copySummary({...input,zero:[null,0,0]}));
 assert.throws(()=>captureSheet({...h,rotationPending:true}));
 assert.equal(captureSheet(host(0)).input.seconds,null);
});

test('20 tools and 64 clamps in each independent setup fit the report budget',()=>{
 for(let i=0;i<32;i++){
  const h=host(20);
  h.config.name='Setup '+i;
  h.fixtures=Array.from({length:64},(_,index)=>({...h.fixtures[0],x:index}));
  const sheet=captureSheet(h);
  assert.equal(sheet.input.operations.length,20);
  assert.equal(sheet.input.tools.length,20);
  assert.equal(sheet.setup,h.config.name);
  assert.ok(byteCount(sheet.input)<=8192);
 }
 assert.throws(()=>captureSheet(host(21)));
 assert.throws(()=>captureSheet({...host(),fixtures:Array(65).fill(host().fixtures[0])}));
 const h=host();
 h.entries[0].result.p.formRoughTool={diameter:8,toolNumber:20};
 assert.deepEqual(captureSheet(h).input.operations[0].tools,[0,1]);
});

test('stale, pending, review, collision, dirty, error and running rows never use obsolete cutters or times',()=>{
 const h=host(7);
 Object.assign(h.entries[0],{invalid:true});
 h.entries[1].result=null;
 h.entries[2].needsAreaReview=true;
 h.entries[3].collisionBlocked=true;
 h.editingId=5;
 h.editingDirty=true;
 Object.assign(h.entries[5],{result:null,calculationFailure:'fail',staleReason:'fail'});
 h.running=7;
 const sheet=captureSheet(h);
 assert.equal(sheet.input.seconds,null);
 assert.deepEqual(sheet.input.tools,[]);
 assert.deepEqual(sheet.input.operations.map(o=>o.state),[3,1,4,7,2,6,5]);
 assert.ok(sheet.input.operations.every(o=>o.seconds===null&&o.tools.length===0));
});

test('assembly, indexed and wrapped reports use the active host dimensions and timing only',()=>{
 const h=host();
 h.parameters.marginX=h.parameters.marginY=0;
 h.size=[350,200,12];
 assert.deepEqual(captureSheet(h).input.stock,[350,200,15]);
 h.indexed={length:40,width:14,height:9,shape:'box'};
 h.selectedMachine.rotaryA={orientation:'B'};
 h.indexedTiming=()=>({perOperation:[{id:1,duration:10},{id:2,duration:12}],duration:23});
 assert.equal(captureSheet(h).axis,'B');
 assert.equal(captureSheet(h).input.seconds,23);
 assert.deepEqual(captureSheet(h).input.stock,[40,14,9]);
 h.indexed=null;
 h.wrapped=true;
 h.entries[0].result.p.cylinderTrace={length:62,diameter:22};
 h.wrappedTiming=()=>({perOperation:[{id:1,duration:14},{id:2,duration:8}],duration:24});
 assert.deepEqual(captureSheet(h).input.stock,[62,22,22]);
 assert.equal(captureSheet(h).input.seconds,24);
 h.config.externalOperation={};
 assert.deepEqual(captureSheet(h).input.tools,[]);
 assert.equal(captureSheet(h).input.seconds,null);
});

test('summary permissions cannot be granted to ordinary actions or stacked with network and other helpers',async()=>{
 const key=fixture();
 for(const mutate of [
  m=>m.sdk.min=1,m=>m.sdk.max=1,m=>m.actions[0].scopes.push('network.https'),m=>m.actions[0].optional=true,
  m=>m.actions[0].output='cuts',m=>m.actions[0].helpers=[],m=>m.actions[0].connector={},m=>m.actions[0].scopes=[]
 ]){
  await assert.rejects(verifyPackage(key.pack('1.0.0',m=>{report(m);mutate(m);}), 'desktop'));
 }
 assert.throws(()=>checkAction({version:1,entry:'main.js',requires:[],input:'none',output:'message',scopes:[]},
  captureSheet(host()).input,{}));
 const fake=key.pack('1.0.0',m=>{
  report(m);
  m.id=id;
  m.publisher=id.slice(0,id.lastIndexOf('.'));
 });
 await assert.rejects(reviewedPackage(fake,await verifyPackage(fake,'web')),/publisher/);
 const raw=pkg('1.0.0');
 await assert.rejects(reviewedPackage(raw+' ',await verifyPackage(raw,'web')),/signature/);
 await assert.rejects(verifyPackage(raw.replace('Oficina Setup Sheet','Other'),'web'),/signature/);
 for(const bad of [{sections:[0,1,2,2]},{tools:[0]},{tools:[0,2]},{html:'<img>'},{tools:[1,1]}]){
  assert.throws(()=>copyReport({kind:'setup-report',tools:[0,1],sections:[0,1,2,3],...bad},2));
 }
});

test('real official files install, update and run in isolated QuickJS, revoke leases and roll back',async()=>{
 const input=captureSheet(host(20)).input;
 let view=await api.snapshot();
 for(const version of ['1.0.0','1.0.1']){
  const raw=pkg(version);
  for(const edition of ['web','desktop'])await reviewedPackage(raw,await verifyPackage(raw,edition));
  assert.equal((await api.stage(raw,view.token)).trust,'official');
  view=await api.install(raw,view.token);
  const ui=await api.presentation();
  for(const lang of ['pt','en','es','fr','de','it','ru','pl','zh-TW','tr']){
   assert.equal(pluginRegistry(ui,lang).ribbon[0].name,ui.records[0].translations[lang]['sheet-button']);
  }
  const result=await vm.run({token:view.token,id,action:'print-sheet',input});
  assert.deepEqual(result.sections,version==='1.0.0'?[0,1,3,2]:[0,1,2,3]);
  assert.equal(result.tools.length,20);
 }
 const lease=await api.lease(view.token,id,'print-sheet');
 view=await api.change(view.token,'configure',id,['print-sheet']);
 await assert.rejects(lease.assertCurrent());
 await assert.rejects(api.lease(view.token,id,'print-sheet'));
 view=await api.change(view.token,'rollback',id);
 assert.equal(view.records[0].manifest.version,'1.0.0');
 view=await api.change(view.token,'remove',id);
 assert.equal(view.records.length,0);
});

test('a third-party publisher needs explicit approval when adding summary access and cannot forge the sheet',async()=>{
 const key=fixture();
 let view=await api.install(key.pack(),(await api.snapshot()).token,key.pin);
 const raw=key.pack('2.0.0',report,'function run(){return {kind:"setup-report",tools:[],sections:[0,1,2,3]}}');
 await assert.rejects(api.install(raw,view.token,key.pin),/access/);
 view=await api.install(raw,view.token,key.pin,true);
 const request={token:view.token,id:'org.example.inspection',action:'inspect',input:captureSheet(host()).input};
 await assert.rejects(vm.run(request),/invalid|limit/);
});
