import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {syncAppFunction} from '../../helpers/app-source.mjs';
import {generate,gcode} from '../../../src/cam/engine.js';
import {leadGeometryKey,leadPositionRefs} from '../../../src/cam/leads/options.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {verifiedProfileLines} from '../../../src/cam/2d/profile-lines.js';
import {drawContourLines,flipProfileArrow,hitLineArrow,profileLineSources,selectContourLine} from '../../../src/ui/profile-line-ui.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';

// Floor of an 8 mm wide through slot. Both long edges point towards +X.
const model={size:[30,20,10],triangles:[]};
const quad=(a,b,c,d)=>model.triangles.push([...a,...b,...c],[...a,...c,...d]);
const section=[[6,-3],[14,-3],[14,0],[20,0],[20,-10],[0,-10],[0,0],[6,0]];
for(const [i,a] of section.entries()){
 const b=section[(i+1)%section.length];
 quad([0,...a],[30,...a],[30,...b],[0,...b]);
}
for(const x of [0,30])for(const indices of [[5,6,7,0],[4,1,2,3],[5,0,1,4]])
 quad(...(x?indices.reverse():indices).map(i=>[x,...section[i]]));
const lines=modelContourLines(model).filter(l=>l.a[2]===-3&&l.b[0]===30&&l.a[0]===0);
const base={operation:'profile2d',areaMode:'model-lines',tool:'flat',profileLines:lines,profileLineSide:'left',
 diameter:6.35,flute:12,reach:25,flutes:2,step:2,resolution:.15,meshMode:'adaptive',meshTolerance:.1,
 feed:1200,plunge:300,rpm:15000,safe:10,depth:1.5,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,
 direction:'x',originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',
 limitBottomRef:'custom',limitBottomOffset:-3,profileRampAngle:5,profilePassMode:'multiple'};
const inverted=flipProfileArrow(lines,lines[1].id),flipped={...base,profileLines:inverted};
const plan=(p,view=model)=>generate(view,p,null,{profileLineSources:profileLineSources(view,p,p.profileLines)});
const project=([x,y,z])=>[x*10,y*10+z*5,z-.5*y];
function preview(p){
 const shifts=[],angles=[];
 const ctx=new Proxy({rotate:a=>angles.push(a)},{get:(o,k)=>o[k]??(()=>{})});
 const arrows=drawContourLines(ctx,model,{},project,(a,b,color)=>{
  if(color==='#ffcf60')shifts.push(a[1]);
 },true,p.profileLines,p,-3);
 return {arrows,shifts,angles};
}

test('Profile arrows · the preview, ramp and cut agree, only the selected side changes',()=>{
 const {arrows,angles,shifts}=preview(flipped);
 assert.deepEqual(shifts,[9.175,10.825]);
 assert.deepEqual(angles,[0,Math.PI]);
 assert.equal(hitLineArrow(arrows,150,125).id,lines[1].id);
 assert.equal(hitLineArrow(arrows,100,125),null);
 assert.deepEqual(selectContourLine(model,{},project,100,125,inverted),[lines[0]]);
 assert.equal(inverted[0],lines[0]);
 assert.deepEqual(flipProfileArrow(inverted,lines[1].id),lines);
 assert.deepEqual(profileLineSources(model,base,inverted),lines);
 const original=plan(base),changed=plan(flipped);
 assert.deepEqual(changed.paths.slice(0,4),original.paths.slice(0,4));
 assert.deepEqual(changed.paths.slice(4),original.paths.slice(4).map(row=>row.map(([x,,z])=>[x,10.825,z])));
 assert.deepEqual(changed.pathRampEnds,original.pathRampEnds);
 assert.deepEqual(preview({...flipped,profileLineSide:'right'}).shifts,[2.825,17.175]);
 assert.deepEqual(preview({...base,profileLineSide:'center'}).arrows,[]);
 const restored=parseProject(serializeProject({name:'Slot',originalModel:model,tools:[],draft:{parameters:flipped,toolNumber:1},
  operations:[{id:1,name:'Slot',parameters:flipped,toolNumber:1}]}));
 assert.deepEqual(restored.draft.parameters.profileLines,inverted);
 assert.equal(gcode(plan(restored.operations[0].parameters,restored.originalModel)),gcode(changed));
});

