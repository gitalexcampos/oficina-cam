// @ts-check
// P31 numeric evidence only. No P31 candidate or decision by the product.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,mkdirSync,writeFileSync,lstatSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {cutterProfile} from '../../src/tools/cutter.js';
import {cases as surface} from './f5/surface.mjs';

const hash=text=>createHash('sha256').update(text).digest('hex');
const source='artifacts/131/p24-p31-c64a2453/p31/segundo.mjs';
const archive=readFileSync(source,'utf8');
assert.equal(hash(archive),'6b578edd4ce1ea22b39144a6ea2ae33503b5666f6a33c9f5b34f2d2be8e08ea8');
const scale=1n<<160n;
const small=1n<<72n;
const ratio=scale/small;
const trigonometric=1n<<90n;
const contact=small/999999n;
const up=(a,b)=>(a+b-1n)/b;

// For each arctan, 48 truncations and an alternating tail smaller than 1/scale.
function atan(d){
 let v=0n;
 let pow=d;
 for(let i=0n;i<48n;i++){
  const term=scale/((2n*i+1n)*pow);
  v+=i%2n?-term:term;
  pow*=d*d;
 }
 assert(pow>scale);
 return v;
}
const center=16n*atan(5n)-4n*atan(239n);
const error=20n*49n;
const correct=(center-error)*trigonometric/scale;
assert.equal(correct,(center+error)*trigonometric/scale);
assert.equal(correct,3889103333003610706726905384n);
const old='3889103337537244438117614092n';
const replacement=String(correct)+'n';
assert.equal(archive.split(old).length,2);
const corrected=archive.replace(old,replacement);
assert.equal(corrected.replace(replacement,old),archive);
assert.equal(hash(corrected),'7baa70d758083b0f6ad195059662fd5f09a8684f13a6f8dbf81e6f838741a771');

// The complete one-literal correction is kept as data. Never load its imports or command-line entry point.
if(process.argv.includes('--save-copy')){
 const dir='artifacts/131/af404f31-p31';
 if(!existsSync(dir))mkdirSync(dir);
 assert(lstatSync(dir).isDirectory());
 const copy=dir+'/segundo.mjs.txt';
 if(!existsSync(copy))writeFileSync(copy,corrected,{flag:'wx'});
 assert(lstatSync(copy).isFile());
 assert.equal(readFileSync(copy,'utf8'),corrected);
}

// Only the reviewed arithmetic in lines 4, 5, 7–13 and 19–21 of the pinned file.
// No package module, import, command-line block, source path or host functions in the context.
function arithmetic(text){
 const lines=text.split('\n');
 const code=[...lines.slice(3,5),...lines.slice(6,13),...lines.slice(18,21)].join('\n');
 assert(!/\b(import|process|require|fetch|eval)\b/.test(code));
 const body=code.replace('export function shape','function shape');
 const options={timeout:1000,contextCodeGeneration:{strings:false,wasm:false}};
 return runInNewContext("'use strict';\n"+body+'\n({trig,shape,inside})',Object.create(null),options);
}
const before=arithmetic(archive);
const after=arithmetic(corrected);

// Independent enclosure. All intervals use 2^-160, in radians or micrometres.
// No duplication formula or floating point trigonometry. Bound terms with outward rounding.
function scaled(v){
 const x=v*Number(scale);
 assert(Number.isInteger(x)&&x>0);
 return BigInt(x);
}
function bounds(degrees){
 const d=scaled(degrees);
 const divisor=180n*scale;
 const x0=d*(center-error)/divisor;
 const x1=up(d*(center+error),divisor);
 assert(0n<x0&&x0<=x1&&x1<scale);
 let lo=scale;
 let hi=scale;
 const s=[0n,0n];
 const c=[0n,0n];
 for(let i=0;i<44;i++){
  const target=i%2?s:c;
  target[0]+=i%4<2?lo:-hi;
  target[1]+=i%4<2?hi:-lo;
  const next=BigInt(i+1)*scale;
  lo=lo*x0/next;
  hi=up(hi*x1,next);
 }
 // The next term bounds each alternating tail for 0 < x < 1.
 assert(hi<=1n);
 for(const pair of [s,c]){
  pair[0]-=1n;
  pair[1]+=1n;
  assert(pair[0]>0n&&pair[0]<=pair[1]&&pair[1]<scale);
 }
 return {s,c};
}
function expected(p){
 const {s,c}=bounds(p.taperAngle);
 const r=scaled(p.diameter)*500n;
 const h=scaled(p.flute)*1000n;
 assert(h>r&&p.taperAngle<45);
 // For h > r the numerator increases with sine. This form eliminates the junction coordinates.
 const outer=[(r*scale+(h-r)*s[0])/c[1],up(r*scale+(h-r)*s[1],c[0])];
 const tip=[r*c[0]/scale,up(r*c[1],scale)];
 const join=[r*(scale-s[1])/scale,up(r*(scale-s[0]),scale)];
 return {s,c,outer,tip,join};
}
const contains=(lo,hi,ref)=>lo<=ref[0]&&hi>=ref[1];
function compare(api,p,ref){
 const {s,c}=api.trig(p.taperAngle);
 const shape=api.shape(p);
 const {t,j,o}=shape.cone;
 const upper=shape.rim[0]-contact;
 const low=o*ratio;
 const high=upper*ratio;
 const factor=scale/trigonometric;
 const sin=contains(s[0]*factor,s[1]*factor,ref.s);
 const cos=contains(c[0]*factor,c[1]*factor,ref.c);
 // Reconstruct the complementary ends of the two internal intervals from the reviewed formulas.
 const upperTip=shape.r*c[1]/trigonometric+1n;
 const lowerJoin=shape.r-shape.r*s[1]/trigonometric-1n;
 const tip=contains(t*ratio,upperTip*ratio,ref.tip);
 const join=contains(lowerJoin*ratio,j*ratio,ref.join);
 const enclosure=contains(low,high,ref.outer);
 const js=cutterProfile(p).radius;
 const floatRadius=scaled(js)*1000n;
 const asMicrons=v=>Number(v)/Number(scale);
 const nominalDelta=asMicrons(high-floatRadius);
 const rimDelta=asMicrons(high+contact*ratio-floatRadius);
 return {shape,sin,cos,tip,join,enclosure,nominalDelta,rimDelta,low,high};
}

