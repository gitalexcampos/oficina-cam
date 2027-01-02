// @ts-check
// Directed from tests/auto/2d/{trace,model-lines,profile-line-arrows,chamfer}.test.mjs.
// Call generate with a separate worker context. Keep the complete XYZ rows.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {dxfPocketParameters} from '../../../src/cam/2d/contours-2d.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {readSVG} from '../../../src/importers/svg-import.js';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';

function drawing(raw,name,thickness){
 return dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness,name}));
}

function plate(){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,60,20,0,10,60,20,30,10,0,20,30,
  ...[15,45].flatMap(x=>[0,'CIRCLE',10,x,20,15,40,4]),0,'ENDSEC',0,'EOF',''].join('\n');
 return drawing(raw,'chamfer.dxf',8);
}

const trace={
 tool:'vbit',diameter:6,tipDiameter:0,vAngle:60,flute:6,reach:12,flutes:2,feed:600,plunge:120,rpm:12000,
 top:1,marginX:3,marginY:3,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0,
 operation:'trace',areaMode:'dxf-profile',direction:'x',resolution:.2,depth:.5,safe:6,allowance:0,step:1,
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom'
};

const contour={
 ...trace,operation:'profile2d',tool:'flat',diameter:6.35,flute:12,reach:25,step:2,resolution:.15,
 feed:1200,plunge:300,safe:10,depth:1.5,top:0,marginX:0,marginY:0,originRef:'stock',areaMode:'model-lines',
 limitBottomRef:'custom',limitBottomOffset:-3,profileRampAngle:5,profilePassMode:'multiple',profileLineSide:'left'
};

const chamfer={
 ...trace,top:0,operation:'chamfer',vAngle:90,tipDiameter:.2,flute:4,reach:20,plunge:110,
 chamferMode:'sharp',chamferDimension:'width',chamferWidth:1,chamferTipOffset:.4,chamferPasses:2,allowance:.1,
 blankConfirmed:true,safe:5,meshTolerance:.01,silhouetteSide:'outside',profileLineSide:'left',millDirection:'climb',
 originRef:'custom',originX:1.00025,originY:6.00015,originZ:'custom',originZValue:.00025,originAxis:'y+',
 limitTopRef:'model-top',limitBottomRef:'model-bottom'
};

/**
 * What the reply must hold. Every path field of the reference, heights and
 * links included. One that is absent here must not exist in the Rust reply.
 * @param {Record<string,any>} planned
 */
export function expectation(planned){
 const fields=['modelSize','limits','origin','chamfer','profileLines','profile2d','vcarve','levels',
  'dovetailTrace','formLateral','jointProgram','operations','toolChanges',
  'leadMarkers','leadSignature','lateralLeadProof'];
 /** @type {Record<string,any>} */
 const expected={};
 for(const [key,value] of Object.entries(planned)){
  if(fields.includes(key)||key.startsWith('path')||key==='mesh'&&planned.profile2d)expected[key]=value;
 }
 if(planned.dovetailTrace||planned.formLateral||planned.jointProgram)expected.pathControl=planned.p.pathControl;
 return expected;
}

