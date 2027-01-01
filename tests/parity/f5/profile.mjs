// @ts-check
// P24, adapted from tests/auto/2d/profile-vertical.test.mjs. Only the
// reference call below receives the application's private job context.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate} from '../../../src/cam/engine.js';
import {PlungeChoices} from '../../../src/application/plunge-review.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {readSVG} from '../../../src/importers/svg-import.js';

function plate(xs=[15,45]){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,60,20,0,10,60,20,30,10,0,20,30,
  ...xs.flatMap(x=>[0,'CIRCLE',10,x,20,15,40,4]),0,'ENDSEC',0,'EOF',''].join('\n');
 return dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:8,name:'plate.dxf'}));
}
function letter(){
 const name='Letra-O.svg';
 const svg=readFileSync(new URL('../../fixtures/vectors/'+name,import.meta.url),'utf8');
 return dxfStockModel(prepareDXFDrawing(readSVG(svg),{unit:'mm',thickness:8,name}));
}
const ids=model=>dxfPaths(model.dxf).filter(path=>path.circle).map(path=>path.id);
const profile={
 operation:'profile2d',profilePassMode:'vertical',tool:'flat',diameter:2,flute:12,reach:25,flutes:2,
 feed:1200,plunge:300,rpm:12000,direction:'x',step:1,resolution:.15,depth:1.5,safe:10,allowance:0,
 top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0,
 areaMode:'dxf-profile',limitTopRef:'stock-top',limitBottomRef:'custom',limitBottomOffset:-3,
 profileWidth:0,profileRampAngle:90,silhouetteSide:'outside'
};

// A serialized "job" is untrusted data. The JS oracle receives no private
// worker context here, including for a document that tries to forge one.
export function cases(){
 const model=plate();
 const p={...profile,dxfProfileIds:[ids(model)[0]]};
 const forged={verticalProfileAuthorized:true};
 const inputs=[
  {model,p},{model,p:{...p,...forged}},{model,p,job:forged},{model,p,jobContext:forged},
  {model,p,...forged},{model,p:{...p,...forged},...forged,job:forged,jobContext:forged},
  {model,p:{...p,libraryToolId:'flat-2',toolNumber:4,...forged},job:{flatDrillAuthorized:true}},
  {model,p:{...p,verticalProfileProof:{safe:10,stamp:'old'}},profile2d:{vertical:true},paths:[[[0,0,0],[0,0,-3]]]},
  {model:letter(),p:{...p,dxfProfileIds:[0],...forged},job:forged}
 ];
 const rows=inputs.map((input,i)=>{
  try{
   generate(input.model,{...input.p});
  }catch(e){
   if(!(e instanceof Error))throw e;
   assert.match(e.message,/escolha esse modo/);
   return {id:'profile-untrusted-'+i,input,error:e.message};
  }
  throw Error('Unexpected vertical authorization');
 });
 const choices=new PlungeChoices();
 const denied=[];
 for(const id of [undefined,72]){
  for(const request of [inputs[0],inputs[2],inputs[3]]){
   choices.edit(id);
   choices.select(new Event('input'),request.p,4);
   const input={probe:'editor',request,id,number:4};
   try{
    choices.authorize(request.p,4,id);
   }catch(e){
    if(!(e instanceof Error))throw e;
    assert.match(e.message,/escolha esse modo/);
    denied.push({id:'profile-editor-untrusted-'+denied.length,input,error:e.message});
    continue;
   }
   throw Error('Unexpected editor authorization');
  }
 }
 return [...rows,...denied];
}

