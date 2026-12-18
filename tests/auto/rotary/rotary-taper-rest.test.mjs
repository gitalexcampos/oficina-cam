import assert from 'node:assert/strict';
import {applyRotaryRest} from '../../../src/cam/rotary/rotary-rest.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

const t3=defaultLibraryTools().find(p=>p.toolNumber===3);
assert.equal(t3.tool,'tapered-ball');
const setup={mode:'model',diameter:20,length:12,tolerance:.015,clearance:1,prepared:false,
 strategy:'circular',stepDown:.4,restLimit:.5};
const spin=(x,z)=>[[x,-60,z],[x,300,z]];
function job(line,tool=t3,options={}){
 const roughing=tool.tool==='flat';
 return {paths:[line],stats:{},p:{operation:'parallel',...tool,
  rotaryFinish:{...setup,roughing,useRest:!roughing,...options}}};
}
const flat={tool:'flat',diameter:1.7,flute:15};
const previous=job(spin(0,3.1),flat);
const line=spin(0,3);
// The 1.7 mm groove is wide enough for the nose but the T3 flank at
// 7 mm above the tip would contact both remaining cylindrical shoulders.
for(const tool of [{tool:'ball',diameter:1,flute:20},{...t3,taperAngle:1}]){
 const {stats}=applyRotaryRest(job(line,tool),[previous]);
 assert(stats.restMaxMM>=.1&&stats.restMaxMM<.11);
}
assert.throws(()=>applyRotaryRest(job(line),[previous]),/exceeds/);
const stage=job(line,t3,{prepasses:true}),original=structuredClone([stage,previous]);
const result=applyRotaryRest(stage,[previous]);
assert.deepEqual([stage,previous],original);
assert.deepEqual(result.paths.at(-1),line);
assert.equal(result.stats.prepassStep,.4);
assert.equal(result.stats.prepasses,result.paths.length-1);
const profile=cutterProfile(t3);
const outer=setup.diameter/2,shoulder=flat.diameter/2;
const expected=outer-line[0][2]-profile.offset(shoulder);
assert(result.stats.restBeforeMM>=expected);
assert(result.stats.restBeforeMM<=expected+result.stats.restCellMM/Math.tan(t3.taperAngle*Math.PI/180)+.002);
// Independently revolve each new level over the earlier flat sweep.
// Check every sampled axial section, including the small cap/cone join.
for(let i=0;i<=1400;i++){
 const distance=i/1000;
 let bound=distance<=shoulder?3.1:outer;
 for(const row of result.paths){
  assert.deepEqual(row,spin(0,row[0][2]));
  const next=Math.min(bound,row[0][2]+profile.offset(distance));
  assert(bound-next<=result.stats.prepassStep+1e-8);
  bound=next;
 }
}

// A previous T3 removes material outside its nominal nose diameter at
// the top of the groove. It must not clear the same width at the bottom.
const remote=job(spin(3,3.1),flat),prior=job(spin(0,1.1),t3,{restLimit:10});
const small={tool:'ball',diameter:.08,flute:10};
const top=job(spin(.72,7.5),small),bottom=job(spin(.72,3.2),small);
assert.throws(()=>applyRotaryRest(top,[remote]),/exceeds/);
const cleared=applyRotaryRest(top,[remote,prior]);
assert.equal(cleared.stats.restOperations,2);
assert(Math.abs(cleared.stats.restMaxMM)<1e-8);
assert.throws(()=>applyRotaryRest(bottom,[remote,prior]),/exceeds/);

// A mixed XZA path crosses a seam. Every inserted pass may only raise
// the same angular and axial endpoints, never shortcut the winding.
const helix=[[-3,340,7],[-2,365,3.5],[0,385,4],[1,408,8.1]];
const mixed=applyRotaryRest(job(helix,t3,{prepasses:true}),[remote]);
assert(mixed.stats.prepasses>0);
assert.deepEqual(mixed.paths.at(-1),helix);
const seen=new Map();
for(const row of mixed.paths)for(let i=1;i<row.length;i++){
 const a=row[i-1],b=row[i],index=helix.findIndex(p=>p[0]===a[0]);
 assert.deepEqual(a.slice(0,2),helix[index].slice(0,2));
 assert.deepEqual(b.slice(0,2),helix[index+1].slice(0,2));
 for(let j=0;j<=20;j++){
  const key=index*21+j,z=a[2]+(b[2]-a[2])*j/20,upper=seen.get(key)??outer;
  assert(z<=upper+1e-8&&upper-z<=setup.stepDown+1e-8);
  seen.set(key,z);
 }
}
for(const taperAngle of [undefined,NaN,0,-1,46]){
 assert.throws(()=>applyRotaryRest(job(line,{...t3,taperAngle}),[previous]),/Check the tool/);
 assert.throws(()=>applyRotaryRest(top,[remote,job(line,{...t3,taperAngle})]),/Check the tool/);
}
assert.throws(()=>applyRotaryRest(job(line,{...t3,flute:5}),[previous]),/Check the tool/);
assert.throws(()=>applyRotaryRest(job(line,t3,{roughing:true}),[previous]),/Check the tool/);
console.log('PASS: T3 conical flank on rotary rest, previous cuts, XZA seam and bounded prepasses.');