export function cases(){
 const result=[];
 function capture(id,model,p,job={},reject=false){
  const input=structuredClone({model,p,job});
  let planned;
  try{
   planned=generate(model,{...p},undefined,job);
  }catch(e){
   if(!reject||!(e instanceof Error))throw e;
   result.push({id:'planar-'+id,input,error:e.message});
   return;
  }
  assert(!reject,id+' was expected to fail in the original');
  const expected=expectation(planned);
  assert(expected.paths?.length,id);
  result.push({id:'planar-'+id,input,expected});
 }
 const raw=readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
 const drawingModel=drawing(raw,'trace.dxf',3);
 const ids=dxfPaths(drawingModel.dxf).map(path=>path.id);
 const mark=(id,patch,reject=false)=>capture('trace-'+id,drawingModel,{...trace,dxfProfileIds:ids,...patch},{},reject);
 mark('open-arc-loop-chain',{});
 mark('arc',{dxfProfileIds:[ids[1]]});
 mark('segment',{dxfProfileIds:['s6']});
 mark('flat',{tool:'flat'});
 mark('upper',{limitTopOffset:-.2});
 mark('origin',{originRef:'custom',originX:3,originY:-4,originZ:'custom',originZValue:.12345,depth:.43216});
 const errors=[{dxfProfileIds:[6,'s6']},{dxfProfileIds:[0,0]},{depth:7},{vAngle:0},{tipDiameter:6},{tipDiameter:-1},
  {depth:2,flute:1},{vAngle:150,depth:1},{dxfProfileIds:[]},{dxfProfileIds:[99]},{safe:1},{depth:5},{reach:1},{tool:'drill'}];
 for(const [i,patch] of errors.entries())mark('refusal-'+i,patch,true);

 const panel={size:[50,40,8],triangles:[[0,0,0,50,0,0,50,40,0],[0,0,0,50,40,0,0,40,0]]};
 const lines=modelContourLines(panel);
 const front=lines.find(e=>e.a[1]===0&&e.b[1]===0);
 const flipped={...front,a:front.b,b:front.a};
 const job={profileLineSources:lines};
 const line=(id,patch,reject=false,context=job)=>capture('line-'+id,panel,{...contour,profileLines:[front],...patch},context,reject);
 line('trace',{...trace,limitBottomOffset:0,areaMode:'model-lines',profileLineSide:'center'});
 line('trace-flipped',{...trace,limitBottomOffset:0,areaMode:'model-lines',profileLineSide:'center',profileLines:[flipped]},true);
 line('all',{profileLines:lines,profileLineSide:'center'});
 line('left',{});
 line('single',{profilePassMode:'single',profileRampAngle:8});
 line('flipped',{profileLines:[flipped]});
 line('steep',{profileRampAngle:45});
 line('right',{profileLineSide:'right'});
 line('extra',{profileOffsetEnabled:true,profileOffset:.7,allowance:.1});
 line('partial-depth',{depth:1.25});
 line('stale',{profileLines:[{...front,b:[49,0,0]}]},true);
 line('missing',{},true,{});
 line('duplicate-source',{},true,{profileLineSources:[front,front]});
 line('duplicate',{profileLines:[front,front]},true);
 line('center-offset',{profileLineSide:'center',allowance:.1},true);
 line('outside',{profileLineSide:'right',profileOffsetEnabled:true,profileOffset:2},true);
 line('ramp',{profileRampAngle:1},true);
 line('resolution',{profileRampAngle:89.9,depth:.01},true);
 line('direction',{profileDirection:'climb'},true);
 line('offset-limit',{profileOffsetEnabled:true,profileOffset:2001},true);
 line('no-selection',{profileLines:[]},true);
 const model=plate();
 const drawingLines=drawingContourLines(model.dxf);
 capture('line-dxf',model,{...contour,profileLineSide:'center',profileLines:drawingLines});

 const circles=dxfPaths(model.dxf).filter(q=>q.circle).map(q=>q.id);
 const bevel=(id,patch,reject=false)=>capture('chamfer-'+id,model,{...chamfer,dxfProfileIds:[0],...patch},{},reject);
 for(const millDirection of ['climb','conventional']){
  for(const silhouetteSide of ['inside','outside']){
   bevel(millDirection+'-'+silhouetteSide,{millDirection,silhouetteSide});
  }
 }
 bevel('circles',{silhouetteSide:'inside',dxfProfileIds:circles});
 bevel('mixed',{dxfProfileIds:[0,...circles],chamferSides:circles.map(i=>({id:'dxf-'+i,side:'inside'}))});
 bevel('segments',{dxfProfileIds:['s0','s2']});
 bevel('chain',{dxfProfileIds:['s1','s0','s2','s3'],chamferAutoChain:true});
 bevel('auto-side',{chamferSides:[{id:'dxf-0',side:'inside'}],chamferAutoSide:true});
 bevel('existing',{chamferMode:'existing',chamferDimension:'depth',chamferDepth:1.5,vAngle:60,allowance:0});
 bevel('shuttle',{dxfProfileIds:['s1'],chamferTipOffset:.6,chamferWidth:1.8,profileLineSide:'right'});
 const invalid=[{blankConfirmed:false},{chamferAutoSide:true},{chamferPasses:0},{chamferPasses:101},{chamferWidth:.1},
  {chamferWidth:5},{chamferDimension:'depth',chamferDepth:0},{limitBottomOffset:7},{millDirection:'cw'},
  {chamferSides:[{id:'dxf-9',side:'inside'}]},{chamferSides:[{id:'dxf-0',side:'left'}]},{dxfProfileIds:[0,'s1']},
  {dxfProfileIds:['s0','s1']},{dxfProfileIds:[]},{dxfProfileIds:[0,0]},{tool:'flat'},{meshTolerance:0}];
 for(const [i,patch] of invalid.entries())bevel('refusal-'+i,patch,true);
 // tests/auto/2d/{slot-operations,dovetail}.test.mjs.
 const lineData=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
 const board=drawing([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  ...lineData(0,30,80,30),...lineData(12,0,68,0),...lineData(12,60,68,60),...lineData(20,12,45,12),
  ...lineData(20,48,45,48),...lineData(10,16,50,16),...lineData(0,42,48,42),0,'ENDSEC',0,'EOF',''].join('\n'),'Slots.dxf',18);
 const tee={...trace,diameter:12,tool:'t-slot',neckDiameter:6,neckLength:8,flute:3,shankDiameter:8,reach:25,
  neckCutting:false,top:0,marginX:0,marginY:0,depth:6,dxfProfileIds:[0],slotMode:'side',slotWidth:6.4,slotPrepared:true};
 const key={...tee,tool:'keyhole',neckCutting:true,keyholePlunge:true};
 const hanging={...key,dxfProfileIds:[3,4],slotMode:'hanger'};
 const tail={...trace,tool:'dovetail',diameter:12,dovetailAngle:14,neckDiameter:6,neckLength:4,flute:8,
  shankDiameter:8,reach:25,top:0,marginX:0,marginY:0,depth:6,dxfProfileIds:[0,6]};
 const slot=(id,p,reject=false)=>capture('slot-'+id,board,p,{},reject);
 for(const p of [tee,key]){
  slot(p.tool+'-female',{...p,jointType:'female'});
  slot(p.tool+'-blind',{...p,dxfProfileIds:[6]});
  slot(p.tool+'-male',{...p,jointType:'male',jointClearance:.05,jointRoughing:'none',depth:8});
  slot(p.tool+'-profile',{...p,operation:'profile2d',areaMode:'model-lines',profileLines:[drawingContourLines(board.dxf)[0]],
   profileLineSide:'left',profileOffsetEnabled:true,profileOffset:1,profilePassMode:'single',
   limitBottomRef:'stock-top',limitBottomOffset:-6});
 }
 slot('dovetail',tail);
 slot('dovetail-male',{...tail,dxfProfileIds:[0],jointType:'male',jointClearance:.05,jointRoughing:'none'});
 slot('hanger',hanging);
 slot('hanger-reverse',{...hanging,slotReverse:true});
 const hangerErrors=[{tool:'t-slot'},{neckCutting:false},{keyholePlunge:false},{depth:3},{depth:11},{jointType:'male'},
  {dxfProfileIds:[3,5]},{dxfProfileIds:[0]},{slotMode:'other'}];
 for(const [i,patch] of hangerErrors.entries())slot('hanger-refusal-'+i,{...hanging,...patch},true);
 const slotErrors=[{slotWidth:6},{slotWidth:12},{slotPrepared:false},{depth:2},{neckLength:3},{marginX:1},
  {jointType:'male',jointRoughing:'none',slotPrepared:false},{jointType:'male',jointRoughing:'none',depth:5.5}];
 for(const [i,patch] of slotErrors.entries())slot('side-refusal-'+i,{...tee,...patch},true);
 for(const [i,patch] of [{dovetailAngle:0},{dovetailAngle:60},{neckDiameter:10},{reach:10},{dxfProfileIds:[3]}].entries()){
  slot('tail-refusal-'+i,{...tail,...patch},true);
 }
 // tests/auto/core/vector-vcarve.test.mjs. Check every sweep and residual span.
 const v={...trace,operation:'vcarve',diameter:8,flute:8,top:.3,marginX:0,marginY:0,originPoint:4,
  originAxis:'y+',resolution:.1,depth:4,dxfProfileIds:[0]};
 for(const name of ['Letra-O','Cunha','Logo','Duas-regioes']){
  const file=readFileSync(new URL('../../fixtures/vcarve/'+name+'.dxf',import.meta.url),'utf8');
  const part=drawing(file,name+'.dxf',8);
  const dxfProfileIds=name==='Duas-regioes'?[0,4]:[0];
  for(const [tipDiameter,depth] of [[0,4],[.8,4],[.8,.45]]){
   capture('carve-'+name+'-'+tipDiameter+'-'+depth,part,{...v,tipDiameter,depth,dxfProfileIds});
  }
  if(name!=='Letra-O')continue;
  for(const [i,patch] of [{flute:.3},{vAngle:130,diameter:2},{depth:.3}].entries()){
   capture('carve-cone-'+i,part,{...v,...patch});
  }
  const bad=[{tool:'flat'},{vAngle:180},{tipDiameter:9},{dxfProfileIds:[1]},{dxfProfileIds:[]},{dxfProfileIds:[0,0]},
   {dxfProfileIds:[2]},{areaMode:'stock'},{depth:.0001},{limitTopOffset:-.3}];
  for(const [i,patch] of bad.entries())capture('carve-refusal-'+i,part,{...v,...patch},{},true);
 }
 const svg=name=>{
  const text=readFileSync(new URL('../../fixtures/vectors/'+name,import.meta.url),'utf8');
  return dxfStockModel(prepareDXFDrawing(readSVG(text),{unit:'mm',thickness:8,name}));
 };
 const letter=svg('Letra-O.svg');
 const curves=svg('Tracos-abertos.svg');
 // P23 selection is checked separately from the pocket path strategies.
 for(const operation of ['contours2d','adaptive2d']){
  const grouped=(islands)=>({dxfPocketIslands:[{id:0,islands}]});
  const probe=(tag,patch,reject=false,part=model)=>{
   const id='planar-pocket-'+operation+'-'+tag;
   const p={...contour,operation,areaMode:'dxf-profile',dxfProfileIds:[0],...patch};
   const input=structuredClone({model:part,p,probe:'pocket'});
   let expected;
   try{expected=dxfPocketParameters(part,p);}
   catch(e){
    if(!reject||!(e instanceof Error))throw e;
    result.push({id,input,error:e.message});
    return;
   }
   assert(!reject,id+' was expected to fail in the original');
   result.push({id,input,expected});
  };
  probe('svg',grouped([2]),false,letter);
  probe('closed',{});
  probe('circles',{dxfProfileIds:circles});
  probe('legacy',{profileOffsetEnabled:true,profileOffset:3,dxfProfileIds:[...circles].reverse()});
  probe('islands',grouped(circles));
  probe('missing',grouped(circles.slice(1)),true);
  probe('stale',grouped([99]),true);
  probe('reordered',grouped([...circles].reverse()),true);
  probe('nested',{...grouped(circles),dxfProfileIds:[0,...circles]},true);
  probe('empty',{dxfProfileIds:[]},true);
  probe('unknown',{dxfProfileIds:[400]},true);
  probe('open',{dxfProfileIds:[ids[0]]},true,drawingModel);
 }
 // P24 closed DXF circles. Keep all pitches, arcs and bridge samples.
 const shape={...contour,diameter:2,step:1,areaMode:'dxf-profile',dxfProfileIds:[circles[0]]};
 const circle=(tag,patch,reject=false,context={})=>capture('circle-'+tag,model,{...shape,...patch},context,reject);
 circle('default',{});
 circle('inside',{silhouetteSide:'inside',profileDirection:'climb'});
 circle('both',{dxfProfileIds:circles,profileDirection:'conventional',profilePassMode:'single'});
 circle('radial',{dxfProfileIds:circles,profileDirection:'climb',profileWidth:1.25,allowance:.1,
  profileOffsetEnabled:true,profileOffset:.25},false,{profileSpindle:'ccw'});
 circle('steep',{profileRampAngle:43,depth:1.23,profileDirection:'conventional',silhouetteSide:'inside'});
 circle('fractional',{profileDirection:'climb',originZ:'custom',originZValue:.00025,limitTopOffset:-.2,depth:1.01,profileRampAngle:20});
 const spiral={profilePassMode:'continuous',profileRampAngle:4,profileRampStep:.8,profileRampFeed:100,profileFinishTurns:2};
 circle('continuous',spiral);
 circle('helix',{...spiral,profileDirection:'climb'});
 circle('helix-inside',{...spiral,silhouetteSide:'inside',profileDirection:'climb',profileRampAngle:13});
 circle('helix-both',{...spiral,silhouetteSide:'inside',profileDirection:'auto',dxfProfileIds:circles});
 circle('fine',{...spiral,profileDirection:'auto',meshTolerance:.002});
 const tabs={profileTabs:true,profileTabHeight:.8,profileTabWidth:1.2};
 circle('triangular',{...tabs,profileTabShape:'triangular',profileTabPosition:'count',profileTabCount:3});
 circle('count',{...tabs,profileTabPosition:'count',profileTabCount:4,silhouetteSide:'inside'});
 circle('spacing',{...tabs,profileTabSpacing:8,profileDirection:'conventional'});
 circle('manual',{...tabs,profileTabPosition:'manual',profileTabPoints:[[19,15],[19,15],[15,11]],profileDirection:'climb'});
 circle('spoilboard',{...tabs,profilePassMode:'single',limitBottomRef:'spoilboard',limitBottomOffset:.2});
 circle('tabs-continuous',{...tabs,...spiral,profileDirection:'auto'});
 const refusals=[{dxfProfileIds:[72]},{dxfProfileIds:[]},{profileDirection:'ccw'},{silhouetteSide:'inside',diameter:8},
  {profileOffsetEnabled:true,profileOffset:0},{profileOffsetEnabled:true,profileOffset:4,silhouetteSide:'inside'},
  {profileWidth:-1},{profilePassMode:'jump'},{profileRampAngle:90},{profilePassMode:'single',flute:2},
  {profilePassMode:'single',profileRampAngle:11},{profileRampAngle:89.9,depth:.01},
  {...spiral,profileRampStep:.0005},{...spiral,profileRampFeed:0},{...spiral,profileFinishTurns:1.3},
  {profileTabs:1},{...tabs,profileTabHeight:3},{...tabs,profileTabWidth:.09},{...tabs,profileTabPosition:'manual'},
  {...tabs,profileTabPosition:'count',profileTabCount:1.2},{...tabs,profileTabPosition:'distance',profileTabSpacing:0},
  {flute:1.5,reach:2},{flute:1.5,reach:''},{flute:1.5,reach:null},{flutes:1.5},{pathControl:'unknown'},
  {meshMode:'other'},{meshMode:'adaptive',meshTolerance:.001},{parallelMultiLayer:1},{parallelMultiLayer:true}];
 for(const [i,patch] of refusals.entries())circle('refusal-'+i,patch,true);
 circle('spindle',{profileDirection:'climb'},true,{profileSpindle:'unknown'});
 const vertical={profilePassMode:'vertical',vAngle:0};
 circle('vertical',vertical,true);
 // The original's in-memory choice is never an input field. Use its unapproved
 // rejection even when a deserialized worker request carries a forged flag.
 const unapproved=structuredClone(result.at(-1));
 unapproved.id+='-forged';
 unapproved.input.job.verticalProfileAuthorized=true;
 result.push(unapproved);
 capture('svg-letter',letter,v);
 capture('svg-letter-hole',letter,{...v,dxfProfileIds:[2]}, {},true);
 capture('svg-profile',letter,{...shape,dxfProfileIds:[0],silhouetteSide:'inside'});
 capture('svg-helix',letter,{...shape,...spiral,dxfProfileIds:[2],profileDirection:'climb'});
 capture('svg-chamfer',letter,{...chamfer,dxfProfileIds:[0]});
 capture('svg-trace',curves,{...trace,dxfProfileIds:[0,1,3]});
 capture('svg-curve',curves,{...trace,dxfProfileIds:[3]});
 capture('svg-no-fill',curves,v,{},true);
 return result;
}
