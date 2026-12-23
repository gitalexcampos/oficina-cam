// Optional local Autodesk corpus (revision 44253). No network or redistribution.
// node tests/external/cps-references.mjs [directory containing the four originals]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {cpsSafeRetractMethods,importCpsProfile,runCpsSandbox} from '../../src/postprocessors/cps-profile.js';
import {customMotion} from '../../src/postprocessors/custom-motion.js';
import {serializeProfile,parseProfile,saveProfile,getProfile} from '../../src/postprocessors/custom-profiles.js';
import {parseProject,serializeProject} from '../../src/projects/project.js';
import {previewCustom,cpsTargetLines} from '../../src/postprocessors/custom-program.js';
import {createProgram} from '../../src/postprocessors/program.js';
import {demoFaces} from '../../src/cam/2d/area.js';
import {generate,ncTextChunks} from '../../src/cam/engine.js';
import {validateFixtures} from '../../src/safety/fixtures.js';
import initializeOCCT from 'occt-import-js';
import {stepProfilesForModel} from '../../src/importers/step-profiles.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../src/importers/model-import.js';

const dir=process.argv[2]||'artifacts/cps-reference';
const face=generate(demoFaces(),{operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,
 depth:2,flute:25,allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0});
const pairOfOperations=change=>createProgram([1,2].map(id=>({id,name:'Face'+id,result:face,parameters:face.p,toolNumber:change?id:2,selected:true})));
const two=pairOfOperations(false),changeTool=pairOfOperations(true);
const exact={...face,p:{...face.p,pathControl:'exact'}};
const fixtures=validateFixtures([{id:'jaw',name:'Jaw',type:'box',x:90,y:10,z:0,width:10,depth:6,height:11,clearance:1}]);
const guarded=generate(demoFaces(),{...face.p,reach:30,shankDiameter:4,holderDiameter:30,holderLength:25},undefined,{fixtures});
assert.equal(guarded.fixtureReport.status,'clear');
assert.deepEqual(guarded.fixtureReport.checkedComponents[0].components,['cutter','shank','holder']);