// No proof, context flag or choice is sent to the planner. The editor must
// obtain its own trusted selection for this exact operation and cutter.
export function authorizedCases(){
 const model=plate();
 const drawing=letter();
 const circles=ids(model);
 const nested=ids(drawing);
 const result=[];
 function run(tag,patch={},reject=false,m=model,job={}){
  const p={...profile,dxfProfileIds:[ids(m)[0]],...patch};
  const id='profile-vertical-'+tag;
  const input=structuredClone({p,model:m,job});
  let plan;
  try{
   plan=generate(m,{...p},undefined,{...job,verticalProfileAuthorized:true});
  }catch(e){
   if(!reject||!(e instanceof Error))throw e;
   result.push({id,input,error:e.message});
   return;
  }
  assert(!reject,id);
  const {paths,profile2d,pathFeeds,pathRampEnds,pathContinuations}=plan;
  assert.equal(profile2d.vertical,true,id);
  assert.equal(profile2d.cutLoops,profile2d.layers*p.dxfProfileIds.length,id);
  assert.equal(paths.length,profile2d.cutLoops*2,id);
  assert(pathRampEnds.every(n=>n===0),id);
  for(let i=0;i<paths.length;i+=2){
   const layer=i/2%profile2d.layers;
   assert.equal(paths[i].length,2,id);
   const [a,b]=paths[i];
   assert(a[2]>b[2],id);
   assert.deepEqual(a.slice(0,2),b.slice(0,2),id);
   assert.deepEqual(b,paths[i+1][0],id);
   assert.deepEqual(b,paths[i+1].at(-1),id);
   assert.deepEqual(pathFeeds.slice(i,i+2),[p.plunge,p.feed],id);
   assert.deepEqual(pathContinuations.slice(i,i+2),[layer>0,true],id);
   if(layer)assert.deepEqual(a,paths[i-1].at(-1),id);
  }
  const expected=Object.fromEntries(Object.entries(plan).filter(([key])=>
   key.startsWith('path')||['modelSize','limits','origin','mesh','profile2d'].includes(key)));
  result.push({id,input,expected});
 }
 run('outside');
 run('inside',{silhouetteSide:'inside',profileDirection:'climb',allowance:.175});
 run('single-layer',{depth:10,profileRampAngle:0});
 run('min-step',{depth:.001,limitBottomOffset:-.0034});
 run('origin',{
  top:.3001,originRef:'custom',originX:1.1234,originY:-2.3567,originAxis:'y+',
  originZ:'custom',originZValue:.4567,depth:2.0006,limitBottomRef:'spoilboard',limitBottomOffset:.2009
 });
 run('full-stock',{bottomMargin:1,limitBottomRef:'stock-bottom',limitBottomOffset:0,depth:4.0008});
 run('model',{limitBottomRef:'model-bottom',limitBottomOffset:0,profileDirection:'auto'});
 run('top-offset',{limitTopOffset:1.2,limitBottomRef:'stock-top',limitBottomOffset:-1.01,depth:.7123});
 run('shoulder-limit',{flute:3.001,reach:3.001,holderDiameter:10,shankDiameter:4});
 run('flush',{flute:3,reach:3,shankDiameter:2,holderDiameter:2,leads:{enabled:false}});
 run('angle-absent',{profileRampAngle:undefined,profileDirection:'conventional'});
 run('offset',{profileOffsetEnabled:true,profileOffset:.41,silhouetteSide:'inside',allowance:.15});
 for(const profileDirection of ['climb','conventional']){
  for(const profileSpindle of ['cw','ccw']){
   const patch={profileDirection,dxfProfileIds:[...circles].reverse(),depth:1.23456};
   run(profileDirection+'-'+profileSpindle,patch,false,model,{profileSpindle});
  }
 }
 const tabs={profileTabs:true,profileTabHeight:.8,profileTabWidth:1.2,profileTabPosition:'count',profileTabCount:3};
 run('count',{...tabs,silhouetteSide:'inside',dxfProfileIds:circles});
 run('spacing',{...tabs,profileTabPosition:'distance',profileTabSpacing:7,profileTabShape:'triangular'});
 for(const profileTabShape of ['rectangular','triangular']){
  const marks={...tabs,profileTabShape,profileTabPosition:'manual',profileTabPoints:[[19,15],[19,15],[15,11]]};
  run('manual-'+profileTabShape,{...marks,profileDirection:'climb',limitBottomRef:'spoilboard',limitBottomOffset:.2});
  run('manual-order-'+profileTabShape,{
   ...marks,dxfProfileIds:circles,profileTabPoints:[[49,15],[19,15],[45,11],[19,15],[15,11]]
  });
 }
 run('svg-outside',{dxfProfileIds:nested},false,drawing);
 run('svg-inside',{dxfProfileIds:nested,silhouetteSide:'inside',profileDirection:'climb'},false,drawing);
 run('svg-manual',{
  ...tabs,dxfProfileIds:nested,profileTabPosition:'manual',profileTabPoints:[[17,10],[20,10]],marginX:4,marginY:4
 },false,drawing);
 run('clearance-high',{dxfProfileIds:circles},false,plate([15,25.0071]));
 run('clearance-low',{dxfProfileIds:circles},true,plate([15,25.0069]));
 run('tangent',{dxfProfileIds:circles,silhouetteSide:'inside'},false,plate([15,23]));
 run('crossed',{dxfProfileIds:circles,silhouetteSide:'inside'},true,plate([15,22]));
 run('nested-interference',{dxfProfileIds:nested,diameter:3},true,drawing);
 run('unsupported-tab',{...tabs,profileTabCount:2},true,drawing);
 run('bad-spindle',{profileDirection:'climb'},true,model,{profileSpindle:'invalid'});
 const refusals={
  'removed':{dxfProfileIds:[999]},'empty':{dxfProfileIds:[]},'blade-size':{silhouetteSide:'inside',diameter:8},
  'small-feed':{feed:.0005},'small-plunge':{plunge:.0005},'small-depth':{depth:.0008},
  'width':{profileWidth:1},'ramp-feed':{profileRampFeed:200},'ramp-step':{profileRampStep:1},
  'finish-turn':{profileFinishTurns:2},'leads':{leads:{enabled:true}},'shape':{cornerRadius:.5},'assembly':{assemblyIds:[]},
  'stock-ceiling':{top:1,limitTopRef:'model-top'},'safe':{top:1,safe:1.001},'flute':{flute:2.999},
  'shoulder':{flute:3,shankDiameter:2.0001},'holder':{flute:3,reach:3,holderDiameter:2.0001},
  'holder-invalid':{holderDiameter:0},'reach':{reach:2},'max-step':{step:1.60001},
  'side':{silhouetteSide:'invalid'},'direction':{profileDirection:'invalid'},
  'seam':{...tabs,profileTabWidth:40},'height':{...tabs,profileTabHeight:3},
  'manual-empty':{...tabs,profileTabPosition:'manual',profileTabPoints:[]},
  'samples':{depth:.001,limitBottomRef:'stock-bottom',limitBottomOffset:0}
 };
 for(const [name,patch] of Object.entries(refusals))run('reject-'+name,patch,true);
 return result;
}
