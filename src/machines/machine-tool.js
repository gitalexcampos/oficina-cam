import {validateMachineProfile,machineHolderKey,tappingMachineKey} from './machine-profile.js';

// Holder dimensions belong to the mounted machine; stickout/shank and cutting
// geometry remain operation-local tool data. Unknown machine geometry must
// never fall back to a stale holder saved in a tool library.
export function withMachineHolder(tool,machine){
 const profile=validateMachineProfile(machine);
 return {...tool,holderDiameter:profile.holderDiameter??null,holderLength:profile.holderLength??null};
}
export function machineHolderResultMatches(result,machine){
 if(!result)return false;
 if(result.operations)return result.operations.every(entry=>machineHolderResultMatches(entry.result,machine));
 if(result.p?.operation==='tap'&&(!result.tapping?.key||result.tapping.key!==tappingMachineKey(machine)))return false;
 const expected=machineHolderKey(machine);
 if(result.machineHolderFingerprint!==undefined)return result.machineHolderFingerprint===expected;
 return machineHolderKey({holderDiameter:result.p?.holderDiameter??null,holderLength:result.p?.holderLength??null})===expected;
}
export function migrateLegacyMachineHolder(input,candidates=[]){
 const machine=validateMachineProfile(input);
 if(['holderDiameter','holderLength'].some(key=>Object.hasOwn(input??{},key)))return machine;
 // A single machine envelope conservatively encloses the holders registered
 // on operations in old projects, without silently losing their geometry.
 const dimensions={};
 for(const key of ['holderDiameter','holderLength']){
  const values=candidates.map(value=>value?.[key]).filter(value=>typeof value==='number'&&Number.isFinite(value)&&value>0&&value<=2000);
  if(values.length)dimensions[key]=Math.max(...values);
 }
 return validateMachineProfile({...machine,...dimensions});
}