// A STEP hole exercises true IJ quadrants. Parallel finishing also exercises
// short, reduced lifts with a repeated Z at the end of the actual traverse.
const cad=fs.readFileSync(new URL('../fixtures/closed-profile-hole.step',import.meta.url)),occt=await initializeOCCT();
const {model,translationMM}=convertCADMesh(occt.ReadStepFile(cad,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
 linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
const data={key:'fixture',format:'step',name:'hole.step',step:encodeSTEPSource(Uint8Array.from(cad).buffer,translationMM)};
const circle=stepProfilesForModel(data,model,model).find(item=>item.z===0&&item.circle);
const base={tool:'flat',diameter:4,flute:15,reach:40,step:1,resolution:.3,meshMode:'adaptive',meshTolerance:.04,
 feed:1200,plunge:250,rpm:12000,safe:10,depth:2,allowance:0,marginX:2,marginY:2,top:0,bottomMargin:0,direction:'x',
 originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const contour=generate(model,{...base,operation:'profile2d',areaMode:'cad-profile',cadProfile:circle,
 silhouetteSide:'inside',profilePassMode:'multiple',profileRampAngle:3,profileWidth:0,profileTabs:false});
const finish=generate(model,{...base,operation:'parallel',tool:'ball',direction:'y',areaMode:'stock'});

// Compare the unmodified result of a separate sandbox run to the bytes
// handed to a download, including comments, blank lines and final LF.
async function originalBytes(p,method='clearanceHeight',returnAxes,r=face,coolant='off',outputUnit='mm'){
 const sections=(r.operations??[{name:'Face',result:r}]).map(({name,result,toolNumber=2},i)=>{
  const q=result.p,values={programNumber:p.programNumber,programName:p.programName,operationName:name,tool:toolNumber,
   diameter:q.diameter,rpm:q.rpm,lengthOffset:toolNumber,cuttingEdge:p.cuttingEdge,safeZ:q.safe-result.origin.position[2],workOffset:'G54'};
  if(r===changeTool&&!i)values.nextTool=2;
  return {values,coolant,events:[...customMotion(result,p,{inProgram:!!r.operations})],setupChange:false,exact:false,rotary:false,
   operation:q.operation,toolType:q.tool,flute:q.flute,flutes:q.flutes,feed:q.feed,plunge:q.plunge};
 });
 const raw=await runCpsSandbox({source:p.cps.source,config:{sections,values:{...p.cps.values,safePositionMethod:method},
  outputUnit,returnAxes,programName:p.programName,programNumber:p.programNumber}});
 return Buffer.from(raw);
}
let comparisons=0;
async function matchesOriginal(lines,...settings){
 const original=await originalBytes(...settings);
 const saved=Buffer.from([...ncTextChunks(lines)].join(''));
 assert(saved.equals(original),'NC download differs from original script, '+settings[0].name+' / '+settings[1]);
 comparisons++;
}
const machine={retractReference:{minZ:-100,maxZ:0,parkZ:-4,parkXY:{minX:-100,maxX:0,minY:0,maxY:45,x:-55,y:43}}};
const common={toolNumber:2,operationName:'Face',workOffset:'G54'};
for(const [name,properties] of Object.entries({Estlcam:6,UCCNC:15,Mach3Mill:16,Grbl:10})){
 const id=name.toLowerCase(),file=id+'.cps',bytes=fs.readFileSync(path.join(dir,file)),source=bytes.toString('utf8');
 assert.match(source,/\$Revision:\s+44253\b/,file);
 const imported=await importCpsProfile(source,file);
 assert.equal(imported.name,name);
 assert.equal(imported.cps.properties.length,properties);
 const est=id==='estlcam',grbl=id==='grbl',table=!est&&!grbl;
 const methods=est?['clearanceHeight']:['clearanceHeight',grbl?'G28':'G53'];
 const p=parseProfile(serializeProfile(imported));
 assert.equal(p.cps.dialect,id);
 assert.deepEqual(cpsSafeRetractMethods(p),methods);
 assert.deepEqual(Buffer.from(p.cps.source),bytes);
 assert.equal(p.cps.values.safePositionMethod,'clearanceHeight');
 assert.equal(p.arcs,false);
 const reports=[];
 const onCpsReport=report=>{reports.push(report);};
 const program=(r,options={},profile=p)=>cpsTargetLines(r,profile,{...common,onCpsReport,...options});
 if(id==='mach3mill'||grbl){
  assert.equal(p.cps.inch,true);
  // Exact .25 in clearance permits an independent byte comparison without
  // reproducing the host's upward clearance quantization in the test.
  const precise=generate(demoFaces(),{...face.p,safe:6.35});
  const inch=await program(precise,{outputUnit:'in'});
  assert(inch.includes('G20')&&!inch.includes('G21'));
  assert.match(inch.join('\n'),/Z0\.25\b/);
  assert.match(inch.join('\n'),/F31\.5\b/);
  await matchesOriginal(inch,p,'clearanceHeight',undefined,precise,'off','in');
  const raised=await program(face,{outputUnit:'in'});
  assert.match(raised.join('\n'),/Z0\.2363\b/);
  assert.equal(reports.at(-1).outputUnit,'in');
  assert(Math.abs(reports.at(-1).safeZ-6.00202)<1e-9);
  for(const kind of ['linear','drill','arcs']){
   const preview=await previewCustom({...p,arcs:true},kind,{outputUnit:'in'});
   assert.match(preview,/\bG20\b/);
   if(kind==='arcs')assert.match(preview,/\bG3\b.*I.*J[\s\S]*\bG2\b.*I.*J/);
  }
  if(!grbl)assert.match(await previewCustom(p,'tools',{outputUnit:'in'}),/T2 M6/);
  await assert.rejects(program(guarded,{fixtures,outputUnit:'in'}),/G20/);
  await assert.rejects(program(face,{outputUnit:'in',machine:{retractReference:{minZ:-6,maxZ:0,parkZ:0}}}));
  console.log(name,'44253 G20 inch original = download, G21 parity checked separately');
 }else{
  assert(!p.cps.inch);
  await assert.rejects(program(face,{outputUnit:'in'}),/millimeter|G20/i);
  console.log(name,'44253 no executable inch mode, G20 rejected');
 }
 for(const method of methods){
  const options=method==='clearanceHeight'?{}:{machine,machineReturn:{end:'none'},retractMethod:method};
  const lines=await program(face,options);
  assert.deepEqual(await cpsTargetLines(face,p,{...common,...options}),lines);
  const axes=method==='G53'?{x:-55,y:43,z:-4}:method==='G28'?{z:0}:undefined;
  await matchesOriginal(lines,p,method,axes);
  const report=reports.at(-1);
  assert.equal(report.method,method);
  if(method==='clearanceHeight')assert(report.warnings.some(w=>w.kind==='script'&&/Clearance Height/i.test(w.code)));
  assert.equal(report.safeZ,6);
  assert.deepEqual(report.tools,[2]);
  for(const key of ['clearance','spindle','modes'])assert(report.requirements.includes(key),key);
  assert.equal(report.requirements.includes('table'),table);
  assert.equal(report.requirements.includes('reference'),!!axes);
  assert.equal(report.requirements.includes('parking'),!!axes&&id!=='uccnc');
  if(method==='G53'){
   assert.deepEqual(report.parkXY,id==='mach3mill'?{x:-55,y:43}:undefined);
   await assert.rejects(program(face,{...options,machine:undefined}));
   await assert.rejects(program(face,{...options,machineReturn:{end:'none',zeroZ:-8}}));
   await program(face,{...options,machineReturn:{end:'none',zeroZ:-20}});
  }
  if(method==='G28')assert.deepEqual(await program(face,{...options,machine:undefined}),lines);
  if(axes){
   const wet=await program(face,{...options,coolant:'flood'});
   await matchesOriginal(wet,p,method,axes,face,'flood');
   if(table)await assert.rejects(program(changeTool,{...options,coolant:'flood'}));
  }
  console.log(name,'44253',method,'original = download',lines.length,'records');
 }
 for(const sample of ['linear','drill','arcs'])assert((await previewCustom(p,sample)).length>0);
 for(const coolant of table?['flood','mist']:['flood']){
  const wet=await program(face,{coolant});
  assert.deepEqual(wet.filter(line=>/^M0?[789]$/.test(line)).map(line=>Number(line.slice(1))),[coolant==='mist'?7:8,9]);
  await matchesOriginal(wet,p,'clearanceHeight',undefined,face,coolant);
 }
 const arcProfile={...p,arcs:true},arcLines=await program(contour,{},arcProfile);
 await matchesOriginal(arcLines,arcProfile,'clearanceHeight',undefined,contour);
 // Estlcam repeats the G word, the other scripts keep G2/G3 modal.
 const arcs=arcLines.filter(line=>/^[^(]*\b[IJ][-+.\d]/.test(line)).length;
 assert.equal(arcs,16);
 assert.equal(arcLines.filter(line=>/\bG0?[23]\b/.test(line)).length,est?16:4);
 assert((await program(contour)).length>1600);
 const finishLines=await program(finish);
 assert(finishLines.length>5400);
 await matchesOriginal(finishLines,p,'clearanceHeight',undefined,finish);
 const clamped=await program(guarded,{fixtures});
 await matchesOriginal(clamped,p,'clearanceHeight',undefined,guarded);
 assert.equal(reports.at(-1).safeZ,12.01);
 assert.equal(clamped.filter(line=>/\bZ12\.01\b/.test(line)).length,2);
 await assert.rejects(program(guarded,{fixtures:[]}));
 await assert.rejects(program(face,{fixtures}));
 const pair=await program(two);
 await matchesOriginal(pair,p,'clearanceHeight',undefined,two);
 assert(pair.length>80);
 const wetPair=await program(two,{coolant:'flood'});
 await matchesOriginal(wetPair,p,'clearanceHeight',undefined,two,'flood');
 if(est){
  assert(reports.at(-1).warnings.some(w=>w.kind==='tool'&&w.code.includes('M00')));
  assert.equal(pair.filter(s=>s==='M00').length,2);
  assert.equal(pair.filter(s=>s==='M05').length,1);
  await assert.rejects(program(face,{workOffset:'G55'}),/WCS.*G55/);
 }else{
  assert((await program(face,{workOffset:'G55'})).some(s=>/\bG55\b/.test(s)));
 }
 if(table){
  assert.match(await previewCustom(p,'tools'),/T2 M6/);
  const changed=await program(changeTool);
  assert.match(changed.join('\n'),/T1 M6[\s\S]*M5[\s\S]*T2 M6/);
  await matchesOriginal(changed,p,'clearanceHeight',undefined,changeTool);
  const wetChange=await program(changeTool,{coolant:'mist'});
  assert.match(wetChange.join('\n'),/M0?7[\s\S]*M0?9[\s\S]*T2 M6[\s\S]*M0?7[\s\S]*M0?9/);
  await matchesOriginal(wetChange,p,'clearanceHeight',undefined,changeTool,'mist');
 }else{
  await assert.rejects(async()=>previewCustom(p,'tools'),/one tool per file/);
  await assert.rejects(program(changeTool),/one tool per file/);
 }
 const count=reports.length;
 await assert.rejects(program(exact),table?/missing path control/:/parada exata/);
 await assert.rejects(program(face,{retractMethod:table?'G28':'G53',machineReturn:{end:'none'},machine}),/safePositionMethod/);
 await assert.rejects(async()=>previewCustom(p,'origins'),est?/WCS.*G55/:/setupChange/);
 assert.equal(reports.length,count,'a failed replay must not report a usable program');
 const db=new Map(),store={getItem:key=>db.get(key)??null,setItem:(key,value)=>db.set(key,value)};
 const saved=saveProfile(p,undefined,store);
 const project=serializeProject({name:'CPS',originalModel:demoFaces(),rotation:[0,0,0],setup:{top:0},tools:[],
  operations:[{id:1,name:'Face',selected:true,toolNumber:2,parameters:face.p,result:face}],
  draft:{parameters:face.p,toolNumber:2,name:'Face'},postProcessor:saved.id});
 db.clear();
 const snapshot=JSON.parse(project).postProfile;
 assert.equal(snapshot.cps.dialect,p.cps.dialect);
 assert.deepEqual(Buffer.from(snapshot.cps.source),bytes);
 const restored=getProfile(parseProject(project).postProcessor);
 assert.deepEqual(restored,saved);
 assert.deepEqual(await cpsTargetLines(face,restored,common),await cpsTargetLines(face,p,common));
 assert.deepEqual(await program(face,{},restored),await program(face));
 assert.deepEqual(Buffer.from(p.cps.source),bytes);
 assert.equal(p.cps.values.safePositionMethod,'clearanceHeight');
 console.log(name,'STEP, parallel, samples, tool rules, clamps, safety, .ofpost and .ofcam passed, IJ arcs:',arcs);
}
assert.equal(comparisons,42);
console.log('Verified',comparisons,'byte-identical NC downloads against independent original script runs.');
