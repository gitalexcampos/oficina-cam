import assert from 'node:assert/strict';
import {resolveOrigin,toWork,fromWork,gcode,validatedPathMicroLifts,pathMicroLiftRuns,pathSegmentFeed,motionFeedValue} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {fitMach3Arcs,validatedPathArcs} from '../../../src/cam/arc-motion.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {motionDisplayParts} from '../../../src/ui/path-display.js';

// Decode the actual modal NC independently, including feeds restored after G0.
function decode(text,start){
 let pos=start.slice(),mode=0,feed=0;const moves=[];
 for(const raw of text.split('\n')){
  const line=raw.replace(/\([^)]*\)/g,''),next=pos.slice();let changed=false;
  for(const [,word,value]of line.matchAll(/([A-Z])([-+]?\d+(?:\.\d*)?)/g)){
   const n=+value;if(word==='G'&&[0,1].includes(n))mode=n;else if(word==='F')feed=n;else if('XYZ'.includes(word)){next['XYZ'.indexOf(word)]=n;changed=true;}
  }
  if(changed&&Math.hypot(...next.map((v,i)=>v-pos[i]))>1e-9)moves.push({a:pos,b:next,rapid:mode===0,feed:mode===0?3000:feed});pos=next;
 }return moves;
}
function parity(result){
 const plan=motionPlan(result),origin=result.origin,text=result.operations?programGcode(result):gcode(result),moves=decode(text,toWork(plan.start,origin));
 assert.equal(moves.length,plan.segments.length);
 moves.forEach((move,i)=>{const s=plan.segments[i];assert.equal(move.rapid,s.kind==='rapid');assert.equal(move.feed,s.feed);for(const k of ['a','b'])toWork(s[k],origin).forEach((v,axis)=>assert.ok(Math.abs(v-move[k][axis])<1e-8));});
 const seconds=moves.reduce((sum,m)=>sum+Math.hypot(...m.b.map((v,i)=>v-m.a[i]))/m.feed*60,0);assert.ok(Math.abs(seconds-plan.duration)<1e-9);return {plan,text};
}
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:40,feed:1800,plunge:300,rpm:15000,safe:8,top:0,allowance:.4,marginX:0,marginY:0,bottomMargin:0,resolution:.5,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567};
for(const value of [0,-1,NaN,Infinity])assert.throws(()=>motionFeedValue(value),/Avanço inválido/);
for(const axis of ['x+','x-','y+','y-']){
 const p={...base,originAxis:axis},origin=resolveOrigin([40,30,10],p),round=a=>fromWork(toWork(a,origin).map(v=>+v.toFixed(3)),origin);
 const paths=[[[4,4,-3],[10,4,-3],[12,6,-3],[12,12,-3],[15,12,-3],[18,12,-3]],[[20,12,-3],[20,15,-3],[24,15,-3]]].map(row=>row.map(round));
 const cert=(index,start)=>{const from=start<0?paths[index-1].at(-1):paths[index][start],to=paths[index][start+1];return {start,end:start+1,from:from.slice(),to:to.slice(),z:from[2]+.3,diameter:p.diameter,allowance:p.allowance};};
 const result={p,origin,modelSize:[40,30,10],paths,pathFeeds:[1800,1800],pathSegmentFeeds:[[1800,1800,1080.00049,1080.00049,1800,1800],[1800,1800,1800]],pathMicroLifts:[[cert(0,3),cert(0,4)],[cert(1,-1),cert(1,0)]],pathRampEnds:[0,0]};
 assert.equal(validatedPathMicroLifts(result,0).length,2);assert.equal(pathMicroLiftRuns(result,0).length,1);assert.equal(pathMicroLiftRuns(result,1)[0].end,1);
 assert.equal(pathSegmentFeed(result,0,2),1080);parity({...result,p:{...p,plunge:300.00049}});assert.equal(motionFeedValue(.0001),.001);const {plan,text}=parity(result),lifts=plan.segments.filter(s=>s.microLift);
 assert.equal(lifts.length,8,'two runs have one lift, two XY rapids and one return each');
 assert.equal(lifts.filter(s=>s.kind==='plunge').length,2);
 for(const s of lifts){if(s.kind==='rapid'&&Math.abs(s.b[2]-s.a[2])>1e-9)assert.ok(Math.abs(s.b[2]-s.a[2]-.3)<1e-9);assert.ok(motionDisplayParts(s,result).every(part=>part.kind===(s.kind==='rapid'?'travel':'entry')));}
 const afterFirst=plan.segments.findIndex(s=>s.microLift&&s.kind==='plunge');assert.ok(afterFirst>0);assert.match(text,/F1080\.000/);assert.ok(text.includes('F1800.000'));
 const broken=structuredClone(result);broken.pathMicroLifts[0][0].from[0]+=.1;assert.equal(validatedPathMicroLifts(broken,0).length,1);parity(broken);
 for(const patch of [{diameter:5},{allowance:.5},{z:paths[0][3][2]+.4}]){const stale=structuredClone(result);Object.assign(stale.pathMicroLifts[0][0],patch);assert.equal(validatedPathMicroLifts(stale,0).length,1);}
 const wrongZ=structuredClone(result);wrongZ.paths[0][4][2]+=.01;assert.equal(validatedPathMicroLifts(wrongZ,0).length,0);
 assert.equal(validatedPathMicroLifts({...result,p:{...p,operation:'parallel'}},0).length,0);
 assert.equal(validatedPathMicroLifts({...result,pathRampEnds:[5,0]},0).length,0);
 assert.equal(validatedPathMicroLifts({...result,p:{...p,safe:paths[0][0][2]+.2}},0).length,0);
 const last=structuredClone(result);last.pathMicroLifts=[];last.pathSegmentFeeds=[[1800,1800,1080,1080,1800,1800],[1800,1800,1800]];const normal=parity(last).plan.segments.filter(s=>s.kind==='cut');assert.equal(normal[4].feed,1800,'straight exits restore nominal feed');
 const program=createProgram([{name:'Micro-lift',toolNumber:1,result},{name:'Cantos',toolNumber:2,result:last}]);assert.deepEqual(parity(program).text.split('\n').filter(line=>/^T\d+ M6$/.test(line)),['T2 M6']);
}
// Even otherwise valid circles split at a feed transition or rapid certificate.
const origin=resolveOrigin([40,30,10],base),row=Array.from({length:121},(_,i)=>[20+10*Math.cos(i*Math.PI/120),15+10*Math.sin(i*Math.PI/120),-3]),feeds=row.map((_,i)=>i>=41&&i<=80?1080:1800);
const arcs=fitMach3Arcs(row,origin,.1,()=>true,{segmentFeeds:feeds,blockedSegments:[90]});assert.ok(arcs.length);
for(const arc of arcs){assert.ok(!(arc.start<90&&arc.end>=90));assert.ok(feeds.slice(arc.start+1,arc.end+1).every(f=>f===feeds[arc.start+1]));}
const unrestricted=fitMach3Arcs(row,origin,.1,()=>true),mixed={p:base,origin,paths:[row],pathArcs:[unrestricted],pathSegmentFeeds:[feeds],pathMicroLifts:[[{start:89,end:90}]]};
for(const arc of validatedPathArcs(mixed,0,origin)){assert.ok(!(arc.start<90&&arc.end>=90));assert.ok(feeds.slice(arc.start+1,arc.end+1).every(f=>f===feeds[arc.start+1]));}
console.log('PASS: grouped 0.3 mm micro-lifts, rounded G54, rapid/feed/modal NC parity, local feed restoration, stale certificates, ramp isolation, arc barriers, display colors and multi-operation duration.');
