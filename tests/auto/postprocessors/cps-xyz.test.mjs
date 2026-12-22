import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyCpsOutput} from '../../../src/postprocessors/cps-verify.js';
import {cpsDialectSettings,importCpsProfile,configureCpsDialect} from '../../../src/postprocessors/cps-profile.js';
import {parseProfile,serializeProfile,validateProfile} from '../../../src/postprocessors/custom-profiles.js';
import {cpsMachineNotice,cpsEditorText} from '../../../src/postprocessors/cps-editor.js';
import {customErrorText} from '../../../src/postprocessors/custom-editor-i18n.js';
import {previewCustom} from '../../../src/postprocessors/custom-program.js';

const values={tool:2,lengthOffset:2,workOffset:'G54',safeZ:5,rpm:10000,diameter:4};
const section={values,events:[
 {type:'retract',z:5},{type:'rapid',x:5,y:4},{type:'linear',z:-1,feed:150},
 {type:'linear',x:18,y:4,z:-1,feed:600},{type:'retract',z:5}
]};
const fixture=dialect=>({cps:{dialect},toolMode:dialect==='estlcam'?'single':'automatic',lengthComp:dialect!=='estlcam'});
const est=['(UNITS : MM)','M5','(Insert tool #2)','M00','M03 S10000','G0 Z5','G00 X5 Y4',
 'G01 Z-1 F150','G01 X18 F600','G00 Z5','M05'];
