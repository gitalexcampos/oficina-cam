// UI-7D2980227142 · resolve whole-block sampling in createStock, not in
// the test. Compare material and optional refined display separately.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createStock} from '../../src/simulation/simulation.js';
const keys=['nx','ny','x0','y0','dx','dy','sampleCount','requestedSpacing',
 'effectiveSpacing','samplingLimited'];
const base={operation:'face',tool:'flat',diameter:4,step:1,marginX:0,marginY:0,resolution:.5,top:0,depth:1};
const parallel={...base,operation:'parallel',tool:'ball'};
const encode=s=>keys.map(k=>s[k]).join('\t');
const input=(q,size,tools)=>{
 const {resolution,marginX,marginY}=tools[0];
 return ['whole_grid',q,size,[marginX,marginY],resolution,...tools.flatMap(p=>[p.tool,p.diameter,p.operation,p.step])];
};
export function compareWhole({sha,hash,add}){
 let refined=0;
 function check(q,size,tools,measured=null){
  const stages=tools.map(p=>({p,paths:[],modelSize:size}));
  const result={...stages[0]};
  if(tools.length>1)result.operations=stages.map(result=>({result}));
  const visual=createStock(result,{quality:q});
  const material=visual.refined?createStock(result,{quality:q},true):visual;
  assert.equal(material.quality,q);
  if(visual.refined){
   refined++;
   assert.ok(!material.refined);
   assert.ok(visual.nx<=4096&&visual.ny<=4096);
   assert.ok(visual.sampleCount<=material.maxAxisSamples**2);
   assert.notDeepEqual([visual.nx,visual.ny],[material.nx,material.ny]);
  }
  if(measured){
   for(const k of [...keys,'quality','maxAxisSamples']){
    assert.ok(measured.material[k]===material[k],measured.state+' '+k);
   }
   assert.equal(!!measured.display,!!visual.refined);
   assert.equal(hash(material.heights),measured.heights);
  }
  add(measured?'region-switch':'whole',input(q,size,tools),
   [material.maxAxisSamples,encode(material),visual.refined?encode(visual):'none'].join('\t'));
 }
 for(const q of ['standard','detail','finish']){
  const small={...parallel,diameter:.8,step:.1,resolution:1};
  const rough={...base,operation:'rough',diameter:8,resolution:2};
  for(const size of [[1200,200,30],[200,1200,30],[2048,1,3],[200,1,3],[12,4,3],
                      [8.25,40.125,5],[11.2,11.2,1],[0.17,0.21,1]]){
   check(q,size,[{...base,diameter:5,resolution:.2}]);
   check(q,size,[{...small,marginX:2,marginY:.5}]);
  }
  check(q,[12,4,3],[rough,small]);
  check(q,[12,4,3],[small,rough]);
  check(q,[72,72,15],[{...parallel,resolution:.0001}]);
  check(q,[8,6,3],[{...parallel,marginX:2,marginY:1,resolution:2}]);
 }
 assert.ok(refined>0);
 console.log('Separate display grids',refined);
 assert.throws(()=>createStock({p:base,paths:[],modelSize:[12,4,3]},{quality:'other'}),/Qualidade de simulação inválida/);
 add('whole',input('other',[12,4,3],[base]),'invalid');
 // These are adapter limits. No claim that the production code rejects them.
 for(const unsupported of [{tool:'barrel'},{operation:'rotary'},{resolution:0}]){
  add('whole-scope',input('standard',[12,4,3],[{...base,...unsupported}]),'outside');
 }
 const dir='artifacts/131/region-switch/reference/';
 const bytes=fs.readFileSync(dir+'report.json');
 assert.equal(hash(bytes),'136f5d52bbced7cbfd63336e411a358a013e4776fd15614c1debbdd85fc12f47');
 const ref=JSON.parse(bytes);
 assert.equal(sha,ref.sha);
 assert.equal(hash(fs.readFileSync(new URL('./region-switch.cjs',import.meta.url),'utf8').replaceAll('\r\n','\n')),ref.script);
 assert.equal(ref.runs.length,6);
 for(const run of ref.runs){
  assert.ok(run.passed);
  assert.deepEqual(run.errors,[]);
  assert.deepEqual(run.states.map(s=>s.state),['advanced','i1','whole','standard','finish','detail']);
  for(const row of run.states){
   const {shot,size,material:s}=row;
   assert.equal(shot.file,run.mode+'-'+run.op+'-'+row.state+'.png');
   const image=fs.readFileSync(dir+shot.file);
   assert.equal(hash(image),shot.hash);
   assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[run.width,run.height]);
   assert.equal(row.target,row.duration/1000);
   assert.equal(row.clock,row.target);
   assert.equal(row.selected,row.state==='i1'?'i1':'');
   const p={...base,...row.tool,operation:run.op};
   if(!row.region){check(row.quality,size,[p],row);continue;}
   const {id,x0,x1,y0,y1}=row.region;
   assert.equal(s.quality,'finish');
   const reference=createStock({modelSize:size,p,paths:[]},{quality:row.quality,region:row.region});
   assert.equal(encode(reference),encode(s));
   assert.equal(hash(reference.heights),row.heights);
   add('region-switch',['region_grid',id,[x0,x1,y0,y1],size,[p.marginX,p.marginY],p.diameter,
    run.op==='parallel'?p.step:'-','normal',0],[s.nx,s.ny,s.x0,s.y0,s.dx,s.dy,s.sampleCount,
    s.maxAxisSamples,s.requestedSpacing,s.effectiveSpacing,s.samplingLimited,false,false].join('\t'));
  }
 }
}
