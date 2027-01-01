// @ts-check
// Exercise the frozen functions. The test deliberately does not compute any
// expected outcome from a Rust snapshot or grant production host permissions.
import vm from 'node:vm';
import {INTERFACE_LANGUAGES,translateText} from '../../src/i18n/i18n.js';
import {appFunction,appSource} from '../helpers/app-source.mjs';
import {createDraftTree} from '../../src/ui/draft-tree.js';
import {readOperationDrafts} from '../../src/projects/operation-drafts.js';
import {updateSetupParameters} from '../../src/projects/setup-update.js';
import {createOperationDraft} from '../../src/ui/operation-draft-state.js';
import {selectedCADProfiles} from '../../src/cam/2d/profile-2d.js';
import {selectedCavities} from '../../src/cam/3d/cavity.js';
import {PlungeChoices} from '../../src/application/plunge-review.js';

const translations=key=>INTERFACE_LANGUAGES.map(language=>translateText(key,language));

class OperatorEvent extends Event{
 constructor(field,angle){
  super(field.endsWith('-use')?'click':'input');
  this.field=field;
  this.angle=angle;
 }
 get target(){return {id:this.field,valueAsNumber:this.angle};}
 get isTrusted(){return true;}
}

function plunge(steps){
 const session=new PlungeChoices();
 const result=[];
 for(const {p,action,number=1,id,field,angle} of steps){
  const event=field&&field!=='synthetic'?new OperatorEvent(field,angle):new Event('input');
  switch(action){
   case 'select': session.select(event,p,number);
    break;
   case 'change': session.change(field?event:{target:{id:'flute'}},p,number);
    break;
   case 'save': session.save({id,parameters:p,toolNumber:number});
    break;
   case 'edit': session.edit(id);
    break;
   case 'retain': session.retain([{id,parameters:p,toolNumber:number}]);
    break;
   case 'use':
    try{
     session.authorize(p,number,id);
     result.push(true);
    }catch(error){
     result.push(translations(error.message));
    }
    break;
   default:throw Error(action);
  }
 }
 return result;
}

// Minimal children for draw() to obtain the actual titles and singular/plural hint.
class Element {
 children=[];
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 setAttribute(){}
}
const documentStub={createElement:()=>new Element(),createDocumentFragment:()=>new Element()};
function label({language,count,live,program,number}){
 const list=new Element();
 const hint=new Element();
 const get=id=>id==='draft-list'?list:hint;
 const shelf=createDraftTree({get,language:()=>language,busy:()=>false,translate:s=>s});
 const row={name:'A',toolNumber:number,editingId:null};
 shelf.restore(Array(count).fill(row));
 globalThis.document=documentStub;
 try{
  shelf.draw(live?row:null,program,{});
  return [list.children[0].children[0].children[0].children[0].textContent,hint.textContent];
 }finally{
  delete globalThis.document;
 }
}

function shelfTrace(steps){
 const shelf=createDraftTree({changed(){}});
 const frames=[];
 for(const [action,arg] of steps){
  let removed;
  switch(action){
   case 'park': shelf.park(structuredClone(arg));
    break;
   case 'takeEdit':
    removed=shelf.edit(arg);
    shelf.remove(removed);
    break;
   case 'takeNew': {
    if(arg!==0)throw Error('Fixture expects the first new draft');
    removed=shelf.edit(null);
    if(removed)shelf.remove(removed);
    break;
   }
   case 'geometry': shelf.restore(shelf.transformed(p=>p));
    break;
   case 'setup': shelf.restore(shelf.transformed(p=>updateSetupParameters(p,arg),false));
    break;
   default:throw Error(action);
  }
  frames.push([shelf.snapshot(),shelf.length,shelf.count,shelf.edited(),shelf.edited([{id:1}]),
   shelf.edited([{id:2}]),shelf.edited([]),removed??null]);
 }
 return frames;
}

const reviewSource=appSource.split(/\r?\n/).find(line=>line.trimStart().startsWith('review.onclick='));
if(!reviewSource)throw Error('Missing project-area-confirm');
const start=appFunction('startNewOperation');
export function reference(c){
 switch(c.kind){
  case 'shelf':return shelfTrace(c.steps);
  case 'plunge':return plunge(c.steps);
  case 'label':return label(c);
  case 'restore':{
   try{
    const drafts=readOperationDrafts(c.items,c.current,c.saved,value=>value,20);
    return drafts.length?{drafts}:{};
   }catch{
    return null;
   }
  }
  case 'setup':return updateSetupParameters(c.p,c.setup);
  case 'review':{
   let message;
   const scope={readParameters:()=>c.p,review:{},selectedCADProfiles,selectedCavities,leadUI:{reviewMessage:()=>c.leads?'lead':''},
    status(value){message=value;},invalidate(){},draftNeedsAreaReview:true};
   vm.runInNewContext(reviewSource+'\nreview.onclick()',scope);
   return scope.draftNeedsAreaReview?translations(message):true;
  }
  case 'resume':{
   let resumed=false;
   const scope={operation:c.op,editingId:null,draftPending:true,projectIOBusy:false,worker:null,cavityWorker:null,
    recalculationRun:null,document:{querySelector:()=>({})},cylTrace:{surface:{operation:()=>c.surface}},
    model:{},request:c.request,next:c.next,entries:[],$:{},editingDirty:false,confirmOperationLeave(){},resume(){resumed=true;}};
   vm.runInNewContext(start+'\nstartNewOperation(request,resume,next)',scope);
   return resumed;
  }
  case 'prepare':{
   const fields=Object.fromEntries(Object.entries(c.fields).map(([key,value])=>[key,{value,defaultValue:c.defaults[key]}]));
   const form=createOperationDraft({get:k=>fields[k]});
   form.prepare({click(){}},c.operation,c.dxf);
   return Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]));
  }
  default:throw Error(c.kind);
 }
}
