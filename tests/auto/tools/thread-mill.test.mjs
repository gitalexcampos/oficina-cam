import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultToolForOperation,defaultLibraryTools,parseToolLibrary,serializeToolLibrary,saveLibraryTool,validateLibraryTool} from '../../../src/tools/tool-library.js';
import {threadToolDefaults,validateThreadMill} from '../../../src/tools/thread-mill.js';
import {cutterProfile,isMillCompatible} from '../../../src/tools/cutter.js';
import {syncToolPresets,savePreset,presetProposal} from '../../../src/tools/preset-library.js';
import {componentGeometry,componentRadiusBetween} from '../../../src/safety/fixtures.js';
import {createStock,removeSweep,Simulation} from '../../../src/simulation/simulation.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {simulationToolBounds} from '../../../src/simulation/simulation-tool-view.js';
import {generateHoleMilling} from '../../../src/cam/2d/hole-milling.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';
import {I18N_TR} from '../../../src/i18n/i18n-tr.js';
import {I18N_PL} from '../../../src/i18n/i18n-pl.js';
import {I18N_HOLES_ERRORS} from '../../../src/i18n/holes-errors.js';

const single={...threadToolDefaults,name:'M6 / M8',toolNumber:19};
const multi={...single,threadTeeth:3,threadPitchMin:1.25,flute:3.7};
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
function near(a,b,tol=1e-7){assert.ok(Math.abs(a-b)<tol,a+' vs '+b);}

test('Thread mills are explicit library registrations. The fallback never rewrites existing tools.',()=>{
 const tools=defaultLibraryTools(),snapshot=structuredClone(tools);
 assert.deepEqual(defaultToolForOperation(tools,'thread'),{...threadToolDefaults,toolNumber:4});
 assert.deepEqual(tools,snapshot);
 const store=storage(),saved=saveLibraryTool(store,single);
 const parsed=parseToolLibrary(serializeToolLibrary([...tools,saved]));
 assert.deepEqual(defaultToolForOperation(parsed,'thread'),saved);
 assert.equal(defaultToolForOperation(parsed,'bore').tool,'flat');
 assert.equal(isMillCompatible(saved,'thread'),true);
 for(const op of ['bore','profile2d','parallel','trace','face','zContour','drill','scallop'])assert.equal(isMillCompatible(saved,op),false);
 assert.equal(isMillCompatible('flat','thread'),false);
 assert.equal(isMillCompatible('ball','bore'),false);
 const presets=syncToolPresets(store,[...tools,saved]);
 const item=presets.find(x=>x.toolId===saved.id);
 assert.deepEqual(Object.keys(item.operations),['thread']);
 const p={...saved,operation:'thread',libraryToolId:saved.id};
 assert.ok(presetProposal(item,p).blocked);
 const custom=savePreset(store,item,item.id);
 assert.deepEqual(presetProposal(custom,p).changes,{feed:300,plunge:100,rpm:12000});
 assert.ok(presetProposal(custom,{...p,threadPitchMax:1.5}).blocked);
 const bore=presetProposal(presets.find(x=>x.toolId===tools[0].id),{...tools[0],operation:'bore'});
 assert.deepEqual(Object.keys(bore.changes).sort(),['feed','plunge','rpm']);
});

test('The head, teeth, neck, shank and holder retain distinct axial envelopes',()=>{
 for(const p of [single,multi]){
  const validated=validateThreadMill(p,1.25);
  const {components}=componentGeometry({...p,holderDiameter:20,holderLength:16});
  const profile=cutterProfile(p);
  near(validated.firstTooth,.6);
  assert.equal(profile.axialIntervalsAtRadius(1.8).length,p.threadTeeth);
  assert.deepEqual(components.map(c=>c.name),['cutter','neck','shank','holder']);
  near(componentRadiusBetween(components[0],.2,.92),2);
  near(componentRadiusBetween(components[0],0,.07),1.15);
  assert.deepEqual(simulationToolBounds(p),{height:25,radius:3});
 }
 for(const patch of [{threadTeeth:0},{threadTeeth:2},{threadAngle:0},{threadAngle:180},{threadPitchMax:.9},{flute:.9},{neckLength:25},{neckDiameter:4},{shankDiameter:0},{reach:null}]){
  assert.throws(()=>validateLibraryTool({...single,...patch}));
 }
 assert.throws(()=>validateThreadMill(multi,1));
 assert.throws(()=>validateThreadMill({...multi,threadPitchMax:.8,threadPitchMin:.8}));
});

function column(x,y){return {x0:x-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[0],top:0,maxInitialHeight:0,bottom:-24,removed:0};}
test('Thread sweep preserves separate grooves, never cuts a plunge and follows helical Z',()=>{
 const x=1,y=1.7;
 for(const dz of [0,.3,-.3,1.3,-1.3]){
  const stock=column(x,y);
  removeSweep(stock,[0,0,1],[0,0,-8],multi);
  assert.equal(stock.removed,0);
  const a=[0,0,-8],b=[2,0,-8+dz];
  removeSweep(stock,a,b,multi);
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<=50000;i++){
   const t=i/50000,r=Math.hypot(x-2*t,y);
   if(r>2)continue;
   const z=-8+.6+dz*t,h=(2-r)*Math.tan(Math.PI/6);
   lo=Math.min(lo,z-h);hi=Math.max(hi,z+h);
  }
  const bands=stock.formVoids.get(0);
  near(bands[0],lo,.00004);
  near(bands.at(-1),hi+2.5,.00004);
  if(!dz)assert.equal(bands.length,6);
  const removed=stock.removed;
  assert.ok(removed>0);
  removeSweep(stock,b,a,multi);
  near(stock.removed,removed);
  assert.equal(stock.heights[0],0);
 }
});

