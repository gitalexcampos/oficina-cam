// @ts-check
// Navigation hints only. The engine remains responsible for validating the complete job.
export function operationNeeds(p,limits,count,review=false){
 const items=[];
 const z=p.operation==='zContour',scallop=p.operation==='scallop';
 const region=p.areaMode==='faces'?!!(p.cadFaces?.length||scallop&&p.areaFaces?.length):
  p.areaMode==='cavity'?!!(p.areaCavities?.length||p.areaCavity):!!p.zRegion;
 if(review)items.push(['Rever seleção','pick-cavity']);
 if(z||scallop){
  if(!region)items.push(['Escolher região',p.areaMode==='faces'?'pick-curved-boundary':'pick-cavity']);
  const slopes=p.zSlopeMin>=(z?1:0)&&p.zSlopeMax<=(z?90:85)&&p.zSlopeMax>=p.zSlopeMin;
  if(!slopes)items.push(['Rever inclinação','zSlopeMin']);
  if(!limits||!(limits.top>limits.bottom))items.push(['Rever alturas','limitTopRef','heights']);
  else if(region&&slopes&&count===0)items.push(['Sem superfície na faixa','zSlopeMin']);
  if(region&&count===null&&!review)items.push(['Rever seleção','z-pick-region']);
 }
 if((z||scallop||p.operation==='parallel'&&['barrel','form'].includes(p.tool))&&
    !p.zPrecleared&&!Object.hasOwn(p,'formRoughTool'))items.push(['Confirmar desbaste','zPrecleared']);
 return items;
}

export function operationGuidance(get,open){
 const box=get('operation-needs');
 let previous='';
 function focus(id,tab='area'){
  open(tab);
  const target=get(id);
  target?.scrollIntoView({block:'nearest'});
  target?.focus({preventScroll:true});
 }
 return {
  update(items,editing){
   const signature=JSON.stringify([items,editing]);
   if(signature===previous)return;
   previous=signature;
   const doc=box.ownerDocument;
   box.replaceChildren();
   box.hidden=!items.length&&!editing;
   if(items.length){
    const title=doc.createElement('strong');
    title.textContent='Falta:';
    box.append(title);
    for(const [label,id,tab] of items){
     const link=doc.createElement('button');
     link.type='button';
     link.textContent=label;
     link.onclick=()=>focus(id,tab);
     box.append(' ',link);
    }
   }
   if(editing){
    const reason=doc.createElement('div');
    reason.textContent='Atualize ou descarte a edição para mudar de operação.';
    box.append(reason);
   }
  },
  route(){
   const first=box.querySelector('button');
   first?.click();
   return !!first;
  },
  finish(model,p,limits,highlight,review,picking,corner){
   get('zSlopeMin').min=p.operation==='scallop'?'0':'1';
   get('zSlopeMax').max=p.operation==='scallop'?'85':'90';
   for(const id of ['cavity-fields','area-usage-hint','profile-area-mode','area-summary'])get(id).hidden=true;
   if(picking)get('area-message').hidden=true;
   get('z-pick-region').dataset.corner=corner?'second':'first';
   get('z-pick-region').setAttribute('aria-pressed',String(picking));
   let count=null;
   try{if(limits)count=highlight(model,p,limits).size;}catch{/* Incomplete region. */}
   const hint=get('z-contour-selection');
   hint.textContent=picking?(corner?'Clique no canto oposto.':'Clique no primeiro canto da região na vista superior.'):
    p.operation==='scallop'?'Escolha uma cavidade, faces ou uma região XY.':'Escolha uma cavidade, faces STEP ou uma região XY.';
   if(!picking&&count){
    const label=hint.ownerDocument.createElement('span');
    label.textContent='Facetas no intervalo de inclinação';
    hint.replaceChildren(label,' · '+count);
   }
   return operationNeeds(p,limits,count,review);
  }
 };
}
