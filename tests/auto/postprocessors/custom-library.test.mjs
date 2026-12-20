import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seedDefaultPosts,CUSTOM_POST_DEFAULTS_KEY,genericProfile,changeProfileOption,saveProfile,listProfiles,duplicateProfile,deleteProfile,validateProfile,serializeProfile,parseProfile,customRevision,CUSTOM_POST_KEY} from '../../../src/postprocessors/custom-profiles.js';
import {customProgramLines,previewCustom} from '../../../src/postprocessors/custom-program.js';
import {getPostProcessor,postProcessors} from '../../../src/postprocessors/post-processors.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {captureAppSettings,serializeAppSettings,importAppSettings} from '../../../src/app/app-settings.js';
import {parseProject,serializeProject,setupWorkOffsets} from '../../../src/projects/project.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate,gcodeLines} from '../../../src/cam/engine.js';

const storage=()=>{
 const data=new Map();
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
};
const model=demoFaces();
const params={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,
 allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0};
const entry={id:1,name:'Top',selected:true,toolNumber:2,parameters:params,result:generate(model,params)};
const program=createProgram([entry]);
const project={name:'Portable',originalModel:model,rotation:[0,0,0],setup:{top:0},tools:[],operations:[entry],draft:{parameters:params,toolNumber:2,name:'Top'}};
const variant=(key,body)=>{const p=genericProfile();p.templates[key]=body;return p;};

test('reference posts match the shipped files and keep edits, deletion and backup intent',()=>{
 const db=storage();
 seedDefaultPosts(db);
 const pair=listProfiles(db);
 assert.equal(pair.length,2);
 for(const [index,name] of ['fanuc-0i-mf-plus','sinumerik-828d'].entries()){
  const expected=readFileSync(new URL('../../../examples/postprocessors/'+name+'.ofpost',import.meta.url),'utf8');
  assert.deepEqual(JSON.parse(serializeProfile(pair[index])),JSON.parse(expected));
  assert.match(previewCustom(pair[index],'tools'),/M30/);
  assert.equal(getPostProcessor(pair[index].id).profile.id,pair[index].id);
 }
 const edited=saveProfile({...pair[0],name:'My CNC'},pair[0].id,db);
 deleteProfile(pair[1].id,db);
 seedDefaultPosts(db);
 assert.deepEqual(listProfiles(db),[edited]);
 const dest=storage();
 importAppSettings(dest,serializeAppSettings(captureAppSettings(db)));
 seedDefaultPosts(dest);assert.deepEqual(listProfiles(dest),[edited]);
 deleteProfile(edited.id,db);
 importAppSettings(dest,serializeAppSettings(captureAppSettings(db)));
 seedDefaultPosts(dest);assert.deepEqual(listProfiles(dest),[]);
 assert.equal(getPostProcessor().id,'mach3');
});
test('migration preserves earlier imports and user profiles, even when interrupted or full',()=>{
 const db=storage(),example=parseProfile(readFileSync(new URL('../../../examples/postprocessors/fanuc-0i-mf-plus.ofpost',import.meta.url),'utf8'));
 const mine=saveProfile({...example,name:'My mill',version:'1.2'},undefined,db);
 const other=saveProfile(genericProfile(),undefined,db);
 assert.throws(()=>seedDefaultPosts({...db,setItem(k,v){if(k===CUSTOM_POST_DEFAULTS_KEY)throw Error('full');db.setItem(k,v);}}),/full/);
 seedDefaultPosts(db);
 const items=listProfiles(db);
 assert.equal(items.length,3);
 assert.deepEqual(items.slice(0,2),[mine,other]);
 assert.equal(items[2].manufacturer,'Siemens');
 const full=storage(),raw=JSON.stringify(Array.from({length:100},(_,i)=>({...genericProfile(),id:'custom-'+i.toString(16).padStart(32,'0')})));
 full.setItem(CUSTOM_POST_KEY,raw);seedDefaultPosts(full);assert.equal(full.getItem(CUSTOM_POST_KEY),raw);
 const bad=storage();bad.setItem(CUSTOM_POST_KEY,'broken');
 assert.throws(()=>seedDefaultPosts(bad));assert.equal(bad.getItem(CUSTOM_POST_KEY),'broken');assert.equal(bad.getItem(CUSTOM_POST_DEFAULTS_KEY),null);
});

