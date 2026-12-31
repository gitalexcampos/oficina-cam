// @ts-check
// Only the baseline for the active editor. Additional drafts belong to the current setup.
export function createOperationDraft({read,get,revision,dirty,setDirty}){
 /** @type {string|null} */
 let initial=null;
 let calculating=false;
 let ownRevision=-1;
 let wasDirty=false;
 let opening=false;
 function snapshot(){
  try{
   const fields=['operation-name','tool-number','operation-coolant'].map(id=>get(id)?.value);
   return JSON.stringify([read(),fields],(_,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v);
  }catch{
   return null;
  }
 }
 function start(){
  initial=snapshot();
  calculating=false;
  ownRevision=-1;
 }
 function change(mark){
  if(opening)return false;
  const pending=calculating||initial===null||initial!==snapshot();
  if(pending||ownRevision!==-1){
   const original=ownRevision===revision()?wasDirty:dirty();
   mark();
   if(!pending){
    setDirty(original);
    ownRevision=-1;
   }else{
    wasDirty=original;
    ownRevision=revision();
   }
  }
  return pending;
 }
 return {
  get opening(){return opening;},
  open(button,op,dxf,reset,tool){
   opening=true;
   try{
    reset();
    this.prepare(button,op,dxf);
    tool(op);
    start();
   }
   finally{opening=false;}
  },
  prepare(button,op,dxf){
   restorePassDefaults(get);
   if(dxf&&!['drill','bore','thread','screwSeat','tap'].includes(op)){
    get('limitBottomRef').value='stock-bottom';
    get('limitBottomOffset').value='0';
   }
   button.disabled=false;
   button.loadingStrategy=true;
   try{button.click();}
   finally{delete button.loadingStrategy;}
  },
  start,change,
  calculate(){calculating=true;},
  clear(){initial=null;calculating=false;ownRevision=-1;},
  capture(){return {initial,calculating,ownRevision,wasDirty};},
  restore(value){
   if(value)({initial,calculating,ownRevision,wasDirty}=value);
   else this.clear();
  }
 };
}

function restorePassDefaults(get){
 for(const key of ['meshTolerance','depth','resolution','adaptiveLoad','adaptiveFineStep','adaptiveHelixDiameter',
  'adaptiveRampAngle','scallopHeight']){
  const field=get(key);
  if(field?.defaultValue!==undefined)field.value=field.defaultValue;
 }
}
