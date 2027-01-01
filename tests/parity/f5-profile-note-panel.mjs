// @ts-check
// The primary worker error must reach the panel in all ten languages.
// Retain independent verification of the three former supplemental notices.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {closedProfileSeed,resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {createClosedContourGeometry} from '../../src/cam/3d/cavity.js';
import {translateText} from '../../src/i18n/i18n.js';
import {cases} from './f5/profile-extra.mjs';
import {scenarios as blocked} from './f5/blocked-panel.mjs';

const dir='docs/migracao-rust/inventario/fe9df17/';
const read=name=>JSON.parse(readFileSync(dir+'F5-'+name+'-DADOS.json','utf8'));
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const source=readFileSync('src/cam/2d/profile-2d.js','utf8').replaceAll('\r\n','\n');
const begin=source.indexOf('function profileCirclePoints(');
const end=source.indexOf('\n\n',begin);
assert(begin>0&&end>begin);
const sample=runInNewContext('('+source.slice(begin,end)+')');
const rows=cases();
assert.equal(hash(rows),read('PREPARACAO').profile.sha256);
const observations=read('PARES').observations;
const inputs=rows.filter(r=>observations.find(o=>o.id===r.id)?.first?.gap===-1);
assert.deepEqual(inputs.map(r=>r.id),['crossing','tangent','nested'].map(k=>'profile-extra-'+k));
const label='profile-refusal-note';
const hidden=[{field:label,text:null},{disabled:label}];
const noOutput=[{invalidated:true},{disabled:'edit'}];

// Compare the first reported vertex with every edge of the actual selected
// polygon in exact binary64 units. Query every prior chord in original order.
function verify({id,input,error}){
 const obs=observations.find(o=>o.id===id);
 assert.equal(hash({id,input,error}),obs.sha256);
 const {source:owner,edge,gap}=obs.first;
 assert.equal(edge,0);
 assert.equal(gap,-1);
 const {profiles}=resolveProfileGeometry(input.model,input.p);
 const geometry=profiles.map(({loop})=>createClosedContourGeometry(loop.slice(0,-1),closedProfileSeed(loop),true,{}));
 const unit=([x,y])=>[BigInt(x*2**52),BigInt(y*2**52)];
 let calls=0;
 for(let i=0;i<=owner;i++){
  const c=profiles[i].circle;
  const ring=sample({center:c.center,radius:c.radius+(input.p.diameter/2+.004)});
  assert.equal(ring.length-1,obs.sampledEdges[i]);
  const neighbor=geometry[1-i];
  for(let j=0;j<(i===owner?1:ring.length-1);j++){
   const v=neighbor.segmentClearance(ring[j],ring[j+1]);
   calls++;
   if(i!==owner){assert(v>=obs.threshold);continue}
   assert.equal(v,gap);
   const [x,y]=unit(ring[0]);
   const points=profiles[1-i].loop.map(unit);
   let side=0;
   for(const [k,[a,b]] of points.slice(1).entries()){
    const [u,v]=points[k];
    const det=(a-u)*(y-v)-(b-v)*(x-u);
    assert(det!==0n);
    const direction=det<0n?-1:1;
    if(!side)side=direction;
    assert.equal(direction,side);
   }
   assert.equal(points.length-1,obs.sourceEdges[1-i]);
  }
 }
 assert.equal(calls,obs.calls);
}
export function scenarios(){
 const controls=blocked().filter(row=>row.id.startsWith('profile-extra-'));
 assert.equal(controls.length,19);
 const result=[];
 for(const row of controls){
  const example=rows.find(v=>v.id===row.id);
  assert.deepEqual(row.request,example.input);
  if(!example.error){
   assert.equal(row.steps[1].error,'unsupported planar context');
   result.push({...row,steps:[...row.steps,...hidden]});
   continue;
  }
  const observation=observations.find(o=>o.id===row.id);
  assert(observation.first);
  if(inputs.includes(example))verify(example);
  for(const locale of ['pt','en','es','de','it','fr','ru','tr','pl','zh-TW']){
   const text=translateText(example.error,locale);
   if(locale!=='pt')assert.notEqual(text,example.error);
   const reject=[{error:text},{visible:'operation-error'},...hidden,...noOutput];
   const steps=[...hidden,{click:'calculate',interrupt:true},...reject,
    {key:'feed',type:'1199'},...noOutput,{click:'calculate'},...reject,
    {restart:true},...noOutput,{click:'calculate'},...reject];
   result.push({...row,id:example.id+'-'+locale,locale,steps});
  }
 }
 assert.equal(result.length,100);
 return result;
}
