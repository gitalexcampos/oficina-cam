import {ncProgramMessages} from './nc-program-messages.js';
import {ncHeaderMessages} from '../cam/nc-header-messages.js';
import {ncControllerMessages} from './nc-controller-messages.js';
import {ncToolName,ncTranslator} from './nc-language.js';
import {postComment} from './post-processors.js';

// Comments are also part of the restricted language. Some controllers
// interpret directives in parentheses. Do not skip, strip or loosely match
// comments, especially the instructions for the operator at a tool change.
// Share only the localized vocabulary and ASCII escaping with the writer.
export function plateInstructions(language,expect){
 const tr=ncTranslator(language,ncProgramMessages),h=ncTranslator(language,ncHeaderMessages);
 const control=ncTranslator(language,ncControllerMessages);
 const literal=text=>expect('('+text+')','POST_INSTRUCTION');
 const note=text=>language?expect(postComment(text,{id:'mach3'}),'POST_INSTRUCTION'):literal(text);
 const info=(key,...args)=>note(h(key,...args));
 const mm=value=>value.toFixed(3);
 function start(){
  literal('OFICINA CAM - '+tr('full'));
  literal('2 '+tr('operations')+' / 1 '+tr('changes'));
  for(const key of ['stock','reZero','spindle','m6','repeat'])literal(tr(key));
 }
 function tool({id,toolNumber:n,result:{p}}){
  literal(tr('operation')+' '+id+': '+(id===1?'Pocket':'Through holes'));
  // Older, unlocalized low-level output labels all drills as flat tools.
  // Its motions can still be diagnosed but that label blocks review.
  const type=language?ncToolName(p.tool,language)+(id===2?' / '+tr('angle')+' '+p.drillAngle:''):'PLANA';
  note(tr('tool')+' T'+n+' / '+type+' / D'+mm(p.diameter)+' / '+tr('flute')+' '+mm(p.flute)+' / '+tr('reach')+' '+mm(p.reach));
  literal(tr(id===1?'first':'change',n));
  literal(id===1?tr('select',n,'MACH3'):tr('keep'));
 }
 function setup({id,result:r}){
  info('prototype');
  if(id===1){
   info('cadFloor','-4.000');
   info('resolution',mm(r.mesh.tolerance),h('exact-selection-contours'));
   info('rough2d',r.contours.layers.length,'-4.000');
   info('support',mm(r.contours.resolution),mm(r.mesh.tolerance));
   info('roughEntry');
  }
  info('userZero');
  info('orientation','0.000 / 0.000 / 0.000');
  info('setupRotation');
  info('limits',mm(r.limits.bottom),'0.000');
  info('limitsTip');
  if(id===1){
   info('area',h('cavity'),h('grid',mm(r.area.h)));
   info('areaVertical');
  }
  info('zero',language?h('stock')+' / X '+h('minimum')+' / Y '+h('minimum'):'BLOCO  X MINIMO / Y MINIMO',h('stock-top'));
  info('position','0.000','0.000','0.000');
  info('setZero');
  info('tipZero');
  info(r.fixtureReport?'fixtures':'noFixtures');
 }
 function axes(arcs){
  if(arcs)note(control('arc2'));
  info('axes',h('axisDirections','X+','Y+'));
  info('align');
 }
 return {start,tool,setup,axes,blend:()=>note(control('cv'))};
}
