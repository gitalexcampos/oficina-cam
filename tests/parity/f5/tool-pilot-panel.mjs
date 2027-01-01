// @ts-check
// A registered tap supplies the nominal pilot diameter, not the depth
// measured on the stock. Exercise the original fillTapping handler.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {defaultTaps} from '../../../src/tools/tool-library.js';
import {tapFeed} from '../../../src/tools/tap-tool.js';
import {fillTapping} from '../../../src/ui/tapping-ui.js';
import {translateText,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {cases} from './holes.mjs';

function fill(p,t){
 const dom=globalThis.document;
 const controls={};
 try{
  globalThis.document={getElementById:id=>controls[id]??={}};
  fillTapping(p);
  assert.equal(controls.tapConfirmed.checked,true);
  fillTapping({...t,drillRetract:controls.tapRetract.value});
  return controls;
 }finally{
  if(dom)globalThis.document=dom;
  else delete globalThis.document;
 }
}

export function scenarios(){
 const request=cases().find(r=>r.id==='holes-tap-right').input;
 const click=click=>({click});
 const field=(field,text)=>({field,text:String(text)});
 return INTERFACE_LANGUAGES.map((locale,i)=>{
  const {p,model,...context}=structuredClone(request);
  const t=defaultTaps()[i%2];
  const form=fill(p,t);
  assert.equal(form.tapConfirmed.checked,false);
  assert.equal(form.tapPilotDepth.value,'');
  Object.assign(p,t,{libraryToolId:t.id,drillPilotDepth:11.5,rpm:400,blankConfirmed:false});
  p.feed=p.plunge=tapFeed(p);
  let error;
  try{generate(model,structuredClone(p),undefined,context)}
  catch(e){assert(e instanceof Error);error=e.message}
  assert.equal(error,'Confirme o pré-furo em todos os centros antes de calcular.');
  p.blankConfirmed=true;
  const {paths,origin,limits,tapping,pathEntryHeights}=generate(model,p,undefined,context);
  const steps=[field('pilot',true),click('operation-library-select'),click('operation-library-select:'+t.id),
   field('pilot',true),click('operation-library-use'),field('pilot',form.tapConfirmed.checked),
   field('drillRetract',form.tapRetract.value),field('drillPilotDepth',form.tapPilotDepth.value),
   field('pilotDiameter',form.tapPilotDiameter.value),field('tapLeadLength',form.tapLeadLength.value),
   field('tool-number',t.toolNumber),field('rpm',''),{disabled:'calculate'},
   {key:'rpm',type:'400'},field('feed',p.feed),{disabled:'calculate'},
   {key:'drillPilotDepth',type:'11.5'},click('calculate'),{error:translateText(error,locale)},
   {invalidated:true},click('pilot'),click('calculate'),{result:{paths,origin,limits,tapping,pathEntryHeights}},click('save')];
  return {request,locale,id:'pilot-'+t.tapKind+'-'+locale,steps};
 });
}
