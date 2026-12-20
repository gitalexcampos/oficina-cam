import test from 'node:test';
import assert from 'node:assert/strict';
import {saveLibraryTool,readToolLibrary,importToolLibrary,serializeToolLibrary} from '../../../src/tools/tool-library.js';
import {captureAppSettings,serializeAppSettings,importAppSettings} from '../../../src/app/app-settings.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';

function storage(){
 const data=new Map();
 return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};
}
const q=Math.tan(Math.PI/8);
const source={tool:'form',name:'Moldura',diameter:12,flute:9,flutes:2,feed:800,rpm:10000,plunge:150,
 shankDiameter:6,reach:23,toolNumber:28,formProfile:{
  points:[{r:1,z:0,bulge:-q},{r:6,z:5},{r:6,z:9}],reference:'point',point:{r:2,z:3}
 }};

test('form tool · library and settings clone the analytic outline, point and identity across machines',()=>{
 const local=storage(),copy=storage(),backup=storage();
 const draft=structuredClone(source);
 draft.formProfile.points[0].unused='ignored';
 draft.formProfile.preview=[10,20];
 const saved=saveLibraryTool(local,draft);
 draft.formProfile.points[0].r=7;draft.formProfile.point.z=7;
 assert.deepEqual(saved.formProfile,source.formProfile);
 const raw=serializeToolLibrary(readToolLibrary(local));
 assert.deepEqual(importToolLibrary(copy,raw),{added:1,skipped:0});
 assert.deepEqual(importToolLibrary(copy,raw),{added:0,skipped:1});
 assert.deepEqual(readToolLibrary(copy),[saved]);
 importAppSettings(backup,serializeAppSettings(captureAppSettings(local)));
 assert.deepEqual(readToolLibrary(backup),[saved]);
 const changed=saveLibraryTool(local,{...saved,formProfile:{points:saved.formProfile.points,reference:'tip'}},saved);
 assert.equal(changed.id,saved.id);
 assert.throws(()=>saveLibraryTool(local,saved,saved),/outra aba/);
 assert.throws(()=>importToolLibrary(local,raw),/outros dados/);
 for(const patch of [{diameter:13},{flute:8},{formProfile:null},{formProfile:{...saved.formProfile,point:{r:6,z:3}}}]){
  const invalid=serializeToolLibrary([{...saved,toolNumber:40,...patch}]);
  assert.throws(()=>importToolLibrary(local,invalid));
  assert.deepEqual(readToolLibrary(local),[changed]);
 }
});

test('form tool · project retains independent library, draft and operation snapshots with the same T number',()=>{
 const drawing=[0,'SECTION',2,'ENTITIES',0,'LINE',10,0,20,0,11,80,21,40,0,'ENDSEC',0,'EOF'].join('\n');
 const originalModel=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:12,name:'Borda.dxf'}));
 const setup={marginX:6,marginY:6,top:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const tool=saveLibraryTool(storage(),source),{toolNumber}=tool;
 const parameters={...setup,...tool,operation:'trace',libraryToolId:tool.id,depth:4,safe:6,direction:'x',resolution:.25,
  step:1,allowance:0,meshMode:'adaptive',meshTolerance:.02,pathControl:'continuous',areaMode:'dxf-profile',dxfProfileIds:[0],
  limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'stock-bottom',limitBottomOffset:0};
 const edited={...parameters,formProfile:{points:[{r:1,z:0,bulge:q},{r:6,z:5},{r:6,z:9}],reference:'tip'}};
 const name='Borda',op={id:1,name,parameters,toolNumber};
 function save(p){
  return serializeProject({name,modelName:'Borda.dxf',originalModel,rotation:[0,0,0],setup,tools:[tool],
   draft:{parameters:edited,toolNumber},operations:[{...op,parameters:p}]});
 }
 const project=parseProject(save(parameters));
 assert.deepEqual(project.operations[0].parameters.formProfile,source.formProfile);
 assert.deepEqual(project.draft.parameters.formProfile,edited.formProfile);
 assert.deepEqual(project.tools[0].formProfile,source.formProfile);
 assert.equal(requiresToolChange(project.operations[0],project.draft),true);
 const registered={...parameters,formProfile:{points:source.formProfile.points,reference:'tip'}};
 assert.equal(requiresToolChange(op,{toolNumber,parameters:registered}),false);
 project.tools[0].formProfile.points[0].r=10;
 assert.deepEqual(project.operations[0].parameters.formProfile,source.formProfile);
 assert.throws(()=>save({...parameters,formProfile:undefined}));
 assert.throws(()=>save({...parameters,flute:6}));
});