function statistics(){
 return {sin:0,cos:0,tip:0,join:0,enclosure:0,lowerAboveNominal:0,undersizedRim:0,
  minSignedNominalUm:Infinity,maxSignedNominalUm:-Infinity,maxAbsNominalVsJsUm:0,maxAbsRimVsJsUm:0,maxWidthIncludingContactUm:0};
}
const previous=statistics();
const revised=statistics();
function count(stats,v,ref){
 for(const prop of ['sin','cos','tip','join','enclosure'])stats[prop]+=Number(v[prop]);
 stats.lowerAboveNominal+=Number(v.low>ref.outer[1]);
 stats.undersizedRim+=Number(v.high+contact*ratio<ref.outer[0]);
 stats.minSignedNominalUm=Math.min(stats.minSignedNominalUm,v.nominalDelta);
 stats.maxSignedNominalUm=Math.max(stats.maxSignedNominalUm,v.nominalDelta);
 stats.maxAbsNominalVsJsUm=Math.max(stats.maxAbsNominalVsJsUm,Math.abs(v.nominalDelta));
 stats.maxAbsRimVsJsUm=Math.max(stats.maxAbsRimVsJsUm,Math.abs(v.rimDelta));
 const width=Number(v.high-v.low+contact*ratio)/Number(scale);
 stats.maxWidthIncludingContactUm=Math.max(stats.maxWidthIncludingContactUm,width);
}
function pair(p){
 const ref=expected(p);
 const orig=compare(before,p,ref);
 const fixed=compare(after,p,ref);
 for(const key of ['sin','cos','tip','join','enclosure'])assert(fixed[key],key);
 return {ref,orig,fixed};
}
const samples=1999;
for(let i=1;i<=samples;i++){
 const p={tool:'tapered-ball',diameter:.3+i*.004,taperAngle:.05+i*.0224,flute:10+i*.02,reach:60};
 const {ref,orig,fixed}=pair(p);
 count(previous,orig,ref);
 count(revised,fixed,ref);
}
assert.equal(previous.maxAbsRimVsJsUm.toExponential(2),'8.94e-5');
assert.equal(previous.lowerAboveNominal,samples);
assert.equal(previous.enclosure,0);
assert.equal(revised.enclosure,samples);
assert.equal(revised.undersizedRim,0);

// Pure radial predicate at flute height. The synthetic point is outside the nominal tool by exact bounds.
// No face, path or witness from a workpiece is inferred from this probe.
function radialControl(p){
 const {ref,orig,fixed}=pair(p);
 assert(orig.low>ref.outer[1]);
 const probe=(orig.shape.cone.o+fixed.shape.cone.o)/2n;
 assert(probe*ratio>ref.outer[1]);
 const height=fixed.shape.cone.h;
 const test=(api,t,x)=>{
  const vertex=[x,0n,height];
  const triangle=[vertex,[x,1n,height],[x+1n,0n,height]];
  return api.inside(t,triangle,[0n,0n,0n],0n,0n,0n);
 };
 assert(test(before,orig.shape,probe));
 assert(!test(after,fixed.shape,probe));
 assert(test(after,fixed.shape,fixed.shape.cone.o));
 assert(!test(after,fixed.shape,fixed.shape.cone.o+1n));
 const delta=Number(orig.low-fixed.low)/Number(scale);
 return {oldLowerExcessUm:Number(orig.low-ref.outer[1])/Number(scale),lowerShiftUm:delta,
  oldUpperVsJsUm:orig.nominalDelta,newUpperVsJsUm:fixed.nominalDelta};
}

const matrix=JSON.parse(readFileSync('docs/migracao-rust/inventario/fe9df17/F5-PAINEIS-DADOS.json','utf8'));
const requests=surface();
const checked=[];
const controls=[];
for(const {id} of matrix.pending.filter(r=>r.id.startsWith('surface-rough-'))){
 const {p}=requests.find(r=>r.id===id).input;
 if(p.tool==='tapered-ball'){
  assert.equal(p.taperAngle,4.18);
  assert.equal(p.diameter,2);
  assert.equal(p.flute,10);
  checked.push({id,measurement:radialControl(p)});
 }else{
  assert(['ball','flat'].includes(p.tool));
  assert.deepEqual(structuredClone(before.shape(p)),structuredClone(after.shape(p)));
  controls.push(id);
 }
}
assert.equal(checked.length,4);
assert.equal(controls.length,8);
assert(checked.every(r=>r.measurement.lowerShiftUm===checked[0].measurement.lowerShiftUm));
console.log(JSON.stringify({archive:hash(archive),corrected:hash(corrected),samples,previous,revised,
 contactUm:Number(contact)/Number(small),cones:checked.length,otherTools:controls.length,probe:checked[0].measurement},null,2));
