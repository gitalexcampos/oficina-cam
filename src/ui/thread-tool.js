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
export function updateThreadToolFields(active,prefix='',find=id=>document.getElementById(id)){
 for(const key of threadToolKeys){
  const id=prefix+key,input=find(id);
  if(!input)continue;
  find(id+'-field').hidden=input.disabled=!active;
  input.required=active;
 }
}