function fixture(extras={},bottom=-7){
 const model={size:[20,20,12]},limits={top:0,bottom,stockTop:0};
 const p={...single,operation:'thread',threadDiameter:8,threadSide:'internal',threadPitch:1.25,
  threadStarts:1,threadPasses:1,threadHand:'right',finishPasses:0,millDirection:'climb',
  radialCorrection:0,blankConfirmed:true,pilotDiameter:6.8,holeClearance:.5,
  drillHoles:[{kind:'manual',xy:[10,10]}],top:0,safe:5,meshTolerance:.02,resolution:.1,...extras};
 return generateHoleMilling(model,p,{limits,origin:resolveOrigin(model.size,p),bounds:[0,0,20,20]});
}
function height(stock,x,y){
 const i=Math.floor((x-stock.x0)/stock.dx),j=Math.floor((y-stock.y0)/stock.dy);
 return stock.heights[j*stock.nx+i];
}
test('Only the first operation may supply a prepared blank. Axial motion checks the entire head.',()=>{
 const thread=fixture(),initial=createStock(thread);
 near(height(initial,10,10),-7.5);
 near(height(initial,14,10),0);
 const boss=fixture({threadSide:'external',pilotDiameter:8,holeClearance:5});
 const external=createStock(boss);
 near(height(external,10,10),0);
 near(height(external,15,10),-7);
 near(height(external,19.5,10),0);
 const first={...thread,p:{...thread.p,operation:'bore',tool:'flat',pilotDiameter:0}};
 const combined=createStock({...first,operations:[{result:first},{result:thread}]});
 near(height(combined,10,10),0);
 const {components}=componentGeometry(single);
 const axial=(stock,z0,z1)=>simulationStockClearance(stock,components,[10,10,z0],[10,10,z1],0);
 assert.equal(axial(initial,2,-7),null);
 assert.equal(axial(combined,2,-7)?.collision,true);
 assert.equal(axial(combined,-7,2)?.collision,true);
 removeSweep(combined,[10,10,0],[10,10,-5],{tool:'flat',diameter:6.8});
 assert.equal(axial(combined,2,-7)?.collision,true);
 removeSweep(combined,[10,10,0],[10,10,-7],{tool:'flat',diameter:3.6});
 assert.equal(axial(combined,2,-7)?.collision,true);
 removeSweep(combined,[10,10,0],[10,10,-7],{tool:'flat',diameter:6.8});
 assert.equal(axial(combined,2,-7),null);
});

test('Standalone internal and external thread playback removes flank bands and preserves the core',()=>{
 for(const result of [fixture(),fixture({threadSide:'external',pilotDiameter:8,holeClearance:5}),fixture({...multi,threadHand:'left'})]){
  const sim=new Simulation(result);
  monitorSimulation(sim,defaultMachineProfile(),[],0);
  sim.advance(sim.plan.duration,Infinity,Infinity);
  assert.equal(sim.safety.paused,false,JSON.stringify(sim.safety.hit));
  assert.equal(sim.kind,'done');
  assert.ok(sim.stock.removed>0);
  assert.ok(sim.stock.formVoids?.size>0);
  near(height(sim.stock,10,10),result.p.threadSide==='external'?0:-7.5);
  near(height(sim.stock,19.5,10),0);
  sim.reset();
  assert.equal(sim.stock.removed,0);
  assert.equal(sim.stock.formVoids.size,0);
 }
});

test('Combined bore and thread playback uses the actual preceding hole, including deficient depth and diameter',()=>{
 const thread=fixture();
 for(const [diameter,depth,clear] of [[6.8,7.5,true],[6.8,4,false],[5.2,7.5,false]]){
  const bore=fixture({operation:'bore',boreMode:'helical',tool:'flat',diameter:4,boreDiameter:diameter,flute:15,
   threadAngle:undefined,axialAllowance:0,allowance:0,step:1,depth:2,pilotDiameter:0,blankConfirmed:false},-depth);
  const sim=new Simulation({...bore,operations:[{result:bore,toolNumber:1},{result:thread,toolNumber:19}]});
  monitorSimulation(sim,defaultMachineProfile(),[],0);
  near(height(sim.stock,10,10),0);
  sim.advance(sim.plan.duration,Infinity,Infinity);
  assert.equal(sim.safety.paused,!clear,JSON.stringify(sim.safety.event));
  near(height(sim.stock,10,10),-depth);
  if(clear)assert.equal(sim.kind,'done');
  else{
   assert.equal(sim.operationIndex,1);
   assert.equal(sim.safety.event.component,'cutter');
   assert.equal(sim.safety.event.obstacle,'stock');
  }
 }
});

test('Thread and helical motion diagnostics are translated in every interface language',()=>{
 for(const name of ['cam/2d/hole-milling','cam/helix','tools/thread-mill']){
  const body=readFileSync(new URL('../../../src/'+name+'.js',import.meta.url),'utf8');
  for(const [,pt] of body.matchAll(/Error\('([^']+)'\)/g)){
   for(const lang of INTERFACE_LANGUAGES){
    if(lang==='pt')continue;
    const translated=translateText(pt,lang);
    assert.notEqual(translated,pt,pt+' / '+lang);
    if(I18N_HOLES_ERRORS[pt])assert.equal(translated,lang==='tr'?I18N_TR[pt]:lang==='pl'?I18N_PL[pt]:I18N_HOLES_ERRORS[pt][lang]);
   }
  }
 }
});
