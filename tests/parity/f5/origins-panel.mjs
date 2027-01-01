// @ts-check
// P17. Change shared setup controls on a resolved single XYZ operation.
// The editor's origin grid and custom coordinate fields are mutually exclusive.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {cases as setup} from './setup.mjs';
import {cases as surface} from './surface.mjs';

const languages=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const axes=['x+','y+','x-','y-'];
const flip={'x+':'x-','x-':'x+','y+':'y-','y-':'y+'};
const heights=['model-top','stock-top','bottom','stock-bottom','custom'];
const click=click=>({click});
const read=(field,value)=>({field,text:String(value)});
const disabled=disabled=>({disabled});

export function scenarios(){
 const face=setup().find(r=>r.id==='face-x-zigzag-x+-false-4');
 const parallel=surface().find(r=>r.id==='surface-angle-x+-0');
 assert(face?.expected?.paths.length&&parallel?.expected?.paths.length);
 assert.equal(parallel.input.p.meshMode,'fixed');
 return languages.map((locale,i)=>{
  const request=structuredClone((i%2?parallel:face).input);
  const {model,p:initial}=request;
  const id='origins-'+initial.operation+'-'+locale;
  const point=i%9;
  const ref=i%3?'stock':'model';
  request.p=updateSetupParameters(initial,{
   originAxis:axes[i%4],originPoint:(point+4)%9,originRef:ref,originZ:heights[(i+1)%5],
   originX:initial.originX??0,originY:initial.originY??0,originZValue:initial.originZValue??0,
   bottomMargin:initial.bottomMargin??.75,top:initial.operation==='parallel'?.375:initial.top
  });
  let p=structuredClone(request.p);
  const steps=[];
  function check(){
   for(const key of ['originRef','originAxis','originZ'])steps.push(read(key,p[key]));
   if(p.originRef==='custom'){
    for(let n=0;n<9;n++)steps.push(disabled('originPoint:'+n));
    steps.push(read('originX',p.originX),read('originY',p.originY));
   }else{
    steps.push(read('originPoint',p.originPoint),disabled('originX'),disabled('originY'));
   }
   steps.push(p.originZ==='custom'?read('originZValue',p.originZValue):disabled('originZValue'));
   const {paths,origin,limits}=generate(structuredClone(model),structuredClone(p));
   assert(paths.length&&origin.position.every(Number.isFinite),id);
   for(const row of paths)assert(row.length&&row.every(pt=>pt.every(Number.isFinite)),id);
   steps.push(click('calculate'),{result:{paths,limits,origin}});
  }
  function change(key,value,button=''){
   assert.notEqual(p[key],value,id+'.'+key);
   if(button)steps.push(click(button));
   else if(typeof value==='number')steps.push({key,type:String(value)});
   else steps.push(click(key),click(key+':'+value));
   p=updateSetupParameters(p,{[key]:value});
   steps.push({invalidated:true});
   check();
  }
  check();
  change('originPoint',point,'originPoint:'+point);
  change('originAxis',axes[(i+1)%4]);
  change('originAxis',flip[p.originAxis],'flip-origin-axes');
  change('originZ',heights[i%5]);
  if(p.originZ==='custom')change('originZValue',i===4?-.375:1.0625);
  if(i<2){
   change('originRef','custom');
   change('originX',-1.1875);
   change('originY',3.5625);
  }
  change('originRef',ref==='stock'?'model':'stock');
  if(i<2)change('originRef','custom');
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}
