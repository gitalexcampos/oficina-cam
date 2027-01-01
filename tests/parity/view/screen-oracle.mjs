// @ts-check
// Extract the four actual toolbar handlers from the frozen single-setup app.
// Use the same viewport as camera-oracle and feed neither side projected data.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';
import {scenario} from './camera-oracle.mjs';

const read=name=>readFileSync(new URL('../../../src/'+name,import.meta.url),'utf8');
const html=read('index.html');
const app=read('app/app.js');
const ids=['iso','topview','sideview','fit'];
const controls=ids.map(id=>{
 const pattern=new RegExp('<button id="'+id+'" title="([^"]+)">([^<]+)</button>');
 const [,title,label]=html.match(pattern)??[];
 assert(title&&label,id);
 const prefix="$('"+id+"').onclick=()=>{";
 const start=app.indexOf(prefix);
 assert(start>=0);
 const end=app.indexOf('};',start);
 const handler=app.slice(start+prefix.length,end);
 assert(handler.endsWith('draw();'));
 return {title,label,handler};
});

function click(index,state){
 let paints=0;
 const context={...state,workAxisAngle:()=>0,fixtureManager:null,draw:()=>paints++};
 runInNewContext(controls[index].handler,context,{timeout:500});
 assert.equal(paints,1);
 for(const key of Object.keys(state))state[key]=context[key];
}

export function screens(){
 return INTERFACE_LANGUAGES.map((locale,i)=>{
  const tablet=i%3!==0;
  const viewport=[[860,570],[768,1024],[1024,768]][i%3];
  const {input,expected}=scenario('toolbar-'+locale,send=>{
   const before=send('read');
   send('pivot',[8,9,-10]);
   const shifted=before.matrix.with(12,61).with(14,112);
   send('matrix',shifted);
   send('button',[1]);
   send('button',[2]);
   send('button',[0]);
   const fitted=send('button',[3]);
   assert.deepEqual(fitted.pivot,[8,9,-10]);
   send('matrix',shifted.with(3,.01),false);
   send('extents',before.extents);
   send('fit');
   send('read');
  },{viewport,click});
  const {events,...data}=input;
  const steps=events.map((event,i)=>{
   const selector=event.op==='button'?{button:event.values[0]}:{event};
   return {...selector,...expected[i]};
  });
  const labels=controls.map(({label,title})=>[label,title].map(key=>translateText(key,locale)));
  return {locale,tablet,input:data,labels,steps};
 });
}
