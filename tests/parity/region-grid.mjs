// ARQ-FAB521FA2229 · compare metadata only. The JS stock remains the oracle.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createStock} from '../../src/simulation/simulation.js';
import {cutterProfile} from '../../src/tools/cutter.js';

const fields=['nx','ny','x0','y0','dx','dy','sampleCount','maxAxisSamples','requestedSpacing',
 'effectiveSpacing','samplingLimited'];
const rough={operation:'parallel',tool:'flat',diameter:4,step:1};
const finish={...rough,tool:'ball',diameter:2,step:0.2};
const window2={id:'second',x0:249,x1:273,y0:79,y1:103};
const size=[400,200,20];
const stage=p=>({p:{marginX:0,marginY:0,top:0,depth:1,resolution:2,...p},paths:[]});

// Only resolve the profiles actually exercised here, using the main cutter.
function features(p){
 const step=p.operation==='parallel'?p.step:'-';
 switch(p.tool){
  case 'flat': case 'ball': return [p.diameter,step,'normal',0];
  case 't-slot': return [p.neckDiameter,step,'undercut',(p.diameter-p.neckDiameter)/2];
  case 'barrel': {
   const profile=cutterProfile(p);
   return [2*p.cornerRadius,step,'barrel',profile.radius-profile.radiusAtHeight(profile.height)];
  }
  default: throw Error('missing fixture profile');
 }
}

export function compareGrid({sha,hash,add}){
 function check(region,tools,modelSize=size,measured=null,invalid=false){
  const stages=tools.map(stage);
  const first=stages[0];
  const result={...first,modelSize};
  if(stages.length>1)result.operations=stages.map(result=>({result}));
  const {id,x0,x1,y0,y1}=region;
  const input=['region_grid',id,[x0,x1,y0,y1],modelSize,[first.p.marginX,first.p.marginY],
    ...stages.flatMap(s=>features(s.p))];
  const sample=()=>createStock(result,{quality:'detail',region});
  if(invalid){
   assert.throws(sample,/Qualidade de simulação inválida/);
   return add('rejections',input,'invalid');
  }
  const stock=sample();
  assert.equal(stock.quality,'finish');
  assert.ok(stock.sampleCount<=900*900);
  if(measured)for(const key of [...fields,'quality'])assert.equal(stock[key],measured[key],key);
  add(measured?'keyboard':'grid',input,[...fields.map(k=>stock[k]),!!stock.undercut,!!stock.barrelBands].join('\t'));
 }
 for(const patch of [{x0:300},{x1:401},{y0:-1},{y1:NaN},{x1:249},{x0:-Infinity},{y0:103}]){
  check({...window2,...patch},[rough,finish],size,null,true);
 }
 check(window2,[rough,finish]);
 check(window2,[finish,rough]);
 check(window2,[rough]);
 check(window2,[{...rough,step:0}]);
 check(window2,[{...rough,step:NaN,diameter:NaN}]);
 check(window2,[{...rough,operation:'face',step:0.01,diameter:0.25}]);
 check(window2,[{...rough,tool:'t-slot',diameter:10,neckDiameter:9.8}]);
 check(window2,[{...rough,tool:'barrel',diameter:10,tipDiameter:4,barrelRadius:50,cornerRadius:2,flute:21}]);
 check({id:'thin',x0:-2,x1:402,y0:-1,y1:-0.99},[{...finish,marginX:2,marginY:1}]);
 check({id:'odd',x0:0,x1:3.51,y0:2,y1:14.125},[finish,rough]);
 const dir='artifacts/131/region-keys/reference/';
 const raw=fs.readFileSync(dir+'report.json');
 assert.equal(hash(raw),'16d973a32665b79774df4039ba90afb813f4e9c55981e861685b2300ebc76b83');
 const ref=JSON.parse(raw);
 assert.equal(sha,ref.sha);
 assert.equal(hash(fs.readFileSync(new URL('./region-keys.cjs',import.meta.url),'utf8').replaceAll('\r\n','\n')),ref.script);
 assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
 for(const run of ref.runs){
  assert.ok(run.passed);
  assert.deepEqual(run.errors,[]);
  assert.deepEqual(run.states.map(s=>s.stage),['advanced','i1','whole']);
  for(const s of run.states){
   const bytes=fs.readFileSync(dir+s.file);
   assert.equal(hash(bytes),s.hash);
   assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[run.width,run.height]);
  }
  const detail=run.states[1];
  check(detail.region,[detail.tool],detail.size,detail.grid);
 }
}
