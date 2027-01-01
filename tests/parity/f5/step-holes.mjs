// @ts-check
// Real OCCT imports. Only the original STEP and model snapshots, setup and
// operator selection cross into the port. Faces are read before serialization.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {resolveOrigin,rotateModel} from '../../../src/cam/engine.js';
import {suggestDrillingHeights} from '../../../src/cam/2d/drilling.js';
import {stepDrillCandidate} from '../../../src/application/selection-service.js';
import {stepHolesForModel,stepHoleFaces} from '../../../src/importers/step-profiles.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';

const setup={marginX:1,marginY:2,top:2,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'bottom',originAxis:'x+'};
const text=name=>readFileSync('tests/fixtures/'+name+'.step','utf8').replaceAll('\r\n','\n');
const encode=(file,offset)=>encodeSTEPSource(new TextEncoder().encode(file).buffer,offset);

// Same blind floor as tests/auto/geometry/closed-profiles.test.mjs.
function blind(step){
 return step.replace('(#228,#249),#144','(#228),#144')
  .replace("#257=EDGE_CURVE('',#230,#99","#257=EDGE_CURVE('',#272,#99")
  .replace("#261=ORIENTED_EDGE('',*,*,#246","#261=ORIENTED_EDGE('',*,*,#276")
  .replace('#222,#250,#264));','#222,#250,#264,#281));')
  .replace('ENDSEC;\nEND-ISO-10303-21;',[
   "#271=CARTESIAN_POINT('',(13.179257296297665,0.7532382256396621,4.0));",
   "#272=VERTEX_POINT('',#271);",
   "#273=CARTESIAN_POINT('',(5.0,-5.0,4.0));",
   "#274=AXIS2_PLACEMENT_3D('',#273,#12,#101);",
   "#275=CIRCLE('',#274,10.0);",
   "#276=EDGE_CURVE('',#272,#272,#275,.T.);",
   "#277=ORIENTED_EDGE('',*,*,#276,.T.);",
   "#278=EDGE_LOOP('',(#277));",
   "#279=FACE_OUTER_BOUND('',#278,.T.);",
   "#280=PLANE('',#274);",
   "#281=ADVANCED_FACE('',(#279),#280,.T.);",
   'ENDSEC;','END-ISO-10303-21;'].join('\n'));
}
// Replace each full circle by two semicircles with distinct curve IDs.
// The first rim edge belongs to the last face in STEP record order.
function splitWall(step){
 return step.replace('#99,#99,#115','#99,#272,#115')
  .replace('#230,#230,#245','#230,#274,#245')
  .replace('(#117)','(#277,#117)')
  .replace('(#247)','(#247,#278)')
  .replace('(#258,#259,#260,#261)','(#258,#259,#280,#261)')
  .replace('ENDSEC;\nEND-ISO',[
   "#271=CARTESIAN_POINT('',(-3.179257296297665,-10.753238225639662,8.0));",
   "#272=VERTEX_POINT('',#271);",
   "#273=CARTESIAN_POINT('',(-3.179257296297665,-10.753238225639662,0.0));",
   "#274=VERTEX_POINT('',#273);",
   "#275=EDGE_CURVE('',#272,#99,#115,.T.);",
   "#276=EDGE_CURVE('',#274,#230,#245,.T.);",
   "#277=ORIENTED_EDGE('',*,*,#275,.F.);",
   "#278=ORIENTED_EDGE('',*,*,#276,.T.);",
   "#279=EDGE_CURVE('',#274,#272,#256,.T.);",
   "#280=ORIENTED_EDGE('',*,*,#279,.F.);",
   "#281=ORIENTED_EDGE('',*,*,#275,.T.);",
   "#282=ORIENTED_EDGE('',*,*,#276,.F.);",
   "#283=ORIENTED_EDGE('',*,*,#279,.T.);",
   "#284=EDGE_LOOP('',(#283,#281,#260,#282));",
   "#285=FACE_OUTER_BOUND('',#284,.T.);",
   "#286=ADVANCED_FACE('',(#285),#253,.F.);",
   'ENDSEC;','END-ISO'].join('\n'));
}

