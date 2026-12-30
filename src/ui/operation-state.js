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
 return {name,time};
}
