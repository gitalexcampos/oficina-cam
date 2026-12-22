import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cpsRetractProfile,cpsSafeRetractMethods,importCpsProfile,runCpsSandbox} from '../../../src/postprocessors/cps-profile.js';
import {changeProfileOption,genericProfile,serializeProfile,parseProfile,saveProfile,duplicateProfile,listProfiles,deleteProfile,validateProfile} from '../../../src/postprocessors/custom-profiles.js';
import {cpsTargetLines,customProgramLines,previewCustom} from '../../../src/postprocessors/custom-program.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {cpsSetupLines,setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {captureAppSettings,serializeAppSettings,importAppSettings} from '../../../src/app/app-settings.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate} from '../../../src/cam/engine.js';

const read=name=>readFileSync(new URL('../../../examples/postprocessors/cps/'+name+'.cps',import.meta.url),'utf8');
const source=read('uccnc-xyz'),load=()=>importCpsProfile(source);
const storage=()=>{
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
};
const model=demoFaces();
const parameters={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,
 allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0};
const entry={id:1,name:'Top',selected:true,toolNumber:2,parameters,result:generate(model,parameters)};
const program=createProgram([entry]);

function retractSource(declaration){
 return source.replace('properties = {','properties = { safePositionMethod:'+JSON.stringify(declaration)+',')
  .replace('function onOpen() {','function onOpen() { writeln("(Selected "+getProperty("safePositionMethod")+")");');
}
test('CPS · new import prefers declared clearance, preserves defaults and changes only the requested run',async()=>{
 const raw=retractSource({type:'enum',value:'G28',values:['custom','G28','G53','clearanceHeight']});
 const imported=await importCpsProfile(raw);
 assert.deepEqual(cpsSafeRetractMethods(imported),['clearanceHeight','G53','G28']);
 assert.equal(imported.cps.properties[0].value,'G28');
 assert.equal(imported.cps.values.safePositionMethod,'clearanceHeight');
 assert.equal(imported.cps.source,raw);
 assert.match(await previewCustom(imported),/^\(Selected clearanceHeight\)/);
 imported.cps.values.safePositionMethod='custom';
 const saved=saveProfile(parseProfile(serializeProfile(imported)),undefined,storage());
 const before=serializeProfile(saved),options={retractMethod:'clearanceHeight'};
 const clone=cpsRetractProfile(saved,'clearanceHeight');
 assert.notEqual(clone.cps.values,saved.cps.values);
 assert.equal(clone.cps.source,raw);
 assert.equal(clone.cps.values.safePositionMethod,'clearanceHeight');
 const jobs=[{program,workOffset:'G54'}];
 const current=await cpsTargetLines(program,saved);
 assert.equal(current[0],'(Selected custom)');
 const expected=['(Selected clearanceHeight)',...current.slice(1)];
 assert.deepEqual(await cpsTargetLines(program,saved,options),expected);
 assert.deepEqual([...customProgramLines(jobs,saved,options)],expected);
 assert.deepEqual(await cpsSetupLines(jobs,{...options,postProcessor:saved.id}),expected);
 for(const sample of ['linear','arcs','drill','origins']){
  const original=await previewCustom(saved,sample);
  assert.equal(await previewCustom(saved,sample,options),original.replace('(Selected custom)','(Selected clearanceHeight)'));
 }
 assert.equal(serializeProfile(saved),before);
 assert.deepEqual(await cpsTargetLines(program,saved),current);
});
test('CPS · no guessing from labels, strings or unsupported properties, no machine options on custom posts',async()=>{
 const machineOnly=await importCpsProfile(retractSource({type:'enum',value:'G53',values:['G53',{id:'other',title:'Clearance Height'}]}));
 assert.deepEqual(cpsSafeRetractMethods(machineOnly),['G53']);
 assert.equal(machineOnly.cps.values.safePositionMethod,'G53');
 const plain=await importCpsProfile(retractSource({type:'string',value:'G28'}));
 assert.deepEqual(cpsSafeRetractMethods(plain),[]);
 assert.equal(plain.cps.values.safePositionMethod,'G28');
 for(const p of [await load(),machineOnly,plain]){
  await assert.rejects(previewCustom(p,'linear',{retractMethod:'clearanceHeight'}),/safePositionMethod/);
 }
 const p=await importCpsProfile(retractSource({type:'enum',value:'G53',values:['G53','G28','clearanceHeight']}));
 const generic=genericProfile(),jobs=[{program}];
 for(const options of [{machineReturn:{}},{machineReturn:false,retractMethod:'clearanceHeight'},
    ...['G53','G28','clearanceHeight\nG0',null,0,['clearanceHeight']].map(retractMethod=>({retractMethod}))]){
  await assert.rejects(previewCustom(p,'linear',options),/retract plane|G28/);
  await assert.rejects(cpsTargetLines(program,p,options),/retract plane|G28/);
  assert.throws(()=>customProgramLines(jobs,p,options).next(),/retract plane|G28/);
  assert.throws(()=>customProgramLines(jobs,generic,options).next(),/G28/);
  assert.throws(()=>previewCustom(generic,'linear',options),/G28/);
 }
 assert.equal(previewCustom(generic,'linear',{retractMethod:'clearanceHeight'}),previewCustom(generic));
});

