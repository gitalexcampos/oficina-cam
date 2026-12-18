import assert from 'node:assert/strict';
import {traceLettering} from '../../../src/cam/rotary/rotary-text.js';
import {dxfBounds,dxfPaths,dxfStockModel,dxfTracePaths,prepareDXFDrawing,validateDXFDrawing} from '../../../src/importers/dxf.js';
import {generate} from '../../../src/cam/engine.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';

const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' ≠ '+b);
function check(text,height){
 const source=traceLettering(text,height);
 const direct=validateDXFDrawing(source);
 const drawing=prepareDXFDrawing(source,{unit:'mm',name:source.name,thickness:10});
 const paths=dxfPaths(drawing),trace=dxfTracePaths(drawing);
 assert.equal(paths.length,direct.vectorPaths.length);
 assert.equal(trace.segments.length,drawing.segments.length);
 for(const [i,path] of paths.entries()){
  const meta=source.vectorPaths[i];
  assert.equal(meta.rule,'none');
  assert.equal(path.id,meta.first);
  assert.equal(trace.byId.get(path.id),path);
  assert.equal(path.kind,meta.closed?'closed':'open');
  const chain=path.chains[0];
  assert(chain.length>=2);
  assert.equal(chain[0].every((x,k)=>x===chain.at(-1)[k]),meta.closed);
  for(let j=1;j<chain.length;j++)assert(Math.hypot(...chain[j].map((x,k)=>chain[j-1][k]-x))>1e-8);
 }
 return drawing;
}
for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')for(const height of [1,6,11.75,200]){
 const [w,h]=dxfBounds(check(ch,height).segments).size;
 near(h,height);near(w,height*2/3);
}
for(const ch of 'áàãâéêíóôõúüç'){
 const normalized=ch.toUpperCase().normalize('NFD');
 const marked=check(ch,6);
 assert.deepEqual(traceLettering(ch,6).segments,traceLettering(normalized,6).segments);
 assert(marked.vectorPaths.length>traceLettering(normalized[0],6).vectorPaths.length);
 assert(dxfBounds(marked.segments).size[1]>6);
}
check(`-+/.;:!?,()=*_°#&%|<>'"`,8);
const caps=check('oficina cam',6);
near(dxfBounds(caps.segments).size[0],62);
assert.equal(caps.name,'OFICINA CAM.svg');
assert.deepEqual(dxfPaths(check('O X',10)).map(p=>p.kind),['closed','open','open']);
const round=dxfPaths(check('O',6))[0].chains[0];
assert(round.length>32);
for(const [x,y] of round)near(Math.hypot(x-2,Math.max(0,2-y,y-4)),2);
const word=check('Gravação 3+1',8);
near(dxfBounds(word.segments).size[1],8*10/6);
const ids=dxfPaths(word).map(p=>p.id),model=dxfStockModel(word);
const setup={top:0,marginX:3,marginY:3,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0};
const p={...setup,tool:'vbit',diameter:6,vAngle:60,tipDiameter:.1,flute:6,feed:550,plunge:100,rpm:12000,
 operation:'trace',dxfProfileIds:ids,areaMode:'dxf-profile',direction:'x',resolution:.2,depth:.5,safe:6,allowance:0,step:1,
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const result=generate(model,p);
assert.equal(result.paths.length,word.vectorPaths.length,'only one machining path per pen stroke');
const opened=parseProject(serializeProject({modelName:word.name,originalModel:model,rotation:[0,0,0],setup,
 draft:{parameters:p,toolNumber:1},operations:[{id:1,name:'Trace',toolNumber:1,parameters:p}],tools:[]}));
assert.deepEqual(generate(opened.originalModel,opened.operations[0].parameters).paths,result.paths);
for(const [text,height] of [['',6],['  ',6],['A',.9],['A',201],['A',NaN],['A'.repeat(81),5],['A'.repeat(80),100],['AB🦁',6],['\u0301A',6],['A \u0302',6],[null,5]]){
 assert.throws(()=>traceLettering(text,height,'Invalid lettering'),/^Error: Invalid lettering/);
}
console.log('PASS: original stroke font, true round sections, all capitals and digits, accents, punctuation, DXF preparation, Trace and portable geometry.');
