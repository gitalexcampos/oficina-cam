import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {studyCase} from '../../helpers/adaptive-2d-link-fixtures.mjs';
import {generate,gcode} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear,optimizeAdaptive2DLinks} from '../../../src/cam/adaptive/adaptive-2d-links.js';

const stlFile=process.argv[2];
const optimizedHashes={
 channel:'3bbaf3f8a3322cd4ec7be0fe5cb9cb919a5b413f27bca0b9a3ca242a10e5bc31',
 two:'b82cd594a241d2df63f7feececfb2bfd5106fda0105667c9df79ab07536e97ba',
 stl:'ae2b2d3514caf66cc72221bd880fd78d0fdb594b1a55f672825569b3e7c31e23'
};
const hashes={channel:'235539f02831d47e21cb45f210aa10c538ab68e6059e51ed7480592951dfc2bc',two:'a8fb859549bf6abb5e39216c27cb7c9c5c52959641625686c7113ed31b07d93e',stl:'a0e83ebb1c04d6db38c95a24447b6e4cae1d028d5641fa6b606289ac89e753e2'};
for(const name of ['channel','two',...(stlFile?['stl']:[])]){
 const {model,p,m}=studyCase(name,stlFile);
 const start=performance.now();
 const base=generate(model,p,undefined,{machine:m});
 const middle=performance.now();
 const on={...p,optimizeAdaptiveLinks:true};
 const trial=generate(model,on,undefined,{machine:m});
 const end=performance.now();
 const sha=s=>createHash('sha256').update(s).digest('hex');
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const cuts=r=>{
   const program=gcode(r,{postProcessor});
   if(postProcessor==='mach3')assert.ok(program.includes('G54 G61'));
   assert.doesNotMatch(program.replace(/\([^)]*\)/g,''),/\bG0?[23](?=\s|$)/m);
   const nc=ncMotionRecords(program.split('\n'));
   const motion=motionPlan(r).segments;
   assert.equal(motion.length,nc.moves.length);
   const links=new Set(r.adaptive2d.clearedLinks.map(l=>l.path+','+l.point));
   let at=nc.start;const cuts=[];
   nc.moves.forEach(([mode,x,y,z,feed],i)=>{
    const b=[x,y,z],move=motion[i];
    if(mode!=='G0'&&!links.has(move.pathIndex+','+move.pointIndex)){
     cuts.push([at,b,mode,feed,move.pointIndex>0&&move.pointIndex<=r.pathRampEnds[move.pathIndex]]);
    }
    at=b;
   });
   return cuts;
  };
  const original=cuts(base);
  assert.deepEqual(cuts(trial),original);
  assert.ok(original.length>0);
 }

 assert.equal(sha(gcode(base)),hashes[name]);
 assert.equal(sha(gcode(trial)),optimizedHashes[name]);
 assert.ok(motionPlan(trial,m).duration < motionPlan(base,m).duration);
 console.log(name,JSON.stringify({baseCalc:(middle-start)/1000,trialCalc:(end-middle)/1000,baseCycle:motionPlan(base,m).duration,trialCycle:motionPlan(trial,m).duration}));
 if(name==='channel'){
  assert.equal(gcode(generate(model,{...p,optimizeAdaptiveLinks:false},undefined,{machine:m})),gcode(base));
  const operation=parameters=>({id:1,name:'Adaptive',toolNumber:1,parameters});
  for(const params of [p,on]){
   const project={name:'Links',modelName:'Pocket',originalModel:model,rotation:[0,0,0],setup:{},draft:operation(params),operations:[operation(params)],tools:[]};
   const opened=parseProject(serializeProject(project));
   const saved=opened.operations[0].parameters;
   assert.equal(saved.optimizeAdaptiveLinks,params.optimizeAdaptiveLinks);
   assert.equal(gcode(generate(opened.originalModel,saved,undefined,{machine:m})),gcode(params===on?trial:base));
  }
 }
 if(process.env.ADAPTIVE_LINK_RESULTS){
  for(const [suffix,r] of [['base',base],['trial',trial]])fs.writeFileSync(process.env.ADAPTIVE_LINK_RESULTS+'/'+name+'-'+suffix+'.json',JSON.stringify(r));
 }
 if(name==='channel'){
  for (const [changes, fixtures] of [
    [{},[{type:'box'}]], [{shankDiameter:8},[]],
    [{flute:1},[]], [{holderDiameter:25,holderLength:30},[]]
  ]) {
    const input = {...base,p:{...base.p,...changes}};
    const {result,stats} = optimizeAdaptive2DLinks(input,model,m,fixtures);
    assert.equal(result,input);
    assert.equal(stats.tested,0);
  }

 }
}
const fresh = () => sweptStock(2, {center:[0,0],radius:0}, {min:[-5,-5],max:[15,8]});
const thin = fresh();
thin.accept([0,0],[10,0]);
thin.accept([0,1],[0,1]);
thin.accept([10,1],[10,1]);
assert.ok(thin.clear(5,1));
assert.ok(!thin.clear(5,3));
assert.equal(adaptiveLinkSweepIsClear(thin,[0,1],[10,1],2),false);
const wide = fresh();
for (const y of [0,1,2]) wide.accept([-2,y],[12,y]);
assert.equal(adaptiveLinkSweepIsClear(wide,[0,0],[10,2],2),true);
