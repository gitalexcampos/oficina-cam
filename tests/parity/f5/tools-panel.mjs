// @ts-check
// Same operator events in the native component and operation_web. Only the
// test reads the JS catalog and calculations, never the panel or the worker.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate} from '../../../src/cam/engine.js';
import {seedDefaultTools,readToolLibrary} from '../../../src/tools/tool-library.js';
import {translateText,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {cases} from './holes.mjs';

const map=new Map();
const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
seedDefaultTools(storage);
const catalog=readToolLibrary(storage);
const tool=n=>catalog.find(t=>t.toolNumber===n);
const select='operation-library-select',apply='operation-library-use',notice='operation-library-message';
const click=click=>({click});
const field=(field,value)=>({field,text:String(value)});
const pick=id=>[click(select),click(select+':'+id),field(select,id)];
const label=(t,locale)=>field('operation-library-option:'+t.id,
 'T'+t.toolNumber+' · '+translateText(t.name,locale)+' · Ø'+t.diameter);
const data=JSON.parse(readFileSync('artifacts/131/default-face/reference/classic-draft.json','utf8')).worker.request;
const face=p=>{
 const {paths,limits,face,origin,modelSize}=generate(data.model,structuredClone(p));
 return {result:{paths,limits,face,origin,modelSize}};
};

export function scenarios(){
 const rows=[];
 const drills=cases().find(r=>r.id==='holes-drill-simple').input;
 for(const locale of INTERFACE_LANGUAGES){
  const request=structuredClone(data);
  const t=tool(14),original=tool(1),wrong=tool(2);
  assert.equal(request.p.libraryToolId,original.id);
  const before=face(request.p);
  const after=face({...request.p,...t,libraryToolId:t.id,reach:26});
  const error=translateText('Não foi possível aplicar: Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.',locale);
  const steps=[field(select,original.id),label(original,locale),label(t,locale),field('tool-number',3),
   click('calculate'),before,...pick(''),{disabled:apply},before,
   ...pick(wrong.id),field('libraryToolId',original.id),click(apply),field(notice,error),
   field('tool','flat'),field('tool-number',3),before,
   ...pick(t.id),field(notice,''),field('feed',original.feed),before,click(apply),{invalidated:true},
   field('tool-number',14),field('tool',t.tool),field('libraryToolId',t.id),field('feed',t.feed),
   field('rpm',t.rpm),field('plunge',t.plunge),field('reach',''),field('shankDiameter',6),
   {disabled:'calculate'},{key:'reach',type:'26'},click('calculate'),after,
   click('save'),click('edit'),field(select,t.id),field('tool-number',14),click('calculate'),after,click('save')];
  rows.push({request,id:'picker-face-'+locale,locale,steps});
  const drill=structuredClone(drills);
  const cutter=tool(4);
  const p={...drill.p,...cutter,libraryToolId:cutter.id,feed:270,plunge:270,rpm:3200};
  const {paths,limits,origin}=generate(drill.model,p);
  const note=translateText('Cabe ao operador usar uma fresa de topo reto com corte ao centro, compatível com o mergulho axial, fixar a peça e conferir o avanço de furação.',locale);
  rows.push({id:'picker-drill-'+locale,locale,request:drill,steps:[
   field(select,''),{disabled:apply},label(cutter,locale),...pick(original.id),
   field('operation-plunge-note',note),field('tool','drill'),field('feed',drill.p.feed),
   ...pick(cutter.id),field('operation-plunge-note',''),click(apply),{invalidated:true},
   field('tool-number',4),field('libraryToolId',cutter.id),field('feed',''),field('rpm',''),
   {disabled:'calculate'},{key:'feed',type:'270'},{disabled:'calculate'},{key:'rpm',type:'3200'},
   click('calculate'),{result:{paths,limits,origin}},click('save')
  ]});
 }
 return rows;
}
