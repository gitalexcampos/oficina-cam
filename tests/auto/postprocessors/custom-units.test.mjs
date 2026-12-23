import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {genericProfile,parseProfile,serializeProfile,configureProfileUnits,validateProfile,saveProfile,deleteProfile,listProfiles} from '../../../src/postprocessors/custom-profiles.js';
import {previewCustom} from '../../../src/postprocessors/custom-program.js';
import {captureAppSettings,serializeAppSettings,importAppSettings} from '../../../src/app/app-settings.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {demoFaces} from '../../../src/cam/2d/area.js';

const imperial={outputUnit:'in'};
const both=p=>configureProfileUnits(p,{inch:true});
const storage=()=>{
 const map=new Map();
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
};
for(const [file,mm,inch,center] of [['fanuc-0i-mf-plus','G21','G20','I'],['sinumerik-828d','G710','G700','CR=']]){
 test(file+': explicit upgrade, paired units and equivalent output on every event',()=>{
  const raw=readFileSync(new URL('../../../examples/postprocessors/'+file+'.ofpost',import.meta.url),'utf8');
  const original=parseProfile(raw),upgraded=both(original);
  assert.deepEqual(JSON.parse(serializeProfile(original)),JSON.parse(raw));
  assert.throws(()=>previewCustom(original,'linear',imperial));
  assert.deepEqual(upgraded.units,{metric:true,inch:true,mmCode:mm,inchCode:inch,inchDecimals:8,inchFeedDecimals:8});
  const saved=serializeProfile(upgraded),post=parseProfile(saved);
  assert.equal(JSON.parse(saved).version,3);
  assert.throws(()=>parseProfile(JSON.stringify({...JSON.parse(saved),version:1})));
  for(const kind of ['linear','arcs','tools','origins']){
   const metric=previewCustom(original,kind),output=previewCustom(post,kind,imperial);
   assert.equal(previewCustom(post,kind),metric);
   assert.ok(output.includes(inch)&&!output.includes(mm));
   assert.equal(output.split(inch).length,metric.split(mm).length);
   if(kind==='arcs')assert.ok(output.includes(center));
   if(kind==='origins')assert.ok(output.includes('G55'));
   if(kind==='tools')assert.ok(output.split(inch).length>=4);
   const lines=metric.trim().split('\n'),converted=output.trim().split('\n');
   assert.equal(lines.length,converted.length);
   for(const [n,line] of lines.entries()){
    // Dwell F in SINUMERIK is seconds, unlike the machining feed.
    if(/\bG0?4\b/.test(line)){assert.equal(converted[n],line);continue;}
    const word=/\b(CR=|[XYZIJKF])(-?[\d.]+)/g;
    const a=Array.from(line.matchAll(word)),b=Array.from(converted[n].matchAll(word));
    assert.equal(line.replace(mm,inch).replace(word,'$1'),converted[n].replace(word,'$1'));
    for(const [j,[,axis,value]] of a.entries()){
     const delta=Number(b[j][2])*25.4-Number(value);
     assert.ok(Math.abs(delta)<.000501,axis+' '+line);
     if(axis==='Z')assert.ok(delta>=-1e-8);
     if(axis==='F')assert.ok(delta<=1e-8);
    }
   }
  }
 });
}
test('rotary A, angular F, inverse minutes and spindle speeds retain their units',()=>{
 const p=both({...genericProfile(),indexed:true,simultaneous:true,inverseTime:true});
 const index=previewCustom(p,'indexed',imperial),live=previewCustom(p,'simultaneous',imperial);
 assert.match(index,/A90[.0]* F300\b/);
 assert.match(live,/G93/);assert.match(live,/A65[.0]* F12\.345678/);
 for(const nc of [index,live])assert.match(nc,/G20/);
});
test('incompatible units, literals, low resolution and contradictory modes fail closed',()=>{
 const p=both(genericProfile());
 for(const patch of [{inchCode:'G700'},{mmCode:'G91'},{inchCode:'G20 M3'},{metric:false,inch:false},{inchDecimals:NaN},{inchFeedDecimals:10},{override:true}]){
  assert.throws(()=>validateProfile(configureProfileUnits(p,patch)));
 }
 for(const afterTool of ['G021','G = 710','G{tool}','G21G17','G20','G64 P0.01','G94 F200','{unit} {unit}']){
  assert.throws(()=>validateProfile({...p,templates:{...p.templates,afterTool}}),undefined,afterTool);
 }
 assert.throws(()=>validateProfile({...p,templates:{...p.templates,programStart:'G90'}}));
 assert.throws(()=>previewCustom(configureProfileUnits(p,{inchDecimals:4}),'linear',imperial),/unitPrecision/);
 const only=configureProfileUnits(p,{metric:false});
 assert.throws(()=>previewCustom(only,'linear'));
 assert.match(previewCustom(only,'linear',imperial),/G20/);
});
test('custom units persist independently of the library in project and settings backups',()=>{
 const db=storage(),other=storage(),profile=saveProfile(both(genericProfile()),undefined,db);
 const raw=serializeProject({name:'Units',originalModel:demoFaces(),rotation:[0,0,0],setup:{top:0},tools:[],operations:[],
  draft:{parameters:{operation:'face'},toolNumber:1,name:'Top'},postProcessor:profile.id,units:{display:'mm',output:'in'}});
 importAppSettings(other,serializeAppSettings(captureAppSettings(db)));
 assert.deepEqual(listProfiles(other).find(p=>p.id===profile.id)?.units,profile.units);
 deleteProfile(profile.id,db);
 const restored=parseProject(raw);
 assert.deepEqual(restored.units,{display:'mm',output:'in'});
 assert.deepEqual(restored.postProfile.units,profile.units);
 assert.equal(previewCustom(restored.postProfile,'arcs',imperial),previewCustom(profile,'arcs',imperial));
});
