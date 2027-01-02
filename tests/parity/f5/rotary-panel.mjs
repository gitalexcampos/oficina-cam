// @ts-check
// P33 egui interactions. Pose, stock, effective limits and the entire oriented
// mesh come from the production JS commands exercised by poses.mjs.
import assert from 'node:assert/strict';
import {cases as poses} from './poses.mjs';
import {mountRotary} from '../../../src/cam/rotary/rotary.js';
import * as geometry from '../../../src/cam/rotary/rotary-geometry.js';
import {rotaryFixtureRadius,rotaryStockAxis,rotaryWorkholdingClearance} from '../../../src/cam/rotary/rotary-collisions.js';
import {guardRotarySetup,rotaryGuardText} from '../../../src/cam/rotary/rotary-guards.js';

const click=click=>({click});
const type=(key,value)=>({key,type:String(value)});
const read=(field,value)=>({field,text:String(value)});
const locales=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];

function noteFor(machine,config,tr){
 const kit={...geometry,rotaryFixtureRadius,rotaryStockAxis,rotaryWorkholdingClearance};
 return (patch={})=>{
  const stock={...config,...patch};
  if(stock.shape==='cylinder')stock.height=stock.width;
  try{
   const {note}=guardRotarySetup(stock,machine,kit,key=>{
    assert(tr[key],key);
    return tr[key];
   });
   return read('note',note);
  }catch(error){
   if(!(error instanceof Error)||error.message!==tr.grip)throw error;
   return read('note',error.message);
  }
 };
}

// Read the actual panel translations, including frame-dependent substitutions.
// Only mount-time DOM calls are needed here. No clicks run against this stub.
export function labels(lang,extra=[]){
 const old=Object.getOwnPropertyDescriptor(globalThis,'document');
 const make=()=>({
  options:[],dataset:{},parentElement:{},previousElementSibling:{},firstChild:{},
  classList:{contains:()=>false,toggle(){}},setAttribute(){},addEventListener(){},
  append(){},before(){},after(){},prepend(){},replaceChildren(){},
  closest:make,querySelector:make,querySelectorAll:()=>[]
 });
 const doc={documentElement:{lang},body:make(),getElementById:make,createElement:make,querySelector:make,querySelectorAll:()=>[]};
 Object.defineProperty(globalThis,'document',{configurable:true,value:doc});
 try{
  const result={};
  for(const orientation of ['A','B']){
   const host={machineAxis:()=>({orientation}),workbenchLabel:k=>k};
   const panel=mountRotary({...geometry,rotaryGuardText},host);
   const keys=['angle','length','width','offsetY','speed','reverse','centre','invalid','travel','badAngle','manual','outside',
    'gap','grip','envelope','hardware','limited','exampleNotice','safetyMargin','chuck','jaws','tip','tailstock',
    'batch','batchHint','extraAngle','addAngle','removeAngle','sameAngle','batchLimit','batchArea','chooseAngles',
    'repeat','count','pitch','only','pending','review',...extra];
   result[orientation]=Object.fromEntries(keys.map(k=>[k,panel.tr(k)]));
  }
  return result;
 }finally{
  if(old)Object.defineProperty(globalThis,'document',old);
  else Reflect.deleteProperty(globalThis,'document');
 }
}