test('Profile arrows · automatic leads follow the physical waste side in both travel directions',()=>{
 for(const reverse of [false,true]){
  const leads={enabled:true,reverse,in:{radius:.4,angle:90}};
  const before=plan({...base,leads}),after=plan({...flipped,leads});
  const xz=result=>result.paths.map(row=>row.map(([x,,z])=>[x,z]));
  assert.deepEqual(xz(after),xz(before));
  const second=after.paths.slice(after.paths.length/2);
  assert.ok(second[0][0][1]<10.825&&second.at(-1).at(-1)[1]<10.825);
  assert.ok(second.flat().every(q=>q[1]<=10.825+1e-9));
 }
});

test('Profile arrows · editor retains picked lead vertices, invalidates paths and never revives stale references',()=>{
 let leads={enabled:true,entry:{mode:'required',kind:'vertex',x:30,y:14,id:leadGeometryKey(base)}};
 const c={model,originalModel:model,projectSource:null,operation:'profile2d',profileLines:lines,profileArrows:preview(base).arrows,
  $:id=>({value:id==='tool'?'flat':'model-lines'}),pickingProfileTabs:false,
  hitLineArrow,profileLineSources,flipProfileArrow,leadGeometryKey,leadPositionRefs,result:plan(base),
  leadUI:{picking:()=>false,read:()=>structuredClone(leads),restore:value=>{leads=value;}},
  invalidate:()=>{c.result=null;},status:message=>assert.fail(message)};
 vm.runInNewContext(['lineSourceOptions','profileArrowAt','invertProfileArrow'].map(syncAppFunction).join('\n'),c);
 const click=()=>c.invertProfileArrow(c.profileArrowAt(150,125).id);
 click();
 assert.equal(c.result,null);
 assert.deepEqual(c.profileLines,inverted);
 assert.equal(leads.entry.id,leadGeometryKey(flipped));
 assert.equal(plan({...flipped,leads}).paths[4][0][0],30);
 click();
 assert.deepEqual(c.profileLines,lines);
 assert.equal(leads.entry.id,leadGeometryKey(base));
 leads.entry.id='review';
 click();
 assert.equal(leads.entry.id,'review');
 assert.throws(()=>plan({...flipped,leads}),/referência/);
});

test('Profile arrows · reject stale picks, displaced sources, curves and reversed special operations',()=>{
 const current=lines[1],reversed=inverted[1];
 const verify=(p,source=lines)=>verifiedProfileLines(model,p,{profileLineSources:source},-3);
 for(const bad of [{...reversed,a:[30,14+1e-9,-3]},{...reversed,id:lines[0].id},{...reversed,points:[reversed.a,reversed.b]}]){
  assert.throws(()=>profileLineSources(model,base,[bad]),/linha selecionada/);
  assert.throws(()=>verify({...base,profileLines:[bad]}),/linha selecionada/);
 }
 assert.throws(()=>verify(flipped,[lines[0],{...current,b:[29,14,-3]}]),/linha selecionada/);
 assert.throws(()=>verify(flipped,[...lines,current]),/linha selecionada/);
 assert.throws(()=>profileLineSources(model,{},inverted),/linha selecionada/);
 for(const change of [{operation:'trace'},{operation:'chamfer'},...['form','roundover','dovetail','t-slot','keyhole'].map(tool=>({tool}))]){
  const p={...flipped,...change};
  assert.deepEqual(preview(p).arrows,[]);
  assert.throws(()=>profileLineSources(model,p,inverted),/linha selecionada/);
  assert.throws(()=>verify({...p,profileLines:[reversed]}),/linha selecionada/);
 }
});

test('Open lines use the selected steep ramp, never a rounded axial plunge',()=>{
 const r=plan({...base,profileRampAngle:45});
 const [a,b]=r.paths[0];
 assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-(a[2]-b[2]))<1e-6);
 assert.throws(()=>plan({...base,profileRampAngle:90}));
 assert.throws(()=>plan({...base,profileRampAngle:89.9,depth:.05}),/rampa/i);
});
