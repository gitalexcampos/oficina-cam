// @ts-check
// Requests of F5 calculated in Rust since 2027-01-02, by decision of the
// maintainer. Rules, evidence and what was not repeated in F5-LIBERADOS.md.
// The reference is the frozen JS. Five pairs of circles have another path,
// authorized by the maintainer. Their stored answers must pass the judge below,
// which reads only the request, the source circles and the finished moves.
// The judge does not cover the tabs. The Rust proof and its tests do.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {generate} from '../../../src/cam/engine.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {cases as profiles} from './profile-extra.mjs';
import {cases as surface} from './surface.mjs';

const file='docs/migracao-rust/inventario/fe9df17/F5-LIBERADOS-DADOS.json';
const name=prefix=>id=>prefix+id;
export const same=['multiple','single','steep','directed','continuous'].map(name('profile-extra-'));
export const other=['tabs','boundary','diagonal-above','oblique-above','y-axis'].map(name('profile-extra-'));
export const circles=[...same,...other];
export const roughs=surface().filter(row=>row.input.p?.operation==='rough'&&row.expected?.paths?.length).map(row=>row.id);
assert.equal(roughs.length,12);
export const plain=value=>JSON.parse(JSON.stringify(value));
export const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Distance from a point to a segment in the plane. */
function distance([x,y],a,b){
 const [dx,dy]=[b[0]-a[0],b[1]-a[1]];
 const length=dx*dx+dy*dy;
 const t=length?Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/length)):0;
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}

/** Smallest margins in millimetres, before and after rounding the program. */
export function judge({model,p},result){
 const targets=result.profile2d.targetCircles;
 const half=result.paths.length/2;
 const low={raw:{own:Infinity,neighbor:Infinity},rounded:{own:Infinity,neighbor:Infinity}};
 assert.equal(targets.length,2);
 const measure=(stage,own,a,b)=>{
  for(const [i,{center,radius}] of targets.entries()){
   const reach=radius+p.diameter/2+(i===own?p.allowance:0);
   const key=i===own?'own':'neighbor';
   low[stage][key]=Math.min(low[stage][key],distance(center,a,b)-reach);
  }
 };
 for(const [i,path] of result.paths.entries()){
  for(const [j,point] of path.slice(1).entries())measure('raw',i<half?0:1,path[j],point);
 }
 // The simulator replays the coordinates as rounded for the program.
 for(const move of simulationMotionSegments({...result,model,p},3000)){
  if(Math.min(move.a[2],move.b[2])>=p.top)continue;
  const still=move.a[0]===move.b[0]&&move.a[1]===move.b[1];
  const leaving=move.kind==='rapid'&&still&&move.b[2]>move.a[2];
  assert(move.kind!=='rapid'||leaving,'rapid move inside the stock');
  // It files a retraction under the row which follows it.
  measure('rounded',move.pathIndex-(leaving?1:0)<half?0:1,move.a,move.b);
 }
 return low;
}

export function verify(id,input,result){
 const low=judge(input,result);
 // Binary64 noise of the measurement itself, far below one picometre.
 const noise=1e-13;
 const given=id==='profile-extra-oblique-above'?1e-9:0;
 assert(low.raw.neighbor>=.0015-noise,id+' neighbor '+low.raw.neighbor);
 assert(low.raw.own>=.003-given-noise,id+' own '+low.raw.own);
 assert(low.rounded.neighbor>=.0015-noise,id+' rounded neighbor '+low.rounded.neighbor);
 assert(low.rounded.own>=.002292893-noise,id+' rounded own '+low.rounded.own);
 return low;
}

const stored=()=>JSON.parse(readFileSync(file,'utf8')).pairs;

/** The ten pairs with the answer which the Rust application must return. */
export function pairs(answers=stored()){
 const rows=profiles();
 assert.deepEqual(answers.map(r=>r.id),other);
 return circles.map(id=>{
  const {input,expected,error}=rows.find(r=>r.id===id);
  assert.equal(error,undefined);
  const reference=plain(expected);
  const answer=answers.find(r=>r.id===id);
  if(!answer){
   verify(id,input,reference);
   return {id,input,expected:reference,reference};
  }
  assert.equal(answer.input,hash(input),id);
  const {paths,pathRampEnds}=answer;
  const result={...reference,paths,pathRampEnds};
  assert.notDeepEqual(paths,reference.paths,id);
  verify(id,input,result);
  return {id,input,expected:result,reference};
 });
}

/** The twelve roughing requests as the editor recalculates them. */
export function planes(){
 const rows=surface();
 return roughs.map(id=>{
  const {input}=rows.find(r=>r.id===id);
  const p={...input.p,meshMode:'adaptive',pathControl:'continuous'};
  const expected=plain(generate(structuredClone(input.model),structuredClone(p)));
  return {id,input,current:{model:input.model,p},expected};
 });
}
