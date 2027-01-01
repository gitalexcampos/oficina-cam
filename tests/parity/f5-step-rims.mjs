// @ts-check
// Run the original three handlers with a live STEP source and canvas frames.
// Send the two Rust probes the input events, never the hits or hole geometry.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
import {projectViewDirection} from '../../src/ui/view-cube.js';
import {pickDrillingProfile} from '../../src/cam/2d/drilling.js';
import {stepProfilesForModel} from '../../src/importers/step-profiles.js';
import {syncAppFunction} from '../helpers/app-source.mjs';
import {scenarios} from './f5/step-holes-panel.mjs';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--quiet',base,'--','src','tests/auto','tests/fixtures','tests/helpers']);
const native=resolve('native/ui/target/debug/examples/step_rims.exe');
const dir=resolve('artifacts/131/step-rims-01');
const web=await import(pathToFileURL(resolve(dir,'step_rims_web.js')).href);
web.initSync({module:readFileSync(resolve(dir,'step_rims_web_bg.wasm'))});
const script=['profileNearestPoint','addDrillHole','pickDrillAt'].map(syncAppFunction).join('\n');
const top=Math.PI/2;
const straight=[0,top,0,1];
const errors=new Map();
const hash=createHash('sha256');
let cases=0;
let events=0;

function projection([w,d],bounds,[yaw,pitch,roll,zoom]){
 const raw=([x,y,z])=>projectViewDirection([x-w/2,y-d/2,z],yaw,pitch,roll);
 const points=bounds.map(raw);
 const [a,b]=[0,1].map(i=>Math.min(...points.map(p=>p[i])));
 const [c,dMax]=[0,1].map(i=>Math.max(...points.map(p=>p[i])));
 const scale=Math.min(880/(c-a||1),595/(dMax-b||1))*zoom;
 return point=>{
  const [x,y,z]=raw(point);
  return [487+(x-(a+c)/2)*scale,321+(y-(b+dMax)/2)*scale,z];
 };
}

function compare({request,id}){
 const {model,originalModel,projectSource}=request;
 const [w,d,h]=model.size;
 const bounds=[0,w].flatMap(x=>[0,d].flatMap(y=>[0,-h].map(z=>[x,y,z])));
 const circles=stepProfilesForModel(projectSource,originalModel,model).filter(p=>p.circle);
 const rim=circles.find(p=>Math.abs(p.z)<1e-6);
 assert(rim,id);
 const {center}=rim.circle;
 const [first]=rim.points;
 const seam=first.map((n,i)=>(n+rim.points.at(-1)[i])/2);
 const clicks=[];
 const push=(point,view=straight,absent=false)=>{
  const [x,y]=projection(model.size,bounds,view)([...point,rim.z]);
  clicks.push({seed:[x,y],view,absent});
 };
 push(first,straight,true);
 push(first,[0,top-1.1e-6,0,1]);
 push(center);
 push([0,0]);
 push(seam);
 push(first,[.7,top-.9e-6,.21,1.1]);
 push(first,[.1,top,.3,1.2]);
 push(seam);
 const project=projection(model.size,bounds,straight);
 const [u,v]=project([...center,rim.z]);
 const [x,y]=project([...first,rim.z]);
 const length=Math.hypot(x-u,y-v);
 for(const delta of [10.000001,9.999999]){
  clicks.push({seed:[x+delta*(x-u)/length,y+delta*(y-v)/length],view:straight});
 }
 if(id==='step-holes-through'){
  const lower=rim.points.reduce((a,b)=>a[1]<b[1]?a:b);
  push([lower[0],lower[1]/2+.04],[0,top,0,.12]);
 }
 const confirmed={checked:true};
 const result=[];
 const context=vm.createContext({model,originalModel,projectSource,stepProfilesForModel,pickDrillingProfile,
  operation:'bore',drillHoles:[],DRILL_MAX_HOLES:1000,$:()=>confirmed,invalidate(){},
  status(message,kind){
   assert.equal(kind,'error');
   context.failure=message;
  }});
 vm.runInContext(script,context);
 for(const click of clicks){
  context.failure=null;
  context.pitch=click.view[1];
  context.faceProjection=click.absent?null:projection(model.size,bounds,click.view);
  context.pickDrillAt(...click.seed);
  if(context.failure)errors.set(context.failure,1+(errors.get(context.failure)??0));
  result.push({error:context.failure,holes:JSON.parse(JSON.stringify(context.drillHoles)),confirmed:confirmed.checked});
 }
 assert.deepEqual(result.slice(0,10).map(r=>r.holes.length),[0,0,0,0,1,0,1,0,0,1],id);
 assert(result.slice(0,4).every(r=>r.error&&r.confirmed));
 assert(result.slice(4,8).every(r=>!r.error&&!r.confirmed));
 assert.match(result[8].error,/Clique na aresta/);
 assert.equal(result[9].holes[0].z,rim.z);
 if(clicks.length===11)assert.match(result[10].error,/mais de um perfil/);
 const p={...request.p,operation:'bore',tool:'flat',pilotDiameter:5,blankConfirmed:true};
 const input=JSON.stringify({request:{...request,p},bounds,clicks});
 const out=execFileSync(native,[],{input:input+'\n',encoding:'utf8'});
 assert.deepEqual(JSON.parse(out),result,id+' Windows');
 assert.deepEqual(JSON.parse(web.inspect(input)),result,id+' WASM');
 hash.update(id).update(input).update(JSON.stringify(result));
 cases++;
 events+=clicks.length;
}
for(const row of await scenarios())compare(row);
assert.equal(errors.size,4);
console.log(JSON.stringify({cases,events,errors:Object.fromEntries(errors),sha256:hash.digest('hex')}));
