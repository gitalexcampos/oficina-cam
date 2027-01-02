// @ts-check
// Line operations of stage B, directed from
// tests/auto/2d/{roundover,special-mill-operations,form-lateral,form-operations,joint-program,dovetail-male-geometry}.test.mjs.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {expectation} from './planar.mjs';

const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];

/** @param {any[]} entities */
export function drawing(entities,thickness=18){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',...entities,0,'ENDSEC',0,'EOF',''];
 return dxfStockModel(prepareDXFDrawing(readDXF(raw.join('\n')),{unit:'mm',thickness,name:'Linhas.dxf'}));
}

export const board=drawing([
 ...line(0,30,80,30),...line(0,0,80,0),...line(0,60,80,60),...line(0,15,80,15),...line(55,45,0,45),
 ...line(25,50,65,50),...line(20,60,60,60),
 0,'LWPOLYLINE',90,4,70,1,10,8,20,4,10,30,20,4,10,30,20,12,10,8,20,12,0,'CIRCLE',10,70,20,8,40,3,
 0,'ARC',10,50,20,8,40,5,50,10,51,170
]);
export const panel={size:[50,40,8],triangles:[[0,0,0,50,0,0,50,40,0],[0,0,0,50,40,0,0,40,0]]};
export const panelLines=modelContourLines(panel);
export const boardLines=drawingContourLines(board.dxf);

const base={
 top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0,
 flutes:2,feed:600,plunge:150,rpm:12000,direction:'x',resolution:.2,safe:6,allowance:0,step:1,
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom'
};
export const trace={...base,operation:'trace',areaMode:'dxf-profile',depth:1};
export const contour={
 ...base,operation:'profile2d',areaMode:'model-lines',profilePassMode:'multiple',profileRampAngle:5,
 profileLineSide:'left',depth:1.5,limitBottomRef:'custom',limitBottomOffset:-3
};
const shaped=[{r:1,z:0},{r:3,z:2,bulge:.3},{r:6,z:6},{r:6,z:8}];
const points=[{r:5,z:0},{r:5,z:2},{r:2,z:2},{r:2,z:4},{r:4,z:6},{r:4,z:8}];
const undercut={points,reference:'center',allowUndercut:true,neck:{diameter:4,height:3}};
const mounted=position=>({...undercut,reference:'bearing',bearing:{position,diameter:6,height:3}});
/** @type {Record<string,Record<string,any>>} */
export const mills={
 bull:{tool:'bull',diameter:6,cornerRadius:1,flute:12,reach:25,shankDiameter:6},
 cone:{tool:'tapered-flat',diameter:3,taperAngle:7,flute:10,reach:25,shankDiameter:6},
 ball:{tool:'tapered-ball',diameter:2,taperAngle:5,flute:10,reach:25},
 round:{tool:'roundover',diameter:12,cornerRadius:4,flute:6,reach:25,shankDiameter:8},
 form:{tool:'form',diameter:12,flute:8,reach:25,shankDiameter:6,formProfile:{points:shaped,reference:'tip'}},
 side:{tool:'form',diameter:10,flute:8,reach:25,shankDiameter:6,formProfile:undercut},
 barrel:{tool:'barrel',diameter:10,tipDiameter:2,cornerRadius:1,barrelRadius:40,flute:20,reach:40,shankDiameter:10},
 face:{tool:'face-mill',diameter:40,flute:5,leadAngle:45,bodyDiameter:38,bodyLength:30,reach:60,shankDiameter:20}
};
const tail={tool:'dovetail',diameter:12,dovetailAngle:14,neckDiameter:6,neckLength:4,flute:8,shankDiameter:8,reach:25};
const tee={tool:'t-slot',diameter:12,neckDiameter:6,neckLength:12,flute:3,shankDiameter:8,reach:25,neckCutting:true};
const flat={id:'flat',name:'Reta 4',tool:'flat',diameter:4,toolNumber:1,flutes:2,flute:15,reach:30,feed:1000,plunge:180,rpm:15000};
export const joint={
 jointType:'male',jointClearance:.05,jointFinishNumber:42,jointRoughing:'full',jointRoughTool:flat,jointStepdown:2,jointStepover:1.2
};

