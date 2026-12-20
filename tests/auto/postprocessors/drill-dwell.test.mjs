import assert from 'node:assert/strict';
import {test} from 'node:test';
import {drillDwellBlock} from '../../../src/postprocessors/drill-dwell.js';
import {getPostProcessor,postProcessLines} from '../../../src/postprocessors/post-processors.js';

const emit=(postId,lines)=>[...postProcessLines(lines,getPostProcessor(postId),{tool:'drill'},'en')];

test('Mach3 requires the configured G04 unit even for a whole second',()=>{
 for(const unit of [undefined,'','ms','unknown'])assert.throws(()=>drillDwellBlock('mach3',1,unit),/Mach3/);
 assert.equal(drillDwellBlock('mach3',1,'seconds'),'G4 P1.000');
 assert.equal(drillDwellBlock('mach3',0.125,'milliseconds'),'G4 P125');
 assert.equal(drillDwellBlock('mach3',60,'milliseconds'),'G4 P60000');
});

test('seconds-based controllers retain a decimal point and ignore Mach3 settings',()=>{
 for(const id of ['mach4','linuxcnc','grbl','fluidnc']){
  const blocks=[0.001,0.1+0.2,1,60].map(seconds=>drillDwellBlock(id,seconds,'milliseconds'));
  assert.deepEqual(emit(id,blocks),['G4 P0.001','G4 P0.300','G4 P1.000','G4 P60.000'],id);
 }
});

test('DDCS uses integer milliseconds and distinguishes a 3 ms drill dwell from spindle startup',()=>{
 for(const id of ['ddcs31','ddcs41','ddcsexpert']){
  const blocks=[0.001,0.003,0.25,3,60].map(seconds=>drillDwellBlock(id,seconds,'seconds'));
  assert.deepEqual(emit(id,['G4 P3',...blocks]),['G4 P3000','G04 P1','G04 P3','G04 P250','G04 P3000','G04 P60000'],id);
  for(const bad of ['G4 P2','G04 P0','G04 P0.5','G04 P60001','G04 P5 X3','G04P5'])
   assert.throws(()=>emit(id,[bad]),/DDCS/);
 }
});

test('unsupported posts and invalid bottom dwell durations fail closed',()=>{
 for(const id of ['estlcam','unknown',undefined])assert.throws(()=>drillDwellBlock(id,0.2,'seconds'),/pós-processador/);
 for(const seconds of [0,-1,0.0009,0.1234,60.001,NaN,Infinity,undefined,null,'0.125'])
  assert.throws(()=>drillDwellBlock('grbl',seconds),/Pausa no fundo/);
});
