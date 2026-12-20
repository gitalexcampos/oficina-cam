import assert from 'node:assert/strict';
import test from 'node:test';
import {
 cutterProfile, isMillCompatible, isSpecialMill, planarCutRadius,
 revolutionProfile, specialMillSections, validateTaper,
} from '../../../src/tools/cutter.js';
import {
 defaultToolForOperation, importToolLibrary, migrateToolCuttingDefaults,
 readToolLibrary, saveLibraryTool, serializeToolLibrary, validateLibraryTool,
} from '../../../src/tools/tool-library.js';
import {syncToolPresets,readPresetLibrary} from '../../../src/tools/preset-library.js';

const rates={flutes:2,rpm:9100,feed:810,plunge:135};
const bull={...rates,name:'R2',toolNumber:1,tool:'bull',diameter:10,cornerRadius:2,flute:8,shankDiameter:10,reach:26};
const tapered={...rates,name:'Conical',toolNumber:2,tool:'tapered-flat',diameter:4,taperAngle:10,flute:8};
const face={...rates,name:'Inserts',toolNumber:3,tool:'face-mill',diameter:40,flute:3,flutes:4,leadAngle:45,bodyLength:10,bodyDiameter:42,shankDiameter:16,reach:24};
const mills=[bull,tapered,face];
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,actual+' should be '+expected);
function storage(){
 const map=new Map();
 return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};
}

test('bull nose: flat center, circular corner, cylindrical flute and inverse contact',()=>{
 const p=cutterProfile(bull);
 assert.equal(p.radius,5);
 assert.equal(p.flatRadius,3);
 assert.equal(p.radiusAtHeight(0),3);
 assert.equal(p.offset(3),0);
 near(p.offset(4),2-Math.sqrt(3));
 near(p.radiusAtHeight(1),3+Math.sqrt(3));
 assert.equal(p.radiusAtHeight(5),5);
 assert.equal(p.offset(5),2);
 for(const z of [1e-7,.01,.25,1,1.75,1.999,2])near(p.offset(p.radiusAtHeight(z)),z);
 assert.ok(p.sectionHeights.length>4);
 assert.equal(planarCutRadius(bull,0),5);
});

test('flat taper: actual tip diameter, per-side angle and depth-dependent protection',()=>{
 const p=cutterProfile(tapered),slope=Math.tan(Math.PI/18);
 assert.equal(p.flatRadius,2);
 near(p.radius,2+8*slope);
 near(p.radiusAtHeight(3),2+3*slope);
 near(p.offset(2+5*slope),5);
 assert.equal(p.offset(1),0);
 near(planarCutRadius({...tapered,top:1},-2),2+3.001*slope);
 for(const z of [undefined,NaN,-40])assert.equal(planarCutRadius({...tapered,top:1},z),p.radius);
 assert.equal(planarCutRadius(tapered,-2),p.radius);
});

test('face mill: insert angle relative to XY and non-cutting body and shank',()=>{
 const p=cutterProfile(face);
 assert.equal(p.flatRadius,20);
 near(p.radius,23);
 near(p.radiusAtHeight(2),22);
 near(p.offset(21),1);
 const shoulder=cutterProfile({...face,leadAngle:90});
 assert.equal(shoulder.radius,20);
 assert.equal(shoulder.offset(20),0);
 assert.deepEqual(specialMillSections(face),[[0,20],[3,23],[3,21],[13,21],[13,8],[24,8]]);
 for(const tool of [...mills,{...face,bodyDiameter:46},{...face,bodyDiameter:16}]){
  const shape=revolutionProfile(specialMillSections(tool));
  assert.equal(shape.height,tool.reach??tool.flute);
 }
});

test('invalid dimensions fail before saving or using a cutter',()=>{
 for(const [tool,bad] of [
  [bull,[{cornerRadius:undefined},{cornerRadius:0},{cornerRadius:5},{cornerRadius:NaN},{flute:1}]],
  [tapered,[{taperAngle:0},{taperAngle:NaN},{taperAngle:46},{flute:2000,taperAngle:45}]],
  [face,[{leadAngle:undefined},{leadAngle:44},{leadAngle:91},{bodyDiameter:0},{bodyLength:0},
   {bodyDiameter:Infinity},{reach:12},{reach:undefined},{shankDiameter:null},{diameter:2000}]],
 ]){
  assert.doesNotThrow(()=>validateTaper(tool));
  for(const patch of bad){
   assert.throws(()=>validateTaper({...tool,...patch}));
   assert.throws(()=>validateLibraryTool({...tool,...patch}));
  }
 }
 for(const flutes of [undefined,0,2.1,13])assert.throws(()=>validateLibraryTool({...face,flutes}));
 assert.doesNotThrow(()=>validateTaper({...bull,flute:2}));
 assert.doesNotThrow(()=>validateTaper({...face,reach:13}));
});

test('library save, edit, migration and backup retain custom geometry, feeds and IDs',()=>{
 const local=storage(),copy=storage();
 const saved=mills.map(tool=>saveLibraryTool(local,tool));
 const changed=saveLibraryTool(local,{...saved[0],cornerRadius:1.25},saved[0]);
 assert.deepEqual(changed,{...saved[0],cornerRadius:1.25});
 saved[0]=changed;
 assert.deepEqual(migrateToolCuttingDefaults(local),saved);
 const backup=serializeToolLibrary(readToolLibrary(local));
 assert.deepEqual(importToolLibrary(copy,backup),{added:3,skipped:0});
 assert.deepEqual(importToolLibrary(copy,backup),{added:0,skipped:3});
 assert.deepEqual(readToolLibrary(copy),saved);
 syncToolPresets(copy,saved);
 const presets=readPresetLibrary(copy);
 assert.equal(presets.length,5);
 assert.ok(presets.every(p=>p.toolId===saved.find(t=>t.tool==='tapered-flat').id&&p.needsReview));
 for(const p of presets)assert.deepEqual(Object.keys(p.operations),['chamfer']);
 for(const op of ['face','parallel','contours2d']){
  const fallback=defaultToolForOperation(saved,op);
  assert.equal(isSpecialMill(fallback),false);
  assert.equal(fallback.toolNumber,4);
 }
});

test('compatibility defaults closed for special mills, other tools keep their own rules',()=>{
 for(const tool of mills){
  assert.equal(isSpecialMill(tool.tool),true);
  assert.equal(isMillCompatible(tool,'face'),true);
  for(const operation of ['profile2d','contours2d','trace','parallel','rough','adaptive3d'])
   assert.equal(isMillCompatible(tool,operation),tool!==face,tool.tool+' '+operation);
  for(const operation of ['adaptive2d','zContour','scallop','drill','vcarve','photo',null,'unknown'])
   assert.equal(isMillCompatible(tool,operation),false,tool.tool+' '+operation);
 }
 assert.equal(isMillCompatible('flat','adaptive2d'),true);
 assert.equal(isMillCompatible('ball','scallop'),true);
});