/** @param {string} id @param {any} model @param {any} p @param {any} [job] */
export function request(id,model,p,job={}){
 const input=structuredClone({model,p,job});
 let planned;
 try{
  planned=generate(model,{...p},undefined,job);
 }catch(e){
  if(!(e instanceof Error))throw e;
  return {id,input,error:e.message};
 }
 const expected=expectation(planned);
 assert(expected.paths?.length,id);
 return {id,input,expected};
}

export function cases(){
 /** @type {any[]} */
 const result=[];
 function add(id,model,p,job={},reject=false){
  const row=request('lines-'+id,model,p,job);
  assert.equal('error' in row,reject,id+': '+('error' in row?row.error:'accepted'));
  result.push(row);
 }
 const ids={long:0,bottom:1,top:2,low:3,blind:4,inner:5,fragment:6,loop:7};
 const closed=ids.loop;
 const mark=(id,patch,reject=false)=>add('trace-'+id,board,{...trace,...patch},{},reject);
 for(const [name,mill] of Object.entries(mills)){
  if(['side','barrel','face'].includes(name))continue;
  mark(name,{...mill,dxfProfileIds:[ids.blind,closed]});
  mark(name+'-segment',{...mill,dxfProfileIds:['s8'],depth:2.34567,originZ:'custom',originZValue:.12345});
 }
 mark('round-cone-tip',{...mills.round,diameter:8,dxfProfileIds:[ids.inner],depth:4});
 const wrong=[
  {...mills.barrel},{...mills.face},{...mills.barrel,barrelRadius:4},{...mills.barrel,flute:3},
  {...mills.face,leadAngle:30},{...mills.face,bodyLength:0},{...mills.face,reach:20},{...mills.face,shankDiameter:0},
  {...mills.face,diameter:1990,flute:20,bodyLength:5},
  {...mills.bull,cornerRadius:3},{...mills.bull,diameter:0},{...mills.bull,reach:5},{...mills.bull,reach:2001},
  {...mills.bull,depth:12.5},{...mills.bull,shankDiameter:8,flute:1,depth:1.5,reach:25},
  {...mills.cone,taperAngle:0},{...mills.cone,taperAngle:45.1},{...mills.ball,taperAngle:0},{...mills.ball,flute:.5,depth:.2},
  {...mills.ball,taperAngle:45,flute:1500,reach:1600},
  {...mills.round,cornerRadius:7},{...mills.round,depth:4.1},{...mills.round,depth:.0001},
  {...mills.round,formRoughAllowance:.2},{...mills.form,depth:8.2},{...mills.form,diameter:11},{...mills.form,flute:7},
  {...mills.form,operation:'vcarve'},{...mills.cone,operation:'vcarve'},{tool:'threadMill',diameter:6,flute:6},
  {...mills.bull,direction:'z'},{...mills.bull,areaMode:'silhouette'},{...mills.bull,rpm:0}
 ];
 for(const [i,patch] of wrong.entries())mark('refusal-'+i,{dxfProfileIds:[ids.low],...patch},true);
 const shapes=[
  {points:[]},{points:[{r:1,z:0}]},{points:[{r:1,z:.1},{r:6,z:8}]},{points:[{r:3,z:0},{r:6,z:8,bulge:.2}]},
  {points:[{r:3,z:0},{r:2,z:4},{r:6,z:8}]},{points:[{r:3,z:0},{r:3,z:0},{r:6,z:8}]},{points:[{r:3,z:0,bulge:.9},{r:6,z:8}]},
  {points:[{r:3,z:0},{r:6,z:4},{r:6,z:2},{r:6,z:8}],allowUndercut:true},{points:shaped,allowUndercut:1},
  {points:[{r:3,z:0},{r:2,z:0},{r:6,z:8}],allowUndercut:true},{points:[{r:3,z:0,bulge:-1.2},{r:6,z:8}],allowUndercut:true},
  {points:shaped,reference:'bearing'},{points:shaped,reference:'point'},{points:shaped,reference:'point',point:{r:2,z:5}},
  {points:shaped,reference:'other'},{points:shaped,neck:{diameter:13,height:3}},
  {points:shaped,bearing:{position:'side',diameter:6,height:3}}
 ];
 for(const [i,formProfile] of shapes.entries()){
  mark('shape-'+i,{...mills.form,formProfile:{reference:'tip',...formProfile},dxfProfileIds:[ids.low]},true);
 }

 const job={profileLineSources:panelLines};
 const front=panelLines.find(e=>e.a[1]===0&&e.b[1]===0);
 assert(front);
 const flipped={...front,a:front.b,b:front.a};
 const edge=(id,patch,reject=false,context=job)=>add('edge-'+id,panel,{...contour,profileLines:[front],...patch},context,reject);
 for(const name of ['bull','cone']){
  const mill=mills[name];
  edge(name,mill);
  edge(name+'-flipped',{...mill,profileLines:[flipped],profileLineSide:'right',profileOffsetEnabled:true,profileOffset:.4});
  edge(name+'-steep',{...mill,profileRampAngle:60,profileLines:panelLines,profileLineSide:'center'});
  edge(name+'-single',{...mill,profilePassMode:'single',profileRampAngle:8});
  edge(name+'-trace',{...trace,...mill,areaMode:'model-lines',profileLineSide:'center',limitBottomOffset:0});
  edge(name+'-single-steep',{...mill,profilePassMode:'single',profileRampAngle:11},true);
  edge(name+'-continuous',{...mill,profilePassMode:'continuous'},true);
  edge(name+'-direction',{...mill,profileDirection:'auto'},true);
  edge(name+'-wide',{...mill,profileWidth:4,step:3.5},true);
  edge(name+'-outside',{...mill,profileLineSide:'right',profileOffsetEnabled:true,profileOffset:9},true);
 }
 const low={limitBottomOffset:-3.2,depth:1.1};
 for(const name of ['round','form']){
  const mill=mills[name];
  edge(name,{...mill,...low});
  edge(name+'-all',{...mill,...low,profileLines:panelLines,profileLineSide:'right'});
  edge(name+'-center',{...mill,...low,profileLineSide:'center',profileRampAngle:10});
  edge(name+'-single',{...mill,...low,profilePassMode:'single',profileOffsetEnabled:true,profileOffset:.3,allowance:.05});
  edge(name+'-trace',{...trace,...mill,areaMode:'model-lines',profileLineSide:'center',limitBottomOffset:0});
  add('edge-'+name+'-dxf',board,{...contour,...mill,...low,profileLines:boardLines.slice(0,3)});
  const bad=[{profileLines:[flipped]},{profileRampAngle:12},{limitTopOffset:-.5},{limitBottomOffset:-9},
   {profileTabs:true},{profileWidth:1},{limitBottomRef:'spoilboard',limitBottomOffset:.2},{top:1,safe:9,limitBottomOffset:-3}];
  for(const [i,patch] of bad.entries())edge(name+'-refusal-'+i,{...mill,...low,...patch},true);
 }
 const point={points:shaped,reference:'point',point:{r:3,z:2}};
 edge('form-point',{...mills.form,...low,formProfile:point});
 edge('form-shallow',{...mills.form,formProfile:point,limitBottomOffset:-1.5},true);
 edge('form-shallow-center',{...mills.form,formProfile:point,limitBottomOffset:-1.5,profileLineSide:'center'});
 edge('form-max',{...mills.form,...low,formProfile:{points:shaped,reference:'max'}},true);
 edge('round-low-line',{...mills.round,...low,profileLines:[{...front,id:'low',a:[0,0,-2],b:[50,0,-2]}]},true,
  {profileLineSources:[{id:'low',a:[0,0,-2],b:[50,0,-2]}]});
 edge('ball',{tool:'ball',diameter:6,flute:12,reach:25},true);
 edge('tapered-ball',mills.ball,true);
 // Sources that no choice uses may hold arcs. A chosen one may not.
 const curved={...front,id:'arc',points:[[0,0],[1,1]]};
 edge('other-arc',mills.bull,false,{profileLineSources:[front,curved]});
 edge('chosen-arc',{...mills.bull,profileLines:[curved]},true,{profileLineSources:[front,curved]});

 const side=(id,patch,reject=false)=>
  add('side-'+id,board,{...trace,...mills.side,depth:6,dxfProfileIds:[ids.low,ids.blind],...patch},{},reject);
 const contourSide={
  ...contour,...mills.side,profilePassMode:'single',profileLineSide:'center',profileLines:[boardLines[1]],
  limitBottomRef:'stock-top',limitBottomOffset:-10,formProfile:mounted('lower')
 };
 const outer=(id,patch,reject=false)=>add('side-contour-'+id,board,{...contourSide,...patch},{},reject);
 side('channels',{});
 side('shank',{shankDiameter:14,holderDiameter:40,holderLength:28});
 side('upper',{formProfile:mounted('upper')});
 side('edge',{formProfile:mounted('upper'),dxfProfileIds:[ids.bottom],depth:10});
 side('edge-shallow',{formProfile:mounted('upper'),dxfProfileIds:[ids.fragment],depth:5});
 side('origin',{originRef:'custom',originX:3.0004,originY:-4,originZ:'custom',originZValue:.12345,originAxis:'y-',depth:5.43216});
 for(const [i,patch] of [{depth:8},{depth:8,formProfile:mounted('upper')},{dxfProfileIds:[ids.loop]},{dxfProfileIds:[ids.inner]},
  {depth:17.9995,reach:30},{reach:10},{reach:11,depth:11},{marginX:2},{shankDiameter:0},{jointType:'male'},{slotMode:'side'},
  {areaMode:'faces'},{formProfile:mounted('lower'),depth:2}].entries())side('refusal-'+i,patch,true);
 outer('edge',{});
 outer('offset',{profileLineSide:'right',profileOffsetEnabled:true,profileOffset:.3,allowance:.2});
 outer('fragment',{profileLines:[boardLines[6]]});
 outer('point',{profileLineSide:'right',formProfile:{...mounted('upper'),reference:'point',point:{r:4,z:6}}});
 outer('tip',{profileLineSide:'right',formProfile:{...mounted('upper'),reference:'tip'}},true);
 for(const [i,patch] of [{profileLineSide:'left'},{marginY:1},{limitBottomOffset:-3},{profilePassMode:'multiple'},{profileTabs:true},
  {profileLines:[boardLines[0]]},{allowance:.1},
  {profileLineSide:'right',formProfile:{...mounted('lower'),reference:'max'},limitBottomOffset:-3.5}
 ].entries())outer('refusal-'+i,patch,true);
 add('side-mesh',panel,{...contourSide,profileLines:[front],limitBottomOffset:-7},job);

 const male=(id,patch,reject=false)=>add('joint-'+id,board,{...trace,...tail,...joint,depth:6,dxfProfileIds:[ids.long],...patch},{},reject);
 male('full',{});
 male('limited',{jointRoughing:'limited',jointBand:13});
 male('limited-wide',{jointRoughing:'limited',jointBand:40});
 male('fine',{jointStepdown:.7777,jointStepover:3.2,depth:5.4321,originZ:'custom',originZValue:.12345});
 male('tee',{...tee,depth:9});
 male('tee-smooth',{...tee,depth:9,neckCutting:false,slotWidth:7,jointRoughing:'limited',jointBand:14});
 male('tool',{jointRoughTool:{...flat,flutes:null,name:undefined,reach:'',shankDiameter:4,holderDiameter:99}});
 male('continuous',{pathControl:'continuous',reach:30});
 const refused=[{jointRoughTool:undefined},{jointRoughTool:{...flat,tool:'ball'}},{jointRoughTool:{...flat,toolNumber:42}},
  {jointRoughTool:{...flat,flute:5}},{jointRoughTool:{...flat,reach:6}},{jointRoughTool:{...flat,toolNumber:0}},
  {jointRoughTool:{...flat,feed:2e6}},{jointRoughTool:{...flat,flutes:13}},{jointStepdown:0},{jointStepover:3.3},
  {jointRoughing:'limited'},{jointRoughing:'limited',jointBand:5},{jointRoughing:'limited',jointBand:10.5},{jointRoughing:'other'},
  {jointStepdown:.001,jointStepover:.1},{jointFinishNumber:undefined},{jointFinishNumber:1000},{jointClearance:-1},{jointClearance:6},
  {jointRoughing:'limited',jointBand:5,...tee,depth:9},{dxfProfileIds:[ids.low,ids.long]},{dxfProfileIds:[ids.blind]}];
 for(const [i,patch] of refused.entries())male('refusal-'+i,patch,true);
 // Fields of other operations never pass unnoticed.
 const foreign=[{adaptiveEngagement:true},{profilePassMode:'vertical'},{adaptive2dStrategy:'auto'},{adaptive2dMotion:'exact'},
  {adaptive2dHelixDiameter:1},{adaptiveStrategy:'auto'},{adaptiveMotion:'exact'},{adaptiveHybrid:true},{adaptive2dFinish:true},
  {adaptive2dFinish:1},{cadFaces:[]},{smoothPath:1},{smoothPath:true},{restMachining:1},{restMachining:true}];
 for(const [i,patch] of foreign.entries()){
  for(const name of ['round','cone'])mark('foreign-'+name+'-'+i,{...mills[name],dxfProfileIds:[ids.low],...patch},true);
 }
 mark('foreign-flat',{tool:'flat',diameter:4,flute:8,dxfProfileIds:[ids.low],adaptiveEngagement:true},true);
 edge('truthy-offset',{...mills.bull,profileOffsetEnabled:1,profileOffset:.4});
 edge('truthy-offset-center',{...mills.bull,profileOffsetEnabled:'x',profileLineSide:'center'},true);
 edge('truthy-trace',{...trace,...mills.bull,areaMode:'model-lines',
  profileLineSide:'center',limitBottomOffset:0,profileOffsetEnabled:1},true);
 edge('truthy-trace-tabs',{...trace,...mills.bull,areaMode:'model-lines',
  profileLineSide:'center',limitBottomOffset:0,profileTabs:'x'},true);
 const bevel={...trace,operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:4,reach:20,dxfProfileIds:[ids.low]};
 mark('chamfer-order',{...bevel,vAngle:0,marginX:-1},true);
 mark('chamfer-side',{...bevel,...mills.side},true);
 mark('chamfer-offset',{...bevel,profileOffsetEnabled:1},true);
 side('mixed-order',{dxfProfileIds:[ids.loop,99]},true);
 male('forged',{flatDrillAuthorized:true,verticalProfileAuthorized:true});
 // The same channels from the edges of a mesh.
 const center={id:'middle',a:[0,20,0],b:[50,20,0]};
 const channel=(id,patch,reject=false)=>add('mesh-'+id,panel,
  {...trace,...tail,areaMode:'model-lines',depth:6,profileLines:[center],...patch},{profileLineSources:[center]},reject);
 channel('slot',{});
 channel('joint',joint);
 channel('joint-band',{...joint,jointRoughing:'limited',jointBand:5},true);
 return result;
}
