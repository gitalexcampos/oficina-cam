// @ts-check
// Exercise updateAssemblyParameters with real Open CASCADE meshes and analytic
// STEP records. Only the pre-edit layout and operator selection cross to Rust.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {
 createAssembly,instanceGeometry,patternInstances,replaceAssemblySource,rotateInstance,validateAssembly,
} from '../../../src/assembly/assembly.js';
import {
 assemblyCamModel,assemblySceneChanged,assemblyTargetView,updateAssemblyParameters,
} from '../../../src/assembly/assembly-cam.js';
import {assemblyHeightParameters} from '../../../src/assembly/assembly-machining.js';
import {assemblyChamferLines} from '../../../src/assembly/assembly-chamfer.js';
import {setupRotationTransform} from '../../../src/projects/setup-update.js';

function load(occt,name){
 const bytes=readFileSync('tests/fixtures/chamfer-'+name+'.step');
 const mesh=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
  linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(mesh,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
 return createAssembly({model,source,name,size:[500,500,100],position:[30,30,2]});
}
function selected(layout){
 const ids=layout.instances.map(i=>i.id);
 return assemblyChamferLines(layout,assemblyCamModel(layout),ids);
}
function edit(old,action){
 if(action.kind==='replace')return replaceAssemblySource(old,action.sourceId,action);
 if(action.kind==='rotate')return rotateInstance(old,action.id,action.rotation);
 const instances=old.instances.map(i=>i.id===action.id?{...i,position:action.position}:i);
 return validateAssembly({...old,instances});
}

export async function cases(){
 const occt=await initializeOCCT();
 const rows=[];
 const rounded=load(occt,'rounded-pocket');
 const plate=load(occt,'plate');
 // The editor rebuilds the placed mesh itself. Exercise the lower-level
 // correspondence guard separately, including a stale final vertex.
 const original=plate.sources[0].model;
 const placed=assemblyCamModel(plate);
 assert(setupRotationTransform(original,placed));
 assert.equal(setupRotationTransform(original,{...placed,triangles:placed.triangles.slice(1)}),null);
 const damaged=structuredClone(placed);
 damaged.triangles.at(-1)[8]+=.000002;
 assert.equal(setupRotationTransform(original,damaged),null);
 const move={kind:'move',id:'i1',position:[47.123,68.9,2]};
 function sample(name,previous,lines,review=false,action=move,patch={}){
  const ids=previous.instances.map(i=>i.id);
  const chamferSides=lines.map(({id},i)=>({id,side:i%2?'left':'right'}));
  const p={operation:'chamfer',areaMode:'model-lines',profileLines:lines,chamferSides,blankConfirmed:true,
   assemblyIds:ids,top:0,feed:750,diameter:4,...patch};
  const old={id:5,parameters:p,needsAreaReview:false,result:{revision:8}};
  const draft={parameters:{operation:'rough',areaMode:'stock',top:0,assemblyIds:ids,limitTopRef:'model-top'}};
  const input={probe:'instances',layout:previous,action,operations:[old],draft};
  const layout=edit(previous,action);
  const changed=assemblySceneChanged(previous,layout);
  assert(changed,name);
  const model=assemblyCamModel(layout);
  const options={previous,model};
  const remapped=updateAssemblyParameters(p,layout,options);
  assert.equal(remapped.review,review,name);
  assert.equal(remapped.param.blankConfirmed,false,name);
  const operation={...old,parameters:remapped.param,needsAreaReview:review,result:null};
  const current=updateAssemblyParameters(draft.parameters,layout,options);
  const geometry={
   parts:model.assemblyParts,faces:model.cadFaceRanges??[],transforms:layout.instances.map(i=>instanceGeometry(layout,i)),
   triangles:model.triangles,parameters:assemblyHeightParameters(model,current.param),
   selected:[...assemblyTargetView(model,current.param.assemblyIds).selected],
  };
  const expected={layout,changed,operations:[operation],draft:{parameters:current.param,needsAreaReview:current.review},geometry};
  rows.push({id:'step-remap-'+name,input,expected});
  return {layout,lines:remapped.param.profileLines};
 }

 const straight=selected(plate);
 assert.equal(straight.length,8);
 assert(straight.every(l=>!l.arc));
 sample('plate',plate,straight);
 const all=selected(rounded);
 assert.equal(all.length,40);
 const arcs=all.filter(l=>l.arc);
 assert.equal(arcs.length,16);
 assert(arcs.every(l=>l.points.length>2));
 const moved=sample('all',rounded,all);
 assert.deepEqual(moved.lines,selected(moved.layout));
 sample('repeat',moved.layout,moved.lines,false,{...move,position:[30.01,48.985,2]});
 for(const [key,rotation] of Object.entries({
  quarter:[0,0,90],free:[0,0,37.125],flip:[180,0,0],side:[90,0,0],
 })){
  const layout=rotateInstance(rounded,'i1',rotation);
  const lines=selected(layout);
  assert(lines.length>0,key);
  if(key!=='side')assert(lines.some(line=>line.arc),key);
  sample('oriented-'+key,layout,lines);
 }
 const arc=arcs[0];
 for(const [name,mutate,review] of [
  ['id',l=>l.id='i1:step-123456',true],
  ['owner',l=>l.id='i7:'+l.id.split(':')[1],true],
  ['center',l=>l.arc.center[1]+=.000001,true],
  ['near-center',l=>l.arc.center[1]+=.00000005,false],
  ['sweep',l=>l.arc.sweep+=1e-10,true],
  ['direction',l=>l.arc.sweep*=-1,true],
  ['radius',l=>l.arc.radius+=1e-10,true],
  ['endpoint',l=>l.b[2]+=.000001,true],
  ['near-endpoint',l=>l.b[2]+=.00000005,false],
  ['midpoint',l=>l.points[7][0]+=.000001,true],
  ['near-midpoint',l=>l.points[7][0]+=.00000005,false],
  ['missing-sample',l=>l.points.splice(8,1),true],
  ['no-samples',l=>delete l.points,true],
  ['straight-substitution',l=>delete l.arc,true],
 ]){
  const copy=structuredClone(arc);
  mutate(copy);
  sample(name,rounded,[copy],review);
 }
 sample('stale-side',rounded,[arc],true,move,{chamferSides:[{id:'i1:step-0',side:'left'}]});
 sample('new-plane',rounded,[arc],true,{...move,position:[47,68,2.001]});
 sample('new-orientation',rounded,[arc],true,{kind:'rotate',id:'i1',rotation:[0,0,90]});
 sample('new-source',rounded,[arc],true,{...structuredClone(rounded.sources[0]),kind:'replace',sourceId:'s1'});
 const pair=patternInstances(rounded,'i1',{columns:2,rows:1,gapX:30});
 const peers=selected(pair).filter(l=>l.id.endsWith(':'+arc.id.split(':')[1]));
 assert.equal(peers.length,2);
 const both=sample('peers',pair,peers);
 assert.deepEqual(both.lines[1],peers[1]);
 const partial=sample('partial',pair,peers,true,{kind:'rotate',id:'i1',rotation:[0,0,20]});
 assert.deepEqual(partial.lines,[peers[1]]);
 const crossed=structuredClone(peers[0]);
 crossed.id=peers[1].id;
 sample('crossed',pair,[crossed],true);
 sample('unselected-owner',pair,[peers[1]],true,move,{assemblyIds:['i1']});
 sample('retired-owner',pair,[peers[1]],true,move,{assemblyIds:['i1','retired']});
 sample('missing-owner',pair,[peers[1]],true,move,{assemblyIds:[]});
 sample('conflicting-side',pair,[peers[0]],true,move,{chamferSides:[{id:peers[1].id,side:'left'}]});
 sample('peer-mismatch',pair,[peers[0],crossed],true);
 // Two independent sources with identical local edge numbers. Replacing
 // the first also changes the global triangle indices of the second.
 const independent=structuredClone(pair);
 independent.sources.push({...structuredClone(rounded.sources[0]),id:'s2'});
 independent.instances[1].sourceId='s2';
 assert.notEqual(rounded.sources[0].model.triangles.length,plate.sources[0].model.triangles.length);
 const replace={...structuredClone(plate.sources[0]),kind:'replace',sourceId:'s1'};
 const shifted=sample('reindexed',independent,peers,true,replace);
 assert.deepEqual(shifted.lines,[peers[1]]);
 sample('equal-sources',independent,peers);
 sample('source-swapped',independent,peers,true,{...structuredClone(rounded.sources[0]),kind:'replace',sourceId:'s2'});
 for(const [name,mutate,error] of [
  ['empty-mesh',l=>l.sources[0].model.triangles=[],'assembly.model'],
  ['truncated-mesh',l=>l.sources[0].model.triangles.at(-1).pop(),'assembly.model'],
  ['duplicate-instance',l=>l.instances[1].id='i1','assembly.invalid'],
  ['duplicate-source',l=>l.sources[1].id='s1','assembly.invalid'],
  ['unknown-source',l=>l.instances[1].sourceId='s3','assembly.invalid'],
 ]){
  const layout=structuredClone(independent);
  mutate(layout);
  assert.throws(()=>edit(layout,move),{message:error},name);
  rows.push({id:'step-remap-'+name,input:{probe:'instances',layout,action:move},error});
 }
 // Adversarial metadata and orphan curves must not rescue a stale selection.
 const text=Buffer.from(rounded.sources[0].source.step.data,'base64').toString('utf8');
 for(const [name,old,newText,review] of [
  ['one-face','#109 = ORIENTED_EDGE(','#109 = UNBOUND_EDGE(',false],
  ['orphan',"ORIENTED_EDGE('',*,*,#110,","UNBOUND_EDGE('',*,*,#110,",true],
  ['support','#115 = CIRCLE(',"#115 = ELLIPSE(",true],
  ['wrapped','#115 = CIRCLE(',"#115 = SURFACE_CURVE('',#9050,(),.CURVE_3D.); #9050 = CIRCLE(",false],
  ['seam','#115 = CIRCLE(',"#115 = SEAM_CURVE('',#9050,(),.CURVE_3D.); #9050 = CIRCLE(",false],
  ['invalid-sense','#113,#115,.T.','#113,#115,.U.',true],
  ['recycled-curve','#113,#115,.T.','#113,#115,.F.',true],
  ['closed','#111,#113,#115','#111,#111,#115',true],
  ['shifted-radius','#116,6.)','#116,6.000001)',true],
  ['tilted',"#118 = DIRECTION('',(0.,0.,1.))","#118 = DIRECTION('',(.00001,0.,1.))",true],
  ['units','SI_UNIT(.MILLI.,.METRE.)','SI_UNIT(.UNKNOWN.,.METRE.)',true],
  ['conflicting-units','#729 =','#9070 = (LENGTH_UNIT() SI_UNIT(.CENTI.,.METRE.)); '+
   '#9071 = GLOBAL_UNIT_ASSIGNED_CONTEXT((#9070)); #729 =',true],
  ['invalid-units','#729 =','#9070 = (LENGTH_UNIT() SI_UNIT(.MILLI.,.FOOT.)); '+
   '#9071 = GLOBAL_UNIT_ASSIGNED_CONTEXT((#9070)); #729 =',true],
  ['converted-units','#730 = ( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.) );',
   "#730 = ( LENGTH_UNIT() CONVERSION_BASED_UNIT('millimetre',#9072) ); "+
   '#9072 = LENGTH_MEASURE_WITH_UNIT(LENGTH_MEASURE(.001),#9073); #9073 = (LENGTH_UNIT() SI_UNIT($,.METRE.));',false],
  ['placement','ENDSEC;',"#9440 = ITEM_DEFINED_TRANSFORMATION('','',#11,#116); ENDSEC;",true],
  ['comments','ENDSEC;',"/* #115 = MALFORMED(); */ #9041 = NAME('a'';#115 = LINE();'); ENDSEC;",false],
 ]){
  assert(text.includes(old),name);
  const layout=structuredClone(rounded);
  const changed=name==='orphan'?text.replaceAll(old,newText):text.replace(old,newText);
  layout.sources[0].source.step.data=Buffer.from(changed,'utf8').toString('base64');
  sample(name,layout,[arc],review);
 }
 for(const [name,mutate] of [
  ['corrupt-bytes',s=>s.step.data='not CAD!'],
  ['missing-bytes',s=>delete s.step],
  ['translation',s=>s.step.translationMM[1]+=.00001],
  ['missing-offset',s=>delete s.step.translationMM],
 ]){
  const layout=structuredClone(rounded);
  mutate(layout.sources[0].source);
  sample(name,layout,[arc],true);
 }
 const transform=structuredClone(rounded);
 transform.sources[0].model.orientation=[0,0,90];
 sample('transform-mismatch',transform,[arc],true);
 return rows;
}
