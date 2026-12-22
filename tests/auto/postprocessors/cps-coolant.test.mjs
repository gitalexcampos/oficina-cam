import {test} from 'node:test';
import assert from 'node:assert/strict';
import {importCpsProfile,cpsDialectSettings} from '../../../src/postprocessors/cps-profile.js';
import {saveProfile,serializeProfile} from '../../../src/postprocessors/custom-profiles.js';
import {previewCustom,cpsTargetLines} from '../../../src/postprocessors/custom-program.js';
import {checkPostOptions,getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {renderPostProcessorUI} from '../../../src/postprocessors/post-processor-ui.js';
import {generate,gcode} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';

// Synthetic posts intentionally emit padded words. No Autodesk code is
// required to exercise the UI, disabled choices or the actual export path.
function source(dialect){
 const properties=Object.fromEntries(Object.entries(cpsDialectSettings(dialect)).map(([id,value])=>[id,
  typeof value==='string'?{type:'enum',values:[{id:value,title:value}],value}:{type:'boolean',value}]));
 return `description="${dialect}"; properties=${JSON.stringify(properties)};
  var est=description==="estlcam",table=description==="mach3mill"||description==="uccnc";
  function onOpen(){
   writeln(est?"(UNITS : MM)":"G90 G21 G94 G17");
   writeln("M5");
  }
  function onSection(){
   if(est){writeln("(Insert tool #"+tool.number+")");writeln("M00");}
   else writeln("T"+tool.number+(table?" M6":""));
   writeln("S"+spindleSpeed+" M3");
   if(!est)writeln("G90 G94 G17 G54");
   if(getSection(0).getTool().coolant!==tool.coolant)error("coolant mismatch");
   if(tool.coolant===COOLANT_FLOOD)writeln("M08");
   else if(tool.coolant===COOLANT_MIST)writeln("M07");
   else if(tool.coolant!==COOLANT_OFF)error("unknown coolant");
   if(table)writeln("G43 H"+tool.number);
  }
  function axis(c,n){return n===undefined?"":c+n;}
  function onRapid(x,y,z){writeWords("G00",axis("X",x),axis("Y",y),axis("Z",z));}
  function onLinear(x,y,z,f){writeWords("G01",axis("X",x),axis("Y",y),axis("Z",z),"F"+f);}
  function onClose(){
   if(tool.coolant!==COOLANT_OFF)writeln("M09");
   writeln("M05");
   if(!est)writeln("M30");
  }`;
}
const storage=()=>({getItem:()=>null,setItem:()=>{}});
const face=generate(demoFaces(),{operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,
 safe:6,depth:2,flute:25,allowance:0,tool:'flat',direction:'x',faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0});

for(const dialect of ['estlcam','grbl','uccnc','mach3mill']){
 test('CPS coolant · '+dialect+' · explicit export selection, unchanged source, preview and direct download',async()=>{
  const postSource=source(dialect);
  const p=saveProfile(await importCpsProfile(postSource),undefined,storage());
  const post=getPostProcessor(p.id),snapshot=serializeProfile(p);
  assert.equal(p.cps.dialect,dialect);
  const canMist=dialect==='uccnc'||dialect==='mach3mill';
  const modes=canMist?['off','flood','mist']:['off','flood'];
  const field={},select={options:['off','mist','flood'].map(value=>({value}))};
  const doc={getElementById:id=>id==='post-coolant'?select:id==='post-coolant-field'?field:null};
  renderPostProcessorUI(doc,p.id);
  assert.equal(field.hidden,false);
  assert.equal(select.disabled,false);
  assert.equal(select.value,'off');
  assert.equal(select.options[1].disabled,!canMist);
  for(const coolant of modes){
   const options={postProcessor:p.id,toolNumber:1,operationName:'Face',coolant};
   checkPostOptions(post,options);
   const sample=await previewCustom(p,'linear',options);
   const nc=(await cpsTargetLines(face,p,options)).join('\n');
   assert.equal(nc,gcode(face,options));
   const codes=coolant==='off'?[]:[coolant==='mist'?'M07':'M08','M09'];
   for(const text of [nc,sample])assert.deepEqual(text.match(/^M0?[789]$/gm)??[],codes);
  }
  for(const coolant of ['M08',false,['flood'],...(canMist?[]:['mist'])]){
   assert.throws(()=>checkPostOptions(post,{coolant}),/Refrigeração/);
   await assert.rejects(cpsTargetLines(face,p,{toolNumber:1,coolant}),/Refrigeração/);
   await assert.rejects(previewCustom(p,'linear',{coolant}),/Refrigeração/);
  }
  select.value='flood';
  renderPostProcessorUI(doc,'linuxcnc');
  assert.equal(select.value,'off');
  assert.equal(select.options[1].disabled,false);
  assert.equal(await previewCustom(p),await previewCustom(p,'linear',{coolant:'off'}));
  assert.equal(serializeProfile(p),snapshot);
  assert.equal(p.cps.source,postSource);
 });
}
test('CPS coolant · a generic script never silently accepts a request for a known XYZ dialect',async()=>{
 const p=await importCpsProfile(source('grbl').replace('description="grbl"','description="Generic"'));
 assert.equal(p.cps.dialect,undefined);
 await assert.rejects(previewCustom(p,'linear',{coolant:'flood'}),/Refrigeração/);
});
