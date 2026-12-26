// A previous writer could append once to a full index. Allow that single
// overflow on disk for rescue, but never publish it or choose a victim.
const recoveryLimit=10000;
export function createRecoveryIndex({validateSlot,normalizeName=name=>name,translate=text=>text}){
 const invalid=()=>Object.assign(Error(translate('Índice de recuperação inválido.')),{name:'DataError'});
 const full=()=>Object.assign(Error(translate('Limite de cópias de recuperação atingido.')),{name:'QuotaExceededError',code:'RECOVERY_INDEX_FULL'});
 function read(input,formatName=normalizeName){
  if(input==null)return null;
  if(input.version!==1||!Array.isArray(input.slots)||input.slots.length>recoveryLimit+1)throw invalid();
  const slots=[],ids=new Set();
  for(const item of input.slots){
   const slotId=validateSlot(item?.slotId);
   if(ids.has(slotId)||typeof item.name!=='string'||!Number.isFinite(item.savedAt)||item.savedAt<0)throw invalid();
   ids.add(slotId);slots.push({slotId,name:formatName(item.name),savedAt:item.savedAt});
  }
  // Older indexes can have no latest pointer. The overflow writer always
  // pointed to the copy it had just added.
  if(input.latest===null?slots.length>recoveryLimit:!ids.has(input.latest))throw invalid();
  return {version:1,latest:input.latest,slots};
 }
 function writable(latest,slots){
  if(slots.length>recoveryLimit)throw full();
  // Existing names and the new record have already been normalized.
  return read({version:1,latest,slots},name=>name);
 }
 function replace(current,metadata){
  const slot=metadata.slotId;
  return writable(slot,[...current.slots.filter(item=>item.slotId!==slot),metadata]);
 }
 function remove(current,requestedSlot){
  if(current.slots.length>recoveryLimit&&requestedSlot==null)throw full();
  const slot=requestedSlot??current.latest,slots=current.slots.filter(item=>item.slotId!==slot);
  const latest=current.latest===slot?(slots.slice().sort((a,b)=>b.savedAt-a.savedAt)[0]?.slotId??null):current.latest;
  return writable(latest,slots);
 }
 return {read,replace,remove};
}
