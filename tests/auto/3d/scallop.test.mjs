import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {generate,gcode,resolveOrigin} from '../../../src/cam/engine.js';
import {translateText,DEFAULT_LANGUAGE} from '../../../src/i18n/i18n.js';
import {motionPlan,Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {applyLocalLinks} from '../../../src/cam/local-links.js';
import {createFixtureObstacles} from '../../../src/safety/fixture-obstacles.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

function board(curved=false){
 const triangles=[],size=[21,14,4];
 const at=(x,y)=>[x,y,curved?.55*Math.cos((x-8)*Math.PI/8)-.65:-.1];
 for(let y=0;y<12;y++)for(let x=0;x<16;x++){
  const a=at(x,y),b=at(x+1,y),c=at(x+1,y+1),d=at(x,y+1);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 // The reference face at Z0 defines the stock-top datum away from the test.
 triangles.push([20,14,0,21,14,0,20,14,-4]);
 return {size,triangles};
}
const p={operation:'scallop',tool:'ball',diameter:2,flute:12,reach:26,step:.5,depth:.5,feed:800,plunge:150,rpm:15000,
 safe:4,top:.15,marginX:0,marginY:0,direction:'x',originRef:'model',originZ:'model-top',resolution:.25,
 meshTolerance:.05,meshMode:'adaptive',pathControl:'continuous',allowance:0,zPrecleared:true,limitTopRef:'stock-top',
 limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',zRegion:[[0,0],[16,12]],
 scallopHeight:.06,zSlopeMin:0,zSlopeMax:45};
const flat=board(),curve=board(true),plane=generate(flat,p),curved=generate(curve,p);
const original=generate(curve,p,undefined,{scallopLocalLinks:false}),machine=defaultMachineProfile();
assert.deepEqual(curved.paths,original.paths);
assert.deepEqual(curved.scallop,original.scallop);
assert.ok(curved.links.localRetracts>0&&simulationTimingSummary(curved,machine).duration<simulationTimingSummary(original,machine).duration);
assert.equal(curved.pathRetractHeights[0],p.safe);
assert.equal(curved.pathEntryHeights[0],p.safe);

// A diagonal cleared at depth still leaves stock inside the Mach3 rapid's
// possible dog-leg. A nearby clamp and wider assembly also constrain links.
const linkModel={size:[20,20,8],triangles:[]};
const lowStart=[5,5,-4],lowEnd=[14,14,-4];
function linkFixture(rows,params={},obstacles=null){
 const options={...p,top:0,...params},origin=resolveOrigin(linkModel.size,options);
 return applyLocalLinks(linkModel,{p:options,origin,paths:rows},undefined,null,obstacles);
}
const diagonal=linkFixture([[lowStart,lowEnd],[lowStart,[6,6,-4]]]);
assert.ok(diagonal.pathRetractHeights[1]>=.5,'uncut stock along a dog-leg raises the rapid despite a cleared diagonal');
const trench=[];
for(let i=0;i<=16;i++){
 const y=7+i*.25;
 trench.push(i%2?[[16,y,-4],[4,y,-4]]:[[4,y,-4],[16,y,-4]]);
}
trench.push([[7,9,-4],[13,9,-4]],[[7,9,-4],[13,9,-4]]);
assert.ok(linkFixture(trench).pathRetractHeights.at(-1)<-2);
assert.ok(linkFixture(trench,{flute:1,shankDiameter:8}).pathRetractHeights.at(-1)>=-.5);
assert.ok(linkFixture(trench,{flute:1,reach:1,holderDiameter:8,holderLength:5}).pathRetractHeights.at(-1)>=-.5);
const clampPaths=[[[3,4,-1],[6,4,-1]],[[13,4,-1],[15,4,-1]]],clamp=createFixtureObstacles(
 [{id:'transfer-clamp',name:'Clamp',type:'box',x:10,y:4,z:0,width:2,depth:2,height:3}],{...p,top:0});
const obstructed=linkFixture(clampPaths,{},clamp);
assert.equal(obstructed.links.fixtureRetracts,1);
assert.equal(obstructed.pathRetractHeights[1],p.safe);
assert.equal(obstructed.pathEntryHeights[1],p.safe);
assert.ok(plane.scallop.p95<.06,'flat reference follows the ball sagitta');
assert.ok(curved.scallop.p95<.065,'moderate curvature preserves the bulk of the target: '+curved.scallop.p95);
assert.equal(curved.scallop.covered,curved.scallop.samples);
assert.ok(curved.paths.flat().some(point=>point[2]<-.2));
const tighter=generate(curve,{...p,scallopHeight:.03});
assert.ok(tighter.scallop.p95<curved.scallop.p95);
assert.throws(()=>generate(flat,{...p,zPrecleared:false}),/Região já desbastada/);
assert.throws(()=>generate(flat,{...p,tool:'flat'}),/fresa esférica/);
assert.throws(()=>generate(flat,{...p,scallopHeight:0}),/Altura de crista inválida/);
assert.throws(()=>generate(flat,{...p,zSlopeMin:10}),/faixa de inclinação/);
const shortShank=generate(curve,{...p,flute:.2,shankDiameter:35});
assert.ok(shortShank.scallop.checkedShank&&shortShank.scallop.omitted>curved.scallop.omitted);
assert.ok(shortShank.scallop.covered<curved.scallop.covered);
assert.throws(()=>generate(curve,{...p,flute:.2,reach:.2},undefined,{machine:{holderDiameter:35,holderLength:10}}),/folga|comprimento|Nenhuma passada/i);
assert.throws(()=>generate(flat,p,undefined,{fixtures:[{id:'clamp',name:'Fixture',type:'box',x:8,y:2,z:-.1,width:2,depth:4,height:1}]}),/fixador/i);

// The cutter's axis must avoid a sub-grid excluded strip even where two
// selected boundaries are narrower than one sampling cell.
const left=flat.triangles.slice(0,-1).map((_,i)=>i).filter(i=>i%32<14);
const right=flat.triangles.slice(0,-1).map((_,i)=>i).filter(i=>i%32>=16);
const split=generate(flat,{...p,zRegion:undefined,areaMode:'faces',areaFaces:[...left,...right]});
assert.ok(split.paths.every(row=>row.every(([x])=>x<7)||row.every(([x])=>x>8)));
const cavity={loops:[[[1,1],[15,1],[15,11],[1,11]],[[6,4],[10,4],[10,8],[6,8]]],
 bounds:{min:[1,1],max:[15,11]},seed:[3,3],planeZ:0};
const island=generate(flat,{...p,zRegion:undefined,areaMode:'cavity',areaCavities:[cavity]});
for(const row of island.paths)for(let k=1;k<row.length;k++)for(const t of [0,.25,.5,.75,1]){
 const [x,y]=row[k].map((v,i)=>row[k-1][i]+t*(v-row[k-1][i]));
 assert.ok(x>=1&&x<=15&&y>=1&&y<=11&&!(x>6&&x<10&&y>4&&y<8));
}
const nc=gcode(curved,{postProcessor:'mach3'});
assert.match(nc,/G54 G64/);
assert.deepEqual(ncMotionRecords(nc.split('\n')).moves.map(move=>move.slice(0,4)),motionPlan(curved).segments.map(({kind,b})=>[
 kind==='rapid'?'G0':'G1',...b.map(n=>Number(n.toFixed(3)))
]));
const simulation=new Simulation(curved);
assert.ok(simulation.advance(simulation.plan.duration,100000,Infinity)&&simulation.stock.removed>0);
const originalSimulation=new Simulation(original);
assert.ok(originalSimulation.advance(originalSimulation.plan.duration,100000,Infinity));
assert.ok(simulation.stock.heights.every((z,i)=>Math.abs(z-originalSimulation.stock.heights[i])<1e-10));
const state={name:'Crista constante — superfície curva',modelName:'Superfície curva.stl',originalModel:curve,
 rotation:[0,0,0],setup:{top:p.top},draft:{parameters:p,toolNumber:2},operations:[{id:1,name:'Crista Constante',toolNumber:2,parameters:p}],tools:[]};
const saved=serializeProject(state),reopened=parseProject(saved);
assert.deepEqual(generate(reopened.originalModel,reopened.operations[0].parameters).paths,curved.paths);

const app=fs.readFileSync('src/app/app.js','utf8');
const first=app.indexOf('function scallopStatusText('),end=app.indexOf('function renderProgram(',first);
const status=vm.runInNewContext(app.slice(first,end)+'\nscallopStatusText',{})(curved.scallop);
assert.equal(DEFAULT_LANGUAGE,'en');
for(const lang of ['en','es']){
 assert.notEqual(translateText('Crista Constante',lang),'Crista Constante');
 assert.notEqual(translateText('Altura de crista-alvo · mm',lang),'Altura de crista-alvo · mm');
 assert.doesNotMatch(translateText(status,lang),/Estimativa da crista|Amostras na meta|Há regiões|Haste ou/);
 assert.notEqual(translateText('A Crista Constante exige um modelo 3D e uma fresa esférica.',lang),'A Crista Constante exige um modelo 3D e uma fresa esférica.');
}
if(process.env.SCALLOP_OUTPUT){
 const folder=process.env.SCALLOP_OUTPUT;
 fs.mkdirSync(folder,{recursive:true});
 fs.writeFileSync(folder+'/Superficie-Curva-Scallop.ofcam',saved);
 fs.writeFileSync(folder+'/referencias.json',JSON.stringify({
  flat:{mesh:flat,paths:plane.paths,summary:plane.scallop},
  curved:{mesh:curve,paths:curved.paths,summary:curved.scallop},
  tighter:tighter.scallop
 }));
}
const compact=r=>({p95:r.scallop.p95,max:r.scallop.max,coverage:r.scallop.covered/r.scallop.samples,atTarget:r.scallop.atTarget/r.scallop.samples});
console.log('Scallop:',{plane:compact(plane),curved:compact(curved),tighter:compact(tighter)});
console.log('PASS: scallop sweep, flat and curved targets, disconnected areas and island, assembly, fixture, simulation and Mach3, persistence and translations.');
