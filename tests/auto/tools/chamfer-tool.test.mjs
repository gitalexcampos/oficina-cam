import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chamferTool,isChamferTool} from '../../../src/tools/chamfer-tool.js';
import {cutterProfile,formProfileFromTool,isMillCompatible} from '../../../src/tools/cutter.js';
import {defaultVBits,defaultSpecialMills,defaultToolForOperation,seedDefaultTools,serializeToolLibrary,parseToolLibrary} from '../../../src/tools/tool-library.js';
import {syncToolPresets,presetProposal,savePreset,parsePresetLibrary,serializePresetLibrary,presetOperationsForTool} from '../../../src/tools/preset-library.js';

const store=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,v)=>map.set(key,v)};};
const v=defaultVBits()[2],tapered=defaultSpecialMills().find(t=>t.tool==='tapered-flat');
const form={id:'form-45',name:'45°',toolNumber:77,tool:'form',diameter:6,flute:5,flutes:2,feed:480,plunge:90,rpm:11000,
 formProfile:{reference:'max',points:[{r:0,z:0},{r:.5,z:0},{r:1,z:.5},{r:3,z:2.5},{r:3,z:5}]}};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);
test('chamfer cutter follows the actual V or taper up to its straight cutting limit',()=>{
 for(const t of [v,{...v,tipDiameter:0,flute:4},...defaultVBits(),tapered,form]){
  assert.ok(isChamferTool(t));
  const flank=chamferTool(t),profile=cutterProfile(t);
  near(flank.tipRadius,profile.radiusAtHeight(0));
  near(flank.radius,profile.radius);
  near(flank.slope,Math.tan(flank.angle*Math.PI/360));
  for(let i=0;i<=20;i++){
   const z=flank.height*i/20;
   near(flank.tipRadius+z*flank.slope,profile.radiusAtHeight(z));
  }
  assert.ok(flank.height<=t.flute);
 }
 near(chamferTool(form).height,2.5);
 near(chamferTool(form).angle,90);
 near(chamferTool(tapered).angle,2*tapered.taperAngle);
 near(chamferTool({...v,tipDiameter:0,flute:4}).height,v.diameter/2);
 const custom={...v,tool:'form',flute:4,formProfile:formProfileFromTool({...v,flute:4})};
 near(chamferTool(custom).angle,v.vAngle);
 near(chamferTool(custom).tipRadius,v.tipDiameter/2);
});
test('chamfer rejects curved shapes, changing slopes, shoulders, attachments, undercuts and bad dimensions',()=>{
 const profile=patch=>({...form,formProfile:{...form.formProfile,...patch}});
 for(const t of [
  profile({points:[{r:.5,z:0},{r:1,z:1.5},{r:3,z:5}]}),
  profile({points:[{r:.5,z:0,bulge:.1},{r:3,z:5}]}),
  profile({points:[{r:.5,z:0},{r:2,z:1},{r:3,z:1},{r:3,z:5}]}),
  profile({allowUndercut:true,points:[{r:1,z:0},{r:3,z:3},{r:2,z:5}]}),
  {...profile({bearing:{position:'upper',diameter:6,height:2}}),reach:10,shankDiameter:6},
  {...profile({neck:{diameter:2,height:3}}),reach:10,shankDiameter:6},
  profile({points:[{r:3,z:0},{r:3,z:5}]}),{...form,diameter:5},
  {...v,tipDiameter:v.diameter},{...v,vAngle:180},{...tapered,taperAngle:0},{...v,reach:.1},
  {...v,tool:'flat'},{...v,tool:'ball'},{...v,tool:'threadMill'},...defaultSpecialMills().filter(t=>t.tool!=='tapered-flat')
 ]){
  assert.throws(()=>chamferTool(t));assert.equal(isMillCompatible(t,'chamfer'),false);
 }
});
test('chamfer selects a 90° V reference or a compatible stored tool without altering other defaults',()=>{
 const library=seedDefaultTools(store());
 assert.deepEqual(defaultToolForOperation(library,'chamfer'),v);
 assert.deepEqual(defaultToolForOperation(library,'vcarve'),defaultVBits()[0]);
 assert.deepEqual(defaultToolForOperation([form],'chamfer'),form);
 assert.deepEqual(defaultToolForOperation([tapered],'chamfer'),tapered);
 const custom=parseToolLibrary(serializeToolLibrary([form]))[0];
 assert.deepEqual(chamferTool(custom),chamferTool(form));
 const fallback=defaultToolForOperation(library.slice(0,7),'chamfer');
 assert.equal(fallback.vAngle,90);assert.equal(fallback.id,undefined);
 assert.equal(library.slice(0,7).some(t=>t.toolNumber===fallback.toolNumber),false);
});
test('chamfer presets require review, apply rates only, and track exact angle, tip, form and setup',()=>{
 const storage=store(),tools=[{...v,toolNumber:3},tapered,form],items=syncToolPresets(storage,tools);
 assert.equal(items.length,15);
 assert.deepEqual(parsePresetLibrary(serializePresetLibrary(items)),items);
 for(const t of tools){
  const initial=items.find(item=>item.toolId===t.id);
  const op={...t,operation:'chamfer',libraryToolId:t.id,chamferWidth:.4,allowance:.1};
  assert.deepEqual(presetOperationsForTool(t.tool),['chamfer']);
  assert.ok(initial.needsReview);assert.ok(presetProposal(initial,op,{tools}).blocked);
  const saved=savePreset(storage,initial,initial.id);
  assert.deepEqual(presetProposal(saved,op,{tools}).changes,{feed:t.feed,plunge:t.plunge,rpm:t.rpm});
  for(const other of ['thread','trace','profile2d','vcarve'])assert.ok(presetProposal(saved,{...op,operation:other}).blocked);
  const changed=t.tool==='vbit'?{tipDiameter:.05}:t.tool==='tapered-flat'?{taperAngle:5}:
   {formProfile:{points:[{r:0,z:0},{r:3,z:3},{r:3,z:5}],reference:'tip'}};
  assert.ok(presetProposal(saved,{...op,...changed}).blocked);
  assert.ok(presetProposal(saved,{...op,shankDiameter:7}).blocked);
  assert.equal(syncToolPresets(storage,[{...t,...changed}]).find(item=>item.id===saved.id).needsReview,true);
 }
});
