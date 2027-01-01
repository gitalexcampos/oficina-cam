// @ts-check
// P33. Exercise the production indexed editor actions with inert controls.
// No stock simulation, post, collision verification or machine actuation.
import assert from 'node:assert/strict';
import {generate,normalize,rotateModel} from '../../../src/cam/engine.js';
import {mountRotary} from '../../../src/cam/rotary/rotary.js';
import * as geometry from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import {rotaryFixtureRadius,rotaryStockAxis,rotaryWorkholdingClearance} from '../../../src/cam/rotary/rotary-collisions.js';
import {defaultMachineProfile,defaultProjectMachine} from '../../../src/machines/machine-profile.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';

const kit={...geometry,...guards,rotaryFixtureRadius,rotaryStockAxis,rotaryWorkholdingClearance};
const keys=['invalid','single','post','busy','locked','pending','badSides','badAngle','sameAngle','batchLimit',
 'batchArea','chooseAngles','only','disabled','outside','unsupported','depthTool','grip','travel'];
function controls(lang){
 const nodes=new Map();
 let fire;
 function make(){
  return {value:'',checked:false,validity:{badInput:false},dataset:{},options:[],parentElement:{},previousElementSibling:{},
   firstChild:{},classList:{contains:()=>false,toggle(){}},setAttribute(){},
   addEventListener(k,fn){if(k==='input')fire=fn;},append(){},before(){},
   after(){},prepend(){},scrollIntoView(){},replaceChildren(){},closest:make,querySelector:make,querySelectorAll:()=>[],
   get valueAsNumber(){return this.value===''?NaN:Number(this.value);}};
 }
 const get=id=>{
  if(!nodes.has(id))nodes.set(id,make());
  return nodes.get(id);
 };
 const doc={input:()=>fire(),getElementById:get,documentElement:{lang},body:make(),createElement:make,
  querySelector:make,querySelectorAll:()=>[]};
 return {doc,get};
}

async function reference(input){
 const {machine,model,rotation,p,action,config,state={},angle}=input;
 const hostState={machine,original:model,rotation,model:rotateModel(model,rotation),operation:p.operation,
  entries:[...input.entries??[]],fixtures:input.fixtures??[],...state};
 const {doc,get}=controls(input.lang??'pt');
 const old=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{configurable:true,value:doc});
 let ui,current,copies;
 try{
  ui=mountRotary(kit,{
   state:()=>hostState,engine:{getPostProcessor:()=>({indexed:hostState.postIndexed!==false})},
   machineAxis:()=>hostState.machine?.rotaryA,setRotaryMode(){},invalidate(){},openStock(){},workbenchLabel:k=>k,
   message:(message,kind)=>{if(kind==='error')throw Error(message);},
   toggle(next){
    current=next;
    ui.bind(next);
   },
   rotateModel,repeat(entry,list){copies=list;}
  });
  if(action==='configure')ui.configure();
  else{
   current=ui.create(config,model,rotation,angle);
   ui.bind(current);
  }
  if(action==='edit'){
   if(input.fields.shape&&input.fields.shape!==config.shape){
    get('rotary-shape').value=input.fields.shape;
    get('rotary-shape').onchange();
   }
   for(const [key,value] of Object.entries(input.fields)){
    const field=get('rotary-'+key);
    if(key==='reverse')field.checked=value;
    else field.value=value;
   }
   // Trigger the listener installed by mountRotary on its settings panel.
   doc.input();
   if(!ui.applyStock())throw Error(get('rotary-error').textContent);
  }
  if(action==='change'){
   current=ui.changeMachine(input.nextMachine);
   hostState.machine=input.nextMachine;
   ui.bind(current);
  }
  if(action==='reorient'){
   current.fitOnOrientation=input.fitOnOrientation;
   current=ui.reorient(rotateModel(model,input.nextRotation));
   ui.bind(current);
  }
  const {guard,view,geometry:geo}=current;
  const {longitudinal,transverse,angle:letter}=ui.axes();
  const reply={view,config:current.config,effective:guard.effective,safety:geo.safety,radius:geo.radius,
   degreesPerMinute:guard.degreesPerMinute,minimumSide:Number(get('rotary-side-left').min),
   frame:{longitudinal,transverse,letter,offsetY:ui.axes().offset(current.config.offsetY)},canOrient:ui.canOrient()};
  if(['configure','edit','change','reorient','preview'].includes(action))return reply;
  if(input.pending!==undefined)get('rotary-angle').value=input.pending;
  ui.ensureApplied();
  const initial=geo.parameters({...p,rotaryAngle:view.angle},view);
  ui.setSides(p.rotarySides,p);
  initial.rotarySides=ui.readSides(initial);
  ui.validateSides(initial);
  if(action==='repeat'){
   hostState.entries.unshift({result:{p:initial}});
   get('rotary-count').value=input.count;
   get('rotary-pitch').value=input.pitch;
   get('rotary-repeat').onclick();
   assert(copies);
   return {...reply,copies};
  }
  function drill(q){
   const v=geo.pose(q.rotaryAngle);
   const result=generate(v.model,geo.parameters(q,v),undefined,{machine});
   assert(!guard.hardware);
   ui.verifyResult(result);
   assert(result.paths.length);
   for(const row of result.paths)for(const point of row)assert(point.every(Number.isFinite));
   return result;
  }
  if(action==='drill')return {...reply,results:[drill(initial)]};
  get('rotary-multiple').checked=true;
  get('rotary-multiple').onchange();
  for(const value of input.extra){
   get('rotary-extra-angle').value=value;
   get('rotary-add-angle').onclick();
  }
  if(input.unapplied)get('rotary-extra-angle').value=input.unapplied;
  const results=await ui.calculateBatch(initial,drill);
  const ids=ui.batchRows({result:results[0],id:input.nextId}).map(e=>e.id);
  return {...reply,ids,results};
 }catch(e){
  if(!ui||!(e instanceof Error)||e.constructor!==Error)throw e;
  const text=e.message;
  for(const key of keys){
   const label=ui.tr(key);
   if(text===label||text.endsWith(' · '+label)||text.startsWith(label+' · ')){
    throw Error(text.replace(label,key));
   }
  }
  throw e;
 }finally{
  if(old)Object.defineProperty(globalThis,'document',old);
  else Reflect.deleteProperty(globalThis,'document');
 }
}

