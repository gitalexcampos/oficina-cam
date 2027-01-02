// @ts-check
// profile-2d.js on closed contours that are not circles of a drawing, and with
// the mills that compensate one. From tests/auto/2d/profile-{2d,continuous,
// helical-direction,inside,spoilboard,vertical,workflow}.test.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate} from '../../../src/cam/engine.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {readSVG} from '../../../src/importers/svg-import.js';
import {pocket,terraces} from './area.mjs';
import {mills} from './lines.mjs';
import {expectation} from './planar.mjs';

/** @typedef {Record<string,any>} Fields */
const UNCOVERED='unsupported planar context';
const within=(x,y,[x0,y0,x1,y1])=>x>x0&&x<x1&&y>y0&&y<y1;
// A concave outline, two bodies and a silhouette with a through window.
const ell=terraces([0,18,40],[0,14,34],(x,y)=>x>18&&y>14?undefined:0,-8);
const twins=terraces([0,16,34,50],[0,20],x=>x>16&&x<34?undefined:0,-8);
const frame=terraces([0,8,32,40],[0,8,22,30],(x,y)=>within(x,y,[8,8,32,22])?undefined:x<8?-2:0,-8);
const wells=terraces([0,4,18,26,40,44],[0,4,18,22],(x,y)=>within(x,y,[4,4,18,18])||within(x,y,[26,4,40,18])?-6:0,-8);

/** @param {(string|number)[]} entities */
function drawing(...entities){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',...entities,0,'ENDSEC',0,'EOF',''];
 return dxfStockModel(prepareDXFDrawing(readDXF(raw.join('\n')),{unit:'mm',thickness:8,name:'closed.dxf'}));
}
const wire=(...points)=>[0,'LWPOLYLINE',90,points.length,70,1,
 ...points.flatMap(([x,y,bulge])=>[10,x,20,y,...(bulge?[42,bulge]:[])])];
const circle=(x,y,r)=>[0,'CIRCLE',10,x,20,y,40,r];
const plate=drawing(...wire([0,0],[60,0],[60,30,.4],[0,30]),...wire([8,8],[24,8],[24,22],[16,14],[8,22]),...circle(44,15,6),
 0,'LINE',10,2,20,2,11,5,21,2);
const [outline,notch,hole,open]=dxfPaths(plate.dxf).map(path=>path.id);
const letter=()=>{
 const name='Letra-O.svg';
 const svg=readFileSync(new URL('../../fixtures/vectors/'+name,import.meta.url),'utf8');
 return dxfStockModel(prepareDXFDrawing(readSVG(svg),{unit:'mm',thickness:8,name}));
};

const arc=(cx,cy,r,from,to,n)=>Array.from({length:n+1},(_,i)=>{
 const a=(from+(to-from)*i/n)*Math.PI/180;
 return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
});
// A slot with true arcs, as the STEP importer chords it.
const stadium={id:'slot',points:[...arc(28,15,6,-90,90,48),...arc(12,15,6,90,270,48)],z:0};
const square={id:'square',points:[[6,6],[24,6],[24,24],[6,24]],z:0};
const round=(x,r,y=15)=>({id:'round-'+x,circle:{center:[x,y],radius:r},z:0});

/** @type {Fields} */
const base={operation:'profile2d',profilePassMode:'multiple',areaMode:'silhouette',tool:'flat',diameter:4,
 flute:12,reach:30,flutes:2,step:1.5,resolution:.4,feed:900,plunge:200,rpm:9000,depth:2,allowance:0,top:0,safe:8,marginX:2,marginY:2,bottomMargin:0,direction:'x',
 originRef:'model',originZ:'stock-top',originPoint:0,limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:-4};
const tabs={profileTabs:true,profileTabWidth:3,profileTabHeight:1};
const spiral={profilePassMode:'continuous',profileRampStep:.8,profileFinishTurns:2,profileRampFeed:350};
const roundover={...mills.round,limitBottomOffset:-4};
const form={...mills.form,limitBottomOffset:-6};
const at=(id)=>({areaMode:'dxf-profile',dxfProfileIds:[id]});
const cad=(...list)=>({areaMode:'cad-profile',...(list.length>1?{cadProfiles:list}:{cadProfile:list[0]})});

