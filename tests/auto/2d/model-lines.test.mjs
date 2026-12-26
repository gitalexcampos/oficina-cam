import assert from 'node:assert/strict';
import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {remapConfigurationRegions} from '../../../src/projects/configuration-cad-update.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {rotateModel,generate,gcode} from '../../../src/cam/engine.js';
import {leadGeometryKey} from '../../../src/cam/leads/options.js';
import {profileLineSources,selectContourLine} from '../../../src/ui/profile-line-ui.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {modelContourLines,pickModelContourLine,resolveModelContourLine} from '../../../src/cam/2d/model-lines.js';
const occt=await initializeOCCT();
const read=(name,file=fs.readFileSync(new URL('../../fixtures/'+name,import.meta.url)))=>{
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={key:'test',name,format:'step',lastModified:0,size:file.byteLength,step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 return {model,source};
};
const top=([x,y,z])=>[x*5,y*5,z],side=([x,y,z])=>[x*5,y*3-z*2,y+1.5*z];
const panel={size:[50,40,8],triangles:[[0,0,0,50,0,0,50,40,0],[0,0,0,50,40,0,0,40,0]]};
const lines=modelContourLines(panel);
assert.equal(lines.length,4); // two triangles, no internal diagonal
assert.equal(pickModelContourLine(panel,top,125,100),null);
assert.equal(pickModelContourLine(panel,top,0,0),null,'two edges at the same corner');
const front=pickModelContourLine(panel,side,150,1);
assert.deepEqual(front.a,[0,0,0]);assert.deepEqual(front.b,[50,0,0]);
assert.equal(resolveModelContourLine(panel,structuredClone(front)),front);
assert.equal(resolveModelContourLine(panel,{...front,id:'mesh-999'}),null);
assert.equal(resolveModelContourLine(panel,{...front,b:[49,0,0]}),null);
assert.equal(modelContourLines({...panel,assemblyParts:[]}).length,0);
assert.equal(modelContourLines({...panel,dxf:{}}).length,0);
const backEdge=[0,0,-8,50,0,-8,50,0,0],vertical=[0,0,0,50,0,0,0,0,-8];
const wall={...panel,triangles:[...panel.triangles,vertical,backEdge]};
assert.equal(resolveModelContourLine(rotateModel(wall,[0,0,90]),front),null);
assert.equal(modelContourLines(wall).length,5);
assert.equal(pickModelContourLine(wall,top,100,0).a[2],0);
assert.equal(pickModelContourLine(wall,side,100,16),null,'occluded by the top');
assert.equal(pickModelContourLine({...wall,triangles:[...wall.triangles,vertical]},side,100,0),null,'non-manifold');
assert.equal(pickModelContourLine({...panel,triangles:[panel.triangles[0],[0,0,0,50,0,0,25,0,0]]},side,100,0),null,'collapsed face');
assert.equal(modelContourLines(rotateModel(panel,[25,0,0])).length,2,'only horizontal edges');
const {model,source}=read('closed-profile-hole.step');
const straight=modelContourLines(model,{source});
assert.equal(straight.length,8,'top and bottom rectangle edges only');
assert.ok(straight.every(line=>line.id.startsWith('step-')));
const selected=pickModelContourLine(model,side,100,0,{source});
assert.deepEqual(selected,{id:'step-66',a:[0,0,0],b:[50,0,0]});
assert.equal(pickModelContourLine(model,top,27*5,7*5,{source}),null,'no chords from the hole');
assert.equal(modelContourLines(model,{source:{format:'step'}}).length,0,'no source, no mesh fallback');
assert.equal(modelContourLines(model,{source:{step:{data:'?'}}}).length,0);
assert.equal(resolveModelContourLine(model,selected,{source}),selected);
const rotation=rotateModel(model,[0,0,90]),rotated=modelContourLines(rotation,{source,original:model});
assert.deepEqual(rotated.find(l=>l.id===selected.id),{id:selected.id,a:[40,0,0],b:[40,50,0]});
assert.equal(resolveModelContourLine(rotation,selected,{source,original:model}),null);
const shifted={...rotation,size:[60,70,12],triangles:rotation.triangles.map(t=>t.map((n,i)=>n+[10,4,-2][i%3]))};
assert.deepEqual(modelContourLines(shifted,{source,original:model}).find(l=>l.id===selected.id),
 {id:selected.id,a:[50,4,-2],b:[50,54,-2]});
const rounded=read('closed-profile-rounded.step');
const rims=modelContourLines(rounded.model,rounded);
assert.equal(rims.length,8);
assert.deepEqual(rims.find(line=>line.id==='step-82'),{id:'step-82',a:[4,0,0],b:[46,0,0]});
assert.equal(resolveModelContourLine(rounded.model,selected,rounded),null);
const cone=read('z-contour-cone.step');
assert.deepEqual(modelContourLines(cone.model,cone),[]);
console.log('PASS: true STEP lines, transformed setup, STL creases and boundaries, no diagonals or hidden/ambiguous picks, stale line rejection.');

const lineParameters={operation:'profile2d',areaMode:'model-lines',profileLineSide:'left',tool:'flat',profileLines:[selected]};
const save=(originalModel,source,parameters)=>serializeProject({name:'Profiles',originalModel,source,tools:[],draft:{parameters,toolNumber:42},
 operations:[{id:1,name:'Profile',toolNumber:42,parameters}]});
const stepProject=save(model,source,lineParameters);
const reopened=parseProject(stepProject);
const reopenedP=reopened.operations[0].parameters;
assert.equal(reopenedP.profileLineSide,'left');
assert.deepEqual(resolveModelContourLine(reopened.originalModel,reopenedP.profileLines[0],reopened),selected);
assert.deepEqual(reopenedP.profileLines,reopened.draft.parameters.profileLines);
{
 const reversed={...selected,a:selected.b,b:selected.a},p={...lineParameters,profileLines:[reversed]};
 const restored=parseProject(save(model,source,p)).operations[0].parameters;
 assert.deepEqual(restored.profileLines,[reversed]);
 const remap=(previous,next)=>remapConfigurationRegions(previous.model,previous.model,previous.source,next.model,next.model,next.source)(restored);
 const original={model,source},kept=remap(original,read('closed-profile-hole.step'));
 assert.equal(kept.needsAreaReview,false);
 assert.deepEqual(kept.parameters.profileLines,[reversed]);
 assert.deepEqual(profileLineSources(model,{source,operation:p.operation,tool:p.tool},kept.parameters.profileLines),[selected]);
 for(const lost of [remap(original,rounded),remap(rounded,original)]){
  assert.equal(lost.needsAreaReview,true);
  assert.deepEqual(lost.parameters.profileLines,[]);
 }
}
assert.ok(JSON.parse(stepProject).operationVersion,'older readers must reject line-based paths');
const tampered=JSON.parse(stepProject);
tampered.version=tampered.operationVersion;delete tampered.operationVersion;
assert.throws(()=>parseProject(JSON.stringify(tampered)));
for(const profileLines of [[selected,selected],[{...selected,id:'dxf-0'}],[{...selected,a:[1,2,3]}],[{...selected,b:selected.a}]]){
 assert.throws(()=>save(model,source,{...lineParameters,profileLines}));
}
for(const changed of [rotateOperationRegions(model,rotateModel(model,[0,0,90]),lineParameters),remapProjectRegions(model,wall,lineParameters)]){
 assert.equal(changed.needsAreaReview,true);
 assert.deepEqual(changed.parameters.profileLines,[]);
}
const meshProject=parseProject(save(wall,null,{...lineParameters,profileLines:[front]}));
assert.deepEqual(resolveModelContourLine(meshProject.originalModel,meshProject.operations[0].parameters.profileLines[0]),front);

// Trace is a centreline operation. The edge supplies XY only, while depth is
// measured from the stock top and the source must still match on recalculation.
const trace={operation:'trace',areaMode:'model-lines',profileLineSide:'center',tool:'flat',
 diameter:3,flutes:2,flute:8,feed:600,plunge:150,rpm:12000,depth:1,safe:6,
 top:.5,marginX:0,marginY:8,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0,
 direction:'x',resolution:.2,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const traced=(view,settings,options)=>generate(view,settings,null,{profileLineSources:profileLineSources(view,options,settings.profileLines)});
for(const [view,file,edge] of [[model,source,selected],[wall,null,front]]){
 const picked=selectContourLine(view,{source:file},side,100,0,[]);
 assert.deepEqual(picked,[edge]);
 assert.deepEqual(selectContourLine(view,{source:file},side,100,0,picked),[]);
 const params={...trace,profileLines:picked};
 const planned=traced(view,params,{source:file});
 assert.deepEqual(planned.paths,[[[0,0,-.5],[50,0,-.5]]]);
 assert.ok(motionPlan(planned).segments.some(move=>move.b[2]===-.5));
 const restored=parseProject(save(view,file,params));
 assert.deepEqual(restored.draft.parameters.profileLines,picked);
 assert.equal(gcode(traced(restored.originalModel,restored.operations[0].parameters,restored)),gcode(planned));
 assert.throws(()=>generate(view,params),/linha selecionada/);
 for(const change of [{profileLines:[]},{profileLines:[edge,edge]},{profileLines:[{...edge,b:[45,0,0]}]},{profileLineSide:'left'},{allowance:.1},{profileOffsetEnabled:true},{cylinderTrace:{}},{dxfProfileIds:[0]}]){
  assert.throws(()=>generate(view,{...params,...change},null,{profileLineSources:picked}));
 }
 const remap=remapProjectRegions(view,rotation,params);
 assert.ok(remap.needsAreaReview);assert.deepEqual(remap.parameters.profileLines,[]);
 const sideTool={...params,tool:'dovetail',diameter:12,neckDiameter:6,neckLength:4,dovetailAngle:14,shankDiameter:8,reach:25,depth:6,top:0};
 const sideResult=traced(view,sideTool,{source:file});
 assert.deepEqual(sideResult.paths,[[[-8,0,-6],[58,0,-6]]]);
 assert.ok(gcode(sideResult).length);
 const endpoint=x=>({mode:'required',kind:'vertex',x,y:0,id:leadGeometryKey(sideTool)});
 const pickedEnds={...sideTool,leads:{enabled:true,entry:endpoint(50),exit:endpoint(0)}};
 const reverse=traced(view,pickedEnds,{source:file});
 assert.deepEqual(reverse.paths,[[[58,0,-6],[-8,0,-6]]]);
 const reopenedTrace=parseProject(save(view,file,pickedEnds));
 assert.equal(gcode(traced(reopenedTrace.originalModel,reopenedTrace.operations[0].parameters,reopenedTrace)),gcode(reverse));
 assert.throws(()=>traced(view,{...pickedEnds,leads:{enabled:true,entry:endpoint(25)}},{source:file}),/obrigatória/);
 assert.throws(()=>traced(view,{...sideTool,marginX:1},{source:file}),/borda/);
}
console.log('PASS: Trace on original STEP and STL edges, simulated tip height, project round-trip, lateral entry and stale/invalid selections.');

const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LINE',10,0,20,0,11,80,21,0,0,'LINE',10,0,20,30,11,80,21,30,0,'ENDSEC',0,'EOF',''].join('\n');
const drawn=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:18,name:'Lines.dxf'}));
const pairs=drawingContourLines(drawn.dxf);
const dxfProject=parseProject(save(drawn,null,{...lineParameters,profileLines:pairs}));
assert.deepEqual(dxfProject.operations[0].parameters.profileLines,pairs);
{
 const edge=pairs[1],profileLines=[{...edge,a:edge.b,b:edge.a}];
 const p={...trace,...lineParameters,profileLines,top:0,limitBottomRef:'stock-top',limitBottomOffset:-1,profileRampAngle:4};
 assert.deepEqual(profileLineSources(drawn,p,profileLines),[edge]);
 assert.deepEqual(generate(drawn,p).paths,generate(drawn,{...p,profileLines:[edge],profileLineSide:'right'}).paths);
 assert.throws(()=>generate(drawn,{...p,profileLines:[{...profileLines[0],a:[79.99999999,30,0]}]}),/linha selecionada/);
}
const flat={id:'flat-1',name:'Flat',tool:'flat',toolNumber:1,diameter:4,flutes:2,flute:15,reach:30,feed:1000,plunge:180,rpm:15000,notes:''};
const male={operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0],tool:'dovetail',jointType:'male',jointClearance:.05,jointFinishNumber:42,
 diameter:12,flute:8,reach:25,shankDiameter:8,neckLength:4,neckDiameter:6,dovetailAngle:14,
 jointRoughing:'limited',jointBand:12,jointStepdown:2,jointStepover:1.2,jointRoughTool:flat};
const restored=parseProject(save(drawn,null,male)).operations[0].parameters;
for(const [key,value] of Object.entries(male))assert.deepEqual(restored[key],value,key);
for(const jointRoughTool of [null,{...flat,id:' '},{...flat,tool:'ball'},{...flat,toolNumber:0}])assert.throws(()=>save(drawn,null,{...male,jointRoughTool}));
for(const jointFinishNumber of [1,43,42.5,null,undefined])assert.throws(()=>save(drawn,null,{...male,jointFinishNumber}));
assert.throws(()=>save(drawn,null,{...male,jointRoughTool:{...flat,toolNumber:42}}));
const unfinished={...male,jointRoughTool:null,jointStepover:null,jointFinishNumber:null};
const draft=parseProject(serializeProject({originalModel:drawn,tools:[],operations:[],draft:{parameters:unfinished,toolNumber:null}}));
assert.equal(draft.draft.parameters.jointRoughTool,null);
assert.equal(draft.draft.parameters.jointStepover,null);
assert.equal(draft.draft.parameters.jointFinishNumber,null);
console.log('PASS: STEP/STL/DXF selections and sides survive reopening, guard against legacy downgrade, rejected malformed lines and tool snapshots, unfinished joint draft retained.');
