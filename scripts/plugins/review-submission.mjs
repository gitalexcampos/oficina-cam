// Run from the trusted checkout. Never import code from a submission.
import {readRegularFile} from '../security/read-regular-file.mjs';
import {entryShape,matchPackage,repositoryPath,compatible} from '../../src/plugins/plugin-directory.js';
import {verifyPackage,check,PACKAGE_LIMIT} from '../../src/plugins/plugin-package.js';
import {accessChanges} from '../../src/plugins/plugin-catalog.js';

export async function review(entry,raw,previous){
 check(entry.kind==='community');
 entryShape(entry);
 const m=entry.manifest;
 const path=repositoryPath(entry.repository,entry.revision,entry.file);
 if(previous){
  entryShape(previous);
  check(previous.manifest.id===m.id&&entry.fingerprint===previous.fingerprint,'publisher');
 }
 for(const edition of m.editions){
  check(compatible(entry,edition,entry.minApp),'compatibility');
  await matchPackage(entry,raw,await verifyPackage(raw,edition));
 }
 check(m.editions.length>0);
 return {path,id:m.id,version:m.version,identity:entry.identity,sha256:entry.sha256,
  fingerprint:entry.fingerprint,permissions:m.capabilities,actions:m.actions,
  increases:accessChanges(m,previous?.manifest)};
}
if(import.meta.main){
 const [, ,metadata,artifact,prior]=process.argv;
 function read(path){
  const data=readRegularFile(path,PACKAGE_LIMIT);
  return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data);
 }
 console.log(JSON.stringify(await review(JSON.parse(read(metadata)),read(artifact),prior?JSON.parse(read(prior)):null),null,2));
}
