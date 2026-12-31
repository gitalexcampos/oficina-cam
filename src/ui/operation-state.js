// @ts-check
const labels={
 pending:['○','Falta calcular'],dirty:['✎','Alterada'],stale:['↻','Desatualizada'],error:['!','Erro de cálculo'],
 collision:['⚠','Colisão detectada'],review:['◇','Revisar região'],calculating:['◷','Calculando…'],ready:['✓','Calculada']
};

export function operationState(entry,{reviewing,running,edited,approved}){
 if(running)return 'calculating';
 if(entry.collisionBlocked)return 'collision';
 if(entry.needsAreaReview||reviewing)return 'review';
 if(edited)return 'dirty';
 if(!entry.result?.paths?.length){
  if(entry.calculationFailure&&entry.calculationFailure===entry.staleReason)return 'error';
  return entry.staleReason?'stale':'pending';
 }
 return approved(entry)?'ready':'stale';
}

export function operationRowHeader(document,info,checkbox,entry,options){
 const {state,authoredName,title,detail,timing}=options;
 const name=document.createElement('strong');
 const details=document.createElement('small');
 const time=document.createElement('small');
 const badge=document.createElement('small');
 const [symbol,text]=labels[state];
 badge.className='operation-state';
 badge.dataset.icon=symbol;
 badge.textContent=text;
 if(entry.staleReason)badge.title=entry.staleReason;
 if(authoredName)for(const label of [name,checkbox,info])label.setAttribute('data-i18n-authored','');
 name.textContent=title;
 details.textContent=detail;
 time.className='operation-time';
 time.textContent=timing;
 info.append(name,details,badge,time);
 if(options.row)renderOperationDetails(document,info,entry,name,time,options);
 return {name,time};
}

function renderOperationDetails(document,info,entry,name,time,options){
 const {state,authoredName,row:li,roughTool,p,assembly,fixtureManager,index,last,locked,disabled,
  partsLabel,partName,trimNote,exclusionText,warningText,planarWallWarning,flatFinishIcon,editOperation,removeOperation,moveOperation}=options;
  if(p.operation==='contours2d'){name.className='planar-operation-name';const icon=document.createElement('span');icon.innerHTML=flatFinishIcon();name.prepend(icon);}
  if(state==='collision'&&fixtureManager.inspection.valid(entry))fixtureManager.inspection.mark(time,entry);
 if(roughTool){
  const stages=document.createElement('small');stages.textContent='T'+roughTool.toolNumber+' Ø'+roughTool.diameter+' → T'+entry.toolNumber+' Ø'+p.diameter;
  info.insertBefore(stages,time);
 }
 if(typeof assembly!=='undefined'&&assembly&&p.assemblyIds?.length&&p.operation!=='face'){
  const parts=document.createElement('small'),names=assembly.instances.filter(part=>p.assemblyIds.includes(part.id)).map(part=>partName(part));
  parts.className='asm-operation-parts';parts.setAttribute('data-i18n-skip','');
  parts.title=names.join(' · ');parts.textContent=names.length<=2?parts.title:partsLabel()+' · '+names.length;
  info.append(parts);
 }
 if(entry.result?.surfaceStats?.trimmedEnds){
  const note=document.createElement('small');note.className='operation-wall-warning rotary-exclusion';
  note.setAttribute('data-i18n-skip','');note.textContent=note.title=trimNote(entry.result.surfaceStats);info.append(note);
 }
 if(entry.result?.rotaryExclusion){
  const note=document.createElement('small');note.className='operation-wall-warning rotary-exclusion';
  note.setAttribute('data-i18n-skip','');note.textContent=note.title=exclusionText(entry.result);info.append(note);
 }
 if(p.adaptiveEngagement&&entry.result?.adaptive3d?.unreachableContours>0||entry.result?.adaptive2d?.remainingBeyondTolerance>0){
  const warning=document.createElement('small');
  warning.className='operation-wall-warning';
  warning.textContent='⚠ Material restante';
  warning.title=warningText(entry.result);
  info.append(warning);
 }
 if(entry.result?.contours?.wallClearance?.adjusted){const warning=document.createElement('small');warning.className='operation-wall-warning';warning.textContent='⚠ Afastamento das paredes';warning.title=planarWallWarning(entry.result);info.append(warning);}li.append(info);const actions=document.createElement('div');actions.className='program-actions';
  if(entry.result?.fixtureAvoidance?.version===1){const warning=document.createElement('small');warning.className='operation-wall-warning';warning.textContent='⚠ Afastamento dos fixadores';warning.title=fixtureManager?.describeAvoidance?.(entry.result)??'';info.append(warning);}
 function add(label,title,callback,blocked=false){
  const b=document.createElement('button');
  b.textContent=label;b.title=title;
  if(label==='Editar')b.dataset.camHelp='operation-edit';
  if(authoredName)b.setAttribute('data-i18n-authored','');
  b.setAttribute('aria-label',title);
  b.disabled=blocked||disabled||(label!=='Editar'&&locked);
  b.onclick=callback;
  actions.append(b);
 }
 add('↑','Subir '+entry.name,()=>moveOperation(index,-1),index===0);
 add('↓','Descer '+entry.name,()=>moveOperation(index,1),last);
 add('Editar','Editar '+entry.name,()=>editOperation(entry.id));
 add('×','Remover '+entry.name,()=>removeOperation(entry.id));
 li.append(actions);
}
