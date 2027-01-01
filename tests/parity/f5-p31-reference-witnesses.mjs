// @ts-check
// Frozen JS evidence only. Do not send these data to the experimental planner or a postprocessor.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createSurfaceOracle} from '../../src/cam/3d/surface-resolution.js';
import {generate,pathEntryHeight,pathRetractHeight,toWork} from '../../src/cam/engine.js';
import {applyLocalLinks} from '../../src/cam/local-links.js';
import {simulationMotionSegments} from '../../src/simulation/simulation.js';
import {measure} from './f5-reference/capture.mjs';
import {cases as surface} from './f5/surface.mjs';

const dir='docs/migracao-rust/inventario/fe9df17/';
const archive='artifacts/131/p31-reference-9c409485/reference.json';
const expectedFile=dir+'p24-p31-c64a2453/P31-TESTEMUNHAS-9c409485.json';
const read=name=>JSON.parse(readFileSync(name,'utf8'));
const hash=obj=>createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const queries=read(dir+'F5-CONSULTAS-DADOS.json');
const panels=read(dir+'F5-PAINEIS-DADOS.json').pending.filter(r=>r.id.startsWith('surface-rough-'));
assert.equal(queries.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
assert.equal(panels.length,12);
assert.deepEqual(panels.map(r=>r.id),queries.rough.map(r=>r.id));
assert.equal(process.env.OFICINA_LINK_JS,undefined);

// Recover the trace preimage defined by f5-reference/surfaces.mjs, not the external cut/link/cover arrays.
// Keep null contacts as null. Never infer a witness from a height or from an adjacent query.
function recover(model,p,calls){
 const oracle=measure(true,()=>createSurfaceOracle(model,p)).result;
 const trace=[];
 for(const {name,input} of calls){
  if(name==='parallel_start')continue;
  if(name==='parallel_row'){
   const [along,,,,cross,cardinal]=input;
   assert(cardinal);
   const row=oracle.rowCertificates(!!along,cross);
   trace.push(['row',cross,row.map(v=>[String(v.lo),String(v.hi),v.slope,v.intercept])]);
  }else{
   assert.equal(name,'parallel_query');
   const [x,y,z,u,v,w,mode]=input;
   if(mode===0){
    trace.push(['contact',x,y,oracle.contact(x,y)]);
   }else{
    assert.equal(mode,2);
    const a=[x,y,z];
    const b=[u,v,w];
    trace.push(['sweep',a,b,oracle.violation(a,b,true)]);
   }
  }
 }
 return trace;
}
function validate(row,i){
 const {id,input,expected,trace}=row;
 assert.equal(id,panels[i].id);
 assert.equal(hash({id,input,expected}),panels[i].sha256,id+' frozen request, paths, origin and limits');
 assert.equal(hash(expected.paths),queries.rough[i].paths,id+' XYZ');
 assert.equal(hash(trace),queries.rough[i].trace,id+' ordered trace');
}
function collect(){
 const fixtures=surface();
 return panels.map(({id},i)=>{
  const request=fixtures.find(f=>f.id===id).input;
  assert.equal(request.p.operation,'rough');
  assert.equal(request.p.meshMode,'fixed');
  const input={probe:'editor',request,number:3,id:6};
  const p={...request.p,meshMode:'adaptive',pathControl:'continuous'};
  const {calls,result}=measure(false,()=>generate(structuredClone(request.model),structuredClone(p)));
  const {paths,origin,limits,pathEntryHeights,pathRetractHeights,links}=result;
  const expected={paths,origin,limits};
  const trace=recover(request.model,p,calls);
  assert(!result.pathArcs?.some(r=>r?.length));
  assert(!result.pathContinuations?.some(Boolean));
  assert(!result.pathDirectLinks?.some(Boolean));
  assert(!result.pathMicroLifts?.some(r=>r?.length));
  assert.equal(links.method,'conservative-remaining-stock');
  assert.equal(links.clearance,.5);
  assert.equal(links.replayLimited,false);
  assert(pathEntryHeights.every(Number.isFinite)&&pathRetractHeights.every(Number.isFinite));
  assert.equal(pathEntryHeights.length,paths.length);
  assert.equal(pathRetractHeights.length,paths.length);
  const source={id,input,expected,trace,pathEntryHeights,pathRetractHeights};
  validate(source,i);
  const restored=JSON.parse(JSON.stringify(source));
  validate(restored,i);
  assert.deepEqual(restored.pathEntryHeights,pathEntryHeights);
  assert.deepEqual(restored.pathRetractHeights,pathRetractHeights);
  return source;
 });
}
if(process.argv.includes('--capture')){
 assert(!existsSync(archive),'Existing reference kept. Omit --capture.');
 const sources=collect();
 const raw=JSON.stringify(sources);
 writeFileSync(archive,raw,{flag:'wx'});
 assert.equal(readFileSync(archive,'utf8'),raw);
 console.log(JSON.stringify({captured:sources.length,sha256:hash(sources),bytes:Buffer.byteLength(raw)}));
}

const frozenHash='36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7';
const sources=read(archive);
assert.equal(hash(sources),frozenHash,'altered reference');
assert.equal(sources.length,panels.length);
const um=1n<<72n;
function mmToUnits(v){
 const scaled=v*Number(um);
 assert(Number.isInteger(scaled));
 return BigInt(scaled)*1000n;
}
const grid=v=>Number(v.toFixed(3).replace('.',''));
function observe(row){
 const {input:{request},expected,pathEntryHeights,pathRetractHeights}=row;
 const p={...request.p,meshMode:'adaptive',pathControl:'continuous'};
 const {paths,origin,limits}=expected;
 const original={...expected,p,modelSize:request.model.size,pathEntryHeights,pathRetractHeights};
 assert.deepEqual(origin.axes[2],[0,0,1]);
 assert.equal(limits.assumesClearedAbove,false);
 assert.equal(p.top,limits.stockTop);
 const z=h=>grid(h-origin.position[2]);
 const work=q=>toWork(q,origin).map(grid);
 const top=mmToUnits(limits.stockTop)-mmToUnits(origin.position[2]);
 const below=(level,margin)=>BigInt(level)*um<top+BigInt(margin)*um;
 const source=()=>structuredClone({...expected,p,modelSize:request.model.size});
 let scalar;
 let rectangle;
 try{
  // Existing reference tests exercise the local JS and the bundled default route. No new link.rs adapter.
  process.env.OFICINA_LINK_JS='1';
  scalar=applyLocalLinks(request.model,source());
  // Stock audit only. Never replace any original pair with a pair from this replay.
  rectangle=applyLocalLinks(request.model,source(),undefined,null,null,null,true);
 }finally{
  delete process.env.OFICINA_LINK_JS;
 }
 for(const plan of [scalar,rectangle]){
  assert.deepEqual(plan.paths,paths);
  assert.equal(plan.links.clearance,.5);
  assert.equal(plan.links.replayLimited,false);
 }
 assert.deepEqual(scalar.pathEntryHeights,pathEntryHeights,row.id+' entry');
 assert.deepEqual(scalar.pathRetractHeights,pathRetractHeights,row.id+' retract');
 const motions=Array.from(simulationMotionSegments(original,3000));
 const fast=motions.filter(m=>m.kind==='rapid');
 const cross=new Map();
 const downward=new Map();
 for(const m of fast){
  const a=work(m.a);
  const b=work(m.b);
  if(a[0]!==b[0]||a[1]!==b[1]){
   assert.equal(a[2],b[2]);
   assert(m.pathIndex>0&&m.pathIndex<paths.length&&!cross.has(m.pathIndex));
   cross.set(m.pathIndex,[a,b]);
  }else if(a[2]>b[2]){
   assert(!downward.has(m.pathIndex));
   downward.set(m.pathIndex,[a,b]);
  }
 }
 assert.equal(cross.size,paths.length-1);
 const plunges=motions.filter(m=>m.kind==='plunge');
 assert.equal(plunges.length,paths.length);
 const heightRows=[];
 const lowCrossings=[];
 const lowEntries=[];
 const lowDescents=[];
 const replayHigher=[];
 let rectangleDifferent=0;
 let fallback=0;
 let underTop=0;
 for(const [i,path] of paths.entries()){
  const entry=pathEntryHeight(original,i);
  const retract=pathRetractHeight(original,i);
  const a=z(entry);
  const b=z(retract);
  assert(a<=b);
  const first=work(path[0]);
  const xy=first.slice(0,2);
  assert.equal(plunges[i].pathIndex,i);
  assert.deepEqual(work(plunges[i].a),[...xy,a]);
  assert.deepEqual(work(plunges[i].b),first);
  if(entry!==pathEntryHeights[i]||retract!==pathRetractHeights[i])fallback++;
  if(i===0){
   assert.equal(entry,p.safe);
   assert.equal(retract,p.safe);
   assert(!below(a,500));
  }else{
   const last=work(paths[i-1].at(-1));
   assert.deepEqual(cross.get(i),[[last[0],last[1],b],[...xy,b]]);
   if(below(b,0))underTop++;
   if(below(b,500))lowCrossings.push(i);
   if(below(a,500))lowEntries.push(i);
   if(b>a){
    assert.deepEqual(downward.get(i),[[...xy,b],[...xy,a]]);
    if(below(a,500))lowDescents.push(i);
   }else assert(!downward.has(i));
   const ra=z(pathEntryHeight(rectangle,i));
   const rb=z(pathRetractHeight(rectangle,i));
   if(ra!==a||rb!==b)rectangleDifferent++;
   if(ra>a||rb>b)replayHigher.push([i,ra-a,rb-b]);
  }
  heightRows.push([pathEntryHeights[i],pathRetractHeights[i],a,b]);
 }
 const last=fast.at(-1);
 assert.equal(last.pathIndex,paths.length);
 assert.equal(work(last.b)[2],z(p.safe));
 return {heightRows,heights:hash(heightRows),crossings:cross.size,descents:downward.size,
  fallback,underTop,lowCrossings,lowEntries,lowDescents,replayHigher,
  standardCellWidth:scalar.links.gridResolution,rectangleCellWidth:rectangle.links.gridResolution,
  rectangleDifferent,standardCells:scalar.links.testedCells,rectangleCells:rectangle.links.testedCells};
}

// Compact, reversible index of JS contact witnesses in query order.
// These are points, not signed support planes or coverage certificates.
const points=[];
const ids=new Map();
function witnessIndex(hit){
 if(hit.witness===null)return null;
 assert.equal(hit.witness.length,3);
 assert(hit.witness.every(Number.isFinite));
 const key=JSON.stringify(hit.witness);
 if(!ids.has(key)){
  ids.set(key,points.length);
  points.push(hit.witness);
 }
 return ids.get(key);
}
const cases=sources.map((source,i)=>{
 validate(source,i);
 const {id,trace}=source;
 const contacts=trace.filter(v=>v[0]==='contact');
 const witnesses=contacts.map(v=>witnessIndex(v[3]));
 const hits=witnesses.filter(k=>k!==null).length;
 assert.equal(contacts.length,queries.rough[i].counts.contacts);
 assert.equal(hits,queries.rough[i].counts.witnesses);
 for(const [j,k] of witnesses.entries()){
  assert.deepEqual(k===null?null:points[k],contacts[j][3].witness);
 }
 const observed=observe(source);
 return {id,traceHash:queries.rough[i].trace,witnesses,hits,...observed};
});
const sum=f=>cases.reduce((n,c)=>n+f(c),0);
const counts={
 contacts:sum(c=>c.witnesses.length),hits:sum(c=>c.hits),unique:points.length,
 heightPairs:sum(c=>c.heightRows.length),fallback:sum(c=>c.fallback),
 crossings:sum(c=>c.crossings),underTop:sum(c=>c.underTop),lowCrossings:sum(c=>c.lowCrossings.length),
 entriesBelowClearance:sum(c=>c.lowEntries.length),descents:sum(c=>c.descents),lowDescents:sum(c=>c.lowDescents.length),
 rectangleDifferent:sum(c=>c.rectangleDifferent),replayHigher:sum(c=>c.replayHigher.length)
};
assert.equal(counts.contacts,queries.totals.contacts);
assert.equal(counts.hits,queries.totals.witnesses);
assert.equal(counts.heightPairs,888);
assert.equal(counts.crossings,876);
const deltas=cases.flatMap(c=>c.replayHigher);
assert.equal(counts.fallback,0);
assert.equal(counts.lowCrossings,810);
assert.equal(counts.underTop,678);
assert.equal(counts.descents,84);
assert.equal(counts.lowDescents,84);
assert.equal(deltas.length,36);
const comparison={
 entryHigher:deltas.filter(([,a])=>a>0).length,
 retractHigher:deltas.filter(([,a,b])=>b>0).length,
 highestEntryUm:Math.max(...deltas.map(([,a])=>a)),
 highestRetractUm:Math.max(...deltas.map(([,a,b])=>b))
};
const report={comparison,base:queries.base,entry:'9c4094859c0ebe6b0c843e5a3737468bd171dff3',frozenHash,counts,cases,points};
console.log(JSON.stringify({counts,comparison,cases:cases.map(c=>[c.id,c.hits,c.crossings,c.lowCrossings.length,c.lowDescents.length,
 c.replayHigher.length]),report:hash(report)}));
if(process.argv.includes('--record')){
 // Keep arrays of numeric records together for review. Fall back to a fresh capture for the full traces.
 const text=JSON.stringify(report,null,1).replace(/\[[\s\d.,e+\-nul]+\]/g,block=>{
  const packed=block.replace(/\s/g,'');
  return packed.length<=140?packed:block;
 })+'\n';
 assert.deepEqual(JSON.parse(text),report);
 writeFileSync(expectedFile,text,{flag:'wx'});
}else if(!process.argv.includes('--inspect'))assert.deepEqual(read(expectedFile),report);
