// @ts-check
// Entries and exits, from tests/auto/2d/{leads,pocket-leads,trace,profile-2d}.test.mjs.
// Every family of the port against the reference, on the accepted cases of the
// other groups. The families whose leads are not in the port stay refused.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {contourIsolines,dxfPocketParameters} from '../../../src/cam/2d/contours-2d.js';
import {resolveProfileGeometry} from '../../../src/cam/2d/profile-2d.js';
import {checkedLeadParameters} from '../../../src/cam/leads/lead-motion.js';
import {leadGeometryKey} from '../../../src/cam/leads/options.js';
import {createPocketLeadPlan} from '../../../src/cam/leads/pocket-leads.js';
import {dxfTracePaths} from '../../../src/importers/dxf.js';
import {drawing} from './lines.mjs';
import {expectation} from './planar.mjs';

/** @typedef {Record<string,any>} Fields */
const suite=async name=>(await import('./'+name+'.mjs')).cases();
const plain=value=>JSON.parse(JSON.stringify(value));

/** @param {string} id @param {Fields} input @returns {Fields} */
function request(id,input){
 input=plain(input);
 let planned;
 try{
  planned=generate(structuredClone(input.model),structuredClone(input.p),undefined,input.job);
 }catch(e){
  if(!(e instanceof Error)||e instanceof TypeError||e instanceof ReferenceError)throw e;
  return {id,input,error:e.message};
 }
 const expected=expectation(planned);
 assert(expected.paths.length,id);
 if(planned.contours){
  const {wallClearance,...contours}=planned.contours;
  Object.assign(expected,{p:planned.p,contours,orientation:planned.orientation});
 }
 return {id,input,expected};
}

/** The original contours, where a position is picked. @param {Fields} input */
function chains({model,p}){
 if(p.operation==='contours2d')return dxfPocketParameters(model,p).areaCavities.map(({loops:[ring]})=>[...ring,ring[0]]);
 if(p.profileLines)return p.profileLines.map(l=>[l.a.slice(0,2),l.b.slice(0,2)]);
 if(p.operation==='trace')return p.dxfProfileIds.flatMap(id=>dxfTracePaths(model.dxf).byId.get(id).chains);
 return resolveProfileGeometry(model,{...p,profileOffsetEnabled:false}).loops;
}
const between=([ax,ay],[bx,by],t)=>({x:ax+(bx-ax)*t,y:ay+(by-ay)*t});

/** @param {number[][]} row @param {number} d @returns {Record<string,Fields>} */
function variants(row,d){
 const last=row.length-1,half=Math.floor(last/2);
 const start={...between(row[0],row[1],0),kind:'vertex'},end={...between(row[last],row[last-1],0),kind:'vertex'};
 const side={...between(row[half],row[half+1]??row[half-1],.37),kind:'edge'};
 const turn={length:d/4,radius:d/3,angle:90};
 return {
  auto:{},reverse:{reverse:true},
  ends:{entry:{mode:'preferred',...end},exit:{mode:'preferred',...side}},
  required:{entry:{mode:'required',...start},exit:{mode:'required',...end}},
  shape:{in:turn},
  shaped:{entry:{mode:'preferred',...side},exit:{mode:'preferred',...start},in:{...turn,vertical:.3},
   match:false,out:{radius:d/3,angle:180,side:'left'}},
  long:{in:{length:d*8,side:'right'},reverse:true},
  far:{entry:{mode:'required',x:-40,y:-40}},
 };
}

function randomizer(state){
 return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/2**32;};
}

