// @ts-check
// Compare the original editor's commands after it resolves its STEP candidates.
// A small DOM adapter captures field values only. No geometry is fabricated.
import assert from 'node:assert/strict';
import {createChamferEditor} from '../../../src/ui/chamfer-selection.js';
import {chamferResolvedSelections} from '../../../src/cam/2d/chamfer-geometry.js';
const base={operation:'chamfer',areaMode:'model-lines',chamferAutoSide:true,chamferAutoChain:true,
 tool:'vbit',diameter:6,tipDiameter:.1,vAngle:90,flute:4,reach:20,blankConfirmed:true,meshTolerance:.01,
 chamferMode:'sharp',chamferDimension:'width',chamferWidth:.5,chamferTipOffset:.2,chamferPasses:1,
 allowance:0,top:0,profileLineSide:'left',silhouetteSide:'outside',millDirection:'climb'};
function harness(){
 const items=new Map();
 const element=()=>({
  append(){},replaceChildren(){},getClientRects:()=>[1],querySelectorAll:()=>[],focus(){},
  addEventListener(name,fn){this[name]=fn;}
 });
 const getElementById=id=>{
  if(!items.has(id))items.set(id,element());
  return items.get(id);
 };
 return {getElementById,createElement:element,createDocumentFragment:element};
}

export async function sides(name,model,options,profileLineSources,cadProfiles){
 const context={origin:{position:[0,0,0]},limits:{top:0,bottom:-5},job:{profileLineSources}};
 const p={...base,profileLines:profileLineSources};
 if(cadProfiles.length){
  p.areaMode='cad-profile';
  p.cadProfiles=cadProfiles;
 }
 const resolved=chamferResolvedSelections(model,p,context);
 const picks=resolved.map(({id,side})=>({id,side}));
 assert(picks.length>1&&picks.every(p=>p.side));
 const actions=[{type:'apply'},{type:'mode',kind:'chain'},{type:'flip',index:0},{type:'reset'},
  {type:'change',index:1,side:picks[1].side},{type:'change',index:0,side:picks[0].side},{type:'prepare'},
  {type:'mode',kind:'edge'},{type:'apply',areaMode:'faces'},{type:'apply',areaMode:'model-lines'},
  {type:'restore',areaMode:'cad-profile'},{type:'drop',id:picks[1].id},{type:'reset'}];
 const state={areaMode:p.areaMode,blankConfirmed:true};
 const input={probe:'sides',picks,state,actions};
 const expected=[];
 const previous=globalThis.document;
 const doc=harness();
 const get=doc.getElementById;
 Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
 try{
  const prepared=get('chamferPrepared');
  prepared.checked=true;
  let ready;
  const drawn=new Promise(resolve=>{ready=resolve;});
  const editor=createChamferEditor({startPicking(){},redraw:()=>ready(),invalidate(){}});
  editor.restore(p);
  editor.sync(model,p,1,context,options);
  await drawn;
  for(const event of actions){
   const menu=get('chamfer-edge');
   if(event.index!==undefined){
    menu.value=String(event.index);
    menu.onchange();
   }
   switch(event.type){
    case 'mode':
     get('chamfer-pick-modes').click({target:{closest:()=>({dataset:{kind:event.kind}})}});
     break;
    case 'flip':get('chamfer-flip').onclick();break;
    case 'change':
     get('chamfer-side').value=event.side;
     get('chamfer-side').onchange();
     break;
    case 'reset':get('chamfer-reset-sides').onclick();break;
    case 'drop':editor.drop(event.id);break;
    case 'prepare':prepared.checked=true;break;
    case 'restore':{
     const saved={areaMode:event.areaMode};
     editor.apply(saved);
     editor.restore(JSON.parse(JSON.stringify(saved)));
     break;
    }
   }
   const outgoing={areaMode:event.areaMode??p.areaMode};
   editor.apply(outgoing);
   const {chamferSides}=outgoing;
   expected.push({blankConfirmed:prepared.checked,kind:editor.kind(),chamferSides});
  }
 }finally{
  if(previous===undefined)Reflect.deleteProperty(globalThis,'document');
  else Object.defineProperty(globalThis,'document',{value:previous,configurable:true});
 }
 return {id:'step-sides-'+name,input,expected};
}
