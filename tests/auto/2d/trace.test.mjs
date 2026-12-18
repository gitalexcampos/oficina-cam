import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {serializeToolLibrary,parseToolLibrary} from '../../../src/tools/tool-library.js';
import {createProgram,programGcode,toolSignature} from '../../../src/postprocessors/program.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

const raw=fs.readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));
assert.deepEqual(model.size,[37,17,3]);
const ids=dxfPaths(model.dxf).map(path=>path.id);
assert.deepEqual(dxfPaths(model.dxf).map(path=>path.kind),['open','open','closed','open']);
const tool={id:'v60',name:'V 60°',toolNumber:21,tool:'vbit',diameter:6,tipDiameter:0,vAngle:60,flute:6,reach:12,flutes:2,feed:600,plunge:120,rpm:12000,notes:''};
assert.deepEqual(parseToolLibrary(serializeToolLibrary([tool])),[tool]);
const setup={top:1,marginX:3,marginY:3,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0};
const p={...setup,...tool,operation:'trace',dxfProfileIds:ids,areaMode:'dxf-profile',direction:'x',resolution:.2,depth:.5,safe:6,allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const result=generate(model,p);
const [line,arc,loop,chain]=result.paths;
assert.deepEqual(line,[[2,0,.5],[22,0,.5]]);
assert.deepEqual(arc[0],[37,1,.5]);assert.ok(Math.abs(arc.at(-1)[0]-27)<1e-8);
for(const [x,y,z] of arc){assert.ok(Math.abs(Math.hypot(x-32,y-1)-5)<1e-8);assert.equal(z,.5);}
assert.ok(arc.some(pt=>pt[1]>5.99));
assert.deepEqual(loop[0],loop.at(-1));assert.equal(loop.length,5);
assert.deepEqual(chain,[[20,11,.5],[25,15,.5],[30,11,.5],[35,17,.5]]);
assert.deepEqual(generate(model,{...p,dxfProfileIds:[ids[1]]}).paths,[arc]);
assert.deepEqual(generate(model,{...p,tool:'flat'}).paths,result.paths);
const segment=generate(model,{...p,dxfProfileIds:['s6']});
assert.deepEqual(segment.paths,[[[25,15,.5],[20,11,.5]]]);
assert.throws(()=>generate(model,{...p,dxfProfileIds:[6,'s6']}));
const bounded=generate(model,{...p,limitTopOffset:-.2});
assert.equal(new Simulation(bounded).stock.top,p.top);
const fixtureLF=raw.replace(/\r\n/g,'\n');
const inchLine=fixtureLF.slice(0,fixtureLF.indexOf('ENTITIES')+8).replace('$INSUNITS\n70\n4','$INSUNITS\n70\n1')+'\n0\nLINE\n10\n0\n20\n0\n11\n1\n21\n0\n0\nENDSEC\n0\nEOF\n';
const inch=dxfStockModel(prepareDXFDrawing(readDXF(inchLine),{unit:'in',thickness:3,name:'inch.dxf'}));
assert.deepEqual(generate(inch,{...p,dxfProfileIds:[0]}).paths,[[[0,0,.5],[25.4,0,.5]]]);
for(const changes of [{depth:7},{vAngle:0},{tipDiameter:6},{tipDiameter:-1},{depth:2,flute:1},{vAngle:150,depth:1},{dxfProfileIds:[]},{dxfProfileIds:[99]},{safe:1},{depth:5}]){
 assert.throws(()=>generate(model,{...p,...changes}));
}
const plan=motionPlan(result),nc=gcode(result),moves=ncMotionRecords(nc.split('\n')).moves;
assert.equal(plan.segments.length,moves.length);
for(const [i,s] of plan.segments.entries()){
 const [mode,x,y,z]=moves[i];assert.equal(mode==='G0',s.kind==='rapid');
 fromWork([x,y,z],result.origin).forEach((v,k)=>assert.ok(Math.abs(v-s.b[k])<1e-8));
 if(s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1]))assert.equal(Math.min(s.a[2],s.b[2]),p.safe);
}
assert.equal(plan.segments.filter(s=>s.kind==='plunge').length,4);
for(const tipDiameter of [0,.4]){
 const params={...p,tipDiameter},r=generate(model,params),sim=new Simulation(r,{quality:'finish'});
 while(!sim.advance(sim.plan.duration,100000,Infinity)){}
 const width=tipDiameter+2*p.depth*Math.tan(Math.PI/6);
 assert.ok(Math.abs(2*cutterProfile(params).radiusAtHeight(p.depth)-width)<1e-8);
 const {x0,y0,nx,ny,dx,dy,heights}=sim.stock,col=Math.floor((12-x0)/dx);
 const cut=Array.from({length:ny},(_,j)=>({y:y0+(j+.5)*dy,z:heights[j*nx+col]})).filter(v=>Math.abs(v.y)<2&&v.z<p.top);
 assert.ok(Math.abs(cut.length*dy-width)<=dy+1e-8);
 for(const {y,z} of cut)assert.ok(Math.abs(z-(.5+Math.max(0,Math.abs(y)-tipDiameter/2)/Math.tan(Math.PI/6)))<1e-6);
 assert.equal(heights[Math.floor((4-y0)/dy)*nx+Math.floor((24-x0)/dx)],p.top);
}
const state={name:'Ensaio Trace',modelName:'trace.dxf',originalModel:model,rotation:[0,0,0],setup,draft:{parameters:p,toolNumber:21},operations:[{id:1,name:'Gravação em Linha',toolNumber:21,parameters:p}],tools:[tool]};
const saved=serializeProject(state),loaded=parseProject(saved);
const legacyTrace=JSON.parse(saved);legacyTrace.version=11;
assert.deepEqual(parseProject(JSON.stringify(legacyTrace)),loaded);
assert.deepEqual(generate(loaded.originalModel,loaded.operations[0].parameters).paths,result.paths);
const picked=parseProject(serializeProject({...state,operations:[{...state.operations[0],parameters:segment.p}]}));
assert.deepEqual(generate(picked.originalModel,picked.operations[0].parameters).paths,segment.paths);
loaded.operations[0].parameters.depth=.8;
loaded.operations[0].parameters.dxfProfileIds=[ids[0]];
const edited=parseProject(serializeProject(loaded));
assert.deepEqual(generate(edited.originalModel,edited.operations[0].parameters).paths,[[[2,0,p.top-.8],[22,0,p.top-.8]]]);
assert.notEqual(toolSignature(tool),toolSignature({...tool,tipDiameter:.4}));
const program=programGcode(createProgram([{result,toolNumber:21,name:'Gravação em Linha'}]));
assert.match(program,/GRAVACAO EM LINHA/);
if(process.env.TRACE_DELIVERY){
 fs.writeFileSync(process.env.TRACE_DELIVERY+'/Exemplo-Trace.ofcam',saved);
 fs.writeFileSync(process.env.TRACE_DELIVERY+'/Trace-Mach3.nc',program);
}
console.log('PASS: DXF centerlines, topology, metric scale, stock-relative depth, limits, safe rapids, Mach3 parity, V and flat-tip groove widths, library and editable project round trips.');