/** Several openings, islands and a split, before contours-2d.js is complete. */
function openings(rows){
 const line=(...points)=>[0,'LWPOLYLINE',90,points.length,70,1,...points.flatMap(([x,y])=>[10,x,20,y])];
 const model=drawing([...line([0,0],[30,0],[30,20],[0,20]),...line([13,7],[17,7],[17,13],[13,13]),
  ...line([32,0],[50,0],[50,20],[44,20],[44,8],[32,8])]);
 const paths=[...dxfTracePaths(model.dxf).byId.values()].filter(path=>path.kind==='closed'&&path.parentId===undefined);
 const [ring,island,corner]=[0,13,32].map(x=>paths.find(path=>Math.min(...path.chains[0].map(q=>q[0]))===x).id);
 const base={operation:'contours2d',tool:'flat',diameter:3,step:1.2,resolution:.5,top:0,margin:0,safe:5,feed:800,plunge:120,
  rpm:12000,flute:10,reach:20,depth:1,allowance:.1,direction:'x',areaMode:'dxf-profile',dxfProfileIds:[ring,corner],
  dxfPocketIslands:[{id:ring,islands:[island]}],contourDepthMode:'fixed',contourDepth:2,limitBottomRef:'stock-bottom',meshTolerance:.1};
 const planning=dxfPocketParameters(model,base),geometry=createCavityGeometry(model,planning);
 const h=.5,nx=100,ny=40,round=q=>q.map(v=>Number(v.toFixed(3)));
 const layer=(z,wall)=>{
  const field=new Float64Array((nx+2)*(ny+2)),mask=new Uint8Array(field.length);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const q=[(x+.5)*h,(y+.5)*h],d=Math.min(geometry.query(q[0],q[1]).distance,wall?Math.abs(q[0]-24)-.5:Infinity);
   if(d<h)continue;
   field[(y+1)*(nx+2)+x+1]=d;
   mask[(y+1)*(nx+2)+x+1]=1;
  }
  const paths=[];
  for(const level of [2.4,3.6])for(const loop of contourIsolines(field,nx+2,ny+2,h,level))paths.push(loop.map(([x,y])=>[x,y,z]));
  return {h,x0:0,y0:0,nx,ny,gridX:0,gridY:0,z,pocketId:0,cutRadius:1.5,mask:mask.join(''),paths};
 };
 const layers=[layer(-1,false),layer(-2,true)],random=randomizer(17),seen=new Set();
 const pick=list=>list[Math.floor(random()*list.length)],real=(a,b)=>Number((a+random()*(b-a)).toFixed(3));
 const edges=planning.areaCavities.flatMap(({loops})=>loops.flatMap(loop=>loop.map((a,i)=>[a,loop[(i+1)%loop.length]])));
 const spot=()=>random()<.5?{x:real(0,50),y:real(0,20)}:{...between(...pick(edges),random()),kind:'edge'};
 const shape=()=>pick([{},{length:real(.1,1)},{radius:real(.1,1),angle:pick([45,90,180])},{length:.2,radius:.3,vertical:.2}]);
 for(let i=0;i<160;i++){
  const mode=()=>pick(['preferred','preferred','preferred','required']);
  const choice=()=>({mode:mode(),...spot(),additional:Array.from({length:pick([0,1,3])},spot)});
  const ends={...(random()<.9?{entry:choice()}:{}),...(random()<.4?{exit:choice()}:{})};
  const leads={enabled:true,...ends,in:shape(),match:random()<.6,out:shape()};
  const p=checkedLeadParameters(plain({...base,leads}),model),id='leads-openings-'+i;
  const input=plain({probe:'pocket-leads',model,p:{...p,originRef:'stock',originZ:'stock-top',originPoint:0},planning,layers});
  const plan=createPocketLeadPlan(p,model,planning),result={paths:[]};
  try{
   for(const {mask,...data} of structuredClone(layers)){
    const ready={...data,mask:Uint8Array.from(mask),area:data,nx:data.nx+2,pathArcs:data.paths.map(()=>[]),boundary:geometry,round};
    plan.prepare(ready);
    plan.layer(ready);
    result.paths.push(...ready.paths);
   }
   plan.finish(result);
  }catch(e){
   assert(e instanceof Error&&!(e instanceof TypeError),id);
   rows.push({id,input,error:e.message});
   seen.add(e.message);
   continue;
  }
  for(const key of ['pathRampEnds','requested'])if(JSON.stringify(result).includes(key))seen.add(key);
  rows.push({id,input,expected:result});
 }
 assert.equal(seen.size,4,[...seen].join());
}

