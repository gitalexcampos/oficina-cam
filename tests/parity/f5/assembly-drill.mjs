// @ts-check
// Even a move of an unselected instance invalidates drilling in the reference.
// Resolve both original and current STEP holes to rule out a missing candidate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {createAssembly,instanceGeometry,patternInstances,validateAssembly} from '../../../src/assembly/assembly.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {
 assemblyCamModel,assemblySceneChanged,assemblyTargetView,updateAssemblyParameters,
} from '../../../src/assembly/assembly-cam.js';
import {assemblyHeightParameters} from '../../../src/assembly/assembly-machining.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';

async function pair(){
 const occt=await initializeOCCT();
 const bytes=readFileSync('tests/fixtures/chamfer-plate.step');
 const mesh=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
  linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(mesh,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
 const plate=createAssembly({model,source,name:'plate',size:[500,500,100],position:[30,30,2]});
 return patternInstances(plate,'i1',{columns:2,rows:1,gapX:26});
}
function selected(layout,model,assemblyIds){
 const cad=assemblyCAD(layout,model);
 const drillHoles=cad.profiles(assemblyIds,true).map(profile=>drillHoleFromProfile('step',profile));
 assert.equal(drillHoles.length,2);
 cad.validate({assemblyIds,drillHoles});
 return drillHoles;
}

export async function cases(){
 const rows=[];
 const previous=await pair();
 const previousModel=assemblyCamModel(previous);
 const assemblyIds=['i1'];
 const drillHoles=selected(previous,previousModel,assemblyIds);
 for(const id of ['i1','i2']){
  const position=id==='i1'?[37,41,2]:[209,40,2];
  const action={kind:'move',id,position};
  const instances=previous.instances.map(item=>item.id===id?{...item,position}:item);
  const layout=validateAssembly({...previous,instances});
  const changed=assemblySceneChanged(previous,layout);
  assert(changed);
  const model=assemblyCamModel(layout);
  const current=selected(layout,model,assemblyIds);
  assert.deepEqual(current.map(h=>h.matchKey),drillHoles.map(h=>h.matchKey));
  if(id==='i1')assert.notDeepEqual(current[0].xy,drillHoles[0].xy);
  else assert.deepEqual(current,drillHoles);
  for(const operation of ['drill','bore','thread','screwSeat','tap']){
   const parameters={operation,areaMode:'stock',assemblyIds,drillHoles};
   const old={id:1,parameters,result:{rev:1}};
   const input={probe:'instances',layout:previous,action,operations:[old],draft:{parameters}};
   const {param,review}=updateAssemblyParameters(parameters,layout,{previous,previousModel,model});
   assert.equal(review,true);
   assert.deepEqual(param.drillHoles,[]);
   assert.deepEqual(param.assemblyIds,assemblyIds);
   const geometry={
    parts:model.assemblyParts,faces:model.cadFaceRanges??[],transforms:layout.instances.map(i=>instanceGeometry(layout,i)),
    triangles:model.triangles,parameters:assemblyHeightParameters(model,param),
    selected:[...assemblyTargetView(model,param.assemblyIds).selected],
   };
   const draft={parameters:param,needsAreaReview:review};
   const expected={layout,changed,geometry,operations:[{...old,...draft,result:null}],draft};
   rows.push({id:'assembly-drill-'+id+'-'+operation,input,expected});
  }
 }
 return rows;
}
