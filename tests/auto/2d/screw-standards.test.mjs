import test from 'node:test';
import assert from 'node:assert/strict';
import {SCREW_SIZES,screwSeatSuggestion} from '../../../src/cam/2d/screw-standards.js';

// Independent envelopes. Max. head diameters for ISO 10642 and 4762:
// https://eshop.boellhoff.de/out/media/pdf/ISO_10642_Stahl_10.9___en.pdf
// https://www.fastenal.com/content/product_specifications/M.SHCS.4762.A4-80.03.pdf
const limits=[
 // Size, normal clearance, cone head, cap head, cap height, washer OD
 ['M3',3.4,6.72,5.68,3,7],
 ['M4',4.5,8.96,7.22,4,9],
 ['M5',5.5,11.2,8.72,5,10],
 ['M6',6.6,13.44,10.22,6,12],
 ['M8',9,17.92,13.27,8,16],
 ['M10',11,22.4,16.27,10,20],
 ['M12',13.5,26.88,18.27,12,24]
];

test('metric seat suggestions clear head envelopes and preserve the specified through hole',()=>{
 assert.deepEqual(SCREW_SIZES,limits.map(row=>row[0]));
 for(const [size,hole,head,cap,height,washer] of limits){
  const cone=screwSeatSuggestion('countersink',size);
  const bore=screwSeatSuggestion('counterbore',size);
  const spot=screwSeatSuggestion('spotface',size);
  for(const seat of [cone,bore,spot])assert.equal(seat.pilotDiameter,hole);
  assert.equal(cone.standard,'ISO 10642');
  assert.equal(cone.seatAngle,90);
  assert.ok(cone.seatDiameter>head);
  assert.ok(Math.abs(hole+2*cone.seatDepth-cone.seatDiameter)<1e-9);
  assert.equal(bore.standard,'ISO 4762');
  assert.ok(bore.seatDiameter>cap&&bore.seatDepth>height);
  assert.equal(spot.standard,'ISO 7089');
  assert.equal(spot.seatDiameter,washer+1);
  assert.equal(spot.seatDepth,.2);
 }
});

test('custom edits do not mutate reference dimensions or guess missing sizes',()=>{
 const seat=screwSeatSuggestion('countersink','M6');
 assert.equal(seat.seatDiameter,13.7);
 assert.equal(seat.seatDepth,3.55);
 seat.seatDiameter=20;
 assert.equal(screwSeatSuggestion('countersink','M6').seatDiameter,13.7);
 for(const invalid of ['M7','custom','constructor',null,['M6']])assert.equal(screwSeatSuggestion('spotface',invalid),null);
 assert.equal(screwSeatSuggestion('unknown','M6'),null);
});
