// @ts-check
// Exercise the saved operation and the live draft together. The expected
// profile identity is computed by the reference on the actual OCCT import.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {
 createAssembly,patternInstances,instanceGeometry,replaceAssemblySource,rotateInstance,validateAssembly,
} from '../../../src/assembly/assembly.js';
import {
 assemblyCamModel,assemblySceneChanged,assemblyTargetView,updateAssemblyParameters,
} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {assemblyHeightParameters} from '../../../src/assembly/assembly-machining.js';
import {assemblyChamferLines} from '../../../src/assembly/assembly-chamfer.js';
import {chamferCADId} from '../../../src/cam/2d/chamfer-geometry.js';
import {cadProfileParameters,selectedCADProfiles} from '../../../src/cam/2d/profile-2d.js';

function fixture(occt,name){
 const bytes=readFileSync('tests/fixtures/chamfer-'+name+'.step');
 const mesh=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
  linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(mesh,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
 return createAssembly({model,source,name,size:[550,500,100],position:[35,30,2]});
}
function metadata(layout,changes){
 const next=structuredClone(layout);
 const step=next.sources[0].source.step;
 let text=Buffer.from(step.data,'base64').toString();
 for(const [old,replacement] of changes){
  assert(text.includes(old),old);
  text=text.replace(old,replacement);
 }
 step.data=Buffer.from(text).toString('base64');
 return next;
}
function profiles(layout){
 return assemblyCAD(layout,assemblyCamModel(layout)).profiles(layout.instances.map(item=>item.id));
}
function sideId(profile){
 return profile.matchKey.split(':')[0]+':'+chamferCADId(profile);
}
function edit(previous,action){
 if(action.kind==='rotate')return rotateInstance(previous,action.id,action.rotation);
 if(action.kind==='replace')return replaceAssemblySource(previous,action.sourceId,action);
 const instances=previous.instances.map(item=>item.id===action.id?{...item,position:action.position}:item);
 return validateAssembly({...previous,instances});
}

export async function cases(){
 const rows=[];
 const occt=await initializeOCCT();
 const plate=fixture(occt,'plate');
 const pocket=fixture(occt,'rounded-pocket');
 const move={kind:'move',id:'i1',position:[48.221,46.991,2]};
 const turn={kind:'rotate',id:'i1',rotation:[0,0,90]};
 function sample(name,previous,profiles,review=false,{action=move,lines=[],patch={},pending=false}={}){
  const ids=previous.instances.map(item=>item.id);
  const keys=[...profiles.map(sideId),...lines.map(l=>l.id)];
  const sides=keys.map((id,i)=>({id,side:i%2?'right':'left'}));
  const p={operation:'chamfer',areaMode:'cad-profile',top:0,assemblyIds:ids,blankConfirmed:true,
   diameter:3,feed:183,...cadProfileParameters(profiles),chamferSides:sides,...(lines.length?{profileLines:lines}:{}),...patch};
  const old={id:8,parameters:p,result:{revision:6},needsAreaReview:pending};
  const draft={parameters:p};
  const input={probe:'instances',layout:previous,action,operations:[old],draft};
  const layout=edit(previous,action);
  const changed=assemblySceneChanged(previous,layout);
  assert(changed,name);
  const model=assemblyCamModel(layout);
  const {param,review:actual}=updateAssemblyParameters(p,layout,{previous,model});
  assert.equal(actual,review,name);
  assert.equal(param.blankConfirmed,false,name);
  assert.equal(param.feed,183,name);
  const operation={...old,parameters:param,needsAreaReview:pending||actual,result:null};
  const geometry={
   parts:model.assemblyParts,faces:model.cadFaceRanges??[],transforms:layout.instances.map(i=>instanceGeometry(layout,i)),
   triangles:model.triangles,parameters:assemblyHeightParameters(model,param),
   selected:[...assemblyTargetView(model,param.assemblyIds).selected],
  };
  const expected={layout,changed,geometry,operations:[operation],draft:{parameters:param,needsAreaReview:actual}};
  rows.push({id:'assembly-cad-'+name,input,expected});
  return {layout,param,profiles:selectedCADProfiles(param)};
 }
 const plain=profiles(plate);
 const rounded=profiles(pocket);
 assert.equal(plain.length,6);
 assert.equal(plain.filter(p=>p.circle).length,4);
 assert.equal(rounded.length,6);
 const [rim,hole]=plain;
 assert(hole.circle&&!rim.circle);
 sample('wire',plate,[rim]);
 sample('circle',plate,[hole]);
 sample('rounded',pocket,[rounded[1]]);
 sample('plate',plate,plain);
 const moved=sample('pocket',pocket,rounded);
 sample('repeat',moved.layout,moved.profiles,false,{action:{...move,position:[32.456,18.91,2]}});
 sample('keep-review',plate,[hole],false,{pending:true});
 sample('automatic-side',plate,[hole],false,{patch:{chamferSides:undefined}});
 sample('stale-side',plate,[hole],true,{patch:{chamferSides:[{id:sideId(rim),side:'left'}]}});
 sample('empty-overrides-single',plate,[hole],true,{patch:{cadProfiles:[]}});
 sample('rotation-change',plate,[hole],true,{action:turn});
 sample('plane-change',plate,[hole],true,{action:{...move,position:[50,60,2.0001]}});
 sample('source-change',plate,[hole],true,{action:{...structuredClone(plate.sources[0]),kind:'replace',sourceId:'s1'}});
 const lines=assemblyChamferLines(pocket,assemblyCamModel(pocket),['i1']);
 sample('mixed',pocket,[rounded[0]],false,{lines:[lines.find(l=>l.arc),lines.find(l=>!l.arc)]});
 sample('mixed-in-lines',pocket,[rounded[2]],false,{lines:[lines[0]],patch:{areaMode:'model-lines'}});
 sample('mixed-bad-line',pocket,[rounded[2]],true,{lines:[{...lines[0],id:'i1:step-000'}]});
 for(const [name,rotation] of Object.entries({quarter:[0,0,90],oblique:[0,0,20.25],flip:[180,0,0],lateral:[90,0,0]})){
  const layout=rotateInstance(plate,'i1',rotation);
  const local=profiles(layout);
  assert(local.length>0,name);
  sample('oriented-'+name,layout,local);
 }
 for(const [name,mutate,review] of [
  ['point',p=>p.points.at(-1)[1]+=.000002,true],
  ['near-point',p=>p.points.at(-1)[1]+=.0000005,false],
  ['z',p=>p.z+=.000002,true],
  ['near-z',p=>p.z+=.0000005,false],
  ['radius',p=>p.circle.radius+=.000002,true],
  ['near-radius',p=>p.circle.radius+=.0000005,false],
  ['center',p=>p.circle.center[0]+=.000002,true],
  ['near-center',p=>p.circle.center[0]+=.0000005,false],
  ['circle-as-wire',p=>delete p.circle,true],
  ['invalid-circle',p=>p.circle=true,true],
  ['missing-center',p=>delete p.circle.center,true],
  ['missing-points',p=>delete p.points,true],
  ['drill-tag',p=>p.kind='step',true],
  ['missing-point',p=>p.points.splice(4,1),true],
  ['reversed',p=>p.points.reverse(),true],
  ['stale-key',p=>p.matchKey+='0',true],
  ['wrong-role',p=>p.matchKey=p.matchKey.replace(':hole:',':rim:'),true],
  ['wrong-owner',p=>p.matchKey=p.matchKey.replace('i1:','i2:'),true],
 ]){
  const copy=structuredClone(hole);
  mutate(copy);
  sample(name,plate,[copy],review);
 }
 const pair=patternInstances(plate,'i1',{columns:2,rows:1,gapX:30});
 const both=profiles(pair).filter(p=>p.circle?.radius===10&&p.z===hole.z);
 assert.equal(both.length,2);
 const peers=sample('peers',pair,both);
 assert.deepEqual(peers.profiles[1],both[1]);
 const partial=sample('partial',pair,both,true,{action:turn});
 assert.deepEqual(partial.profiles,[both[1]]);
 assert(!partial.param.cadProfiles);
 const second=assemblyChamferLines(pair,assemblyCamModel(pair),['i2'])[0];
 const kept=sample('only-lines',pair,[hole],true,{action:turn,lines:[second]});
 assert.equal(kept.param.areaMode,'model-lines');
 assert.deepEqual(kept.param.profileLines,[second]);
 sample('unselected-part',pair,[both[1]],true,{patch:{assemblyIds:['i1']}});
 sample('wrong-copy',pair,[{...both[0],matchKey:both[1].matchKey}],true);
 const sources=structuredClone(pair);
 sources.sources.push({...structuredClone(plate.sources[0]),id:'s2'});
 sources.instances[1].sourceId='s2';
 const replaced=sample('source-partial',sources,both,true,{action:{...structuredClone(pocket.sources[0]),kind:'replace',sourceId:'s1'}});
 assert.deepEqual(replaced.profiles,[both[1]]);

 // A missing EDGE_LOOP can be recovered via shared vertex IDs, but a
 // branch at the same vertex invalidates the inferred wire.
 const unbound=metadata(plate,[['#90 = EDGE_LOOP(','#90 = EMPTY(']]);
 const joined=profiles(unbound).find(p=>p.matchKey===rim.matchKey);
 assert(joined);
 sample('joined',unbound,[joined]);
 const branch=metadata(unbound,[['#47 = EDGE_CURVE(',"#970 = EDGE_CURVE('',#24,#40,#48,.T.); #47 = EDGE_CURVE("]]);
 sample('branch',branch,[joined],true);
 const lost=metadata(plate,[['#107 = FACE_BOUND(','#107 = FACE_OUTER_BOUND(']]);
 sample('changed-role',lost,[hole],true);
 const standalone=metadata(plate,[['#108 = EDGE_LOOP(','#108 = EMPTY(']]);
 const circle=profiles(standalone).find(q=>q.matchKey.startsWith('i1:circle:unclassified:'));
 assert(circle);
 sample('standalone',standalone,[circle]);
 // Equal keys with two radii inside 1e-6 must be rejected before testing
 // points. Identical quantized descriptors are already collapsed by STEP.
 for(const [name,radius,review] of [['ambiguous',10.0005001,true],['deduplicated',10.0004998,false]]){
  const twin=metadata(plate,[
   ['#89,#107,#118','#89,#107,#118,#904'],
   ["#113 = CIRCLE('',#114,10.);","#113 = CIRCLE('',#114,10.0004999); #900 = CIRCLE('',#114,"+radius+"); "+
    "#901 = EDGE_CURVE('',#111,#111,#900,.T.); #902 = ORIENTED_EDGE('',*,*,#901,.F.); "+
    "#903 = EDGE_LOOP('',(#902)); #904 = FACE_BOUND('',#903,.T.);"],
  ]);
  const candidates=profiles(twin).filter(q=>q.matchKey===hole.matchKey);
  assert.equal(candidates.length,review?2:1,name);
  sample(name,twin,[candidates[0]],review);
 }
 return rows;
}