test('every built-in has an independent editable starter',()=>{
 const native=JSON.stringify(postProcessors);
 for(const n of postProcessors){
  const copy=duplicateProfile(n.id);
  assert.equal(copy.id,undefined);assert.equal(copy.extension,n.extension);
  assert.ok(previewCustom(copy,'linear').includes('X5.000'));
  copy.name='My mill';copy.templates.stop='HALT';
  assert.notEqual(duplicateProfile(n.id).templates.stop,'HALT');
 }
 assert.equal(JSON.stringify(postProcessors),native);
 assert.equal(getPostProcessor().id,'mach3');
});
test('each save creates an immutable revision, .ofcam carries it after edit/delete',()=>{
 const db=storage(),first=saveProfile(genericProfile(),undefined,db);
 const raw=serializeProject({...project,postProcessor:first.id}),stored=JSON.parse(raw);
 assert.equal(stored.postProfile.version,'1.0');assert.equal(stored.postProfile.id,first.id);
 const copy=duplicateProfile(first.id);copy.version='1.1';copy.templates.programEnd='M02';
 const changed=saveProfile(copy,first.id,db);assert.notEqual(first.id,changed.id);
 assert.equal(listProfiles(db).length,1);assert.throws(()=>saveProfile(copy,first.id,db),/stale/);
 assert.throws(()=>{first.templates.linear='G1';});
 deleteProfile(changed.id,db);assert.equal(listProfiles(db).length,0);
 const restored=parseProject(raw);
 assert.equal(serializeProject(restored),raw);
 assert.equal(restored.postProfile.templates.programEnd,'M30');
 assert.equal(parseProject(serializeProject(project)).postProcessor,'mach3');
 delete stored.postProfile;assert.throws(()=>parseProject(JSON.stringify(stored)),/OFPOST/);
 assert.throws(()=>customRevision({...first,version:'forged'},first.id),/conflict/);
 assert.throws(()=>customRevision(first,'mach3'),/OFPOST/);
 assert.equal(listProfiles(db).length,0);
});
test('versioned ofpost, settings transfer, legacy import and quota handling',()=>{
 const db=storage(),target=storage(),profile=saveProfile(genericProfile(),undefined,db);
 assert.deepEqual(parseProfile(serializeProfile(profile)),genericProfile());
 assert.throws(()=>parseProfile('{"format":"oficina-cam-post","version":2}'));
 assert.throws(()=>parseProfile('{"__proto__":{"templates":{}}}'));
 const backup=captureAppSettings(db);
 importAppSettings(target,serializeAppSettings(backup));
 assert.deepEqual(listProfiles(target),[profile]);
 const {posts,...legacy}=backup;
 importAppSettings(target,JSON.stringify(legacy));assert.deepEqual(listProfiles(target),posts);
 assert.throws(()=>importAppSettings(target,JSON.stringify({...backup,posts:[profile,profile]})));
 const old=target.getItem(CUSTOM_POST_KEY);
 assert.throws(()=>saveProfile(genericProfile(),undefined,{...target,setItem(){throw Error('full');}}));
 assert.equal(target.getItem(CUSTOM_POST_KEY),old);
});
test('reject state conflicts, expressions, injected commands and invalid precision',()=>{
 for(const [key,value] of Object.entries({operationStart:'G0 Z{safeZ}',setupChange:'G91',beforeIndex:'G53',beforeTool:'M30',index:'G1 A{a} F{notAFeed}',
  afterTool:'G1X1',exact:'G64',origin:'G58 {workOffset}',programEnd:'M03',stop:'M3',linear:'G1 X{x} Y{y} Z{z} F{feed}M30',
  retract:'G0 Z{x}',ramp:'G1 X{x} Y{y} Z{z} F{feed} F1000',rapid:'G0 {x} {y} {z}',speed:'S{rpm}\nM30',
  programStart:'G21\nG91',operationEnd:'{nextTool.toString()}',cw:'G2 X{x} Y{y} F{feed}',fileEnd:'{globalThis.alert()}'})){
  assert.throws(()=>validateProfile(variant(key,value)),/OFPOST/,key);
 }
 for(const patch of [{axisZ:'Y'},{decimals:2},{angleDecimals:2},{extension:'../app'},{extension:'cmd'},{programName:'M6\nG0'},{xyz:false},
  {toolNames:'1=ONE\n2=one'},{simultaneous:true,inverseTime:false},{fullCircles:true},{offsets:'G54 G99'},{positioning:'incremental'}]){
  assert.throws(()=>validateProfile({...genericProfile(),...patch}),/OFPOST/);
 }
});
test('preflight rejects a bad last operation before the first byte',()=>{
 const second=structuredClone(entry);second.result.paths[0][0][0]=NaN;
 assert.throws(()=>customProgramLines([{program:{operations:[entry,second]}}],genericProfile()).next());
 const pending=structuredClone(entry);pending.needsAreaReview=true;
 assert.throws(()=>customProgramLines([{program:{operations:[pending]}}],genericProfile()).next());
 assert.throws(()=>previewCustom(variant('operationEnd','T{nextTool}')),/nextTool/);
 assert.throws(()=>previewCustom({...genericProfile(),maxLength:16}),/line/);
 assert.throws(()=>previewCustom(genericProfile(),'tools'),/one tool/);
});
test('preselect a different cutter, stop power and coolant before changing',()=>{
 const p=changeProfileOption(genericProfile(),'toolMode','automatic');
 p.preselect=true;p.lengthComp=true;p.coolantMode='mist';p.spindle='ccw';p.dwellUnit='ms';
 const nc=previewCustom(p,'tools');
 assert.match(nc,/M5\n.*\nT1 M6/);
 assert.match(nc,/G43 H1 Z5.000\nT2\n/);assert.match(nc,/S10000\nM4\nG4 P1000\nM7/);
 assert.equal(nc.match(/^M9$/gm)?.length,2);assert.match(nc,/M9\nM5\nG49\nM30/);
 assert.throws(()=>previewCustom({...p,lengthOffset:8},'tools'),/unique offset/);
 assert.match(previewCustom(changeProfileOption(genericProfile(),'toolMode','manual'),'tools'),/T2\nM0/);
});
test('new dialect, renamed axes, line numbers, modal and compact formatting',()=>{
 const p=genericProfile();
 p.templates.linear='LINE X={x} Y={y} Z={z} F={feed}';p.axisX='U';p.axisY='V';
 p.templates.rapid='FAST X{x} Y{y} Z{z}';p.templates.retract='LIFT Z{z}';p.templates.programEnd='FINISH';
 p.lineNumbers=true;p.lineStart=2;p.lineStep=2;p.comments='none';p.trailing=false;p.leading=2;
 const text=previewCustom(p);
 assert.match(text,/N2 G21/);assert.match(text,/FAST U05 V04/);assert.match(text,/LINE U=18 V=04 Z=-01 F=600/);assert.match(text,/FINISH\n$/);
 const modal=previewCustom({...genericProfile(),modal:true,repeat:false,separator:'none'});
 assert.match(modal,/G1Z-1\.000F150\.000\nX18\.000Y4\.000F600\.000\nY14\.000F600\.000/);
});
test('standalone, program and joint setup routing use the WCS at source',()=>{
 const saved=saveProfile({...genericProfile(),offsets:'G54 G55 G59.1'},undefined,storage()),options={postProcessor:saved.id,workOffset:'G55',toolNumber:2};
 assert.deepEqual(setupWorkOffsets(saved.id),['G54','G55','G59.1']);
 assert.match([...gcodeLines(entry.result,options)].join('\n'),/\nG55\n/);
 assert.match(programGcode(program,options),/\nG55\n/);
 const jobs=['G55','G59.1'].map(workOffset=>({workOffset,program,postProcessor:saved.id}));
 const nc=[...setupProgramLines(jobs,options)].join('\n');
 assert.match(nc,/M5\nM0[\s\S]+G59\.1/);assert.equal(nc.match(/M30/g).length,1);
 assert.throws(()=>programGcode(program,{...options,workOffset:'G58'}),/G58/);
 assert.throws(()=>[...setupProgramLines([...jobs,{...jobs[0],postProcessor:'grbl'}],options)]);
});