export async function scenarios(){
 const matrix=new Map((await poses()).map(row=>[row.id,row]));
 const rows=[];
 function row(id){
  const hit=matrix.get('poses-'+id);
  assert(hit,id);
  return hit;
 }
 function expected(id){
  const sample=row(id);
  assert(sample.expected,id);
  const pose=structuredClone(sample.expected);
  delete pose.results;
  return {expected:pose};
 }
 function start(axis){
  return {...row('single-'+axis).input,action:'preview'};
 }
 function run(id,request,locale,steps){
  rows.push({id:'rotary-panel-'+id,request,locale,steps});
 }
 // Only the initial request enters egui. Additional angles and repeat inputs
 // must come from actual controls. Never provide a result or a path to egui.
 function source(sample){
  const request=structuredClone(sample.input);
  request.action='preview';
  for(const key of ['extra','pitch','count','unapplied','pending'])delete request[key];
  return request;
 }
 function displayed(expected,axis){
  const poses=expected.copies??expected.results.map(r=>r.p);
  return read('positions',poses.map(p=>axis+' '+p.rotaryAngle+'°').join(' · '));
 }
 function plans(axis,locale,tr,initial){
  const deny=i=>row('deny-'+axis+'-'+i);
  const order=angles=>read('order',angles.map(a=>a+'°').join(' · '));
  const add=a=>[type('extra-angle',a),click('add-angle')];
  const single=row('single-'+axis).expected;
  const repeat=row('repeat-'+axis).expected;
  const batch=row('several-'+axis).expected;
  for(const group of [single,batch]){
   for(const result of group.results)assert(result.paths.length);
  }
  run('multiple-'+axis,start(axis),locale,[
   type('angle',deny(3).input.pending),click('multiple'),read('multiple',false),{error:deny(3).error},read('message',tr.pending),
   click('angle-0'),click('multiple'),read('multiple',true),click('calculate'),{error:deny(19).error},
   click('angle-90'),click('angle-180'),click('angle-90'),order([0,180]),click('remove-1'),order([0]),
   click('angle-90'),type('extra-angle',deny(20).input.unapplied),click('calculate'),{error:deny(20).error},initial,
   {...type('extra-angle',180),enter:true},click('angle-270'),order([0,90,180,270]),
   click('calculate'),{expected:batch},displayed(batch,axis),
   click('remove-2'),read('positions',''),order([0,90,270]),initial,
   click('multiple'),read('multiple',false),order([0]),initial
  ]);
  for(const name of ['reversed','batch-rotated','batch-twenty']){
   const sample=row(name+'-'+axis);
   const {angle,extra}=sample.input;
   const steps=[click('multiple'),...extra.flatMap(add),order([angle,...extra])];
   if(name==='batch-twenty'){
    steps.push(...add(200),{error:deny(23).error},read('message',tr.batchLimit),order([angle,...extra]));
    steps.push(click('remove-19'),...add(extra.at(-1)));
   }
   steps.push(click('calculate'),{expected:sample.expected},displayed(sample.expected,axis));
   run(name+'-'+axis,source(sample),locale,steps);
  }
  const errors=[];
  for(const i of [11,14,15,16]){
   const bad=deny(i);
   errors.push(...add(bad.input.extra[0]),{error:bad.error},order([0]),initial);
  }
  run('angle-errors-'+axis,start(axis),locale,[
   click('multiple'),...errors,...add(-180),...add(180),{error:deny(12).error},read('message',tr.sameAngle),order([0,-180]),
   click('remove-1'),...add(270),...add(-90),{error:deny(13).error},order([0,270]),initial
  ]);
  for(const i of [10,21,22]){
   const bad=deny(i);
   run('reject-batch-'+axis+'-'+i,source(bad),locale,[
    click('multiple'),...bad.input.extra.flatMap(add),click('calculate'),{error:bad.error},read('positions',''),initial
   ]);
  }
  run('repeat-'+axis,start(axis),locale,[
   click('calculate'),{expected:single},displayed(single,axis),click('repeats'),read('count',4),read('pitch',90),
   click('repeat'),{expected:repeat},displayed(repeat,axis),
   type('width',62.5),read('positions',''),initial,click('cancel'),initial,
   click('calculate'),{expected:single},click('angle-90'),read('positions',''),expected('drill-'+axis+'-box-90')
  ]);
  for(const name of ['repeat-decimal','repeat-unselected']){
   const sample=row(name+'-'+axis);
   run(name+'-'+axis,source(sample),locale,[
    click('calculate'),click('repeats'),type('count',sample.input.count),type('pitch',sample.input.pitch),
    click('repeat'),{expected:sample.expected},displayed(sample.expected,axis)
   ]);
  }
  const invalid=[];
  for(const i of [24,25,26,27,28]){
   const bad=deny(i);
   invalid.push(type('count',bad.input.count),type('pitch',bad.input.pitch),click('repeat'),{error:bad.error},{expected:single});
  }
  run('repeat-errors-'+axis,start(axis),locale,[
   click('calculate'),click('repeats'),...invalid,type('count',4),type('pitch',90),click('repeat'),{expected:repeat}
  ]);
  const selected=deny(29);
  run('selection-'+axis,source(selected),locale,[
   click('calculate'),click('repeats'),type('count',selected.input.count),type('pitch',selected.input.pitch),
   click('repeat'),{error:selected.error},read('message',tr.only)
  ]);
 }
 for(const [i,locale] of locales.entries()){
  const tr=labels(locale);
  const axis=i%2?'A':'B';
  const other=axis==='A'?'B':'A';
  const initial=expected('single-'+other);
  const mounted=expected('single-'+axis);
  const limit=row('deny-'+axis+'-1');
  const travel=limit.error.replace('travel',tr[axis].travel);
  const note=noteFor(start(axis).machine,mounted.expected.config,tr[axis]);
  run('mount-'+locale,start(other),locale,[
   ...['batch','extraAngle','repeat','count','pitch'].map(k=>read('label.'+k,tr[other][k])),
   initial,read('label.angle',tr[other].angle),read('offsetY',initial.expected.frame.offsetY),click('axis-'+axis),
   mounted,read('axis',axis),read('offsetY',mounted.expected.frame.offsetY),
   ...['angle','length','width','offsetY','speed','reverse','centre','manual'].map(k=>read('label.'+k,tr[axis][k])),
   note(),type('width',61.875),note({width:61.875}),
   type('fixtureRadius',64.1234),note({width:61.875,fixtureRadius:64.1234}),
   type('degreesPerMinute',123),note({width:61.875,fixtureRadius:64.1234,degreesPerMinute:123}),mounted,
   click('cancel'),note(),
   type('angle',limit.input.angle),click('angle-apply'),{error:limit.error},read('message',travel),mounted,
   click('angle-90'),read('angle',90),expected('drill-'+axis+'-box-90'),click('angle-0'),mounted
  ]);
 }
 for(const axis of ['A','B']){
  const initial=expected('single-'+axis);
  const locale=axis==='A'?'pt':'en';
  const tr=labels(locale)[axis];
  plans(axis,locale,tr,initial);
  for(const name of ['fit','fit-rotated','factory']){
   const id=name+'-'+axis;
   const reply=expected(id);
   run(id,row(id).input,locale,[
    reply,read('length',reply.expected.config.length),read('degreesPerMinute',reply.expected.config.degreesPerMinute)
   ]);
  }
  const factory=row('factory-'+axis);
  const base=expected('factory-'+axis);
  const config=base.expected.config;
  const note=noteFor(factory.input.machine,config,tr);
  const width=43.5255;
  const diameterHint=Math.ceil(Math.hypot(width,config.height)*1000)/1000;
  run('jaws-'+axis,factory.input,locale,[
   note(),type('width',width),note({width}),base,click('cylinder'),note({shape:'cylinder',width:diameterHint}),
   type('width',62.375),note({shape:'cylinder',width:62.375}),base,click('cancel'),note(),
   type('length',10),note({length:10}),click('apply'),{error:'grip'},read('message',tr.grip),base,
   click('cancel'),note(),base
  ]);
  const angleSteps=[];
  for(const angle of [-180,-90,37.125,89.999]){
   angleSteps.push({...type('angle',angle),enter:true},expected('drill-'+axis+'-box-'+angle));
  }
  for(const angle of [90,180,270]){
   angleSteps.push(click('angle-'+angle),expected('drill-'+axis+'-box-'+angle));
  }
  for(const i of [0,2]){
   const denied=row('deny-'+axis+'-'+i);
   angleSteps.push(type('angle',denied.input.angle),click('angle-apply'),{error:denied.error},expected('drill-'+axis+'-box-270'));
  }
  run('angles-'+axis,start(axis),locale,[...angleSteps,read('message',tr.badAngle),click('angle-0'),initial]);
  const edit=row('manual-'+axis).input.fields;
  run('manual-'+axis,start(axis),locale,[
   type('offsetY',edit.offsetY),type('offsetZ',edit.offsetZ),click('reverse'),read('reverse',true),initial,
   click('apply'),expected('manual-'+axis),read('offsetY',edit.offsetY),read('offsetZ',edit.offsetZ),
   click('reverse'),type('offsetY',0),click('cancel'),read('reverse',true),read('offsetY',edit.offsetY),expected('manual-'+axis)
  ]);
  const diameter=expected('edit-diameter-'+axis);
  const height=row('edit-height-'+axis).input.fields.height;
  run('diameter-'+axis,start(axis),locale,[
   click('cylinder'),read('shape','cylinder'),read('width',diameter.expected.config.width),initial,
   click('cancel'),read('shape','box'),read('width',initial.expected.config.width),
   type('height',height),click('cylinder'),read('width',Math.ceil(Math.hypot(48,height)*1000)/1000),
   click('cancel'),click('cylinder'),click('apply'),diameter
  ]);
  const cylinder=row('edit-cylinder-'+axis).input.fields;
  run('cylinder-'+axis,start(axis),locale,[
   click('cylinder'),type('width',cylinder.width),type('offsetY',cylinder.offsetY),
   click('apply'),expected('edit-cylinder-'+axis),click('box'),read('height',cylinder.width),
   type('height',height),type('width',48),type('offsetY',initial.expected.frame.offsetY),
   click('apply'),expected('edit-height-'+axis)
  ]);
  const cyl=expected('drill-'+axis+'-cylinder-90');
  run('turn-cylinder-'+axis,start(axis),locale,[
   click('cylinder'),type('width',cyl.expected.config.width),click('apply'),click('angle-90'),cyl,
   type('angle',37.125),click('angle-apply'),expected('drill-'+axis+'-cylinder-37.125')
  ]);
  const edits=[];
  for(const i of [38,39,40,41,42,43]){
   const denied=row('deny-'+axis+'-'+i);
   const [[key,value]]=Object.entries(denied.input.fields);
   edits.push(type(key,value),click('apply'),{error:denied.error},read('message',tr[denied.error]),initial,click('cancel'));
  }
  run('invalid-stock-'+axis,start(axis),locale,[...edits,type('height',height),click('apply'),expected('edit-height-'+axis)]);
  for(const i of [44,45,46,47,48,49,50,51,52,53,54,55]){
   const denied=row('deny-'+axis+'-'+i);
   const request={...denied.input,action:'preview'};
   const steps=[{error:denied.error}];
   if(request.state?.busy)steps.push(click('angle-90'),{error:denied.error},read('angle',0));
   run('access-'+axis+'-'+i,request,locale,steps);
  }
 }
 return rows;
}
