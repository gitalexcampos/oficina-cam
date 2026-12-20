import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate,gcode,normalize,fromWork} from '../../../src/cam/engine.js';
import {drawingContourLines,roundoverLinePasses} from '../../../src/cam/2d/profile-lines.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {defaultRoundoverTools} from '../../../src/tools/tool-library.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {toolSignature} from '../../../src/postprocessors/program.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const [tool]=defaultRoundoverTools();
const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LINE',10,0,20,0,11,80,21,0,0,'CIRCLE',10,40,20,20,40,10,
 0,'CIRCLE',10,55,20,20,40,4,0,'ENDSEC',0,'EOF',''].join('\n');
const plate=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:6,name:'Borda.dxf'}));
const [circle,nearby]=dxfPaths(plate.dxf).filter(l=>l.kind==='closed').map(l=>l.id);
const box=normalize([0,-6].flatMap(z=>[[0,0,z,80,0,z,80,50,z],[0,0,z,80,50,z,0,50,z]]));
const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originZ:'stock-top',originRef:'stock',originPoint:0};
const base={...setup,...tool,libraryToolId:tool.id,depth:1,direction:'x',safe:6,resolution:.25,step:1,meshMode:'adaptive',meshTolerance:.04,allowance:0,
 limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'stock-top',limitBottomOffset:-tool.cornerRadius,pathControl:'continuous',areaMode:'dxf-profile'};
const profile={...base,operation:'profile2d',silhouetteSide:'inside',dxfProfileIds:[circle],
 profileWidth:0,profileRampAngle:3,profilePassMode:'multiple',profileTabs:false};
const trace={...base,operation:'trace',depth:tool.cornerRadius,dxfProfileIds:[0],limitBottomRef:'stock-bottom',limitBottomOffset:0};
const lines={...profile,areaMode:'model-lines',profileLineSide:'left',profileLines:[drawingContourLines(plate.dxf)[0]],dxfProfileIds:undefined};

function verify(parameters,name){
 const {toolNumber}=tool;
 const first=generate(plate,parameters);
 const saved=serializeProject({name,modelName:'Borda.dxf',originalModel:plate,rotation:[0,0,0],
  setup,draft:{parameters,toolNumber},operations:[{id:1,name,toolNumber,parameters}],tools:[tool]});
 const loaded=parseProject(saved),after=generate(loaded.originalModel,loaded.operations[0].parameters);
 assert.equal(toolSignature(after.p),toolSignature(parameters));
 assert.equal(loaded.operations[0].parameters.cornerRadius,tool.cornerRadius);
 assert.deepEqual(after.paths,first.paths);
 assert.deepEqual(gcode(after),gcode(first));
 const {segments}=motionPlan(after);
 for(const post of postProcessors){
  const nc=gcode(after,{postProcessor:post.id,language:'en'});
  const {moves}=ncMotionRecords(nc.split('\n'));
  assert.equal(moves.length,segments.length,post.id);
  for(const [i,[,x,y,z]] of moves.entries()){
   const dest=fromWork([x,y,z],after.origin);
   assert.ok(dest.every((v,k)=>Math.abs(v-segments[i].b[k])<=.000501),post.id+' #'+i);
   if(i&&z<0&&z<moves[i-1][3])assert.ok(x!==moves[i-1][1]||y!==moves[i-1][2],'no plunge in stock');
  }
 }
 if(process.env.ROUNDOVER_DEMOS)fs.writeFileSync(process.env.ROUNDOVER_DEMOS+'/'+name+'.ofcam',saved);
 return after;
}

test('Roundover · pointed tip on a circular edge, safe ramp and three posts',()=>{
 const r=verify(profile,'contorno');
 for(const [x,y] of r.paths.flat())assert.ok(Math.abs(Math.hypot(x-40,y-20)-10)<.001);
 assert.equal(r.paths.at(-1).at(-1)[2],-3.175);
 assert.ok(r.paths.length>=8);
});
test('Roundover · horizontal lines and centerline engraving, including partial depth',()=>{
 const r=verify(lines,'linha');
 assert.ok(r.paths.flat().every(pt=>pt[1]===0));
 const t=verify(trace,'trace');
 assert.ok(t.paths.flat().every(pt=>pt[1]===0));
 assert.equal(t.paths.at(-1).at(-1)[2],-3.175);
 const u=generate(plate,{...trace,depth:1.5,dxfProfileIds:[circle]});
 assert.equal(u.paths.at(-1).at(-1)[2],-1.5);
});
test('Roundover · a flat tip compensates only its own radius on either side',()=>{
 for(const sign of [-1,1]){
  const r=generate(plate,{...profile,diameter:8,cornerRadius:3,limitBottomOffset:-2,silhouetteSide:sign<0?'inside':'outside'});
  for(const [x,y] of r.paths.flat())assert.ok(Math.abs(Math.hypot(x-40,y-20)-(10+sign))<.006);
 }
 const outside=generate(box,{...profile,areaMode:'silhouette',silhouetteSide:'outside',dxfProfileIds:undefined});
 for(const [x,y] of outside.paths.flat())assert.ok(Math.min(Math.abs(x),Math.abs(y),Math.abs(x-80),Math.abs(y-50))<.01);
});
test('Roundover · a short partial cut cannot reach a distant edge',()=>{
 const shifted={profileOffsetEnabled:true,profileOffset:1,limitBottomOffset:-1};
 assert.throws(()=>generate(plate,{...lines,...shifted,profileLineSide:'right'}),/deslocamento da linha/);
 assert.throws(()=>generate(plate,{...profile,...shifted}),/não cabe/);
 assert.ok(generate(plate,{...lines,...shifted,profileOffset:.1,profileLineSide:'right'}).paths.length>0);
});
test('Roundover · long open vectors finish along the original chain without a call-stack overflow',()=>{
 const chain=Array.from({length:150000},(_,i)=>[i*.001,0]);
 const {paths}=roundoverLinePasses([chain],trace,{position:[0,0,0]},[-1]);
 assert.equal(paths[1].length,2*chain.length-1);
 assert.deepEqual(paths[1].at(-1),[0,0,-1]);
});
test('Roundover · invalid depths, tabs, widening, neighboring edges and incompatible strategies',()=>{
 for(const change of [{limitBottomOffset:-3.176},{limitTopOffset:-1},{profileTabs:true},{profileWidth:1},{limitBottomRef:'spoilboard'}]){
  assert.throws(()=>generate(plate,{...profile,...change}),/arredond|guias|sacrifício/i);
 }
 assert.throws(()=>generate(plate,{...profile,dxfProfileIds:[circle,nearby]}),/outra borda/);
 assert.throws(()=>generate(plate,{...trace,depth:3.176}),/arredondamento/);
 assert.throws(()=>generate(box,{...profile,operation:'parallel',areaMode:'stock'}),/incompatível/);
});