const points=[[0,0,0],[34,1,3],[5,19,6],[9,5,12]];
const model=normalize([[0,2,1],[0,1,3],[1,2,3],[2,0,3]].map(face=>face.flatMap(i=>points[i])));
const config={...geometry.indexedDefaults(model),length:62,width:48,height:36,offsetY:1.375,offsetZ:-.7125,fixtureRadius:18};
const stock={operation:'drill',...defaultToolForOperation([],'drill','twist'),areaMode:'stock',safe:8,feed:280,rpm:3600,
 drillHoles:[[11.375,7.75],[21.625,11.5]].map(xy=>({kind:'manual',xy})),drillPeck:3.1,drillRetract:1,
 drillCycle:'peck',resolution:.5,flute:50,reach:60,shankDiameter:4,limitBottomRef:'custom',limitBottomOffset:1.0021};
const machineFor=orientation=>({...defaultMachineProfile(),holderDiameter:14,holderLength:24,
 rotaryA:{orientation,minAngle:-180,maxAngle:270,maxFeed:290,acceleration:72,side:'x-'}});

export async function cases(){
 const rows=[];
 async function sample(label,extra={},deny=false){
  const id='poses-'+label;
  const input={probe:'poses',action:'preview',model,config,rotation:[0,0,0],p:stock,machine:machineFor('A'),
   angle:0,nextId:7,...extra};
  let expected;
  try{
   expected=await reference(input);
  }catch(e){
   if(!deny||e.constructor!==Error)throw Error(id,{cause:e});
   rows.push({input,id,error:e.message});
   return;
  }
  assert(!deny,id);
  rows.push({input,id,expected});
 }
 for(const axis of ['A','B']){
  const machine=machineFor(axis);
  await sample('fit-'+axis,{machine,action:'configure'});
  await sample('manual-'+axis,{machine,action:'edit',fields:{offsetY:2.125,offsetZ:-1.375,reverse:true}});
  await sample('single-'+axis,{machine,action:'drill'});
  await sample('several-'+axis,{machine,action:'batch',extra:[90,180,270]});
  await sample('repeat-'+axis,{machine,action:'repeat',pitch:90,count:4});
  const reverse={...config,reverse:true,fixtureRadius:40.125};
  const cylinder={...config,shape:'cylinder',width:40,height:40};
  const restored={...machine,rotaryA:{...machine.rotaryA,orientation:axis==='A'?'B':'A',maxFeed:200}};
  const supplied=defaultProjectMachine();
  supplied.rotaryA.orientation=axis;
  const entries=[{parameters:{rotaryAngle:90}},{result:{p:{rotaryAngle:-45}}}];
  await sample('factory-'+axis,{machine:supplied,action:'configure'});
  await sample('factory-clearance-'+axis,{machine:supplied,config:{...config,clearance:.5},angle:26.731});
  await sample('fit-rotated-'+axis,{machine,rotation:[17,28,-13],action:'configure'});
  await sample('edit-cylinder-'+axis,{machine,action:'edit',fields:{shape:'cylinder',width:43.525,offsetY:-1.33}});
  await sample('edit-diameter-'+axis,{machine,action:'edit',fields:{shape:'cylinder'}});
  await sample('edit-height-'+axis,{machine,action:'edit',fields:{height:22.334}});
  await sample('change-'+axis,{machine,action:'change',nextMachine:restored,entries});
  await sample('apply-rotation-'+axis,{machine,action:'reorient',nextRotation:[17,21,33],state:{pendingRotation:true}});
  await sample('reorient-'+axis,{machine,action:'reorient',nextRotation:[17,21,33]});
  for(const c of [config,cylinder]){
   await sample('auto-'+axis+'-'+c.shape,{machine,config:c,action:'reorient',nextRotation:[17,21,33],fitOnOrientation:true});
   for(const angle of [-180,-90,37.125,89.999,90,180,270]){
    await sample('drill-'+axis+'-'+c.shape+'-'+angle,{machine,config:c,angle,action:'drill',
     p:{...stock,drillCycle:angle===90?'simple':'peck',rotarySides:{left:14.5,right:15.625}}});
   }
  }
  await sample('legacy-floor-'+axis,{machine,action:'drill',p:{...stock,limitBottomOffset:-1}});
  await sample('reversed-'+axis,{machine,action:'batch',config:reverse,angle:62.73,extra:[-90,135,-111.002]});
  await sample('batch-rotated-'+axis,{machine,action:'batch',rotation:[17,28,-13],angle:-45,extra:[0,37.123,135]});
  await sample('batch-twenty-'+axis,{machine,action:'batch',extra:Array.from({length:19},(_,i)=>i*10+10)});
  await sample('repeat-decimal-'+axis,{machine,action:'repeat',angle:1.125,pitch:-17.625,count:8});
  await sample('repeat-unselected-'+axis,{machine,action:'repeat',pitch:20,count:6,entries:[{selected:false}]});
  const limited={...machine,rotaryA:{...machine.rotaryA,minAngle:-40,maxAngle:70}};
  const short={...stock,flute:20,reach:20};
  const blocked=[
   {action:'drill',angle:-181},{action:'drill',angle:271},{action:'drill',angle:14.0001},
   {action:'drill',pending:27},{action:'drill',p:{...stock,indexedDepth:1,limitBottomOffset:-.2}},
   {action:'drill',p:{...stock,rotarySides:{left:13.999,right:14}}},
   {action:'drill',p:{...stock,rotarySides:{left:30,right:32}}},
   {action:'drill',p:{...stock,rotarySides:{left:15,right:null}}},
   {action:'drill',p:{...stock,rotarySides:{left:25,right:20}}},
   {action:'drill',p:{...stock,drillCycle:'chipBreak',drillChipLift:.25}},
   {action:'batch',extra:[90],p:short},{action:'batch',extra:[0]},
   {action:'batch',extra:[-180,180]},{action:'batch',extra:[270,-90]},
   {action:'batch',extra:[350]},{action:'batch',extra:[11.0005]},{action:'batch',extra:[450]},
   {action:'batch',extra:[90],state:{editing:true}},{action:'batch',extra:[90],state:{pendingRotation:true}},
   {action:'batch',extra:[]},{action:'batch',extra:[90],unapplied:45},
   {action:'batch',extra:[90],p:{...stock,areaMode:'faces'}},
   {action:'batch',extra:[90],p:{...stock,drillHoles:[{kind:'step',xy:[12,10],radius:2}]}},
   {action:'batch',extra:Array.from({length:20},(_,i)=>i*10+10)},
   {action:'repeat',pitch:90,count:1},{action:'repeat',pitch:0,count:4},{action:'repeat',pitch:60,count:21},
   {action:'repeat',pitch:90,count:5},{action:'repeat',pitch:-123,count:4},
   {action:'repeat',pitch:35,count:4,entries:[{selected:true}]},
   {action:'repeat',pitch:35,count:4,state:{draft:true}},
   {action:'change',nextMachine:defaultMachineProfile()},
   {action:'change',nextMachine:limited,entries},{action:'change',nextMachine:limited,angle:-42},
   {action:'change',nextMachine:limited,state:{busy:true}},
   {action:'reorient',nextRotation:[0,0,90],state:{editing:true}},
   {action:'reorient',nextRotation:[45,45,45],entries},
   {action:'reorient',nextRotation:[0,90,0],config:{...config,height:16}},
   {action:'edit',fields:{offsetY:23}},{action:'edit',fields:{length:33}},
   {action:'edit',fields:{width:0}},{action:'edit',fields:{degreesPerMinute:0}},
   {action:'edit',fields:{clearance:.09}},{action:'edit',fields:{fixtureRadius:10001}},
   {action:'edit',fields:{height:24},entries},{action:'edit',fields:{reverse:true},state:{busy:true}},
   {action:'configure',state:{postIndexed:false}},{action:'configure',state:{source:{format:'image'}}},
   {action:'configure',state:{source:{photo:{pixels:'sample'}}}},
   {action:'configure',state:{source:{reliefEditor:{}}}},
   {action:'configure',state:{assembly:{parts:[]}}},
   {action:'configure',state:{editing:true}},{action:'configure',state:{assembly:true}},
   {action:'configure',state:{draft:true}},{action:'configure',entries},{action:'configure',fixtures:[{}]},
   {action:'preview',machine:{...supplied,rotaryA:{...supplied.rotaryA,exampleHardware:false}}}
  ];
  const languages=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
  for(const [i,v] of blocked.entries()){
   await sample('deny-'+axis+'-'+i,{machine,lang:languages[i%10],...v},true);
  }
 }
 return rows;
}