export async function cases(){
 const occt=await initializeOCCT();
 function read(file){
  const bytes=new TextEncoder().encode(file);
  const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
   linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
  const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
  return {original:model,model,source:{format:'step',step:encode(file,translationMM)}};
 }
 const cases=[];
 function sample(id,part,kinds,selection=null,patch={}){
  const {source,original,model}=part;
  const p={...setup,...patch};
  const origin=resolveOrigin(model.size,p);
  const originZ=origin.position[2];
  let profiles;
  try{
   profiles=stepHolesForModel(source,original,model);
  }catch(e){
   assert.equal(kinds,'error',id);
   cases.push({id,input:{...part,p,originZ,selected:[]},expected:{error:e.message}});
   return;
  }
  assert.deepEqual(profiles.map(p=>p.drilling.type),kinds,id);
  const faces=profiles.map(p=>stepHoleFaces(p));
  const candidates=profiles.slice(0,1000).map(p=>stepDrillCandidate(p,origin));
  const selected=selection??candidates.map(c=>c.hole);
  const rows=candidates.map(c=>({...c,selected:selected.some(h=>Math.hypot(h.xy[0]-c.hole.xy[0],h.xy[1]-c.hole.xy[1])<.0005)}));
  let suggestion=null;
  if(selected.length){
   try{
    suggestion=suggestDrillingHeights(selected,profiles,p.top,originZ);
   }catch(e){
    suggestion={error:e.message};
   }
  }
  const input={...part,p,originZ,selected};
  cases.push({id,input,expected:{profiles,faces,rows,suggestion}});
  return input;
 }
 const file=text('closed-profile-hole');
 const part=read(file);
 const through=['through'];
 const original=sample('through',part,through);
 assert.deepEqual(cases[0].expected.faces,[['#120','#264','#250']]);
 assert.equal(cases[0].expected.suggestion.depth,8);
 sample('blind',read(blind(file)),['blind']);
 assert.equal(cases[1].expected.suggestion.depth,4);
 sample('removed',read(text('closed-profile-hole-removed')),[],original.selected);
 sample('edited',read(text('closed-profile-hole-edited')),through,original.selected);
 sample('no-source',{...part,source:{}},[]);
 sample('z90',{...part,model:rotateModel(part.model,[0,0,90])},through,[],{originPoint:4,originAxis:'y-'});
 sample('x15',{...part,model:rotateModel(part.model,[15,0,0])},[]);
 sample('x180',{...part,model:rotateModel(part.model,[180,0,0])},through);
 sample('stale-rim',part,through,[{...original.selected[0],matchKey:'old'}]);
 sample('manual-center',part,through,[{kind:'manual',xy:[27.00049,17]}]);
 sample('outside-toggle',part,through,[{kind:'manual',xy:[27.00051,17]}]);
 const changed=structuredClone(part.model);
 changed.triangles.at(-1)[8]+=.000002;
 sample('mesh-mismatch',{...part,model:changed},'error');
 function replace(id,from,to,kinds){
  assert(file.includes(from),id);
  const source={step:encode(file.replace(from,to),part.source.step.translationMM)};
  sample(id,{...part,source},kinds);
 }
 replace('outer-cylinder','(#263),#253,.F.','(#263),#253,.T.',[]);
 replace('exit-absent','(#228,#249),#144','(#228),#144',[null]);
 replace('exit-inverted','(#228,#249),#144,.T.','(#228,#249),#144,.F.',[null]);
 replace('exit-doubled','ENDSEC;\nEND-ISO',"#271=ADVANCED_FACE('',(#228,#249),#144,.T.);\nENDSEC;\nEND-ISO",[null]);
 replace('wall-doubled','ENDSEC;\nEND-ISO',"#271=ADVANCED_FACE('',(#263),#253,.F.);\nENDSEC;\nEND-ISO",[]);
 replace('bad-seam',"#257=EDGE_CURVE('',#230,#99","#257=EDGE_CURVE('',#99,#99",[]);
 replace('unknown-edge','(#258,#259,#260,#261)','(#258,#259,#260,#799)',[]);
 replace('radius-in','#252,9.999999999999998','#252,10.000009',through);
 replace('radius-out','#252,9.999999999999998','#252,10.000011',[]);
 replace('no-inner-rim','#119=FACE_BOUND','#119=FACE_OUTER_BOUND',[]);
 replace('units','.MILLI.','.UNSUPPORTED.','error');
 const split=splitWall(file);
 const altered=step=>({...part,source:{step:encode(step,part.source.step.translationMM)}});
 sample('split',altered(split),through);
 assert.deepEqual(cases.at(-1).expected.faces,[['#120','#286','#264','#250']]);
 sample('split-incomplete',altered(split.replace('(#285),#253,.F.','(#285),#253,.T.')),[]);
 sample('split-overlap',altered(split.replace('(#283,#281,#260,#282)','(#283,#281,#259,#260,#282)')),[]);
 const twin=file.replace('ENDSEC;\nEND-ISO',[
  "#271=EDGE_LOOP('',(#247));",
  "#272=FACE_BOUND('',#271,.T.);",
  "#273=ADVANCED_FACE('',(#228,#272),#144,.T.);",
  'ENDSEC;','END-ISO'].join('\n'));
 sample('coincident-exit',altered(twin),[null]);
 const missing=file.replace('ENDSEC;\nEND-ISO',[
  "#271=CYLINDRICAL_SURFACE('',#252,$);",
  "#272=ADVANCED_FACE('',(#263),#271,.F.);",
  'ENDSEC;','END-ISO'].join('\n'));
 sample('wall-unresolved',altered(missing),[]);
 const invalid=altered(file.replace('#252,9.999999999999998','#252,$'));
 sample('B21',invalid,through,[]);
 const plate=text('p01');
 const p01=read(plate);
 const four=Array(4).fill('through');
 const group=sample('p01',p01,four);
 sample('p01-selected',p01,four,group.selected.slice(1,3),{originAxis:'x-',originPoint:8,originZ:'stock-top'});
 const changedExit=plate.replace('#473=FACE_BOUND','#473=FACE_OUTER_BOUND');
 const source={step:encode(changedExit,p01.source.step.translationMM)};
 const kinds=stepHolesForModel(source,p01.original,p01.model).map(p=>p.drilling.type);
 assert.equal(kinds.filter(k=>k==='through').length,3);
 assert.equal(kinds.filter(k=>k===null).length,1);
 sample('p01-exit',{...p01,source},kinds);
 for(const stopAt of [1,4,20,40]){
  cases.push({id:'cancel-'+stopAt,input:{...group,stopAt},expected:{error:'cancelled'}});
 }
 const legacy=cases.find(row=>row.id==='B21');
 return {matched:cases.filter(row=>row!==legacy),legacy};
}
