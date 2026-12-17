import {createLinkedSources,findLinkedSource} from './assembly-links.js';

// Only this adapter knows how a SolidCraft body survives document restarts.
// A transient document is rebound only by an explicit user action.
const provider={
 read:source=>source?.solidcraft,
 identity:link=>JSON.stringify([link.documentKey??link.documentId,link.bodyId]),
 sameSession:(a,b)=>a.documentId===b.documentId,
 sameBody:(a,b)=>a.bodyId===b.bodyId&&(a.documentKey&&b.documentKey
  ?a.documentKey===b.documentKey:a.documentId===b.documentId),
 canRebind:(link,documentId,bodyId)=>!link.documentKey&&link.documentId===documentId&&link.bodyId===bodyId
};
export function linkedSolidCraftSource(assembly,link){
 return findLinkedSource(assembly,provider,link);
}
export function createAssemblyLinks(options){
 return createLinkedSources(provider,options);
}
