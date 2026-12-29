import {flatDrillChoiceError,isFlatDrill,validateFlatDrillIntent} from '../cam/2d/drilling.js';
import {isVerticalProfile,validateVerticalProfileIntent,verticalProfileChoiceError} from '../cam/2d/profile-2d.js';

// Only the host maps operation intent to a worker permission. Parameters and
// project files contain neither that permission nor the operator's choice.
const drill=Object.freeze({
 key:'flatDrillAuthorized',validate:p=>validateFlatDrillIntent(p),error:flatDrillChoiceError
});
const profile=Object.freeze({
 key:'verticalProfileAuthorized',validate:p=>validateVerticalProfileIntent(p),error:verticalProfileChoiceError
});
export function plungeReview(p){
 return isFlatDrill(p)?drill:isVerticalProfile(p)?profile:null;
}

// Compare the actual cutter even when two library records reuse the same T.
// Feed, depth, workholding and clearance are validated afresh on every run.
function cutter(p,toolNumber){
 return {operation:p.operation,tool:p.tool,library:p.libraryToolId||'',toolNumber,
  diameter:p.diameter,flute:p.flute,flutes:p.flutes??2,reach:p.reach??null,shankDiameter:p.shankDiameter??null};
}
function same(a,b){
 return !!a&&Object.keys(b).every(key=>Object.is(a[key],b[key]));
}
function trusted(event){
 return event instanceof Event&&event.isTrusted===true;
}

// One instance per live setup. Private fields survive in-memory navigation,
// never JSON or structuredClone. The detached editor cannot change a saved
// operation's choice until its update actually commits.
export class PlungeChoices{
 #saved=new Map();
 #draft=null;
 #manual=false;
 copy(){
  const copy=new PlungeChoices();
  copy.#saved=new Map(this.#saved);
  copy.#draft=this.#draft;
  copy.#manual=this.#manual;
  return copy;
 }
 edit(id){
  this.#manual=false;
  this.#draft=this.#saved.get(id)??null;
 }
 select(event,p,toolNumber){
  this.edit();
  if(!trusted(event)||!plungeReview(p)||p.tool!=='flat')return;
  const id=event.currentTarget?.id??event.target?.id;
  const angle=id==='profileRampAngle'&&event.target?.valueAsNumber===90;
  const selected=isVerticalProfile(p)&&(id==='profilePassMode'||angle);
  if(event.type==='click'?!['library-use','operation-library-use'].includes(id):event.type!=='input'||id!=='tool'&&!selected)return;
  this.#draft=cutter(p,toolNumber);
  // Direct selection of a custom flat drill clears its dimensions. Let the
  // operator complete that cutter one field at a time until first use.
  this.#manual=!p.libraryToolId&&event.type==='input'&&!(p.diameter>0&&p.flute>0);
 }
 change(event,p,toolNumber){
  if(!this.#draft)return;
  const next=cutter(p,toolNumber);
  if(same(this.#draft,next))return;
  const id=event.target.id,key=id==='tool-number'?'toolNumber':id;
  if(this.#manual&&trusted(event)&&plungeReview(p)&&same({...this.#draft,[key]:next[key]},next))this.#draft=next;
  else this.edit();
 }
 save({id,parameters,toolNumber}){
  if(this.matches(parameters,toolNumber))this.#saved.set(id,this.#draft);
  else this.#saved.delete(id);
 }
 retain(entries){
  const current=new Set(entries.filter(e=>this.matches(e.parameters??e.result?.p,e.toolNumber,e.id)).map(e=>e.id));
  for(const id of this.#saved.keys())if(!current.has(id))this.#saved.delete(id);
 }
 matches(p,toolNumber,id){
  return PlungeChoices.reviewed(this,p,toolNumber,id);
 }
 authorize(p,toolNumber,id){
  const review=plungeReview(p);
  review.validate(p);
  if(!this.matches(p,toolNumber,id))throw Error(review.error);
  if(id===undefined)this.#manual=false;
 }
 static reviewed(session,p,toolNumber,id){
  if(!session||typeof session!=='object'||!(#saved in session)||!plungeReview(p))return false;
  const choice=id===undefined?session.#draft:session.#saved.get(id);
  return same(choice,cutter(p,toolNumber));
 }
}
