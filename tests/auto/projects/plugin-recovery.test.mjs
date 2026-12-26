import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseProject,serializeProject,isDeferredConfiguration,loadConfigurationState} from '../../../src/projects/project.js';
import {changeConfiguration,configurationDocument,createConfigurationBook,configurationRows,stageExternalOperation} from '../../../src/projects/project-configurations.js';
import {readConfigurationImport,importConfigurationItems} from '../../../src/projects/configuration-import.js';
import {assistedStockHistory,setupHistory,setupOutputJobs} from '../../../src/projects/configuration-work.js';
import {createProjectAutosave,readProjectRecovery,saveProjectRecovery} from '../../../src/projects/project-persistence.js';
import {stageLocalOutput,localOutputReference,localReviewPlan,localOutputLines} from '../../../src/application/local-output.js';
import {reviewRecipe,rectangleSelection} from '../../../src/plugins/plugin-cuts.js';
import {validatedExternalOperation} from '../../../src/projects/plugin-recipe.js';
import {installedPlugins} from '../../../src/plugins/plugin-runtime.js';
import {workers,live,saved} from '../../helpers/plugin-harness.mjs';
import {crosshatchManifest,regionDXF} from '../../../sdk/plugins/crosshatch-example.mjs';
import {rotaryManifest} from '../../../sdk/plugins/rotary-example.mjs';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {defaultProjectMachine} from '../../../src/machines/machine-profile.js';
import {runtimeSource} from '../../../scripts/build/sources.mjs';