export function cases(){
 /** @type {Fields[]} */
 const rows=[];
 /** @param {string} id @param {Fields} model @param {Fields} patch @param {boolean} reject @param {Fields} job */
 function add(id,model,patch,reject=false,job={}){
  const input=structuredClone({model,p:{...base,...patch},job});
  let planned;
  try{
   planned=generate(model,{...input.p},undefined,job);
  }catch(e){
   if(!reject||!(e instanceof Error)||e instanceof TypeError)throw e;
   rows.push({id:'closed-'+id,input,error:e.message});
   return null;
  }
  assert(!reject,id+' was expected to fail in the original');
  rows.push({id:'closed-'+id,input,expected:expectation(planned)});
  return planned;
 }
 /** What the original plans and this delivery still refuses. */
 function uncovered(id,model,patch){
  add(id,model,patch);
  const row=rows.at(-1);
  delete row?.expected;
  Object.assign(row??{},{error:UNCOVERED});
 }

 const solids={ell,twins,frame,pocket};
 for(const [name,model] of Object.entries(solids)){
  for(const silhouetteSide of ['outside','inside'])add(name+'-'+silhouetteSide,model,{silhouetteSide});
 }
 add('absent-area',ell,{areaMode:undefined,profilePassMode:undefined,meshTolerance:.03,allowance:.3});
 for(const silhouetteSide of ['outside','inside']){
  for(const profileDirection of ['auto','climb','conventional']){
   for(const profileSpindle of ['cw','ccw']){
    const id=['direction',silhouetteSide,profileDirection,profileSpindle].join('-');
    add(id,ell,{silhouetteSide,profileDirection},false,{profileSpindle});
   }
  }
 }
 add('width',ell,{profileWidth:4});
 add('width-inside',ell,{profileWidth:2.2,silhouetteSide:'inside',diameter:3});
 add('single',ell,{profilePassMode:'single',profileRampAngle:8});
 add('steep',ell,{profileRampAngle:45});
 add('steep-tabs',ell,{...tabs,profileRampAngle:30,depth:1.3});
 add('spiral',ell,spiral);
 add('spiral-helix-flag',ell,{...spiral,profileDirection:'climb'});
 add('spiral-tabs',ell,{...tabs,...spiral,profileFinishTurns:1});
 add('offset',ell,{profileOffsetEnabled:true,profileOffset:1.3});
 add('offset-inside',ell,{profileOffsetEnabled:true,profileOffset:1.3,silhouetteSide:'inside'});
 add('faces',pocket,{areaMode:'faces',areaFaces:pocket.triangles.flatMap((t,i)=>t[2]===-6&&t[5]===-6&&t[8]===-6?[i]:[])});
 const placed={originRef:'custom',originX:1.1234,originY:-2.3567,originZ:'custom',originZValue:.4567,originAxis:'y+'};
 add('origin',ell,{...placed,top:.3001,depth:1.2345,safe:1.9});
 add('spoilboard',ell,{limitBottomRef:'spoilboard',limitBottomOffset:.2,bottomMargin:1,...tabs});
 add('below-model',ell,{limitBottomRef:'spoilboard',limitBottomOffset:.2,...tabs,profileTabHeight:.2});
 const places={
  count:{profileTabPosition:'count',profileTabCount:3},
  distance:{profileTabPosition:'distance',profileTabSpacing:21,profileTabShape:'triangular'},
  manual:{profileTabPosition:'manual',profileTabPoints:[[9,0],[9,.0004],[18,20],[0,33]],profileTabShape:'triangular'}
 };
 for(const [name,place] of Object.entries(places)){
  for(const silhouetteSide of ['outside','inside'])add('tabs-'+name+'-'+silhouetteSide,ell,{...tabs,...place,silhouetteSide});
 }
 add('tabs-twins',twins,{...tabs,profileWidth:1});

 const opening=(model,x,y)=>detectCavity(model,{x,y});
 const wide={areaMode:'cavity',areaCavity:opening(pocket,6,6),silhouetteSide:'inside'};
 add('cavity',pocket,wide);
 add('cavity-outside',pocket,{...wide,silhouetteSide:'outside',diameter:2});
 add('cavity-two',wells,{areaMode:'cavity',areaCavities:[opening(wells,10,10),opening(wells,33,10)],silhouetteSide:'inside'});
 add('cavity-close',wells,{areaMode:'cavity',areaCavities:[opening(wells,10,10),opening(wells,33,10)],diameter:9},true);

 add('dxf',plate,at(outline));
 add('dxf-notch',plate,{...at(notch),silhouetteSide:'inside',diameter:2});
 add('dxf-mixed',plate,{areaMode:'dxf-profile',dxfProfileIds:[notch,hole],diameter:2,profileDirection:'climb'});
 add('dxf-mixed-inside',plate,{...tabs,areaMode:'dxf-profile',dxfProfileIds:[hole,outline],silhouetteSide:'inside'});
 const pair={areaMode:'dxf-profile',dxfProfileIds:[hole,notch]};
 add('dxf-mixed-offset',plate,{...pair,diameter:1.5,step:1,profileOffsetEnabled:true,profileOffset:.6});
 add('dxf-interference',plate,{areaMode:'dxf-profile',dxfProfileIds:[notch,hole],diameter:15},true);
 add('dxf-letter',letter(),{...at(0),silhouetteSide:'inside',diameter:1,step:.5});

 add('cad-stadium',ell,cad(stadium));
 add('cad-stadium-inside',ell,{...cad(stadium),silhouetteSide:'inside',profileDirection:'climb'});
 add('cad-stadium-tabs',ell,{...cad(stadium),...tabs});
 add('cad-stadium-coarse',ell,{...cad(stadium),meshTolerance:.01,silhouetteSide:'inside'});
 for(const silhouetteSide of ['outside','inside'])add('cad-round-'+silhouetteSide,ell,{...cad(round(15,7)),silhouetteSide});
 add('cad-round-steep',ell,{...cad(round(15.00037,7.0004)),profileRampAngle:40,profileDirection:'conventional',silhouetteSide:'inside'});
 add('cad-round-helix',ell,{...cad(round(15,7)),...spiral,profileDirection:'climb',silhouetteSide:'inside'});
 add('cad-round-sampled',ell,{...cad(round(15,7)),...spiral,meshTolerance:.003,meshMode:'fixed',profileDirection:'climb'});
 add('cad-round-tabs',ell,{...cad(round(15,7)),...tabs});
 add('cad-round-offset',ell,{...cad(round(15,7)),profileOffsetEnabled:true,profileOffset:.5,profileWidth:2});
 add('cad-rounds',ell,{...cad(round(12,5),round(40,4)),...spiral,profileDirection:'auto'});
 add('cad-rounds-inside',ell,{...cad(round(12,5),round(24,4)),silhouetteSide:'inside',diameter:3});
 add('cad-mixed',ell,{...cad(square,round(40,4)),silhouetteSide:'inside'});
 // The chords still clear the pair. The exact disks do not, and need the proof of B22.
 uncovered('cad-rounds-channel',ell,cad(round(12,5),round(25.0052,4)));
 add('cad-rounds-close',ell,cad(round(12,5),round(24,4)),true);

 for(const name of ['bull','cone']){
  for(const silhouetteSide of ['outside','inside']){
   add(name+'-'+silhouetteSide,ell,{...mills[name],silhouetteSide});
   add(name+'-circle-'+silhouetteSide,plate,{...mills[name],...at(hole),silhouetteSide});
  }
  add(name+'-spiral',ell,{...mills[name],...cad(stadium),...spiral,profileDirection:'climb'});
  add(name+'-tabs',ell,{...mills[name],...tabs,profileRampAngle:60});
 }
 add('bull-wide',ell,{...mills.bull,profileWidth:3,step:4.1},true);
 for(const [name,mill] of Object.entries({roundover,form})){
  add(name+'-outside',ell,mill);
  add(name+'-stadium',ell,{...mill,...cad(stadium),profilePassMode:'single'});
  add(name+'-circle',ell,{...mill,...cad(round(15,9)),silhouetteSide:'inside'});
  add(name+'-dxf',plate,{...mill,...at(outline),allowance:.1});
  add(name+'-two',plate,{...mill,areaMode:'dxf-profile',dxfProfileIds:[outline,notch],silhouetteSide:'inside',allowance:2.5},true);
  add(name+'-deep-edge',ell,{...mill,...cad({...stadium,z:-.5})},true);
  add(name+'-no-room',ell,{...mill,...cad(round(15,.9)),silhouetteSide:'inside'},true);
  add(name+'-tabs',ell,{...mill,...tabs},true);
  add(name+'-direction',ell,{...mill,profileDirection:'auto'},true);
  add(name+'-spiral',ell,{...mill,profilePassMode:'continuous'},true);
 }
 add('roundover-shallow',ell,{...roundover,limitBottomOffset:-.4,allowance:3.8},true);
 add('form-reference',ell,{...form,formProfile:{...mills.form.formProfile,reference:'max'},limitBottomOffset:-4},true);

 /** @type {Record<string,[Fields,Fields]>} */
 const refusals={
  stock:[ell,{areaMode:'stock'}],ball:[ell,{tool:'ball'}],'no-cad':[ell,{areaMode:'cad-profile'}],
  'cad-empty':[ell,{areaMode:'cad-profile',cadProfiles:[]}],'cad-short':[ell,cad({points:[[0,0],[1,1]],z:0})],
  'cad-flat':[ell,cad({points:[[0,0],[5,5],[10,10]],z:0})],'cad-crossed':[ell,cad({points:[[0,0],[9,9],[9,0],[0,8]],z:0})],
  'no-cavity':[pocket,{areaMode:'cavity',areaCavities:[]}],'no-faces':[pocket,{areaMode:'faces',areaFaces:[]}],
  'open-dxf':[plate,at(open)],'no-dxf':[plate,{areaMode:'dxf-profile',dxfProfileIds:[]}],side:[ell,{silhouetteSide:'left'}],
  'side-null':[ell,{silhouetteSide:null}],direction:[ell,{profileDirection:'ccw'}],'offset-flag':[ell,{profileOffsetEnabled:1}],
  'offset-zero':[ell,{profileOffsetEnabled:true,profileOffset:0}],
  'offset-closed':[ell,{profileOffsetEnabled:true,profileOffset:9,silhouetteSide:'inside'}],
  'offset-circle':[ell,{...cad(round(15,7)),profileOffsetEnabled:true,profileOffset:7,silhouetteSide:'inside'}],
  'no-room':[ell,{silhouetteSide:'inside',diameter:30,step:3}],mode:[ell,{profilePassMode:'jump'}],
  'width-negative':[ell,{profileWidth:-1}],angle:[ell,{profileRampAngle:90}],
  'angle-single':[ell,{profilePassMode:'single',profileRampAngle:11}],
  'ramp-step':[ell,{...spiral,profileRampStep:0}],'ramp-feed':[ell,{...spiral,profileRampFeed:0}],
  'ramp-turns':[ell,{...spiral,profileFinishTurns:1.5}],'ramp-budget':[ell,{...spiral,profileRampStep:.001}],
  resolution:[ell,{profileRampAngle:89.9,depth:.01}],flute:[ell,{flute:1.5,reach:9}],reach:[ell,{flute:3,reach:3}],
  passes:[ell,{profileWidth:5000,step:.01,depth:.1}],'tab-height':[ell,{...tabs,profileTabHeight:4}],
  'tab-many':[ell,{...tabs,profileTabSpacing:.1,profileTabPosition:'distance',diameter:1,step:.5,silhouetteSide:'inside',
   ...cad({points:[[0,0],[200,0],[200,200],[0,200]],z:0})}],'tab-manual':[ell,{...tabs,profileTabPosition:'manual'}]
 };
 for(const [name,[model,patch]] of Object.entries(refusals))add('refusal-'+name,model,patch,true);
 add('refusal-spindle',ell,{profileDirection:'climb'},true,{profileSpindle:'unknown'});
 add('refusal-vertical',ell,{profilePassMode:'vertical'},true);
 return rows;
}

