import {threadToolDefaults,threadToolKeys} from '../tools/thread-mill.js';

const threadToolLabels={
 threadAngle:'Ângulo do perfil · °',threadTeeth:'Dentes axiais · 1 = perfil único',
 threadPitchMin:'Passo mínimo da fresa · mm',threadPitchMax:'Passo máximo da fresa · mm'
};
export function threadToolFields(prefix=''){
 return threadToolKeys.map(key=>{
  const id=prefix+key,limits=key==='threadTeeth'?'min="1" max="64" step="1"':'min="0.001" max="'+(key==='threadAngle'?179.999:2000)+'" step="any"';
  return '<label id="'+id+'-field" hidden>'+threadToolLabels[key]+'<input id="'+id+'" type="number" '+limits+' value="'+threadToolDefaults[key]+'" disabled></label>';
 }).join('');
}
// TPI is an alternate editor for the pitch, never a second source of truth.
// In particular changing the project unit cannot rescale threads per inch.
const pitchEditors=new WeakMap();
export function syncThreadTPI(pitch){
 if(!pitch?.ownerDocument)return;
 let editor=pitchEditors.get(pitch);
 if(!editor){
  const control=pitch.closest('label'),doc=pitch.ownerDocument,label=doc.createElement('label'),input=doc.createElement('input');
  input.id=pitch.id+'-tpi';input.type='number';input.min='0';input.step='any';
  label.textContent=pitch.id.endsWith('PitchMin')?'TPI máximo':pitch.id.endsWith('PitchMax')?'TPI mínimo':'Fios por polegada · TPI';
  label.append(input);control.after(label);
  editor={label,input,control,editing:false};
  pitchEditors.set(pitch,editor);
  pitch.addEventListener('input',()=>syncThreadTPI(pitch));
  input.addEventListener('input',event=>{
   event.stopPropagation();
   if(pitch.disabled||pitch.readOnly)return;
   const tpi=input.valueAsNumber,value=25.4/tpi;
   editor.editing=true;
   try{
    pitch.value=tpi>0&&Number.isFinite(value)?String(value):'';
    // Reuse the same invalidation, synchronized feed and pilot checks as a
    // direct pitch edit. Never put the rounded TPI display back into the CAM.
    pitch.dispatchEvent(new Event('input',{bubbles:true}));
   }finally{editor.editing=false;}
  });
  input.addEventListener('blur',()=>syncThreadTPI(pitch));
 }
 const {input,label,control}=editor;
 label.hidden=control.hidden;input.disabled=pitch.disabled;input.readOnly=pitch.readOnly;
 if(!editor.editing){
  const value=25.4/pitch.valueAsNumber;
  input.value=Number.isFinite(value)&&value>0?String(Number(value.toPrecision(12))):'';
 }
}
export function updateThreadToolFields(active,prefix='',find=id=>document.getElementById(id)){
 for(const key of threadToolKeys){
  const id=prefix+key,input=find(id);
  if(!input)continue;
  find(id+'-field').hidden=input.disabled=!active;
  input.required=active;
  if(key==='threadPitchMin'||key==='threadPitchMax')syncThreadTPI(input);
 }
}