export async function cases(){
 /** @type {Fields[]} */
 const rows=[];
 // One accepted case per operation, tool and area: turned off, malformed, and
 // active in an operation that has none or is not in the port yet.
 const samples=new Map();
 for(const name of ['setup','holes','planar','surface','pockets']){
  for(const row of await suite(name)){
   const {operation,tool,areaMode}=row.input.p??{},key=[operation,tool,areaMode].join(' ');
   if(row.expected&&!row.input.probe&&!samples.has(key))samples.set(key,row);
  }
 }
 const off={enabled:false,in:{length:-3,radius:'x'},entry:{mode:'nowhere'}},on={enabled:true,in:{length:1}};
 for(const {id,input,expected} of samples.values()){
  const {leads:ignored,...p}=input.p;
  const add=(name,leads,reply)=>rows.push({id:'leads-'+name+'-'+id,input:{...input,p:{...p,leads}},...reply});
  const message=leads=>{
   try{checkedLeadParameters({...p,leads},input.model);}
   catch(e){return /** @type {Error} */(e).message;}
   return null;
  };
  assert.deepEqual(plain(checkedLeadParameters({...p,leads:off},input.model)),plain(p),id);
  add('off',off,{expected});
  for(const [i,leads] of [null,{enabled:0},[],'off'].entries()){
   const error=message(leads);
   assert(error,id);
   add('malformed-'+i,leads,{error});
  }
  if(!['trace','profile2d','contours2d'].includes(p.operation))add('elsewhere',on,{error:message(on)??'UNSUPPORTED_OPERATION'});
 }
 const counts={};
 for(const name of ['planar','lines','closed','pockets'])for(const base of await suite(name)){
  const {p}=base.input;
  if(!base.expected||base.input.probe||!['trace','profile2d','contours2d'].includes(p.operation)||p.profilePassMode==='vertical')continue;
  const list=chains(base.input);
  for(const [key,leads] of Object.entries(variants(list[list.length-1],p.diameter))){
   const row=request('leads-'+key+'-'+base.id,{...base.input,p:{...p,leads:{enabled:true,...leads}}});
   const family=p.operation+(p.areaMode==='model-lines'?' lines':'');
   const count=counts[family]??={accepted:0,refused:0,met:0,ramps:0,lateral:0};
   count[row.expected?'accepted':'refused']++;
   count.met+=Number(!!row.expected?.leadMarkers?.some(m=>m.requested&&m.matched));
   count.ramps+=Number(!!row.expected?.pathRampEnds?.some(Boolean));
   count.lateral+=Number(!!row.expected?.lateralLeadProof);
   rows.push(row);
  }
 }
 for(const [family,{accepted,refused,met,ramps,lateral}] of Object.entries(counts)){
  assert(accepted>20&&refused>5&&met>5&&ramps>5,family);
  assert(family==='contours2d'||family==='profile2d'||lateral>0,family);
 }
 // A reference of another geometry, and a silhouette that joins two bodies.
 const closed=await suite('closed'),find=id=>closed.find(row=>row.id==='closed-'+id).input;
 const ell=find('ell-outside'),twins=find('twins-outside'),vertex={mode:'preferred',x:0,y:0,kind:'vertex'};
 for(const [key,base,patch,leads] of /** @type {[string,Fields,Fields,Fields][]} */([
  ['known',ell,{},{entry:{...vertex,id:leadGeometryKey(ell.p)}}],
  ['stale',ell,{},{entry:{...vertex,id:'1-2-3'}}],
  ['joined',twins,{diameter:20,step:8},{entry:vertex}],
  ['directed',ell,{profileDirection:'climb'},{reverse:true}],
  ['second',ell,{},{entry:{...vertex,additional:[{x:40,y:0}]}}],
  ['vertical',ell,{profilePassMode:'vertical'},{in:{length:1}}],
 ]))rows.push(request('leads-'+key,{...base,p:{...base.p,...patch,leads:{enabled:true,...leads}}}));
 assert.equal(rows.slice(-6).filter(row=>row.error).length,5);
 openings(rows);
 return rows;
}
