import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {runtimeSource} from '../../../scripts/build/sources.mjs';
import {plateProject,calculateReference,postReference} from '../../helpers/cam-reference.mjs';
import profile from '../../fixtures/p01-resources.json' with {type:'json'};
import {defaultProjectMachine,defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {generate} from '../../../src/cam/engine.js';
import {programGcode} from '../../../src/postprocessors/program.js';
import {verifyPlateMach3} from '../../../src/postprocessors/plate-mach3.js';
import {inspectPlateOutput} from '../../../src/application/plate-output.js';

const {originalModel:model,operations,source,setup}=await plateProject();
const program=calculateReference({model,operations}),machine=defaultProjectMachine();
const nc=programGcode(program,{language:'en'}),lines=nc.split('\n');
const verify=text=>verifyPlateMach3(text,program,machine,'en');
function state(){
 return {id:'P',revision:1,identity:{},setupId:'A',activeSetupId:'A',model,originalModel:model,source,setup,
  rotation:[0,0,0],entries:program.operations,workOffset:'G54',machine:defaultMachineProfile(),fixtures:[],
  options:{language:'en'},units:{display:'mm',output:'project'},postProcessor:'mach3'};
}

test('P01 controller replay accounts for every chord, transfer, retract and pause in both writers',()=>{
 const js=process.env.OFICINA_NC_JS;
 try{
  const result=verify(nc),{segments,operations:refs}=result;
  assert.equal(result.lineCount,389);
  assert.equal(result.arcCount,19);
  assert.equal(result.transfers,1);
  assert.equal(segments.length,688);
  assert.equal(segments.filter(s=>s.arc).length,387);
  assert.deepEqual(segments.filter(s=>s.kind==='dwell').map(s=>s.line),[40,370]);
  const transfer=segments.find(s=>s.motionGeometry?.commandId==='connector');
  assert.equal(transfer.line,refs[1].positionLine);
  assert.deepEqual(transfer.a,[28.575,23.529,8]);
  assert.deepEqual(transfer.b,[10,10,8]);
  assert.equal(segments.at(-1).line,refs[1].retractLine);
  assert.equal(segments.at(-1).b[2],8);
  assert.equal(verifyPlateMach3(postReference(program),program,machine).segments.length,688);
  process.env.OFICINA_NC_JS='1';
  assert.equal(programGcode(program,{language:'en'}),nc);
  for(const language of ['pt','fr','de','es','it','ru','tr']){
   const localized=programGcode(program,{language});
   assert.deepEqual(verifyPlateMach3(localized,program,machine,language).segments,segments);
  }
 }finally{
  if(js===undefined)delete process.env.OFICINA_NC_JS;else process.env.OFICINA_NC_JS=js;
 }
});

test('Modified commands, modal parameters, operator messages and injected bytes fail at the exact block',()=>{
 const attacks=[
  [1,'(MSG,IGNORE INTERLOCK)'],[8,'(OPERATION 2: Through holes)'],[9,'(TOOL T3)'],[12,'T1 M6'],
  [13,'(FILEOPEN private)'],[16,'(CLOSED) G0 X1 (OPEN)'],[30,'(MSG #1)'],
  ...['G20','G18','G91','G95','G41','G43','G81'].map((word,i)=>[31,lines[30].split(' ').with(i,word).join(' ')]),
  [32,'G90.1'],[32,'G91.1 G53'],[36,'G55 G64'],[36,'G54 G61'],[38,'G0 Z7.999'],
  [38,'G28'],[39,'S14999 M3'],[39,'S15000 M4'],[40,'G4 P3000'],[41,'G0 Z8.000 Z8.000'],
  [42,'G0 X23.194 Y16.150'],[43,'G1 Z-2.000'],[43,'G1 Z-2.000 F250.001'],[43,'G1 Z-2.000 F-250.000'],
  ...['G3','G1','G18','G12'].map(word=>[44,lines[43].replace('G2',word)]),
  [44,lines[43].replace('0.799593','0.799594')],[44,lines[43].replace(' J',' K')],
  [44,lines[43].replace('Z-2.000','Z-2.001')],[44,lines[43].replace(/I.*F/,'R2.958 F')],
  [45,lines[44].slice(3)],[46,lines[45]+' X1.000'],[46,'M98 P1000'],[46,'#100=1'],
  [46,'G92 X0'],[46,'G43 H2'],[46,'M8'],[46,'G81 Z-1.000'],[46,'G0 X1e3 Y0.000'],
  ...[' (opaque)',' A0',' Q5',' F1100.000','\x00','\r',';M30',' /',' %',' <script>'].map(extra=>[46,lines[45]+extra]),
  [194,'G0 Z0.499'],[196,'G0 Z0.501'],[345,'G0 Z0.000'],[346,'M0'],[351,'T2'],[351,'T1 M6'],
  [363,'G21 G17 G90 G94 G40 G80'],[366,'G54 G64 H1'],[368,'G53 G0 Z8.000'],[369,'S3001 M3'],
  [370,'G4 P0'],[372,'G0 X10.001 Y10.000'],[373,'G0 Z-2.000'],[374,'G1 Z-11.701 F300.000'],
  [375,'G0 Z2.000'],[378,'G1 Z-11.700 F301.000'],[387,'G0 Z7.999'],[388,'M3'],[389,'M2'],
  [389,'M30\nG0 Z8.000',390],[389,'M30\n',390]
 ];
 for(const [line,value,expected=line] of attacks){
  const bad=lines.with(line-1,value).join('\n');
  assert.throws(()=>verify(bad),error=>{
   assert.match(error.code,/^POST_/);
   assert.equal(error.line,expected);
   assert.equal(error.operationId,line>=347?2:1);
   assert.equal(error.message,error.code);
   return true;
  },'line '+line);
 }
 for(const line of [1,31,32,39,41,44,196,345,351,370,372,387,388,389]){
  const edit=lines.toSpliced(line-1,1).join('\n');
  assert.throws(()=>verify(edit),{line});
 }
});

test('Only a complete single native P01 in the current setup is eligible for comparison',()=>{
 for(const change of [
  s=>s.postProcessor='mach4',s=>s.options.postProcessor='grbl',s=>s.options.outputUnit='in',
  s=>s.options.manualPause=true,s=>s.options.separateTools=true,s=>s.options.controllerTools=true,
  s=>s.options.coolant='flood',s=>s.options.machineReturn={end:'park'},s=>s.options.custom='private',
  s=>s.options.retractMethod='G53',s=>s.options.retractMethod='original',
  s=>s.workOffset='G55',s=>s.setup.originPoint=1,s=>s.units.output='in',s=>s.activeSetupId='other',
  s=>s.source.format='stl',s=>s.entries.reverse(),s=>s.entries[1].selected=false,
  s=>s.entries[0].result.p.cadPocket.planeZ=-3,s=>s.entries[1].result.p.drillHoles[1].xy[0]=50,
  s=>s.entries[1].toolNumber=1,s=>s.entries[0].result.p.pathControl='exact',
  s=>s.entries[1].result.origin.position[2]=5,s=>s.entries[1].result.p.drillCycle='dwell',
  s=>s.entries[0].name='private G4 P3',s=>s.entries[1].result.p.rpm=1000001,
  s=>s.machine.maxFeed=1099,s=>s.machine.holderDiameter=35,s=>s.busy=true
 ]){
  const input=structuredClone(state());
  change(input);
  const report=inspectPlateOutput(()=>input);
  assert.equal(report.status,'blocked');
  assert.equal(report.matched,false,String(change));
  assert.ok(report.issues.length>0);
  assert.doesNotMatch(JSON.stringify(report),/private|G4 P3|\.step|M30/);
 }
 const stale=state();
 let reads=0;
 assert.equal(inspectPlateOutput(()=>({...stale,revision:reads++})).issues[0].code,'OUTPUT_CHANGED');
});

test('The isolated desktop graph stages the exact reference once and publishes no program or approval',async()=>{
 const root='oficina-test:///runtime/';
 let calls=0,text='';
 const hooks=registerHooks({
  resolve(specifier,context,next){
   if(!specifier.startsWith(root)&&!context.parentURL?.startsWith(root))return next(specifier,context);
   const url=new URL(specifier,context.parentURL).href;
   assert.ok(url.startsWith(root),url);
   return {url,shortCircuit:true};
  },
  load(url,context,next){
   if(!url.startsWith(root))return next(url,context);
   const name=url.slice(root.length);
   const source=name==='local-output.js'?runtimeSource(name)
    .replace('export function localOutputLines(', 'function originalLines(')+
    '\nexport function* localOutputLines(...args){yield* globalThis.__capturePlateLines(originalLines(...args));}':
    runtimeSource(name);
   return {format:'module',source,shortCircuit:true};
  }
 });
 try{
  globalThis.__capturePlateLines=stream=>{
   calls++;
   const rows=[...stream];
   text=rows.join('\n');
   return rows;
  };
  const isolated=await import(root+'plate-output.js');
  const s=state();
  const report=isolated.inspectPlateOutput(()=>s);
  assert.equal(calls,1);
  assert.equal(text,nc);
  assert.equal(report.matched,true);
  assert.equal(report.segmentCount,report.examinedSegments);
  assert.equal(report.segmentCount,688);
  assert.equal(report.assistedRelease,false);
  assert.equal(report.complete,false);
  assert.equal(report.nc,false);
  assert.equal(report.status,'blocked');
  assert.ok(report.issues.every(i=>i.line>=1&&i.line<=report.lineCount&&[1,2].includes(i.operationId)));
  for(const [code,line] of [['INITIAL_APPROACH',38],['INITIAL_POSITION',42],['TOOL_CHANGE_MOTION',351],
   ['RESUME_POSITION',368],['FINAL_RETURN',389]])assert.equal(report.issues.find(i=>i.code===code).line,line);
  assert.doesNotMatch(JSON.stringify(report),/M30|G21|S15000|F1100|G54|\.step|blob|text|bytes|token|request|toolpath|paths/);
 }finally{hooks.deregister();delete globalThis.__capturePlateLines;}
});

test('Mounted project settings keep one connector and identify insufficient support at the actual drill lines',()=>{
 const s=state();
 s.entries=operations.map(e=>({...e,result:generate(model,e.parameters,()=>{},{machine})}));
 s.machine={...machine,toolChangeSeconds:9};
 s.setups=[{id:'A',workOffset:'G54'}];
 s.options={postProcessor:'mach3',outputUnit:'mm',uiLanguage:'pt',language:'pt',separateTools:false,manualPause:false,
  retractMethod:'clearanceHeight',controllerTools:false,massoCycles:false,coolant:'off',ddcsArcs:false};
 s.fabrication={...profile,support:{...profile.support,confirmed:true,maxPenetration:1},tools:profile.tools.map(t=>({...t,measured:true}))};
 const report=inspectPlateOutput(()=>s);
 assert.equal(report.matched,true);
 assert.equal(report.status,'blocked');
 assert.equal(report.segmentCount,689);
 assert.equal(report.transfers,1);
 assert.equal(report.contactCount,8);
 const support=report.issues.filter(e=>e.type==='support');
 assert.deepEqual(support.map(i=>i.line),[374,375,378,379,382,383,386,387]);
 assert.ok(support.every(i=>i.operationId===2&&i.component==='cutter'&&Number.isInteger(i.segmentIndex)));
});