const safe=name=>name==='estlcam'?est.slice():[
 ...(name==='mach3mill'?['G90 G17 G94 G49 G91.1','G21']:['G90']),
 'M5','T2 M6',name==='mach3mill'?'G21 G91.1 G40 G80':'G40 G80','S10000 M3','G90 G94','G54','G17 G64',
 ...(name==='mach3mill'?['G0 G43 Z5. H2']:['G43 H2','G0 Z5.']),'G0 X5. Y4.',
 'G1 Z-1. F150','X18. F600','G0 Z5.','M5','M30'
];
function accept(nc,dialect,sections=[section]){
 const original=nc.slice();
 verifyCpsOutput(nc,sections,fixture(dialect));
 assert.deepEqual(nc,original);
}
function reject(nc,dialect,s=section){
 // A caller still using the old fourth argument must not be able to request
 // a repair. A failed preflight must leave the original program intact too.
 for(const args of [[],[true]]){
  const lines=nc.slice();
  assert.throws(()=>verifyCpsOutput(lines,Array.isArray(s)?s:[s],fixture(dialect),...args),/CPS/);
  assert.deepEqual(lines,nc);
 }
}
function changed(nc,from,to){
 assert(nc.includes(from),from);
 return nc.flatMap(s=>s===from?to:s);
}
for(const name of ['estlcam','uccnc','mach3mill']){
 test('CPS XYZ · '+name+' · preserve original blocks, reject unsafe approaches or missing M5 without repairs',()=>{
  const raw=safe(name),settings=fixture(name);
  accept(raw,name);
  accept(Object.freeze(['(Header)','','  ',...raw,'']),name);
  const z=raw.findIndex(row=>/^G0 (G43 )?Z5/.test(row));
  assert(z>0);
  const reversed=raw.slice();
  reversed.splice(z,2,raw[z+1],name==='mach3mill'?'G43 Z5. H2':raw[z]);
  reject(reversed,name);
  const noStop=raw.slice();
  noStop.splice(raw.indexOf('M5'),1);
  reject(noStop,name);
  for(const [pattern,bad] of [[/X5\b/,'X6'],[/Y4\b/,'Y5'],[/Z5\b/,'Z4'],[/F600\b/,'F700'],[/S10000/,'S9900'],[/Z-1\b/,'Z-2']]){
   reject(raw.join('\n').replace(pattern,bad).split('\n'),name);
  }
  for(const extra of ['G28','G53 Z0','G20','G91','M98 P1','G41','G55','G81','G43 H99','G0 X7 Y6','G0 A90']){
   reject([extra,...raw],name);
  }
  reject(raw.slice(0,-1),name);
  reject(raw,name,{...section,setupChange:true});
  reject(raw,name,{...section,rotary:true});
  reject(raw.filter(s=>s!=='M5'),name);
  assert.throws(()=>verifyCpsOutput(raw,[section],{toolMode:settings.toolMode},true),/CPS/);
 });

 test('CPS XYZ · '+name+' · typed settings, stored revision, strict fallback and untrusted names',async()=>{
  const properties=Object.fromEntries(Object.entries(cpsDialectSettings(name)).map(([id,v])=>[id,typeof v==='string'?
   {type:'enum',values:[{id:v,title:v},{id:'default',title:'Default'}],value:'default'}:{type:'boolean',value:!v}]));
  const source='description="'+name+'"; properties='+JSON.stringify(properties)+';\n'+
   'function onOpen(){writeln("G53 G0 Z0");} function onSection(){} function onRapid(){} function onLinear(){} function onClose(){}';
  const p=await importCpsProfile(source);
  assert.equal(p.cps.dialect,name);
  assert.deepEqual(parseProfile(serializeProfile(p)),p);
  assert.equal(p.cps.source,source);
  assert.equal(p.cps.values.safePositionMethod,'clearanceHeight');
  assert.equal(new Set(['pt','en','es','de','it','fr','ru','tr'].map(language=>cpsMachineNotice(p,language))).size,8);
  await assert.rejects(previewCustom(p),/CPS/);
  for(const change of [{indexed:true},{simultaneous:true},{helical:true},{lengthComp:!p.lengthComp},{lengthOffset:3},{exact:!p.exact}]){
   assert.throws(()=>validateProfile({...p,...change}));
  }
  const unsafe=structuredClone(p);
  unsafe.cps.values.safePositionMethod='default';
  assert.throws(()=>validateProfile(unsafe),/CPS/);
  const strict=validateProfile(configureCpsDialect(p,'strict'));
  assert.equal(strict.cps.dialect,undefined);
  assert.equal(strict.cps.values.safePositionMethod,'default');
  assert.equal(cpsMachineNotice(strict,'pt'),'');
  assert.equal(configureCpsDialect(strict,name).cps.dialect,name);
  const other=await importCpsProfile(source.replace(JSON.stringify(properties),'{}'));
  assert.equal(other.cps.dialect,undefined);
  assert.throws(()=>configureCpsDialect(other,name),/CPS/);
 });
}
test('CPS XYZ · Estlcam opts into planar incremental IJ arcs and preserves the source and revision',async()=>{
 const props=Object.entries(cpsDialectSettings('estlcam')).map(([id,value])=>{
  const item=typeof value==='string'?{type:'enum',value,values:[{id:value}]}:{type:'boolean',value};
  return id+':'+JSON.stringify(item);
 });
 const source=readFileSync(new URL('../../../examples/postprocessors/cps/uccnc-xyz.cps',import.meta.url),'utf8')
  .replace(/description = .*?;/,'description = "Estlcam";')
  .replace('properties = {','properties = {'+props.join(',')+',')
  .replace(/function onOpen\(\)[\s\S]*?function onRapid/,[
   'function onOpen(){writeln("(UNITS : MM)");}',
   'function onSection(){writeln("M5");writeln("(Insert tool #"+tool.number+")");writeln("M00");writeln("M03 S"+spindleSpeed);}',
   'function onRapid'].join('\n'))
  .replace('block("M30");','');
 const initial=await importCpsProfile(source);
 assert.equal(initial.cps.dialect,'estlcam');
 assert.equal(initial.arcs,false);
 assert.doesNotMatch(await previewCustom(initial,'arcs'),/\bG0?[23]\b/);
 const enabled=validateProfile({...initial,arcs:true});
 const saved=parseProfile(serializeProfile(enabled));
 assert.equal(saved.cps.source,source);
 assert.deepEqual(saved,enabled);
 const sample=await previewCustom(saved,'arcs');
 for(const command of ['G2','G3'])assert.match(sample,new RegExp('^'+command+' .*I[-.0-9]+ J[-.0-9]+','m'));
 const missing=await importCpsProfile(source.replace('function onCircular(','function other('));
 await assert.rejects(previewCustom({...missing,arcs:true},'arcs'),/Missing onCircular/);
 const shifted=await importCpsProfile(source.replace('cx - start.x','cx - start.x + 1'));
 await assert.rejects(previewCustom({...shifted,arcs:true},'arcs'),/arc centre/);
 for(const changes of [{helical:true},{xy:false},{xz:true},{yz:true},{arcMode:'absolute'},{maxSweep:181},
  {fullCircles:true,maxSweep:360},{offsets:'G54 G55'}])assert.throws(()=>validateProfile({...saved,...changes}));
 assert.equal(configureCpsDialect(saved,'estlcam').arcs,false);
 const hints=['pt','en','es','de','it','fr','ru','tr'].map(language=>cpsEditorText(language)('estArcs'));
 assert.equal(new Set(hints).size,hints.length);
 for(const hint of hints)assert.match(hint,/G2\/G3.*XY.*180°.*I\/J.*G1/);
});
test('CPS XYZ · coolant and arc diagnostics retain their NC line in all editor languages',()=>{
 for(const reason of ['coolant','arc tolerance','missing onCircular()']){
  const error='CPS · L17 · '+reason;
  const messages=['pt','en','es','de','it','fr','ru','tr'].map(language=>customErrorText(Error(error),language));
  assert.equal(new Set(messages).size,messages.length);
  for(const message of messages)assert(message.endsWith('\n'+error));
  assert.match(messages[1],reason==='coolant'?/CPS coolant/:/CPS arc/);
 }
});
test('CPS XYZ · a repeated approach Z can disappear only after the actual lift and XY transfer',()=>{
 const link=[{type:'retract',z:.5},{type:'rapid',x:20,y:4},{type:'rapid',z:.5},{type:'linear',z:-1,feed:150}];
 const job={values,events:[...section.events.slice(0,-1),...link,section.events.at(-1)]};
 const nc=est.slice();
 nc.splice(-2,0,'G00 Z0.5','G00 X20 Y4','G01 Z-1 F150');
 accept(nc,'estlcam',[job]);
 reject(changed(nc,'G00 Z0.5',[]),'estlcam',job);
 reject(changed(nc,'G00 X20 Y4',[]),'estlcam',job);
 reject(changed(nc,'G00 Z0.5','G00 Z0.499'),'estlcam',job);
 const other=structuredClone(job);other.events[6].z=.501;
 reject(nc,'estlcam',other);
});
test('Estlcam · one tool, known pause, current G54, explicit linear motion and final stop',()=>{
 for(const [from,bad] of [
  [est[0],[]],[est[0],'(UNITS : INCH)'],[est[2],'(Insert tool #1)'],[est[2],[]],
  ['M00','M06'],['M00',[]],['M00',['M00','M00']],['M00',['G0 Z5','M00']],
  ['G01 X18 F600','X18 F600'],['G00 Z5','G00 Z5 X6'],['M05','M30']
 ])reject(changed(est,from,bad),'estlcam');
 reject(est,'estlcam',{...section,values:{...values,workOffset:'G55'}});
 reject(est,'estlcam',{...section,exact:true});
});
for(const name of ['mach3mill','uccnc']){
 test('CPS XYZ · '+name+' · M6 and H require the same number, motion modes are explicit after the change',()=>{
  const raw=safe(name);
  for(const [from,bad] of [
   ['T2 M6','T1 M6'],['T2 M6','T2 M0'],['T2 M6',[]],['G90 G94','G90'],['G90 G94','G94'],
   ['G54',[]],['G54','G55'],['G54',['G54','G17 G61']],['G1 Z-1. F150',['G49','G1 Z-1. F150']]
  ])reject(changed(raw,from,bad),name);
  for(const h of ['H0','H3','H2.0','H2 T1','H2 G49','H2 H2',''])reject(raw.map(row=>row.replace('H2',h)),name);
  reject(raw,name,{...section,values:{...values,lengthOffset:1}});
  if(name==='mach3mill')reject(changed(raw,'G21',[]),name);
  const exact={...section,exact:true},lines=changed(raw,'G17 G64','G17 G61');
  accept(lines,name,[exact]);
  reject(raw,name,exact);
  reject(changed(lines,'G17 G61',[]),name,exact);
  for(const replacement of ['G64','G17',[]])reject(changed(raw,'G17 G64',replacement),name);
  for(const word of ['G40','G80'])reject(raw.map(line=>line.replace(word,'')),name);
  reject(raw.filter(row=>!row.includes('G80')),name);
  if(name==='mach3mill')reject(changed(raw,'G21 G91.1 G40 G80','G91.1 G40 G80'),name);
  const max=name==='uccnc'?96:255;
  for(const tool of [max,max+1]){
   const nc=raw.map(row=>row.replace('T2','T'+tool).replace('H2','H'+tool));
   const job={...section,values:{...values,tool,lengthOffset:tool}};
   if(tool===max)accept(nc,name,[job]);
   else reject(nc,name,job);
  }
 });
 test('CPS XYZ · '+name+' · a same-tool speed change needs an explicit stop after the prior retract',()=>{
  const raw=safe(name),sections=[section,{...section,values:{...values,rpm:14000}}];
  const first=raw.slice(0,-2);
  const second=['S14000 M3','G17 G64','G0 Z5.',...raw.slice(raw.indexOf('G0 X5. Y4.'))];
  accept([...first,'M5',...second],name,sections);
  reject([...first,...second],name,sections);
  reject([...first.slice(0,-1),'M5',first.at(-1),...second],name,sections);
 });
}
