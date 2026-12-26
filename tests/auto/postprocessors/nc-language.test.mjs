import {localOutputLines,stageLocalOutput} from '../../../src/application/local-output.js';
import assert from 'node:assert/strict';
import {appFunction} from '../../helpers/app-source.mjs';
import vm from 'node:vm';
import {INTERFACE_LANGUAGES,getLanguage,setLanguage,subscribeLanguage,translateText} from '../../../src/i18n/i18n.js';
import {generate,rotateModel,gcodeLines,resolveOrigin} from '../../../src/cam/engine.js';
import {createProgram,programGcodeLines,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {postProcessors,getPostProcessor,postRotaryLines,assertNcUnits} from '../../../src/postprocessors/post-processors.js';
import {renderPostLanguageUI} from '../../../src/postprocessors/post-processor-ui.js';
import {ncHeaderMessages} from '../../../src/cam/nc-header-messages.js';
import {ncControllerMessages} from '../../../src/postprocessors/nc-controller-messages.js';
import {ncProgramMessages} from '../../../src/postprocessors/nc-program-messages.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {externalDependency} from '../../../src/projects/plugin-recipe.js';
import {resolveOutputUnit} from '../../../src/ui/units.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';

// Missing substitutions can drop dimensions or tool numbers without
// changing the motion. Require every translation to carry all parameters.
const parametersOf=text=>[...text.matchAll(/\{(\d+)\}/g)].map(m=>m[1]).sort();
for(const catalog of [ncHeaderMessages,ncControllerMessages,ncProgramMessages]){
 for(const [key,row] of Object.entries(catalog)){
  assert.ok(row.length===6||row.length===7,key);
  for(const text of row){
   assert.match(text,/^[\x20-\x7e]+$/,key);
   assert.deepEqual(parametersOf(text),parametersOf(row[0]),key);
  }
 }
}

// Reuse a calculated path while switching languages. Compare every executable
// byte (including modal commands, pauses, spindle speeds and inverse feeds).
const commands=lines=>lines.filter(line=>!line.startsWith('(')).join('\n');
// The controller tokens in a name belong to the user, even on DDCS 3.1.
const custom='Lote 27 - Desbaste 3D MACH3 G49';
const names={pt:'Paralelo 3D',en:'3D Parallel',es:'Paralelo 3D',de:'3D-Parallelfrasen',it:'Parallelo 3D',fr:'Parallele 3D',ru:'3D Parallel',tr:'3D Parallel',pl:'3D Parallel'};
let exportsChecked=0;
function check(post,mode,emit,manualPause=false){
 const options={postProcessor:post.id,manualPause};
 const original=[...emit(options)],baseline=commands(original),translations=new Map();
 const label=post.id+' / '+mode+(manualPause?' M0':'');
 const limit=post.id==='grbl'?79:post.ddcs||post.id==='fluidnc'?112:232;
 assert.match(baseline,/^G1 /m,label);
 if(manualPause)assert.match(baseline,/^M0$/m,label);
 for(const language of INTERFACE_LANGUAGES){
  const lines=[...emit({...options,language})],test=label+' / '+language;
  exportsChecked++;
  assert.equal(commands(lines),baseline,test);
  const comments=lines.filter(line=>line.startsWith('('));
  assert.ok(comments.length>3,test);
  for(const line of comments){
   assert.match(line,/^\([^()\r\n]+\)$/,test);
   assert.match(line,/^[\x20-\x7e]+$/,test);
   assert.doesNotMatch(line,/\{\d+\}|undefined|NaN/,test);
   assert.ok(line.length<=limit,test+' '+line);
  }
  const text=comments.join('\n');
  translations.set(language,text);
  if(mode==='single'||mode==='combined')assert.ok(text.includes((2*cutterProfile(p).radius).toFixed(3)),test+' full T3 maximum diameter survives line wrapping');
  if(mode==='combined')assert.ok(text.includes(names[language]),test+' translates the generated operation name');
  if(mode==='combined'||mode==='indexed'||mode==='continuous')assert.ok(text.includes(custom),test+' keeps custom names');
  if(mode==='hybrid'&&post.supportsToolChanges){
   assert.match(text,/\bG61\b/,test);
   assert.match(text,/\bG64\b/,test);
  }
  if(mode==='indexed')assert.doesNotMatch(text,/\bG(?:92|10|68)\b|\(MM \/ G54/,test+' keeps one rotary origin');
  if(mode==='continuous')assert.match(text,/\bG93\b/,test+' inverse time warning');
  const instructions=text.replaceAll(custom,'');
  if(post.id==='ddcs31')assert.doesNotMatch(instructions,/\bG49\b/,test);
  if(post.id!=='mach3')assert.doesNotMatch(instructions,/\bMACH3\b/i,test);
  if(manualPause||!post.supportsToolChanges)assert.doesNotMatch(text,/\bM6\b/,test);
  if(post.id==='fluidnc'||post.ddcs||post.id==='grbl')assert.doesNotMatch(text,/\bG6[14]\b/,test);
  if(language!=='pt')assert.doesNotMatch(text,/CONFIGURAR G54|TROCAR MANUALMENTE|VALIDAR ANTES DE USINAR|SEM VERIFICACAO|ABERTURA DA CAVIDADE|PASSO LATERAL XY|PONTOS PROTEGIDOS/,test);
  if(!['en','ru','tr','pl'].includes(language))assert.doesNotMatch(text,/MANUAL CHANGE TO|CHUCK AND JAWS NOT CHECKED|VERIFY CLEARANCES|CHECK CONTROLLER BLENDING|STOP AND TOUCH OFF/,test);
 }
 for(const language of ['ru','tr','pl'])assert.equal(translations.get(language),translations.get('en'),label+' '+language+' uses English throughout');
 assert.equal(new Set(translations.values()).size,6,label+' distinct output languages');
 assert.deepEqual([...emit(options)],original,label+' no change to cached paths or default output');
 return translations;
}

const {tool,diameter,flute,taperAngle,feed,plunge,rpm,reach}=defaultLibraryTools().find(t=>t.toolNumber===3);
const p={operation:'parallel',tool,diameter,flute,taperAngle,feed,plunge,rpm,reach,top:0,safe:6,depth:1,
 resolution:.2,step:.4,allowance:0,direction:'x',originRef:'custom',originX:1,originY:2,originZ:'custom',originZValue:.5};
const modelSize=[30,20,10];
const result={p,modelSize,origin:resolveOrigin(modelSize,p),paths:[[[2,3,-1],[10,7,-1],[12,9,-.5]]]};
// The post must still suppress Mach-specific blending instructions when
// adapting the same hybrid path to a controller with different modal codes.
const hybrid={...result,p:{...p,operation:'adaptive3d',adaptiveEngagement:true,adaptiveHybrid:true,
 tool:'flat',diameter:4,pathControl:'exact',adaptiveLoad:1.2,adaptiveFineStep:.2,areaCavity:{planeZ:0}},
 area:{mode:'cavity',method:'exact-selection-boundary'},pathRampEnds:[0],pathExactStops:[[1]],
 adaptive3d:{strategy:'engagement',mainLayers:1,fineLayers:0,resolution:.25,residualPercent:0,engagementLimitDegrees:53.13}};
const first={toolNumber:3,result},second={name:custom+')\nM5 (',toolNumber:4,result};
const multi=createProgram([first,second]),same=createProgram([first,{...second,toolNumber:3}]);
const engine={getPostProcessor,postRotaryLines,createProgram,requiresToolChange,validateControllerProgram,
 validateMach4Tools,gcodeLines,cutterProfile,createFixtureCollisionQuery};
const model=demoFaces(),config={...indexedDefaults(model),width:38,height:24,length:50};
const geo=createIndexedGeometry(model,[0,0,0],config,rotateModel);
const indexed=[0,90].map((angle,i)=>{
 const parameters=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,
  safe:6,depth:2,flute:50,allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',rotaryAngle:angle});
 return {angle,name:custom,toolNumber:i+1,result:generate(geo.pose(angle).model,parameters)};
});
const kit={...guards,...collisions,sweptRadius};
const machine={...defaultMachineProfile(),rotaryA:{side:'x-',minAngle:-180,maxAngle:180,maxFeed:650,acceleration:90,continuous:true}};
const rotaryFinish={mode:'model',strategy:'longitudinal',diameter:40,length:60,offsetX:0,offsetY:0,offsetZ:0,
 angle:0,clearance:3,reverse:false,step:.5,scallop:.1,tolerance:.08,depth:1,prepared:true};
const continuous=[3,4].map(toolNumber=>({name:custom,toolNumber,result:{
 p:{...p,rotaryFinish},modelSize:[54,36,36],paths:[[[-5,10,17],[5,25,18]]]}}));

for(const post of postProcessors){
 check(post,'single',options=>gcodeLines(result,options));
 if(post.id==='masso')assert.throws(()=>gcodeLines(hybrid,{postProcessor:post.id}).next(),/MASSO G3/);
 else if(post.id==='estlcam')assert.throws(()=>gcodeLines(hybrid,{postProcessor:post.id}).next(),/Estlcam/);
 else check(post,'hybrid',options=>gcodeLines(hybrid,options));
 const program=check(post,'combined',options=>programGcodeLines(post.supportsToolChanges?multi:same,options));
 assert.doesNotMatch(program.get('en'),/PARALELO 3D|FRESA CONICA|FERRAMENTA T/i,post.id+' translates generated names and tool details');
 if(post.manualPause)check(post,'combined',options=>programGcodeLines(multi,options),true);
 if(post.indexed){
  const rows=post.id==='masso'?indexed.map(row=>({...row,toolNumber:1})):indexed;
  const plan=createRotaryProgram(rows,{...config,sweepRadius:sweptRadius(config),postProcessor:post.id},engine);
  check(post,'indexed',plan.lines,!post.supportsToolChanges&&post.manualPause===true);
  if(post.id==='mach3')check(post,'indexed',plan.lines,true);
 }
 if(post.inverseTime){
  const rows=post.id==='masso'?continuous.slice(0,1):continuous;
  const plan=createCylindricalProgram(rows,machine,kit,engine,'pt',post.id);
  check(post,'continuous',plan.lines,!post.supportsToolChanges&&post.manualPause===true);
  if(post.id==='mach3')check(post,'continuous',plan.lines,true);
 }
}

// Exercise the actual preview and download iterator with the same calculation
// after changing the current UI language, without reopening a project.
const controls={'post-english-field':{},'post-english':{},'post-english-note':{},'post-manual-pause':{checked:true},
 'tool-number':{value:'3'},'operation-name':{value:''}};
const $=id=>controls[id],document={getElementById:$};
const rotaryNC=createCylindricalProgram(continuous,machine,kit,engine,'pt','mach3');
const tab={},units={display:'mm',output:'project'};
const context={document,$,getLanguage,localOutputLines,stageLocalOutput,createProgram,machineHolderResultMatches,externalDependency,
 activeProjectTab:()=>tab,activeProjectTabId:'A',activeWorkOffset:()=>'G54',selectedMachine:machine,selectedPostProcessor:'mach3',
 setupIds:[],projectRevision:1,projectSessionVersion:1,version:1,model,originalModel:model,projectSource:null,appliedRotation:[0,0,0],
 entries:[],result,rotary:null,currentSetupHistory:null,rotationPending:false,editingDirty:false,projectRestoring:false,
 projectTabsBusy:false,projectTabNavigationBusy:()=>false,fixtureManager:{getFingerprint:()=>'[]'},toolFilesPanel:null,showCpsReport:()=>{},
 unitUI:{snapshot:()=>units,exportOptions:()=>({outputUnit:resolveOutputUnit(units),uiLanguage:getLanguage()}),
  check(){assertNcUnits(getPostProcessor(context.selectedPostProcessor),this.exportOptions());}},
 cylTrace:{program:()=>rotaryNC},rotaryUI:{confirmOutput:async()=>'proceed'}};
vm.runInNewContext(['assertManualOutput','exportLines','postExportOptions','localOutputState','checkedOutputTarget',
 'exportTarget','selectedEntries','programReady','isWrapped','wrappedTarget'].map(appFunction).join('\n'),context);
for(const book of [{assisted:true},{activeId:'A',items:[{id:'A',externalOperation:{}}]}]){
 tab.configurationBook=book;
 assert.throws(()=>context.exportLines(result),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(context.checkedOutputTarget(true),{code:'NC_ACCESS_DENIED'});
}
delete tab.configurationBook;
async function checkPreview(entries,expected){
 context.entries=entries.map((entry,i)=>({...entry,id:i+1}));
 const preview=await context.checkedOutputTarget(true);
 preview.check();
 assert.equal(preview.limited,false);
 assert.equal(preview.blob,null);
 assert.equal(preview.text,[...expected].join('\n'),getLanguage()+' app preview');
 assert.equal([...context.exportLines(context.exportTarget())].join('\n'),preview.text,getLanguage()+' export matches preview');
 return preview.text;
}
async function checkLanguage(options){
 await checkPreview([],gcodeLines(result,options));
 await checkPreview([first,second],programGcodeLines(multi,options));
 await checkPreview(continuous,rotaryNC.lines(options));
}
const before=getLanguage();
const render=language=>renderPostLanguageUI(document,language),unsubscribe=subscribeLanguage(render);
render(before);
try{
 for(const language of INTERFACE_LANGUAGES){
  setLanguage(language,{persist:false});
  assert.equal($('post-english-field').hidden,language==='en');
  assert.equal($('post-english').disabled,['ru','tr','pl'].includes(language));
  assert.equal($('post-english').checked,['ru','tr','pl'].includes(language));
  assert.equal($('post-english-note').hidden,!['ru','tr','pl'].includes(language));
  if(language!=='pt')assert.notEqual(translateText('Comentários em inglês'),'Comentários em inglês');
  const opts={language,manualPause:true};
  await checkLanguage(opts);
  if(!['en','ru','tr','pl'].includes(language)){
   $('post-english').checked=true;
   await checkLanguage({...opts,language:'en'});
   assert.equal(getLanguage(),language,'English comments do not change the UI language');
  }
 }
 setLanguage('pt',{persist:false});
 $('post-english').checked=false;
 for(const [postProcessor,outputUnit] of [['linuxcnc','mm'],['linuxcnc','in'],['mach3','in'],['mach3','mm']]){
  context.selectedPostProcessor=postProcessor;
  units.output=outputUnit;
  const text=await checkPreview([first,second],programGcodeLines(multi,{postProcessor,language:'pt',manualPause:true,outputUnit}));
  assert.match(text,outputUnit==='in'?/^G20\b/m:/^G21\b/m);
 }
 // The dialog may show only the prefix, but even its last retract must validate.
 context.entries=continuous;
 const prefix='X'.repeat(180000);
 let decision='cancel',confirmations=0,passes=0,fail=false;
 const longPlan={...rotaryNC,*lines(){
  passes++;
  yield prefix+'Y';
  if(fail)throw Error('invalid final retract');
  yield 'M30';
 }};
 context.cylTrace.program=()=>longPlan;
 context.rotaryUI.confirmOutput=async(preview,plan)=>{
  confirmations++;
  assert.equal(preview,true);
  assert.equal(plan,longPlan);
  return decision;
 };
 assert.equal(await context.checkedOutputTarget(true),undefined);
 assert.equal(confirmations,1);
 assert.equal(passes,0,'cancel before iterating');
 decision='proceed';
 const limited=await context.checkedOutputTarget(true);
 assert.equal(limited.limited,true);
 assert.equal(limited.text,prefix);
 fail=true;
 await assert.rejects(context.checkedOutputTarget(true),error=>{
  assert.match(error.message,/invalid final retract/);
  assert.equal(error.outputReport.items,undefined);
  return true;
 });
 assert.equal(confirmations,3);
 assert.equal(passes,2);
}finally{unsubscribe();setLanguage(before,{persist:false});}
console.log('PASS:',exportsChecked,'localized exports,',postProcessors.length,'posts,',INTERFACE_LANGUAGES.length,'UI languages, unchanged XYZ, indexed and simultaneous commands.');
