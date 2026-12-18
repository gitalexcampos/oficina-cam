import assert from 'node:assert/strict';
import {generate,gcode,rotateModel,fromWork} from '../../../src/cam/engine.js';
import {motionPlan,sweptHeight,Simulation} from '../../../src/simulation/simulation.js';
import {motionDisplayParts} from '../../../src/ui/path-display.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';

const rectangle=(width,height,depth)=>{
 const triangles=[],corners=[[0,0],[width,0],[width,height],[0,height]];
 for(const z of [0,-depth])triangles.push([0,0,z,width,0,z,width,height,z],[0,0,z,width,height,z,0,height,z]);
 for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];triangles.push([...a,0,...b,0,...b,-depth],[...a,0,...b,-depth,...a,-depth]);}
 return {size:[width,height,depth],triangles};
};
const model=rectangle(40,24,6),p={operation:'profile2d',tool:'flat',diameter:4,flutes:2,flute:15,reach:40,step:1.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:10,depth:3,allowance:0,marginX:10,marginY:10,top:0,bottomMargin:0,direction:'x',areaMode:'silhouette',meshMode:'adaptive',meshTolerance:.02,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-',profilePassMode:'multiple',profileWidth:3,profileRampAngle:5,profileTabs:true,profileTabShape:'rectangular',profileTabWidth:4,profileTabHeight:1,profileTabPosition:'manual',profileTabSpacing:32,profileTabCount:4,profileTabPoints:[[20,0]],limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const result=generate(model,p),plan=motionPlan(result),nc=ncMotionRecords(gcode(result).split('\n'));
assert.equal(result.profile2d.layers,2);assert.equal(result.profile2d.radialPasses,3);
assert.equal(nc.moves.length,plan.segments.length,'NC and preview contain the same physical moves');
for(let i=0;i<nc.moves.length;i++){
 const [mode,x,y,z,feed]=nc.moves[i],segment=plan.segments[i],point=fromWork([x,y,z],result.origin);
 assert.equal(mode==='G0',segment.kind==='rapid');assert.equal(feed,segment.feed);
 point.forEach((v,j)=>assert(Math.abs(v-segment.b[j])<1e-8));
 if(segment.kind==='plunge')assert(Math.min(segment.a[2],segment.b[2])>=p.top,'vertical approach stays above stock');
 if(segment.kind==='rapid'&&(Math.hypot(segment.b[0]-segment.a[0],segment.b[1]-segment.a[1])>1e-8||segment.b[2]<segment.a[2]))assert(Math.min(segment.a[2],segment.b[2])>=p.top,'horizontal and downward rapids remain above stock');
 if(segment.kind==='cut'&&segment.b[2]<segment.a[2]-1e-8)assert(Math.hypot(segment.b[0]-segment.a[0],segment.b[1]-segment.a[1])>1e-5,'every descent in material has XY ramp motion');
}
assert(Math.abs(ncDuration(gcode(result).split('\n'))-plan.duration)<1e-7,'estimated time agrees with controller words');
const cutHeight=(x,y)=>plan.segments.filter(s=>s.kind!=='rapid').reduce((z,s)=>Math.min(z,sweptHeight(x,y,s.a,s.b,2,false)),Infinity);
for(const x of [18.1,20,21.9])for(const y of [-.1,-2,-4,-6.8])assert(cutHeight(x,y)>=-5-1e-9,'full holding strip survives all ramp laps, depths and radial passes');
assert(cutHeight(14,-2)<-5.99,'adjacent channel reaches programmed bottom');
assert(cutHeight(20,2)>=0,'part interior remains protected');
const colors=new Set(plan.segments.flatMap(s=>motionDisplayParts(s,result)).map(s=>s.kind));
assert(colors.has('entry')&&colors.has('cut')&&colors.has('travel'),'ramp/cut/rapid colors remain distinct');
const sim=new Simulation(result,{quality:'detail'});while(!sim.advance(sim.plan.duration,100000,Infinity)){}
assert(sim.stock.removed>0);assert.equal(sim.kind,'done');
const sampled=(x,y)=>sim.stock.heights[Math.floor((y-sim.stock.y0)/sim.stock.dy)*sim.stock.nx+Math.floor((x-sim.stock.x0)/sim.stock.dx)];
assert(sampled(20,-2)>=-5-1e-8);assert(sampled(14,-2)<-5.9);assert(sampled(20,2)>=result.limits.stockTop-1e-9);
const program=createProgram([{name:'Perfil com guias',toolNumber:1,result},{name:'Segundo perfil',toolNumber:1,result}]);
assert.equal(programGcode(program).split('\n').filter(line=>line==='M30').length,1);assert(motionPlan(program).duration>plan.duration);

const same=remapProjectRegions(model,rectangle(40,24,6),p);assert.deepEqual(same.parameters.profileTabPoints,[[20,0]]);assert.equal(same.needsAreaReview,false);
const rightWall={...p,profileTabPoints:[[40,12],[20,0]]},changed=remapProjectRegions(model,rectangle(42,24,6),rightWall);
assert.deepEqual(changed.parameters.profileTabPoints,[[20,0]]);assert.equal(changed.lostCount,1);assert.equal(changed.needsAreaReview,true,'lost manual tabs require explicit review after STL update');
const turned=rotateOperationRegions(model,rotateModel(model,[0,0,90]),p);assert.equal(turned.needsAreaReview,false);assert(Math.abs(turned.parameters.profileTabPoints[0][0]-24)<1e-6);assert(Math.abs(turned.parameters.profileTabPoints[0][1]-20)<1e-6);
const tilted=rotateOperationRegions(model,rotateModel(model,[90,0,0]),p);assert.equal(tilted.needsAreaReview,true);assert.deepEqual(tilted.parameters.profileTabPoints,[]);
const inactive=rotateOperationRegions(model,rotateModel(model,[90,0,0]),{...p,profileTabs:false});assert.equal(inactive.needsAreaReview,false);assert.deepEqual(inactive.parameters.profileTabPoints,[],'inactive stale points must not reappear later');
assert.deepEqual(p.profileTabPoints,[[20,0]],'setup updates do not mutate source parameters');
console.log('PASS: external profile NC/preview parity, ramp-only material entry, retained bridges, residual stock, combined program, manual-tab remapping and rotation review.');
