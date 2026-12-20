import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseProfile,serializeProfile} from '../../../src/postprocessors/custom-profiles.js';
import {customProgramLines,previewCustom} from '../../../src/postprocessors/custom-program.js';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {generate} from '../../../src/cam/engine.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {createProgram} from '../../../src/postprocessors/program.js';

// Real STEP geometry and CAM-generated moves, independent of the library samples.
const bytes=readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
const occt=await initializeOCCT();
const {model,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
const source={key:'demo',format:'step',name:'closed-profile-hole.step',step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
const circle=stepProfilesForModel(source,model,model).find(item=>item.z===0&&item.circle);
const base={tool:'flat',diameter:4,flute:15,reach:40,step:1,resolution:.3,meshMode:'adaptive',meshTolerance:.04,
 feed:1200,plunge:250,rpm:12000,safe:10,depth:2,allowance:0,marginX:2,marginY:2,top:0,bottomMargin:0,direction:'x',
 originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const contour=generate(model,{...base,operation:'profile2d',areaMode:'cad-profile',cadProfile:circle,silhouetteSide:'inside',profilePassMode:'multiple',profileRampAngle:3,profileWidth:0,profileTabs:false});
const finish=generate(model,{...base,operation:'parallel',tool:'ball',direction:'y',areaMode:'stock'});
const program=createProgram([{id:1,name:'Bore contour',toolNumber:1,result:contour},{id:2,name:'Finish',toolNumber:2,result:finish}]);

const load=name=>parseProfile(readFileSync(new URL('../../../examples/postprocessors/'+name+'.ofpost',import.meta.url),'utf8'));
const fanuc=load('fanuc-0i-mf-plus'),siemens=load('sinumerik-828d');
const jobs=[{workOffset:'G55',program}];
const strip=line=>line.replace(/^N\d+\s+/,'').replace(/\([^()]*\)|;.*/g,'').trim();
const blocks=nc=>nc.map(strip).filter(Boolean);
const cut=line=>/^G0?1\s/.test(line);
const arc=line=>/^G0?[23]\s/.test(line);
const indices=(lines,match)=>lines.flatMap((line,i)=>match.test(line)?[i]:[]);
const axes=line=>Object.fromEntries([...line.matchAll(/\b(X|Y|Z|I|J|F|CR=)(-?\d+(?:\.\d+)?)/g)].map(([,key,value])=>[key,Number(value)]));

for(const profile of [fanuc,siemens]){
 const fan=profile===fanuc;
 test(profile.name+' imports with no scripts and runs the XYZ preview cases',()=>{
  assert.deepEqual(parseProfile(serializeProfile(profile)),profile);
  for(const kind of ['linear','arcs','tools','origins']){
   const code=previewCustom(profile,kind);
   const nc=blocks(code.split(/\r?\n/));
   assert.equal(nc.filter(line=>line==='M30').length,1);
   assert.doesNotMatch(code,/\{|\}|Infinity|NaN|undefined/);
   if(kind==='linear')assert.ok(nc.some(cut));
   if(kind==='arcs'){
    assert.ok(nc.some(line=>/^G0?2 /.test(line)));
    assert.ok(nc.some(line=>/^G0?3 /.test(line)));
   }
   if(kind==='tools')assert.equal(indices(nc,/\bM0?6$/).length,2);
   if(kind==='origins')for(const wcs of ['G54','G55'])assert.ok(nc.includes(wcs));
  }
  for(const kind of ['indexed','simultaneous'])assert.throws(()=>previewCustom(profile,kind));
 });
 test(profile.name+' applies G55, changes actual tools at safe Z, preserves the STEP quarters and ends once',()=>{
  const nc=blocks([...customProgramLines(jobs,profile)]);
  assert.ok(nc.includes('G55')&&!nc.includes('G54'));
  assert.ok(nc.some(cut));
  assert.equal(nc.filter(line=>line==='M30').length,1);
  assert.equal(nc.at(-1),fan?'%':'M30');
  if(fan){
   assert.deepEqual(nc.slice(0,2),['%','O1001']);
   assert.ok(nc.includes('G04 P1000'));
  }else assert.ok(nc.some(line=>/^G4 F1(?:\.0+)?$/.test(line)));
  const changes=indices(nc,/\bM0?6$/);
  assert.equal(changes.length,2);
  for(const [i,pos] of changes.entries()){
   if(i>0){
    const prev=nc.slice(0,pos);
    assert.ok(prev.findLastIndex(s=>/^M0?5$/.test(s))>prev.findLastIndex(s=>/^M0?3$/.test(s)));
    assert.equal(axes(prev.findLast(s=>/^G0?0 /.test(s))).Z,10);
   }
   const section=nc.slice(pos+1,changes[i+1]);
   const beforeZ=section.slice(0,section.findIndex(line=>/^G0?0 /.test(line)));
   assert.ok(beforeZ.some(s=>s.split(' ').includes('G90')));
   assert.ok(beforeZ.includes('G55'));
   if(fan){
    assert.equal(nc[pos],'T'+(i+1)+' M06');
    assert.ok(section.some(s=>s.startsWith('G00 G43 H'+(i+1)+' Z')&&axes(s).Z===10));
   }else{
    assert.equal(nc[pos-1],i?'T="BALL_4"':'T="END_MILL_4"');
    assert.ok(section.indexOf('D1')>=0&&section.indexOf('D1')<section.findIndex(cut));
   }
   assert.ok(section.some(s=>/^M0?5$/.test(s)));
  }
  const quarters=nc.slice(changes[0],changes[1]).filter(arc);
  const truth=contour.pathArcs.flat();
  assert.equal(truth.length,16);
  assert.equal(quarters.length,truth.length);
  for(const [i,line] of quarters.entries()){
   const {X,Y,Z,I,J,F,'CR=':radius}=axes(line);
   const {endPoint,startPoint,center}=truth[i];
   assert.match(line,/^G0?3 /);
   assert.deepEqual([X,Y,Z],endPoint);
   assert.equal(F,base.feed);
   if(fan){
    assert.equal(radius,undefined);
    assert.ok(Math.hypot(startPoint[0]+I-center[0],startPoint[1]+J-center[1])<.000002);
   }else{
    assert.equal(I,undefined);assert.equal(J,undefined);
    assert.equal(radius,7.996);
   }
  }
 });
 test(profile.name+' preserves a requested exact stop using the chosen dialect',()=>{
  const entry=program.operations[0],result={...entry.result,p:{...entry.result.p,pathControl:'exact'}};
  const job={program:createProgram([{...entry,result}]),workOffset:'G54'};
  const nc=blocks([...customProgramLines([job],profile)]);
  assert.ok(nc.includes(fan?'G61':'G60 G601'));
  assert.ok(!nc.includes('G64'));
  assert.throws(()=>customProgramLines([job],{...profile,exact:false}).next());
 });
}

test('SINUMERIK native offsets and tool names cannot be silently substituted',()=>{
 for(const workOffset of ['G58','G59']){
  for(const profile of [fanuc,siemens])assert.ok(blocks([...customProgramLines([{workOffset,program}],profile)]).includes(workOffset));
 }
 const badOrigin=[{workOffset:'G59.1',program}];
 assert.throws(()=>customProgramLines(badOrigin,siemens).next());
 assert.throws(()=>customProgramLines(jobs,{...siemens,toolNames:'1=END_MILL_4'}).next());
 assert.throws(()=>customProgramLines(badOrigin,fanuc).next());
});
