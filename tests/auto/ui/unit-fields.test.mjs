import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fieldMeasureKind} from '../../../src/ui/unit-fields.js';

const kind=id=>fieldMeasureKind({id});
test('operation UI classifies numeric fields without converting angles, counts, RPM or dwell',()=>{
 const html=fs.readFileSync(new URL('../../../src/index.html',import.meta.url),'utf8');
 const ids=[...html.matchAll(/<input\b[^>]*\btype="number"[^>]*>/g)].map(m=>m[0].match(/\bid="([^"]+)"/)?.[1]);
 assert.deepEqual(ids.filter(id=>!kind(id)).sort(),[
  'rotate-x','rotate-y','rotate-z','parallelAngle','adaptive2dRampAngle','profileRampAngle','adaptiveRampAngle',
  'drillDwell','faceExtraPasses','zSlopeMin','zSlopeMax','faceAngle','profileTabCount','profileFinishTurns','leadAngle','dovetailAngle',
  'vAngle','taperAngle','drillAngle','drillPilotAngle','flutes','rpm','tool-number'
 ].sort());
});

test('on-demand panels classify only lengths and corresponding rates',()=>{
 const groups={
  length:`profileRampStep fixture-diameter fixture-clearance fixture-z asm-min-1 asm-size-0 asm-gap-x asm-pack-margin
   machine-retract-parkZ machine-retract-maxZ machine-a-jaws-depth machine-holderLength
   rotary-width rotary-fixtureRadius rotary-side-left finish-stock-diameter finish-stepDown wrap-height rr-x0
   chamferDepth jointStepover lead-in-radius lead-out-vertical lead-exit-y
   seatDepth drillPilotDepth threadMinorDiameter library-threadPitchMax preset-library-drillPeck
   svg-length dxf-thickness photo-min-depth relief-range vector-window vector-spur vector-tolerance`,
  perRev:'threadPitch tapPitch library-threadPitch',
  perTooth:'library-feedPerTooth feedPerTooth preset-library-feedPerTooth',
  area:'vector-min-area',
  feed:'feed plunge profileRampFeed machine-rapidFeed machine-x-maxFeed library-feed preset-library-plunge',
  acceleration:'machine-acceleration machine-z-acceleration',
  surfaceSpeed:'cuttingSpeed library-cuttingSpeed preset-library-cuttingSpeed'
 };
 for(const [dimension,fields] of Object.entries(groups)){
  for(const id of fields.split(/\s+/))assert.equal(kind(id),dimension,id);
 }
 for(const id of `machine-a-maxFeed machine-a-acceleration machine-a-jaws-count machine-toolChangeSeconds
  fixture-rotation asm-rot-0 lead-out-angle rotary-pitch rotary-angle finish-angle wrap-angle rr-span
  threadStarts library-threadTeeth preset-library-depthPercent photo-angle crop-w vector-cleanup`.split(/\s+/)){
  assert.equal(kind(id),null,id);
 }
 assert.equal(fieldMeasureKind({id:'',closest:s=>s==='.form-editor'}),'length');
});
