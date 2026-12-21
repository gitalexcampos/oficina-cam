import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import initializeOCCT from 'occt-import-js';
import {rotateModel} from '../../../src/cam/engine.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {stepPocketFloorsForModel,stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {pickLeadReference,pocketLeadLoops} from '../../../src/ui/lead-ui.js';
import {I18N_LEADS} from '../../../src/i18n/leads-i18n.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {leadErrors} from '../../../src/cam/leads/options.js';

const project=([x,y,z])=>[340-8*y,90+8*x+2*z];
const chain={z:-2,points:[[0,0],[12,0],[20,8]],vertices:[[0,0],[20,8]],centers:[[12,8]]};
const pick=(kind,point,paths=[chain],endpoints=false)=>{
 const [x,y]=project(point);
 return pickLeadReference({kind,x,y,paths,endpoints,project,tolerance:4});
};
test('Screen picking projects onto a selected segment and respects its actual height',()=>{
 assert.deepEqual(pick('edge',[7,0,-2]),{kind:'edge',x:7,y:0,z:-2});
 assert.deepEqual(pick('vertex',[20,8,-2]),{kind:'vertex',x:20,y:8,z:-2});
 assert.equal(pick('vertex',[12,0,-2]),null,'no false vertex from a tessellation sample');
 assert.equal(pick('edge',[7,10,-2]),null,'far from selected geometry');
 assert.equal(pick('edge',[7,0,-2],[]),null);
 assert.equal(pick('edge',[7,0,-2],[chain],true),null,'no undercut access halfway along a slot');
 assert.deepEqual(pick('edge',[0,0,-2],[chain],true),{kind:'vertex',x:0,y:0,z:-2});
});
test('Centers use explicit geometry, and a circle pick lies on the source radius',()=>{
 assert.deepEqual(pick('arc-center',[12,8,-2]),{kind:'arc-center',x:12,y:8,z:-2});
 assert.equal(pick('center',[12,8,-2]),null);
 const paths=[{points:[[5,0],[4,3],[0,5]],circle:{center:[0,0],radius:5}}];
 const hit=pick('edge',[4.5,1.5,0],paths);
 assert(Math.abs(Math.hypot(hit.x,hit.y)-5)<1e-9);
 assert.deepEqual(pick('center',[0,0,0],paths),{kind:'center',x:0,y:0,z:0});
 assert.equal(pick('vertex',[4,3,0],paths),null);
});
test('Free XY clicks invert the current view only for pockets and never bypass slot endpoints',()=>{
 const [x,y]=project([7,6,-2]);
 const options={paths:[chain],kind:'point',project,x,y,tolerance:4};
 assert.equal(pickLeadReference(options),null);
 options.freeXY=true;
 assert.deepEqual(pickLeadReference(options),{kind:'point',x:7,y:6,z:-2});
 assert.equal(pickLeadReference({...options,paths:[]}),null);
 assert.equal(pickLeadReference({...options,endpoints:true}),null);
 assert.equal(pickLeadReference({...options,project:([x])=>[x,0]}),null);
});
test('STEP floor snaps to the transformed circle only, never a mesh or another Z level',async()=>{
 const occt=await initializeOCCT(),file=readFileSync(new URL('../../fixtures/z-contour-cone.step',import.meta.url));
 const settings={linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25};
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,settings));
 const source={step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const oriented=rotateModel(model,[0,0,90]);
 const floors=stepPocketFloorsForModel(source,model,oriented),profiles=stepProfilesForModel(source,model,oriented);
 const paths=pocketLeadLoops(floors,profiles);
 const [path]=paths;
 assert.equal(paths.length,1);
 assert.deepEqual(path.points[0],path.points.at(-1));
 assert.equal(path.z,-8);
 assert(Math.abs(path.circle.center[0]-oriented.size[0]/2)<1e-6);
 assert(Math.abs(path.circle.center[1]-oriented.size[1]/2)<1e-6);
 const center=[...path.circle.center,path.z];
 assert.deepEqual(pick('center',center,paths),{kind:'center',x:center[0],y:center[1],z:-8});
 assert.equal(pick('center',center,pocketLeadLoops(floors,[],path.z)),null);
 assert.equal(pick('center',center,pocketLeadLoops(floors,profiles.map(p=>({...p,z:p.z+1})))),null);
});
test('The app uses active pocket boundaries and identifies the linking strategy only for modern XYZ jobs',()=>{
 const app=readFileSync(new URL('../../../src/app/app.js',import.meta.url),'utf8');
 const fields={areaMode:'stock',marginX:'2',marginY:'3',top:'1',tool:'flat'};
 const ui=vm.createContext({$:key=>({value:fields[key]}),model:{size:[60,40,8]},operation:'contours2d',
  pocketLeadLoops,isUndercutTool:()=>false,selectedLateralForm:()=>false,rotary:null,cylTrace:null,
  draftFaceOutline:()=>({edges:[[[5,3,-4],[10,3,-4]]]}),cavitySelections:[{loops:[[[10,5],[30,5],[30,15],[10,15]]]}]});
 vm.runInContext(app.slice(app.indexOf('function leadContext('),app.indexOf('leadUI=initLeadUI(')),ui);
 assert.equal(ui.leadContext().available,true);
 assert.equal(ui.leadContext().shapes,true);
 assert.equal(pick('edge',[-2,20,1],ui.leadPaths()).x,-2);
 fields.areaMode='faces';
 assert.deepEqual(pick('edge',[7,3,-4],ui.leadPaths()),{kind:'edge',x:7,y:3,z:-4});
 fields.areaMode='cavity';
 assert.deepEqual(pick('edge',[10,10,1],ui.leadPaths()),{kind:'edge',x:10,y:10,z:1});
 ui.rotary={};
 assert.equal(ui.leadContext().available,false);
 ui.rotary=null;ui.model.assemblyParts=[{}];
 assert.equal(ui.leadContext().available,false);
 delete ui.model.assemblyParts;ui.operation='adaptive2d';
 assert.equal(ui.leadContext().available,false);
 ui.roughing2dDraft={legacy:false};
 for(const mode of ['engagement','trochoidal','auto']){
  fields.roughing2dStrategy=mode;
  assert.equal(ui.leadContext().available,true);
  assert.equal(ui.leadContext().strategy,mode);
 }
 ui.roughing2dDraft.legacy=true;
 assert.equal(ui.leadContext().available,false);
 assert.equal(ui.leadContext().strategy,null);
 ui.operation='adaptive3d';
 for(const strategy of ['contour','engagement','trochoidal','auto']){
  fields.adaptiveStrategy=strategy;
  for(const tool of ['flat','bull','tapered-flat','ball','form','dovetail']){
   fields.tool=tool;
   const expected=tool==='flat'||strategy==='contour'&&['bull','tapered-flat'].includes(tool);
   assert.equal(ui.leadContext().available,expected,strategy+' / '+tool);
  }
 }
 fields.tool='flat';
 assert.equal(ui.leadContext().cavityCount,1);
 assert.equal(ui.leadPaths()[0].z,1);
 ui.cavitySelections.push({loops:[[[35,5],[55,5],[55,15],[35,15]]]});
 assert.equal(ui.leadContext().cavityCount,2);
 assert.equal(ui.leadPaths().length,2);
 for(const mode of ['stock','silhouette','faces']){
  fields.areaMode=mode;
  assert.equal(ui.leadContext().cavityCount,0);
  assert.equal(ui.leadPaths().length,0);
 }
 ui.rotary={};
 assert.equal(ui.leadContext().available,false);
 ui.rotary=null;ui.model.assemblyParts=[{}];
 assert.equal(ui.leadContext().available,false);
});
test('Lead diagnostics and all linking strings are localized without changing the shared catalog',()=>{
 for(const error of Object.values(leadErrors))assert(I18N_LEADS[error],error);
 for(const [pt,locales] of Object.entries(I18N_LEADS)){
  assert.equal(translateText(pt,'pt'),pt);
  for(const lang of ['en','es','de','it','fr','ru']){
   assert(locales[lang]?.trim(),pt+' missing '+lang);
   assert.equal(translateText(pt,lang),locales[lang]);
  }
 }
});
