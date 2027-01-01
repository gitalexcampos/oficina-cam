// @ts-check
// The port receives only the layout, selected owners, work setup and live holes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {addAssemblyModel,createAssembly,patternInstances,rotateInstance,validateAssembly} from '../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../src/assembly/assembly-cad.js';
import {stepDrillCandidate} from '../../src/application/selection-service.js';
import {resolveOrigin} from '../../src/cam/engine.js';
import {DRILL_MAX_HOLES} from '../../src/cam/2d/drilling.js';
import {cases} from './f5/step-holes.mjs';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--quiet',base,'--','src','tests/fixtures','tests/helpers']);
execFileSync('git',['diff','--quiet','6d5b17f37ac68240b5038f0af9f2731dae72e0c1','--','cam-core','native/src',
 'native/project/src/machining/planar','native/project/src/machining/surface','tests/parity/f5/step-holes.mjs']);
const native='native/ui/target/debug/examples/step_holes.exe';
const dir=resolve('artifacts/131/step-assembly-02');
const web=await import(pathToFileURL(resolve(dir,'step_holes_web.js')).href);
web.initSync({module:readFileSync(resolve(dir,'step_holes_web_bg.wasm'))});
const clean=v=>JSON.parse(JSON.stringify(v));
const digest=createHash('sha256');
function compare(id,input,expected){
 const raw=JSON.stringify(input);
 const result=execFileSync(native,{input:raw+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
 assert.deepEqual(JSON.parse(result),clean(expected),id+' Windows');
 let actual;
 try {
  actual=JSON.parse(web.inspect(raw));
 }catch(error){
  actual={error};
 }
 assert.deepEqual(actual,clean(expected),id+' WASM');
 digest.update(JSON.stringify({id,input,expected})+'\n');
}

const {matched,legacy}=await cases();
for(const {id,input,expected} of matched)compare(id,input,expected);
compare('B21',legacy.input,{profiles:[],rows:[],faces:[],suggestion:null});
const sample=name=>matched.find(row=>row.id===name).input;
function part(name){
 const {source,original:model}=sample(name);
 return {source,model,name};
}
const p=sample('through').p;
const stock=name=>createAssembly({...part(name),size:[650,500,100],position:[20,30,2]});
const pair=patternInstances(stock('through'),'i1',{rows:1,columns:2,gapX:20});
let count=0;
let total=0;
function test(id,layout,ids,selected=[],changes={}){
 const settings={...p,...changes};
 const model=assemblyCamModel(layout);
 const profiles=assemblyCAD(layout,model).profiles(ids,true);
 const origin=resolveOrigin(model.size,settings);
 const rows=profiles.slice(0,DRILL_MAX_HOLES).map(item=>{
  const candidate=stepDrillCandidate(item,origin);
  const [x,y]=candidate.hole.xy;
  const active=selected.some(h=>Math.hypot(h.xy[0]-x,h.xy[1]-y)<.0005);
  return {...candidate,selected:active};
 });
 compare(id,{layout,ids,p:settings,selected},{profiles,rows});
 count++;
 total+=rows.length;
 return rows;
}
const both=test('copies',pair,['i1','i2']);
assert.equal(both.length,2);
const [a,b]=both.map(r=>r.hole);
assert.equal(a.matchKey.slice(3),b.matchKey.slice(3));
assert(a.matchKey.startsWith('i1:')&&b.matchKey.startsWith('i2:'));
assert.notDeepEqual(a.xy,b.xy);
assert.deepEqual(test('reverse',pair,['i2','i1']),both.toReversed());
assert.deepEqual(test('subset',pair,['i1'],[b]),[both[0]]);
assert.deepEqual(test('stale-owner',pair,['gone','i2']),[both[1]]);
assert.deepEqual(test('empty',pair,[]),[]);
assert.deepEqual(test('marked',pair,['i1','i2'],[b]).map(r=>r.selected),[false,true]);
const moved=structuredClone(pair);
moved.instances[1].position[1]+=5;
const shifted=test('translated',validateAssembly(moved),['i2'],[b])[0];
assert.equal(shifted.hole.matchKey,b.matchKey);
assert.equal(shifted.selected,false);
assert.equal(shifted.hole.xy[1],b.xy[1]+5);
for(const [name,rotation] of [['z90',[0,0,90]],['x180',[180,0,0]],['tilt',[15,0,0]]]){
 const rotated=rotateInstance(pair,'i2',rotation);
 const rows=test(name,rotated,['i2','i1'],[a],{originAxis:'y-',originPoint:4,originZ:'stock-top'});
 assert.equal(rows.at(-1).hole.matchKey,a.matchKey);
 assert.equal(rows.length,name==='tilt'?1:2);
}
const mixed=addAssemblyModel(pair,part('blind'));
const bare=addAssemblyModel(mixed,{name:'mesh',model:part('through').model});
assert.deepEqual(test('no-step',bare,['i4']),[]);
const all=test('mixed',bare,['i3','i4','i2']);
assert.deepEqual(all.map(r=>r.hole.matchKey.slice(0,3)),['i3:','i2:']);
const plate=patternInstances(stock('p01'),'i1',{rows:2,columns:1,gapY:10});
const eight=test('two-plates',plate,['i1','i2']);
assert.equal(eight.length,8);
const chosen=[eight[3].hole,eight[6].hole];
for(const originAxis of ['x+','x-','y+','y-']){
 const result=test('frame-'+originAxis,plate,['i2','i1'],chosen,{originAxis,originPoint:8,originZ:'stock-top'});
 assert.deepEqual(result.filter(row=>row.selected).map(row=>row.hole),chosen.toReversed());
}
const interrupted=[1,4,20];
for(const stopAt of interrupted){
 compare('stop-'+stopAt,{layout:plate,ids:['i1','i2'],selected:[],p,stopAt},{error:'cancelled'});
}
const counts={current:0,stale:0};
function identity(id,layout,ids,selected,current){
 const input={layout,ids,selected,probe:'identity'};
 const cad=assemblyCAD(layout,assemblyCamModel(layout));
 const validate=()=>cad.validate({assemblyIds:ids,drillHoles:selected});
 if(current){
  validate();
  compare(id,input,{matched:selected.filter(h=>h.kind==='step').length});
  counts.current++;
 }else{
  assert.throws(validate,{message:'assembly.cadUnavailable'});
  compare(id,input,{error:'assembly.cadUnavailable'});
  counts.stale++;
 }
}
identity('both',pair,['i1','i2'],[b,a],true);
identity('mixed-kind',pair,['i1'],[a,{kind:'manual',xy:b.xy}],true);
identity('removed-owner',pair,['i1'],[b],false);
identity('unknown-owner',pair,['i3'],[{...a,matchKey:'i3:'+a.matchKey.slice(3)}],false);
identity('wrong-owner',pair,['i1','i2'],[{...b,matchKey:a.matchKey}],false);
identity('stale-position',moved,['i2'],[b],false);
identity('new-position',moved,['i2'],[shifted.hole],true);
identity('wire-order',plate,['i2','i1'],chosen,true);
identity('all-wires',plate,['i1','i2'],eight.map(r=>r.hole),true);
identity('mesh-owner',bare,['i4'],[{...a,matchKey:'i4:'+a.matchKey.slice(3)}],false);
identity('stale-suffix',pair,['i1'],[{...a,matchKey:a.matchKey+'x'}],false);
for(const delta of [0.0000009,0.0000011]){
 const near=delta<1e-6;
 identity('height-'+delta,pair,['i1'],[{...a,z:a.z+delta}],near);
 identity('center-'+delta,pair,['i1'],[{...a,xy:[a.xy[0],a.xy[1]+delta]}],near);
 identity('radius-'+delta,pair,['i1'],[{...a,radius:a.radius+delta}],near);
}
compare('identity-stop',{layout:plate,ids:['i1','i2'],selected:chosen,probe:'identity',stopAt:3},{error:'cancelled'});
// 256 real placements yield 1024 profiles. Only the visible list is cut.
const sheet=patternInstances(createAssembly({...part('p01'),size:[1500,1000,30],position:[20,30,2]}),'i1',
 {rows:16,columns:16,gapX:5,gapY:5});
const owners=sheet.instances.map(item=>item.id);
const found=assemblyCAD(sheet,assemblyCamModel(sheet)).profiles(owners,true);
assert.equal(found.length,1024);
const at=i=>stepDrillCandidate(found[i],resolveOrigin(sheet.size,p)).hole;
const visible=test('limit',sheet,owners,[at(999),at(1000)]);
assert.equal(visible.length,1000);
assert.deepEqual(visible.filter(row=>row.selected).map(row=>row.hole),[at(999)]);
console.log({count,total,...counts,stopped:interrupted.length+1,single:matched.length,
 limit:[found.length,visible.length],sha256:digest.digest('hex')});
