// @ts-check
// The original controls still own the mode transitions, selection data and tablet gestures.
const labels={
 'pick-stock':'Bloco','pick-cavity':'Cavidade','pick-curved-boundary':'Faces',
 'pick-silhouette':'Silhueta','pick-model-lines':'Linhas'
};
export function regionModes(op,vector,available){
 if(vector||!['adaptive3d','zContour','scallop','parallel','profile2d','chamfer','contours2d','adaptive2d'].includes(op))return [];
 const finish=op==='zContour'||op==='scallop';
 return Object.keys(labels).filter(id=>{
  if(id==='pick-stock')return !finish&&op!=='profile2d'&&op!=='chamfer';
  if(id==='pick-model-lines'&&op!=='profile2d'&&op!=='chamfer')return false;
  if(id==='pick-silhouette'&&finish)return false;
  return available(id);
 });
}

export function initRegionPicker(get){
 const area=get('areaMode');
 const group=get('pick-cavity').parentElement;
 const stock=get('pick-stock');
 stock.onclick=()=>{
  area.value='stock';
  area.dispatchEvent(new Event('change'));
 };
 const choices=area.querySelectorAll('option');
 function sync(operation,vector){
  const modes=regionModes(operation,vector,id=>!get(id).hidden);
  group.classList.toggle('region-picker',modes.length>0);
  stock.hidden=!modes.includes(stock.id);
  if(!modes.length){
   if(get('pick-silhouette').dataset.shortLabel){
    get('pick-silhouette').textContent='▢ Usar silhueta inteira';
    delete get('pick-silhouette').dataset.shortLabel;
   }
   group.removeAttribute('role');
   group.removeAttribute('aria-label');
   return;
  }
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Área de usinagem · XY');
  get('profile-area-mode').hidden=true;
  if(modes.includes('pick-silhouette'))get('pick-silhouette').dataset.shortLabel='1';
  const current=area.value;
  const picking=modes.find(id=>id!=='pick-stock'&&id!=='pick-silhouette'&&get(id).getAttribute('aria-pressed')==='true');
  const active=picking??({
   stock:stock.id,cavity:'pick-cavity',silhouette:'pick-silhouette','model-lines':'pick-model-lines',
   faces:'pick-curved-boundary','cad-profile':'pick-curved-boundary','cad-pocket':'pick-curved-boundary'
  })[current];
  group.style.setProperty('--regions',String(modes.length));
  for(const id of modes){
   const button=get(id);
   const selected=id===active;
   button.classList.toggle('current-region',selected);
   if(id==='pick-stock')button.setAttribute('aria-pressed',String(selected));
   if(button.textContent.includes('Cancelar busca'))continue;
   const text=picking===id?'Concluir':labels[id];
   if(button.textContent!==text)button.textContent=text;
  }
 }
 function options(mode){
  const faceModes=['faces','cad-profile','cad-pocket'];
  const selected=faceModes.includes(area.value)?area.value:mode;
  for(const choice of choices)if(faceModes.includes(choice.value))choice.hidden=choice.value!==selected;
 }
 // In the compact row, switching modes replaces the mode list. Only Clear discards inactive selections.
 return {sync,options,compact:()=>group.classList.contains('region-picker')};
}
