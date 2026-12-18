import assert from 'node:assert/strict';
import fs from 'node:fs';
import {vectorSettings,sameVectorSettings} from '../../../src/images/vector-project.js';
import {dxfStockModel,validateDXFDrawing} from '../../../src/importers/dxf.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';

const original=fs.readFileSync(new URL('../../fixtures/relevo.png',import.meta.url)).toString('base64');
const name='relevo.png',crop={x:1,y:1,w:79,h:47};
const common={grid:384,stock:4.5,invert:false,'min-area':.1,quality:'compact',tolerance:.105};
const settings={...common,method:'mixed',cleanup:10,cut:5.8,focus:[.12,.16,.5,.8]};
const editor={version:1,sourceWidth:81,sourceHeight:49,original,widthMM:79,crop,settings:vectorSettings(settings)};
const points=[[0,0],[35,0],[35,25],[0,25]];
const drawing=validateDXFDrawing({name,sourceFormat:'bitmap',unit:'mm',thickness:4.5,originMM:[2,1],
 segments:points.map((a,i)=>({a,b:points[(i+1)%4]})),vectorPaths:[{first:0,count:4,closed:true,group:0,rule:'evenodd'}]});
const model=dxfStockModel(drawing);
const parameters={operation:'profile2d',areaMode:'dxf-profile',dxfProfileIds:[0],tool:'flat',profileTabs:true,
 profileTabPosition:'manual',profileTabPoints:[[4,0]],depth:1};
const state={name:'Vector',modelName:name,source:{name,vectorEditor:editor},originalModel:model,
 draft:{name:'Test',toolNumber:1,parameters},operations:[{id:1,name:'Contour',toolNumber:1,parameters}],tools:[]};
const raw=serializeProject(state),opened=parseProject(raw);
assert.equal(JSON.parse(raw).version,22);
const previewVector={...JSON.parse(raw),version:19};
assert.deepEqual(parseProject(JSON.stringify(previewVector)),opened);
assert.throws(()=>parseProject(JSON.stringify({...previewVector,source:null})));
const adaptive={operation:'adaptive2d',adaptive2dStrategy:'engagement',adaptive2dMotion:'continuous',
 areaMode:'dxf-profile',dxfProfileIds:[0],tool:'flat',diameter:4,step:1,depth:1};
const controlled=serializeProject({...state,operations:[{id:2,name:'Roughing',toolNumber:1,parameters:adaptive},...state.operations]});
const envelope=JSON.parse(controlled);
assert.deepEqual([envelope.version,envelope.baseVersion],[20,22]);
const combined=parseProject(controlled);
assert.deepEqual(combined.source.vectorEditor,editor);
assert.deepEqual(combined.originalModel,model);
assert.equal(combined.operations[0].parameters.adaptive2dStrategy,'engagement');
assert.equal(combined.operations[0].parameters.adaptive2dMotion,'continuous');
assert.deepEqual(combined.operations[0].parameters.dxfProfileIds,[0]);
assert.equal(serializeProject(combined),controlled);
assert.deepEqual(opened.source,state.source);
assert.deepEqual(opened.originalModel,model);
assert.deepEqual(opened.operations[0].parameters.dxfProfileIds,[0]);
assert.equal(raw.split(original).length,2,'Only one copy of the source pixels per project');
assert.deepEqual(parseProject(serializeProject(opened)),opened);
const legacy=serializeProject({...state,source:null});
assert.equal(JSON.parse(legacy).version,15);
assert.deepEqual(parseProject(legacy).originalModel,model);
assert.equal(parseProject(legacy).source,null);
for(const patch of [{original:'bad!'},{original:''},{version:2},{sourceWidth:0},{widthMM:0},
 {crop:{...crop,w:81}},{settings:{...settings,focus:[0,0,.8,2]}},{settings:{...settings,stock:5}},
 {settings:{...settings,method:'layers'}},{settings:{...settings,grid:1}},{settings:{...settings,invert:'false'}}]){
 const data=JSON.parse(raw);
 Object.assign(data.source.vectorEditor,patch);
 assert.throws(()=>parseProject(JSON.stringify(data)));
}
for(const patch of [{version:15},{source:null},{drawing:null},{drawing:{...drawing,sourceFormat:'svg'}},
 {source:{...state.source,step:{}}},{source:{...state.source,solidcraftOrigin:true}}]){
 assert.throws(()=>parseProject(JSON.stringify({...JSON.parse(raw),...patch})));
}
for(const recipe of [
 {method:'logo',preparation:'auto',output:'edges'},
 {method:'logo',preparation:'paper',threshold:101,output:'center',center:'adjusted',spur:.4},
 {method:'fine',cut:6,cleanup:12},{method:'local',smooth:2,window:6,offset:7,contrast:1},
 {method:'tones',smooth:8,levels:4,band:3,pivot:120,contrast:1.5},
 ...['light','balanced','detail'].map(method=>({method})),{method:'hatch',angle:-20,spacing:1.5}
]){
 const saved=vectorSettings({...common,...recipe});
 assert.deepEqual(vectorSettings(saved),saved);
 for(const [key,value] of Object.entries(recipe))assert.equal(saved[key],value);
}
assert.ok(sameVectorSettings(editor,{...editor,settings:vectorSettings({...settings,view:'both',compare:true})}));
assert.ok(!sameVectorSettings(editor,{...editor,settings:vectorSettings({...settings,invert:true})}));
assert.ok(!sameVectorSettings(editor,{...editor,crop:{...crop,x:0}}));
const thicker=remapProjectRegions(model,dxfStockModel({...drawing,thickness:6}),parameters);
assert.deepEqual(thicker.parameters.dxfProfileIds,[0]);
assert.deepEqual(thicker.parameters.profileTabPoints,[[4,0]]);
assert.equal(thicker.needsAreaReview,false);
const changed=structuredClone(drawing);
changed.segments[0].b[0]=changed.segments[1].a[0]=30;
const next=dxfStockModel(validateDXFDrawing(changed));
for(const operation of ['profile2d','contours2d','adaptive2d','vcarve','trace']){
 const review=remapProjectRegions(model,next,{...parameters,operation});
 assert.equal(review.needsAreaReview,true);
 assert.deepEqual(review.parameters.dxfProfileIds,[]);
 assert.deepEqual(review.parameters.profileTabPoints,[]);
}
assert.deepEqual(parameters.profileTabPoints,[[4,0]]);
console.log('PASS: vector editor data, inactive preview settings, profile restoration, old projects, corrupt records, stale selections and tabs.');