test('CPS · v1 stays declarative, v2 carries source, editable properties, backups and immutable .ofcam revision',async()=>{
 const base=genericProfile(),v1=serializeProfile(base);
 assert.equal(JSON.parse(v1).version,1);assert.deepEqual(parseProfile(v1),base);
 const p=await load();p.cps.values.sequenceNumbers=true;
 const raw=serializeProfile(p);
 assert.equal(JSON.parse(raw).version,2);assert.deepEqual(parseProfile(raw),p);
 assert.throws(()=>parseProfile(JSON.stringify({...JSON.parse(raw),version:1})));
 assert.throws(()=>parseProfile(JSON.stringify({...JSON.parse(v1),version:2})));
 const db=storage(),saved=saveProfile(p,undefined,db);
 const project=serializeProject({name:'CPS',postProcessor:saved.id,originalModel:model,rotation:[0,0,0],setup:{top:0},
  tools:[],operations:[entry],draft:{parameters,toolNumber:2,name:'Top'}});
 assert.equal(JSON.parse(project).postProfile.cps.source,source);
 const dest=storage();importAppSettings(dest,serializeAppSettings(captureAppSettings(db)));
 assert.deepEqual(listProfiles(dest),[saved]);
 const copy=duplicateProfile(saved.id);copy.cps.values.sequenceNumbers=false;
 const edited=saveProfile(copy,saved.id,db);deleteProfile(edited.id,db);
 assert.throws(()=>{saved.cps.properties[2].values[0].title='tampered';});
 assert.throws(()=>{saved.cps.values.sequenceNumbers=false;});
 const restored=getPostProcessor(parseProject(project).postProcessor).profile;
 assert.deepEqual(restored,saved);
 const lines=await cpsTargetLines(program,restored);
 assert.match(lines[0],/^N10 G21/);
 assert.equal(lines.join('\n'),programGcode(program,{postProcessor:saved.id}));
 const single=await cpsTargetLines(entry.result,restored,{toolNumber:2,workOffset:'G56'});
 assert(single.some(l=>l.endsWith(' G56')));
 const jobs=['G54','G55'].map(workOffset=>({name:workOffset,program,workOffset,postProcessor:saved.id}));
 const options={postProcessor:saved.id};
 assert.deepEqual(await cpsSetupLines(jobs,options),[...setupProgramLines(jobs,options)]);
 assert.match((await cpsSetupLines(jobs,options)).join('\n'),/ M0\nN\d+ G55/);
 // A stored script is data until an explicit run is requested.
 const inactive=JSON.parse(raw);inactive.profile.cps.source='throw Error("not on load");';
 const dormant=parseProfile(JSON.stringify(inactive));
 await assert.rejects(previewCustom(dormant),/not on load/);
});
test('CPS · only valid typed properties and explicitly supported profile settings',async()=>{
 const p=await load();
 for(const key of ['sequenceNumbers','sequenceStep','change','rogue']){
  const q=structuredClone(p);q.cps.values[key]='bad';assert.throws(()=>validateProfile(q));
 }
 for(const id of ['constructor','__proto__','toString','x<script>']){
  const q=structuredClone(p);q.cps.properties[0].id=id;assert.throws(()=>validateProfile(q));
 }
 for(const bad of [{arcMode:'absolute'},{spindle:'ccw'},{extension:'exe'},{xz:true},{offsets:'G54 G59.1'}])
  assert.throws(()=>validateProfile({...p,...bad}));
 for(const bad of ['x'.repeat(524289),'\0','function onOpen(){','var x=1','include("files.cpi");']){
  await assert.rejects(importCpsProfile(bad),/CPS/);
 }
});
test('CPS · machine callbacks, G2/G3, linear fallback, pecks, M6, M0 and setup pause',async()=>{
 const p=await load();
 const circular=await previewCustom(p,'arcs');
 assert.match(circular,/G3 X.* I.* J/);assert.match(circular,/G2 X.* I.* J/);
 const chord=await previewCustom({...p,arcs:false},'arcs');
 assert.doesNotMatch(chord,/^G[23] /m);assert(chord.length>circular.length);
 assert.match(await previewCustom(p,'drill'),/Z-4 F300\nG0 Z2\nG1 Z-8 F300\nG0 Z2\nG1 Z-10 F300/);
 assert.match(await previewCustom(p,'origins'),/M5\nM0\nG55/);
 await assert.rejects(previewCustom(p,'tools'),/one tool/);
 for(const choice of ['automatic','manual']){
  const q=changeProfileOption(structuredClone(p),'toolMode',choice);
  await assert.rejects(previewCustom(q,'tools'),/CPS/);
  q.cps.values.change=choice;
  assert.match(await previewCustom(q,'tools'),choice==='manual'?/T2 M0/:/T2 M6/);
 }
});
test('CPS · reject reversed CAM rapids, extra coordinates, feeds, tool changes, offsets or missing stops without repairs',async()=>{
 const reverse=source.replace('function onRapid(x, y, z) {','var initial=true;function onRapid(x, y, z) { if(initial){initial=false;block("G0 X5 Y4");block("Z5");return;} if(x===5&&y===4)return;');
 const candidate=await importCpsProfile(reverse);
 await assert.rejects(previewCustom(candidate),/initial safe Z/);
 for(const bad of [reverse.replace('X5 Y4','X6 Y4'),reverse.replace('block("Z5")','block("Z4")'),
  reverse.replace('block("Z5")','block("M5");block("Z5")'),source.replace('word("F", feed)','word("F", feed+1)'),
  source.replace('block(currentSection.wcs)','block("G55")'),source.replace('block("M30")','block("M6")'),
  source.replace('block("M30")','block("G53 Z0");block("M30")'),source.replace('block("M30")','block("M30");block("X1")')]){
  await assert.rejects(previewCustom(await importCpsProfile(bad)),/CPS/);
 }
});
test('CPS · original NC is unchanged in preview, single operation, program and setup, including line endings',async()=>{
 for(const end of ['', '\n', '\r\n', '\n\r\n']){
  const ending='  (end) \r\n\tM30  '+end;
  const raw=source.replace('block("M30");','write('+JSON.stringify(ending)+');');
  const profile=await importCpsProfile(raw),saved=saveProfile(profile,undefined,storage());
  const options={postProcessor:saved.id,toolNumber:2,workOffset:'G54'};
  const jobs=[{program,workOffset:'G54'}];
  const fixture=await load();
  const sample=(await previewCustom(fixture)).replace('M30\n',ending);
  assert.equal(await previewCustom(saved),sample);
  const expected=(await cpsTargetLines(program,fixture,options)).join('\n').replace('M30\n',ending);
  assert(expected.endsWith(ending));
  for(const text of [(await cpsTargetLines(entry.result,saved,options)).join('\n'),programGcode(program,options),
    (await cpsSetupLines(jobs,options)).join('\n'),[...setupProgramLines(jobs,options)].join('\n')]){
   assert.deepEqual(Buffer.from(text),Buffer.from(expected));
  }
 }
});
test('CPS · auxiliary words, macros and script notices are separate from the original file and cannot stand in for motion',async()=>{
 const words=['M123','N30 G187 P1 E.001','M98 P9010','G65 P200','CALL OEM_START','M8'];
 const insert=lines=>source.replace('block("M5");','block("M5");warning("Read setup");'+lines.map(w=>'writeln('+JSON.stringify(w)+');').join(''));
 const p=await importCpsProfile(insert(words)),reports=[],options={onCpsReport:r=>reports.push(r)};
 const expected=(await cpsTargetLines(program,await load())).join('\n').replace('M5\n','M5\n'+words.join('\n')+'\n');
 assert.equal((await cpsTargetLines(program,p,options)).join('\n'),expected);
 assert.equal((await cpsTargetLines(program,p)).join('\n'),expected);
 assert.equal([...customProgramLines([{program}],p,options)].join('\n'),expected);
 assert.equal(reports.length,2);
 for(const {warnings} of reports){
  assert.deepEqual(warnings.map(w=>w.kind),['dialect','dialect','macro','macro','macro','dialect','script']);
  assert.equal(warnings.at(-1).code,'Read setup');
  assert.equal(warnings[0].line,3);
 }
 for(const bad of ['M123 G0 Z-10','M123 X16','G187 F900','M98 P123 A1','M123 S500','G65 P200 H5','M30','G91']){
  await assert.rejects(cpsTargetLines(program,await importCpsProfile(insert([bad])),options),/CPS/);
 }
 const skipped=insert(words).replace('block("G1", word("X", x), word("Y", y), word("Z", z), word("F", feed));','block("M123");');
 await assert.rejects(cpsTargetLines(program,await importCpsProfile(skipped),options),/CPS/);
 assert.equal(reports.length,2);
});
test('CPS · a generic script owns its original G53/G28 return at a program boundary, never inside a cut',async()=>{
 for(const word of ['G53 G0 Z0','G28 G91 Z0']){
  const home=word.startsWith('G28')?[word,'G90']:[word];
  const replace=sequence=>source.replace('block("M30");',sequence.map(s=>'block("'+s+'");').join('')+'block("M30");');
  const p=await importCpsProfile(replace(home)),reports=[];
  const nc=await previewCustom(p,'linear',{onCpsReport:r=>reports.push(r)});
  assert.equal(nc,(await previewCustom(await load())).replace('M30',home.join('\n')+'\nM30'));
  assert.equal(reports[0].method,word.slice(0,3));
  assert.equal(reports[0].warnings[0].kind,'return');
  const during=source.replace('function onLinear(x, y, z, feed) {','function onLinear(x, y, z, feed) { block("'+word+'");');
  await assert.rejects(previewCustom(await importCpsProfile(during)),/retract plane/);
  for(const bad of [word+' X1',word.replace('Z0','X0 Y0'),...(home.length>1?[word,'G28 G91 Z-1']:[])]){
   await assert.rejects(previewCustom(await importCpsProfile(replace([bad]))),/retract plane/);
  }
 }
});
test('CPS · reject a truncated or malformed program instead of approving a prefix',async()=>{
 for(const suffix of ['\0G0 X1','\rG0 Z-1','\r','\0']){
  const script=source.replace('block("M30");','block("M30");String.prototype.includes=()=>false;write('+JSON.stringify(suffix)+');');
  const profile=await importCpsProfile(script);
  await assert.rejects(previewCustom(profile),/invalid output/);
  await assert.rejects(cpsTargetLines(program,profile),/invalid output/);
 }
});
test('CPS · A axis requires capabilities, safe index, sync, inverse-time feed and return to G94',async()=>{
 const p=await importCpsProfile(read('rotary-a'));
 assert.throws(()=>previewCustom(p,'indexed'));
 p.indexed=true;
 const indexed=await previewCustom(p,'indexed');
 assert.match(indexed,/G0 Z16\nM5\nG4 P0\nG1 A90 F300\nG4 P0\nS10000 M3/);
 assert.throws(()=>previewCustom(p,'simultaneous'));
 const q=changeProfileOption(p,'simultaneous',true);
 assert.match(await previewCustom(q,'simultaneous'),/G93\nG1 X5 A65 F12.345678\nG94/);
 q.cps.source=q.cps.source.replace('writeWords("G4 P0");','');
 await assert.rejects(previewCustom(q,'indexed'),/index/);
});
test('CPS · no host handles, no cross-job globals, interrupt synchronous loops and reject pending jobs',async()=>{
 const prefix='if(["window","document","process","fetch","XMLHttpRequest","require","localStorage","postMessage","__TAURI__","WebAssembly","Date","Worker","std","os","sentinel"].some(k=>globalThis[k]!==undefined))throw Error("host");globalThis.sentinel=true;';
 const safe=await importCpsProfile(prefix+source);
 assert.equal(await previewCustom(safe),await previewCustom(safe));
 await assert.rejects(importCpsProfile('while(true){}'),/time limit/);
 await assert.rejects(importCpsProfile('Promise.resolve().then(function(){});'+source),/asynchronous/);
 const controller=new AbortController();controller.abort();
 await assert.rejects(runCpsSandbox({source,inspect:true,config:{sections:[]}},controller.signal),{name:'AbortError'});
 assert.match(await previewCustom(safe),/M30/);
});
