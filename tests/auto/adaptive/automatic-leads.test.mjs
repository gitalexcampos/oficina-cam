import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {generate,gcode,validatedHybridStops} from '../../../src/cam/engine.js';
import {sweptStock,certifyTransferEngagement} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptiveLinkSweepIsClear} from '../../../src/cam/adaptive/adaptive-2d-links.js';
import {adaptiveDepartureClear} from '../../../src/cam/leads/adaptive-leads.js';
import {createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const {model,p}=fixture(true);
const channel={size:[35,9,2.2],triangles:[[0,0,-2.2,35,0,-2.2,35,9,-2.2],[0,0,-2.2,35,9,-2.2,0,9,-2.2]]};
const lane={loops:[[[0,0],[35,0],[35,9],[0,9]]],bounds:{min:[0,0],max:[35,9]},seed:[4.5,4.5],planeZ:0};
const island={...p.areaCavities[0],seed:[47,8],bounds:{min:[40,0],max:[65,20]},
 loops:p.areaCavities[0].loops.map(loop=>loop.map(([x,y])=>[x+40,y]))};
const pair={size:[65,20,2.2],triangles:[...channel.triangles,...model.triangles.map(t=>t.map((v,i)=>i%3===0?v+40:v))]};
const params={...p,depth:2,meshTolerance:.2,step:1.5,adaptive2dHelixDiameter:3,adaptive2dStrategy:'auto',adaptive2dMotion:'hybrid'};
const leads={enabled:true,match:false,in:{length:.5,radius:.5,angle:90,vertical:.2},out:{length:.4,radius:.5,angle:60,vertical:.1}};

function compare(m,areaCavities){
 const settings={...params,areaCavities};
 const original=generate(m,settings),result=generate(m,{...settings,leads});
 const a=result.adaptive2d;
 assert.ok(a.trochoidal?.cycles>0);
 assert.equal(a.selectedStrategy,'auto');
 assert.equal(a.remainingBeyondTolerance,0);
 assert.equal(validatedHybridStops(result),result.pathExactStops);
 for(const key of ['layers','selectedStrategy','trochoidal','remainingArea','reachableArea','entryCenter','entryOrbitDiameter','cuts','engagementTargetDegrees'])
  assert.deepEqual(a[key],original.adaptive2d[key],key);
 // Each cavity contributes exactly one approach, one unmodified helix,
 // the original clearance passes and a single withdrawal in this layer.
 assert.deepEqual(a.layers,[-2]);
 const starts=original.pathRampEnds.flatMap((r,i)=>r?[i]:[]);
 assert.equal(starts.length,areaCavities.length);
 const entries=new Set(),exits=new Set();
 for(const [n,start] of starts.entries()){
  const end=starts[n+1]??original.paths.length,first=start+2*n,last=end+2*n+1;
  entries.add(first);exits.add(last);
  assert.equal(result.pathContinuations[first],false);
  assert.ok(result.pathContinuations[first+1]&&result.pathContinuations[last]);
  for(const key of ['paths','pathFeeds','pathSegmentFeeds','pathRampEnds','pathExactStops'])
   assert.deepEqual(result[key].slice(first+1,last),original[key].slice(start,end),key);
 }
 assert.equal(result.paths.length,original.paths.length+2*areaCavities.length);

 // Replay the posted coordinates in machining order. Only the horizontal
 // helix lap and the original cuts may add clearance for a withdrawal.
 const bounds={min:[0,0],max:m.size.slice(0,2)},boundary=createCavityGeometry(m,settings);
 const radius=p.diameter/2,target=Math.acos(1-settings.step/radius)*180/Math.PI;
 assert.ok(Math.abs(a.engagementTargetDegrees-target)<1e-8);
 const segments=motionPlan(result).segments.filter(s=>s.kind!=='dwell');
 const {moves,start}=ncMotionRecords(gcode(result,{postProcessor:'mach3'}).split(/\r?\n/));
 assert.equal(segments.length,moves.length);
 let to=start,stock;
 for(const [i,[mode,x,y,z,feed]] of moves.entries()){
  const from=to;to=[x,y,z];
  const {b,kind,pathIndex,feed:programmed}=segments[i];
  assert.ok(b.every((v,k)=>Math.abs(v-to[k])<1e-8));
  assert.equal(mode,kind==='rapid'?'G0':'G1');
  if(mode==='G0'){
   if(from[0]!==x||from[1]!==y)assert.ok(z===p.safe&&from[2]===p.safe);
   continue;
  }
  assert.equal(feed,programmed);
  assert.ok(boundary.segmentClearance(from,to)>=radius+p.allowance+.004-1e-9);
  if(entries.has(pathIndex)){
   assert.ok(from[2]>=0&&z>=0);
   if(kind==='plunge')stock=sweptStock(radius,{stockBounds:bounds},bounds);
   continue;
  }
  if(exits.has(pathIndex)){
   assert.ok(adaptiveLinkSweepIsClear(stock,from,to,radius)||adaptiveDepartureClear(stock,from,to,radius));
   continue;
  }
  if(kind==='plunge'||from[2]!==-2||z!==-2)continue;
  if(!result.pathRampEnds[pathIndex])
   assert.ok(adaptiveLinkSweepIsClear(stock,from,to,radius)||certifyTransferEngagement(stock,from,to,radius,target,params.step));
  stock.accept(from,to);
 }
 return result;
}

test('Automatic leads preserve the selected trochoidal cycles in a 35 × 9 mm channel',()=>{
 compare(channel,[lane]);
});
test('Automatic leads guard each cavity independently in a mixed trochoidal and adaptive job',()=>{
 const result=compare(pair,[lane,island]);
 const pocket=generate(pair,{...params,areaCavities:[island],leads});
 assert.equal(pocket.adaptive2d.selectedStrategy,'engagement');
 assert.equal(pocket.adaptive2d.trochoidal?.cycles??0,0);
 assert.deepEqual(result.paths.slice(-pocket.paths.length),pocket.paths);
});
