// @ts-check
// Drafts are inputs, never machining jobs. The selected editor already has
// its own slot in legacy projects and must not be duplicated in this list.
export function parkedEdits(state,chosen){
 return state?.drafts?.some(d=>d.editingDirty&&(!chosen||chosen.some(e=>e.id===d.editingId)))??false;
}
export function draftCount(items){
 return items?.filter(item=>item.editingId==null).length??0;
}
export function readOperationDrafts(input,current,operations,read,limit){
 if(input===undefined)return [];
 const invalid=()=>Error('Arquivo de projeto inválido.');
 if(!Array.isArray(input)||input.length>limit)throw invalid();
 const ids=new Set([current.editingId]);
 const items=input.map(raw=>{
  const d=read(raw);
  if(d.rotationPending)throw invalid();
  if(d.editingId===null){
   if(!d.pending||d.editingDirty)throw invalid();
  }else{
   const saved=operations.find(e=>e.id===d.editingId);
   if(!d.editingDirty||d.pending||ids.has(d.editingId)||saved?.parameters.operation!==d.parameters.operation)throw invalid();
   ids.add(d.editingId);
  }
  return d;
 });
 if(items.length&&operations.length+draftCount(items)+(current.pending&&current.editingId==null?1:0)>limit)
  throw Error('O projeto deve conter até 20 operações.');
 return items;
}

// Only documents with additional drafts need the reader barrier. Keep the
// base version intact (including packed, assisted and external configurations).
export function wrapOperationDrafts(envelope,input){
 const present=input.configurations?.some(row=>row.state.drafts?.length)??!!input.drafts?.length;
 if(!present)return envelope;
 return {...envelope,draftBaseVersion:envelope.version,version:54};
}
export function unwrapOperationDrafts(data,externalTransfer){
 if(data.version!==54)return false;
 if(externalTransfer||!Number.isInteger(data.draftBaseVersion)||data.draftBaseVersion<1||data.draftBaseVersion>=54)
  throw Error('Formato ou versão de projeto não reconhecido.');
 data.version=data.draftBaseVersion;
 delete data.draftBaseVersion;
 return true;
}
