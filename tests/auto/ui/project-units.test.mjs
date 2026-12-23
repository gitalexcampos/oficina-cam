import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_UNIT_KEY,STL_PROMPT_KEY,parseMeasure,displayMeasure,formatMeasure,resolveOutputUnit,setProjectUnit,getProjectUnit} from '../../../src/ui/units.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {parseSTL,readSTLSource} from '../../../src/cam/engine.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {captureAppSettings,serializeAppSettings,importAppSettings,recoverAppSettingsImport,APP_SETTINGS_TRANSACTION_KEY,appSettingsSnapshot} from '../../../src/app/app-settings.js';

test('Units · dimensions, programmed rates, mixed fractions, suffixes and invalid inputs',()=>{
 for(const [text,mm] of [['1/4',6.35],['2 1/2',63.5],['-1 1/2"',-38.1],['1-1/8',28.575],['6,35 mm',6.35],['.125',3.175],['1e-3',.0254]]){
  assert.equal(parseMeasure(text,'length','in'),mm,text);
 }
 assert.equal(parseMeasure('1/4"','length','mm'),6.35);
 assert.equal(parseMeasure('1 in/min','feed','mm'),25.4);
 assert.equal(parseMeasure('100 ft/min','surfaceSpeed','mm'),30.48);
 assert.equal(parseMeasure('1 in/s²','acceleration','mm'),25.4);
 assert.equal(parseMeasure('1 mm²','area','in'),1);
 assert.equal(parseMeasure('1 in³','volume','mm'),16387.064);
 assert.equal(displayMeasure(25.4,'length','in'),1);
 assert.equal(formatMeasure(3.175,'length','in'),'0.125');
 for(const text of ['', '3/0','- 1','1 2/2','0,2.2','3 mm/min','1in mm','3 kg','1+2','Infinity','1e400']){
  assert.ok(Number.isNaN(parseMeasure(text,'length','in')),text);
 }
});
test('STL dimensions are validated in physical mm after unit selection, without accumulating scale',()=>{
 const source=(x,z)=>new TextEncoder().encode('solid test\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex '+x+' 1 0\nvertex 0 1 '+z+'\nendloop\nendfacet\nendsolid test').buffer;
 const thin=source(2,.0005),raw=readSTLSource(thin);
 assert.deepEqual(raw.size,[2,1,.0005]);
 assert.throws(()=>parseSTL(thin));
 const part=raw.asMillimeters(25.4);
 assert.equal(part.size[2],.0005*25.4);
 assert.deepEqual(part.triangles,[[0,0,-part.size[2],50.8,25.4,-part.size[2],0,25.4,0]]);
 assert.deepEqual(raw.asMillimeters(25.4),part);
 const large=readSTLSource(source(120,1));
 assert.deepEqual(large.asMillimeters().size,[120,1,1]);
 assert.throws(()=>large.asMillimeters(25.4));
 assert.throws(()=>readSTLSource(source(2,0)).asMillimeters(25.4));
});
const sample=()=>({name:'Units',modelName:'Test.stl',originalModel:photoBlock(50.8,25.4,6.35),
 source:{key:'inch-test',name:'Test.stl',stlUnit:'in',size:684,lastModified:10},
 setup:{marginX:3.175},draft:{parameters:{operation:'parallel',diameter:6.35},toolNumber:1},
 operations:[{id:1,name:'Finishing',toolNumber:1,parameters:{operation:'parallel',tool:'ball',diameter:6.35,feed:1270}}],tools:[]});
test('Units · display and output are independent of setups, tab, legacy project and source scale',()=>{
 const part=sample(),legacy=serializeProject(part);
 assert.equal(parseProject(legacy).units,undefined);
 for(const display of ['mm','in'])for(const output of ['project','mm','in']){
  const units={display,output},document={...part,units};
  const ids=[crypto.randomUUID(),crypto.randomUUID()];
  const configurations=ids.map((id,i)=>({id,name:'Setup '+i,state:{...sample(),units:{display:'in',output:'in'}}}));
  const raw=serializeProject({...document,configurations,activeConfigurationId:ids[1]});
  for(const lazyConfigurations of [false,true]){
   const read=parseProject(raw,{lazyConfigurations});
   assert.deepEqual(read.units,units);
   assert.equal(resolveOutputUnit(read.units),output==='project'?display:output);
   assert.equal(read.configurations.some(row=>row.state.units!==undefined),false);
   assert.deepEqual(read.originalModel.size,[50.8,25.4,6.35]);
   assert.equal(read.source.stlUnit,'in');
   assert.equal(read.operations[0].parameters.feed,1270);
   assert.equal(read.setup.marginX,3.175);
   assert.deepEqual(parseProject(serializeProject(read)).units,units);
  }
  assert.deepEqual(parseProject(serializeProject(document)).units,units);
 }
 setProjectUnit('in');assert.equal(getProjectUnit(),'in');
 assert.equal(resolveOutputUnit(parseProject(legacy).units),'mm');
 assert.equal(serializeProject(parseProject(legacy)),legacy);
 setProjectUnit('mm');
 for(const units of [null,{display:'inch',output:'mm'},{display:'mm',output:'ft'}]){
  assert.throws(()=>serializeProject({...part,units}));
  assert.throws(()=>parseProject(JSON.stringify({...JSON.parse(legacy),units})));
 }
});
test('Units · backup, legacy preferences and v5 import journal retain the new defaults',()=>{
 const memory=new Map([[DEFAULT_UNIT_KEY,'in'],[STL_PROMPT_KEY,'true']]);
 const storage={getItem:key=>memory.get(key)??null,setItem:(key,v)=>memory.set(key,v),removeItem:key=>memory.delete(key)};
 const data=captureAppSettings(storage);
 assert.equal(data.preferences.defaultUnit,'in');assert.equal(data.preferences.askStlUnit,true);
 memory.clear();importAppSettings(storage,serializeAppSettings(data));assert.equal(memory.get(DEFAULT_UNIT_KEY),'in');
 delete data.preferences.defaultUnit;delete data.preferences.askStlUnit;
 importAppSettings(storage,serializeAppSettings(data));assert.equal(memory.get(DEFAULT_UNIT_KEY),'in');
 const before=JSON.parse(appSettingsSnapshot(storage)).slice(0,21);
 memory.set(APP_SETTINGS_TRANSACTION_KEY,JSON.stringify({version:5,before}));
 assert.equal(recoverAppSettingsImport(storage),true);assert.equal(memory.get(DEFAULT_UNIT_KEY),'in');
 assert.equal(memory.get(STL_PROMPT_KEY),'true');
 data.preferences.defaultUnit='cm';assert.throws(()=>serializeAppSettings(data));
});
