import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isSlotTool,isUndercutTool,slotAssemblyProfile,cutterProfile,validateSlotTool,validateTaper,getToolReach,cutterComment,cutterLabel} from '../../../src/tools/cutter.js';
import {validateLibraryTool,serializeToolLibrary,parseToolLibrary,defaultToolForOperation,migrateToolCuttingDefaults,TOOL_LIBRARY_KEY} from '../../../src/tools/tool-library.js';
import {syncToolPresets,readPresetLibrary} from '../../../src/tools/preset-library.js';

const sample={name:'Test',diameter:12,flute:3,neckDiameter:4,neckLength:7,
 shankDiameter:8,reach:20,flutes:2,feed:500,plunge:100,rpm:9000};

for(const tool of ['t-slot','keyhole']){
 const p={...sample,tool,toolNumber:1};
 test(tool+' models a full head, a narrower neck and the mounted shank',()=>{
  assert.ok(isUndercutTool(tool)&&isUndercutTool(p)&&isSlotTool(p));
  assert.equal(cutterLabel(p),tool==='keyhole'?'Keyhole':'Canal T');
  assert.equal(getToolReach(p),20);
  const cutter=cutterProfile(p),assembly=slotAssemblyProfile(p);
  assert.deepEqual(cutter.sections,[[0,6],[3,6],[3,2],[10,2]]);
  assert.deepEqual(assembly.sections,[...cutter.sections,[10,4],[20,4]]);
  assert.equal(cutter.radiusAtHeight(3),6);
  assert.equal(cutter.radiusAtHeight(3.0001),2);
  assert.equal(cutter.radiusAtHeight(10),2);
  assert.equal(assembly.radiusAtHeight(10),4);
  assert.deepEqual(assembly.axialIntervalsAtRadius(3),[[0,3],[10,20]]);
  assert.deepEqual(assembly.axialIntervalsAtRadius(5),[[0,3]]);
  assert.deepEqual(slotAssemblyProfile({...p,shankDiameter:4,reach:10}).sections,cutter.sections);
  assert.deepEqual(cutterProfile({...p,neckCutting:true}).sections,cutter.sections);
  for(const lang of ['pt','en','es','de','it','fr','ru']){
   const text=cutterComment(p,lang);
   assert.match(text,/D12 X 3 .*D4 X 7/);
   assert.match(text,tool==='keyhole'?/KEYHOLE/:/CANAL T|T-SLOT|RANURA EN T|T-NUT|CAVA A T|RAINURE EN T/);
   assert.doesNotMatch(text,/undefined|NaN|DOVETAIL/);
  }
 });

 test(tool+' requires measured dimensions and explicit capabilities',()=>{
  for(const invalid of [{diameter:0},{flute:0},{flute:NaN},{neckDiameter:0},{neckDiameter:12},{neckDiameter:13},
   {neckLength:0},{neckLength:undefined},{reach:9.99},{reach:undefined},{shankDiameter:0},{shankDiameter:null},
   {neckCutting:'true'},{keyholePlunge:1},{keyholePlunge:true,neckCutting:false}]){
   const bad={...p,...invalid};
   for(const check of [validateSlotTool,validateTaper,slotAssemblyProfile,cutterProfile,validateLibraryTool])assert.throws(()=>check(bad));
  }
  const permissions={...p,keyholePlunge:true,neckCutting:true};
  if(tool==='t-slot')assert.throws(()=>validateLibraryTool(permissions),/Keyhole/);
  else assert.equal(validateLibraryTool(permissions).keyholePlunge,true);
  const toolData=validateLibraryTool(p);
  assert.equal(toolData.neckCutting,false);
  assert.equal(toolData.keyholePlunge,tool==='keyhole'?false:undefined);
 });
}

test('slot tools survive backups unchanged and never seed milling presets or override a default cutter',()=>{
 const records=['t-slot','keyhole'].map((tool,i)=>({id:'test-'+i,...validateLibraryTool({...sample,tool,toolNumber:i+1,neckCutting:true,keyholePlunge:!!i})}));
 const raw=serializeToolLibrary(records);
 assert.deepEqual(parseToolLibrary(raw),records);
 const data=new Map([[TOOL_LIBRARY_KEY,raw]]),storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 assert.deepEqual(migrateToolCuttingDefaults(storage),records);
 syncToolPresets(storage,records);
 assert.deepEqual(readPresetLibrary(storage),[]);
 for(const op of ['trace','profile2d','face','parallel','scallop','drill','vcarve','contours2d']){
  const fallback=defaultToolForOperation(records,op);
  assert.equal(isUndercutTool(fallback),false);
  assert.ok(fallback.toolNumber>2);
 }
 assert.equal(isUndercutTool('dovetail'),true);
 assert.equal(isSlotTool('dovetail'),false);
 assert.equal(isUndercutTool(null),false);
});
