import test from 'node:test';
import assert from 'node:assert/strict';
import {regionModes} from '../../../src/ui/region-picker.js';

const available=id=>id!=='pick-model-lines';
test('3D region row follows existing selections and excludes vectors',()=>{
 for(const op of ['adaptive3d','parallel']){
  assert.deepEqual(regionModes(op,false,available),['pick-stock','pick-cavity','pick-curved-boundary','pick-silhouette']);
  assert.deepEqual(regionModes(op,true,available),[]);
 }
 for(const op of ['zContour','scallop'])
  assert.deepEqual(regionModes(op,false,available),['pick-cavity','pick-curved-boundary']);
 assert.deepEqual(regionModes('zContour',false,id=>id==='pick-cavity'),['pick-cavity']);
 assert.deepEqual(regionModes('drill',false,available),[]);
});
test('2D choices retain existing restrictions, including undercut and mesh chamfer',()=>{
 for(const op of ['adaptive2d','contours2d']){
  assert.deepEqual(regionModes(op,false,available),['pick-stock','pick-cavity','pick-curved-boundary','pick-silhouette']);
  assert.deepEqual(regionModes(op,true,available),[]);
 }
 for(const op of ['profile2d','chamfer']){
  assert.deepEqual(regionModes(op,false,()=>true),['pick-cavity','pick-curved-boundary','pick-silhouette','pick-model-lines']);
  assert.deepEqual(regionModes(op,false,id=>id==='pick-model-lines'),['pick-model-lines']);
  assert.deepEqual(regionModes(op,true,()=>true),[]);
 }
 for(const op of ['vcarve','trace','thread','bore','face'])assert.deepEqual(regionModes(op,false,()=>true),[]);
});
