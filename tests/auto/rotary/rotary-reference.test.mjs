// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cases,program} from '../../../benchmarks/rotary/parts.mjs';
import {collect} from '../../../benchmarks/rotary/run.mjs';
import {readMotion,inspectNC} from '../../../benchmarks/rotary/measure.mjs';

test('rotary reference · replay absolute NC and freeze every motion and rejection',()=>{
 const url=new URL('../../../benchmarks/rotary/reference.json',import.meta.url);
 assert.deepEqual(collect(),JSON.parse(readFileSync(url,'utf8')));
});

test('rotary reference · the indexed and continuous posts preserve the commanded geometry',()=>{
 const shared=['mach3','mach4','linuxcnc','fluidnc','masso','ddcs31'];
 for(const spec of [cases[0],cases.at(-1)]){
  const emit=options=>readMotion([...program(spec,false,options).lines()],options);
  const expected=emit({});
  for(const post of spec.indexed?[...shared,'ddcs41','ddcsexpert']:shared){
   assert.deepEqual(emit({post}),expected,post);
  }
  for(const orientation of ['A','B']){
   assert.deepEqual(emit({orientation}),expected);
   if(!spec.indexed)assert.deepEqual(emit({orientation,reverse:true}),expected);
  }
  assert.throws(()=>program(spec,false,{post:'grbl'}));
 }
 for(const post of ['ddcs41','ddcsexpert'])assert.throws(()=>program(cases[0],false,{post}));
});

test('rotary reference · reject unsafe rapid, below-axis or corrupt wire motion independently',()=>{
 const spec=cases[0];
 const lines=[...program(spec,false).lines()];
 const read=block=>readMotion(lines.map(l=>l.startsWith('G1 Z')?block:l));
 assert.throws(()=>readMotion(lines.map(l=>l.startsWith('G1 X')?l.split(' F')[0]:l)),/G93 requires/);
 assert.throws(()=>inspectNC(readMotion(lines.map(l=>l.replace('Z42.085','Z42.084'))),spec),/Chuck clearance/);
 assert.throws(()=>inspectNC(read('G1 Y5 Z10'),spec),/lateral motion/);
 assert.throws(()=>read('G91 Z5'),/Unexpected mode/);
 assert.throws(()=>read('G2 Z5'),/Unexpected mode/);
 assert.throws(()=>read('G1 B0 Z5'),/Wrong rotary/);
 assert.throws(()=>inspectNC(read('G1 Z5 A-5'),spec),/rotation/);
 assert.ok(inspectNC(read('G0 Z4'),spec).rapidHits>0);
 const below=inspectNC(read('G1 Z-1'),spec);
 assert.ok(below.collisions>0&&below.gouged>0&&below.minZ===-1);
});
