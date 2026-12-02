import assert from 'node:assert/strict';
import {visitAdaptiveFronts} from './dist/adaptive-order.js';
import {generate,toWork,fromWork,pathContinues} from './dist/engine.js';
import {mach3ArcSamples} from './dist/arc-motion.js';
import {createStock,removeSweep} from './dist/simulation.js';

const front=(x,n)=>({id:(x?'B':'A')+n,closed:false,points:[[x+n,n],[x+10-n,n]]});
let position=[0,0],order=[];
const groups=[0,1,2].map(n=>({offset:10-n,fronts:[front(0,n),front(80,n)]}));
groups.push({offset:7,fronts:[{id:'merge',closed:false,points:[[3,3],[87,3]]}]});
assert.equal(visitAdaptiveFronts(groups,()=>position,(f)=>{order.push(f.id);position=f.points[0];},.1),7);
assert.deepEqual(order,['A0','A1','A2','B0','B1','B2','merge'],'finish the nearby offset branch without alternating walls; merged branch waits for both parents');

const model={size:[20,20,8],triangles:[[0,0,-8,20,0,-8,20,20,-8],[0,0,-8,20,20,-8,0,20,-8]]};
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:3,adaptiveRampAngle:2,meshMode:'adaptive',meshTolerance:.1,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};

// Replay actual rounded vertices and fitted arcs, not the planner's shrunken
// removal grid. Rapid sweeps must remove zero material from this finer grid.
function audit(result){
 const {p,origin}=result,stock=createStock(result,{quality:'finish'}),round=a=>fromWork(toWork(a,origin).map(v=>+v.toFixed(3)),origin);
 let current=round([result.paths[0][0][0],result.paths[0][0][1],p.safe]),rapidCount=0,lowTransfers=0,arcCount=0;
 const move=(target,rapid)=>{const next=round(target),before=stock.removed;removeSweep(stock,current,next,p);if(rapid){assert.ok(stock.removed-before<1e-7,'rapid removed material '+JSON.stringify({current,next,removed:stock.removed-before}));rapidCount++;}current=next;};
 for(let index=0;index<result.paths.length;index++){
  const row=result.paths[index],first=row[0];
  if(!pathContinues(result,index)){
   const retract=result.pathRetractHeights[index],entry=result.pathEntryHeights[index];
   assert.ok(Number.isFinite(retract)&&retract<=p.safe&&retract>=entry-.001);
   if(index){assert.ok(retract>=result.paths[index-1].at(-1)[2]-.001);if(retract<p.safe-.001)lowTransfers++;}
   move([current[0],current[1],retract],true);move([first[0],first[1],retract],true);move([first[0],first[1],entry],true);move(first,false);
  }
  const arcs=result.pathArcs[index],byStart=new Map(arcs.map(a=>[a.start,a]));
  for(let i=0;i<row.length-1;){const arc=byStart.get(i);if(arc){arcCount++;const samples=[...mach3ArcSamples(arc,origin,.00005)];for(let j=1;j<samples.length;j++){const next=samples[j];removeSweep(stock,current,next,p);current=next;}i=arc.end;}else move(row[++i],false);}
 }
 assert.ok(rapidCount>0);assert.equal(lowTransfers,result.adaptive3d.links.localRetracts);assert.ok(lowTransfers>0,'fixture exercises shorter certified retracts');
 return {lowTransfers,arcCount,removed:stock.removed,heights:stock.heights};
}
const floor=generate(model,base),floorAudit=audit(floor);
assert.equal(floor.pathRetractHeights[0],base.safe,'first approach retains setup clearance');
assert.ok(floor.pathRetractHeights.some(z=>z<base.top),'cleared floor permits a transfer below the original stock top');
assert.ok(floorAudit.heights.every(z=>z>=-7.799),'floor remains protected');

// A raised central square forces crossing transfers above its uncut top.
const island={size:[20,20,8],triangles:model.triangles.concat([[8,8,0,12,8,0,12,12,0],[8,8,0,12,12,0,8,12,0],[8,8,-8,8,8,0,12,8,0],[8,8,-8,12,8,0,12,8,-8],[12,8,-8,12,8,0,12,12,0],[12,8,-8,12,12,0,12,12,-8],[12,12,-8,12,12,0,8,12,0],[12,12,-8,8,12,0,8,12,-8],[8,12,-8,8,12,0,8,8,0],[8,12,-8,8,8,0,8,8,-8]])};
const raised=generate(island,{...base,marginX:3,marginY:3}),raisedAudit=audit(raised);
assert.ok(raised.pathRetractHeights.some(z=>z>=.5&&z<base.safe),'blocked stock forces clearance above its top');
assert.ok(raisedAudit.arcCount>0,'rounded contours exercise arc-aware stock proofs');
console.log('PASS: dependency-aware nearby branches, merge ordering, conservative local retracts, original-stock obstacle clearance, fractional rotated G54 and independent rapid stock replay with fitted arcs. '+JSON.stringify({floor:{lowTransfers:floorAudit.lowTransfers,arcs:floorAudit.arcCount},island:{lowTransfers:raisedAudit.lowTransfers,arcs:raisedAudit.arcCount}}));