/** The vertical entry, which only the editor may authorize. */
export function authorized(){
 const vertical={...base,profilePassMode:'vertical',safe:10,diameter:2,step:1,depth:1.5,flute:12};
 const wide={areaMode:'cavity',areaCavity:detectCavity(pocket,{x:6,y:6}),silhouetteSide:'inside'};
 const both=at(notch);
 both.dxfProfileIds.push(hole);
 const count={...tabs,profileTabPosition:'count',profileTabCount:3,profileTabWidth:2,marginX:9,marginY:9};
 /** @type {[string,Fields,Fields,boolean?][]} */
 const list=[
  ['outline',ell,{}],['outline-inside',ell,{silhouetteSide:'inside',profileDirection:'climb'}],['twins',twins,{}],
  ['tabs',ell,count],['offset',ell,{profileOffsetEnabled:true,profileOffset:.7}],
  ['drawing',plate,{...both,profileDirection:'conventional'}],
  ['stadium',ell,cad(stadium)],['circle',ell,{...cad(round(15,7)),silhouetteSide:'inside'}],
  ['circles',ell,cad(round(12,5),round(40,4))],['island',pocket,wide],['faces',pocket,{areaMode:'faces',
   areaFaces:pocket.triangles.map((_,i)=>i)}],
  ['island-near',pocket,{...wide,diameter:8.1,step:3},true],['neighbor',plate,{...both,diameter:14.5},true],
  ['clipped',pocket,{...wide,areaCavity:{...wide.areaCavity,clippedToModelBounds:true}},true],
  ['loose-tab',plate,{...count,...at(outline),marginX:0,marginY:0},true],['bull',ell,{tool:'bull',cornerRadius:.2},true],
  ['fine',ell,{depth:.001,limitBottomOffset:-7.9},true],
  ['leads-off',ell,{leads:{enabled:false,in:{length:-3}}}],['leads',ell,{leads:{enabled:true,in:{length:1}}},true]
 ];
 return list.map(([name,model,patch,reject=false])=>{
  const id='closed-vertical-'+name;
  const input=structuredClone({p:{...vertical,...patch},model,job:{}});
  try{
   const plan=generate(model,{...input.p},undefined,{verticalProfileAuthorized:true});
   assert(!reject,id);
   assert.equal(plan.profile2d.vertical,true,id);
   const fields=['modelSize','limits','origin','mesh','profile2d'];
   const expected=Object.fromEntries(Object.entries(plan).filter(([key])=>key.startsWith('path')||fields.includes(key)));
   return {id,input,expected};
  }catch(e){
   if(!reject||!(e instanceof Error)||e instanceof assert.AssertionError)throw e;
   return {id,input,error:e.message};
  }
 });
}