const id=n=>'5153e24d-6784-4bcb-8626-00000000000'+n;
const read=raw=>parseProject(raw,{lazyConfigurations:true});
const drawing=prepareDXFDrawing(readDXF(regionDXF()),{unit:'mm',thickness:5,name:'region.dxf'});
const region={drawing,size:dxfStockModel(drawing).size,paths:dxfPaths(drawing)};
const cutter={diameter:4,flute:8,shankDiameter:4,reach:20,feed:420,safe:6,rpm:10000,plunge:100,depth:.8};
const xyz={...cutter,pitch:2.8,outer:0,island:4};
const catalog=installedPlugins();
async function assertInert({calculation}){
 const view=await catalog.snapshot();
 assert.deepEqual(view.records,[]);
 assert.deepEqual(view.publishers,[]);
 assert.equal(view.generation,0);
 await assert.rejects(catalog.lease(view.token,calculation.packageId,calculation.action),{message:'denied'});
 assert.equal(saved,undefined);
 assert.equal(workers,0);
 assert.equal(live,0);
}
function contract(kind='xyz',variant='hybrid'){
 const m=kind==='xyz'?crosshatchManifest(variant):rotaryManifest(kind,variant);
 const {operations,modules}=m.contributions;
 return {packageId:m.id,identity:({hybrid:'a',js:'b',wasm:'c'})[variant].repeat(64),fingerprint:'d'.repeat(64),
  version:m.version,operation:operations[0],entry:m.actions[0],modules,
  files:[...m.actions.map(a=>a.entry),...modules.map(h=>h.path)].map(path=>({path,sha256:'e'.repeat(64)}))};
}
function native(model=photoBlock(30,20,4)){
 return {name:'Project',modelName:model.dxf?.name??'Sample',originalModel:model,setup:{originRef:'stock',originPoint:0},
  draft:{parameters:model.dxf?{operation:'profile2d',areaMode:'dxf-profile',dxfProfileIds:[]}:{operation:'parallel'},name:'',editingId:null,toolNumber:1},operations:[],tools:[],machine:defaultProjectMachine()};
}
function fixture(){
 const recipe=reviewRecipe(contract(),xyz,region).recipe;
 recipe.opaque=[0,255,33,112,0];
 const one=native(dxfStockModel(drawing)),two=native(),three=native();
 const configurations=[{id:id(0),name:'Raster',externalOperation:recipe,state:one},
  {id:id(1),name:'Follow',stockFrom:id(0),state:two},{id:id(2),name:'Independent',state:three}];
 return {...three,name:'Three setups',units:{display:'in',output:'mm'},configurations,activeConfigurationId:id(2)};
}
test('missing package round trip preserves lazy geometry, opaque bytes, stock links, order and recovery',async()=>{
 const original=fixture(),raw=serializeProject(original),file=JSON.parse(raw);
 assert.equal(file.version,48);assert.equal(file.configurationVersion,37);
 assert.equal(JSON.parse(serializeProject(native())).version,2);
 const row=file.configurations[0];
 assert.deepEqual(row.externalOperation,original.configurations[0].externalOperation);
 assert.doesNotMatch(JSON.stringify(row.externalOperation),/\.wasm|\.js|"path"|"raw"|handle|lease|generation|token|secret|paths|NC|result|approval/);
 const opened=read(raw),book=createConfigurationBook(opened);
 await assertInert(book.items[0].externalOperation);
 assert.ok(isDeferredConfiguration(book.items[0].state));
 const rows=configurationRows(book,[],'Base',opened);
 assert.equal(rows[0].count,1);assert.ok(rows[0].stale&&rows[1].stale&&!rows[2].stale);
 assert.equal(rows[0].externalOperation.calculation.packageId,'org.example.crosshatch');
 const current={...opened.configurations[2].state,name:opened.name,units:opened.units};
 current.setup.marginX=6;
 current.operations=[{id:1,name:'Finish',toolNumber:1,parameters:{operation:'parallel',tool:'ball',diameter:4}}];
 // Exercise the actual recovery adapter with an isolated desktop destination.
 const slots=new Map();
 const env={__TAURI__:{core:{async invoke(command,{key,value}){
  if(command==='write_app_data')slots.set(key,structuredClone(value));
  else if(command==='read_app_data')return structuredClone(slots.get(key));
  else throw Error(command);
 }}}};
 const captured=()=>serializeProject(configurationDocument(book,current));
 const autosave=createProjectAutosave({save:()=>saveProjectRecovery({raw:captured(),name:'host.ofcam',slotId:'trial'},env)});
 autosave.markDirty();await autosave.flush();autosave.stop();
 const recovery=await readProjectRecovery(env,'trial'),next=read(recovery.raw);
 assert.ok(isDeferredConfiguration(book.items[0].state));
 assert.deepEqual(next.units,original.units);
 assert.deepEqual(next.configurations.map(r=>[r.id,r.stockFrom]),original.configurations.map(r=>[r.id,r.stockFrom]));
 assert.equal(next.operations[0].name,'Finish');assert.equal(next.setup.marginX,6);
 assert.deepEqual(next.configurations[0].externalOperation,row.externalOperation);
 const model=loadConfigurationState(next.configurations[0].state).originalModel;
 await assertInert(next.configurations[0].externalOperation);
 assert.deepEqual(model.dxf,drawing);
 assert.deepEqual(rectangleSelection({...region,drawing:model.dxf,paths:dxfPaths(model.dxf)}),rectangleSelection(region));
});
test('copy, empty copy and importing a dependent pair preserve the intended relationships',()=>{
 const data=read(serializeProject(fixture())),book=createConfigurationBook(data);
 const current={document:data.configurations[2].state,entries:[]};
 const copy=action=>changeConfiguration(book,{action,id:id(0),name:'Copied'},current,null,'Base');
 const {next,state}=copy('duplicate');
 assert.deepEqual(next.items[1].externalOperation,book.items[0].externalOperation);
 assert.notEqual(next.items[1].externalOperation,book.items[0].externalOperation);
 assert.equal(next.items[1].id,next.activeId);
 assert.equal(read(serializeProject(configurationDocument(next,state))).configurations[1].externalOperation.values.pitch,2.8);
 assert.equal(copy('emptyCopy').next.items[1].externalOperation,undefined);
 const source=readConfigurationImport(serializeProject(data),'Setup');
 const [first,second]=importConfigurationItems(book,source,[id(0),id(1)],'Base');
 assert.notEqual(first.id,id(0));assert.equal(second.stockFrom,first.id);
 assert.deepEqual(first.externalOperation,book.items[0].externalOperation);
 assert.throws(()=>changeConfiguration(book,{action:'delete',id:id(0)},current,null,'Base'),{code:'stockOrder'});
});
test('the external header fails closed even when the setup stays inactive',async()=>{
 const raw=serializeProject(fixture());
 const original=JSON.parse(raw),recipe=original.configurations[0].externalOperation;
 // These validators have no codes. Use independent control failures to distinguish
 // the project envelope and recipe without depending on the localized wording.
 function cause(run){
  try{run();}catch(error){
   assert.equal(error.constructor,Error);
   return {message:error.message};
  }
  assert.fail('invalid control accepted');
 }
 const envelope=cause(()=>read(JSON.stringify({...original,configurationAssets:[]})));
 const operation=cause(()=>validatedExternalOperation(null));
 assert.notDeepEqual(envelope,operation);
 const headers=[
  f=>f.version=37,f=>{f.version=37;delete f.configurationVersion;},f=>f.configurationVersion=48,f=>f.externalGrants=[],f=>f.configurations[0].opaque=[1],
  f=>delete f.configurations[0].externalOperation,f=>f.externalGrants=[{id:recipe.calculation.packageId,action:recipe.calculation.action}]
 ];
 const recipes=[
  f=>f.configurations[0].externalOperation.position=1,
  (f,o)=>o.opaque=Array(4097).fill(0),(f,o)=>o.authorization=true,(f,o)=>o.values.path='private',
  (f,o)=>o.values.outer=o.values.island,(f,o)=>o.dependencies=[id(2)],(f,o)=>o.calculation.generation=4,
  (f,o)=>o.calculation.helpers.push({...o.calculation.helpers[0]}),(f,o)=>o.calculation.helpers[0].hash='unsigned',
  (f,o)=>o.calculation.helpers[0].abi='helper/2',(f,o)=>o.calculation.schema=2,(f,o)=>o.calculation.unit='in'
 ];
 for(const [reason,edits] of [[envelope,headers],[operation,recipes]])for(const edit of edits){
  const file=JSON.parse(raw);edit(file,file.configurations[0].externalOperation);
  assert.notDeepEqual(file,original);
  assert.throws(()=>read(JSON.stringify(file)),reason,String(edit));
  await assertInert(recipe);
 }
 const malformed=fixture();malformed.configurations[0].externalOperation.result={paths:[]};
 assert.throws(()=>serializeProject(malformed),operation);
 const reopened=read(JSON.stringify({...original,activeConfigurationId:id(0)}));
 assert.equal(reopened.activeConfigurationId,id(0));
 assert.deepEqual(reopened.configurations[0].externalOperation,recipe);
 assert.equal(reopened.result,undefined);
 await assertInert(recipe);
});
test('changed calculation or helper, ambiguous geometry, downgrade and unrelated publisher cannot silently resume',()=>{
 const saved=fixture().configurations[0].externalOperation;
 for(const edit of [c=>c.fingerprint='1'.repeat(64),c=>c.identity='2'.repeat(64),c=>c.algorithm='5.0.0',
  c=>c.helpers[0].hash='0'.repeat(64),c=>c.helpers[0].version='1.3.0',c=>c.action='other',c=>c.entryHash='1'.repeat(64)]){
  const changed=structuredClone(saved);edit(changed.calculation);
  assert.throws(()=>reviewRecipe(contract(),xyz,region,null,changed),/compatibility/);
 }
 assert.throws(()=>reviewRecipe(contract('xyz','js'),xyz,region,null,saved),/compatibility/);
 const view=structuredClone(region);view.drawing.segments.reverse();
 assert.throws(()=>reviewRecipe(contract(),xyz,view,null,saved),/selection/);
 assert.equal(reviewRecipe({...contract(),generation:300},xyz,region,null,saved).update,false);
});
test('rotary recipes keep sign, quarters and all explicit A/B letters independently of the native workbench',()=>{
 for(const kind of ['indexed','cylinder'])for(const mount of ['A/X','B/Y'])for(const letter of ['A','B']){
  const c=contract(kind,'wasm'),axis={mount,letter},values={...cutter,reverse:true,length:100,stockDiameter:38,span:40,
   ...kind==='cylinder'?{quarters:3}:{}};
  const recipe=reviewRecipe(c,values,null,axis).recipe,current=native();
  Object.assign(current.machine.rotaryA,{orientation:mount[0],outputAxis:letter});
  const book=stageExternalOperation(createConfigurationBook(),undefined,recipe,current,'Single',serializeProject);
  const opened=read(serializeProject(configurationDocument(book,current))),restored=opened.configurations[0].externalOperation;
  assert.equal(opened.workbench,undefined);assert.equal(opened.machine.rotaryA.orientation??'A',mount[0]);
  assert.deepEqual(restored,recipe);assert.equal(reviewRecipe(c,values,null,axis,restored).update,false);
  assert.throws(()=>reviewRecipe(c,values,null,{mount,letter:letter==='A'?'B':'A'},restored),/selection/);
 }
});
test('stockFrom, dependent output, direct preview and assisted paths reject even a fabricated cached result',async()=>{
 const book=createConfigurationBook(read(serializeProject(fixture())));
 book.items.push({id:id(3),name:'Transitive',stockFrom:id(1)});
 for(const target of [{external:{}},{p:{operation:'external'}},{operations:[{result:{external:{}}}]}])
  assert.throws(()=>localOutputLines(target,{postProcessor:'mach3'}),{code:'OUTPUT_INCOMPLETE'});
 for(const target of [id(0),id(1),id(3)]){
  const state={setupId:target,setups:book.items,book,entries:[],result:{paths:[[[0,0,0],[1,1,1]]]}};
  assert.throws(()=>assistedStockHistory(state),{code:'stockUnsupported'});
  assert.throws(()=>setupHistory(book,{},book.items.find(r=>r.id===target)),{code:'stockUnsupported'});
  assert.throws(()=>localReviewPlan(()=>state),{code:'OUTPUT_INCOMPLETE'});
  assert.throws(()=>localOutputReference(state,{},100),{code:'OUTPUT_INCOMPLETE'});
  await assert.rejects(stageLocalOutput(()=>state),{code:'OUTPUT_INCOMPLETE'});
  await assert.rejects(stageLocalOutput(()=>({...state,setupId:id(2)}),{setupIds:[id(2),target]}),{code:'OUTPUT_INCOMPLETE'});
 }
 assert.throws(()=>setupOutputJobs(book,{},[id(0),id(1)],'mach3',defaultProjectMachine()),{code:'stockUnsupported'});
 assert.equal(assistedStockHistory({setupId:id(2),setups:book.items}),undefined);
});
test('static HTTPS plugin imports resolve also under a subdirectory and the project reader has no guest dependency',()=>{
 const build=readFileSync(new URL('../../../scripts/build/build-pages.mjs',import.meta.url),'utf8');
 const recipe=runtimeSource('plugin-recipe.js');assert.doesNotMatch(recipe,/^import/m);
 for(const [,path] of runtimeSource('plugin-cuts.js').matchAll(/from '([^']+)'/g)){
  assert.match(path,/^\.\/plugin-[a-z-]+\.js$/);assert.ok(build.includes("'"+path.slice(2)+"'"));
 }
});
