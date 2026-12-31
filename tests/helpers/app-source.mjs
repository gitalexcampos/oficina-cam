import * as originGeometry from '../../src/geometry/origin-geometry.js';
import * as originPicker from '../../src/ui/origin-picker.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as operationUI from '../../src/ui/operation-state.js';
import * as operationReport from '../../src/application/operation-report.js';
import * as modelIdentity from '../../src/projects/model-identity.js';
import {createProjectWriter,savedProjectMessage} from '../../src/projects/project-writer.js';
import {projectToolKey} from '../../src/tools/operation-presets.js';
import {limitZoom} from '../../src/ui/spacemouse-camera.js';

export const appSource=fs.readFileSync(new URL('../../src/app/app.js',import.meta.url),'utf8');

// Compile through the first complete declaration or statement. Line breaks
// need not coincide with its end. Only the caller's VM executes the snippet.
function isolate(pattern,terminator,label){
 const match=pattern.exec(appSource);
 assert.ok(match,'Missing app source for '+label);
 const start=match.index;
 for(let end=appSource.indexOf(terminator,start);end>=0;end=appSource.indexOf(terminator,end+1)){
  const candidate=appSource.slice(start,end+1);
  try{new vm.Script(candidate);return candidate;}
  catch(error){if(!(error instanceof SyntaxError))throw error;}
 }
 throw Error('Cannot isolate '+label);
}

export function appFunction(name){
 const pattern=new RegExp(String.raw`^[ \t]*(?:async[ \t]+)?function\s+${RegExp.escape(name)}\s*\(`,'m');
 return isolate(pattern,'}',name);
}

export function syncAppFunction(name){
 const code=appFunction(name);
 assert.match(code,/^\s*function\b/,name+' must be synchronous');
 return code;
}

export function appParameterIds(){
 const match=/\bids\s*=\s*(\[[^\]]*\])/.exec(appSource);
 assert.ok(match,'app parameter IDs');
 return vm.runInNewContext(match[1]);
}

export function strategyBinding(){
 return isolate(/^[ \t]*for\s*\(\s*const\s+\w+\s+of\s+document\s*\.\s*querySelectorAll\s*\(\s*['"]\[data-op\]['"]\s*\)\s*\)/m,';','strategy buttons');
}

export function controlBinding(id,property){
 const action=property==='addEventListener'?/addEventListener\s*\(/.source:RegExp.escape(property)+'\\s*=';
 const pattern=new RegExp(String.raw`^[ \t]*\$\(\s*['"]${RegExp.escape(id)}['"]\s*\)\s*\.\s*${action}`,'m');
 return isolate(pattern,';',id+'.'+property);
}

export function parameterInputBinding(){
 return isolate(/^[ \t]*for\s*\(\s*const\s+\w+\s+of\s+ids\s*\)\s*\$\(\s*\w+\s*\)\s*\.\s*addEventListener\b/m,';','parameter input bindings');
}

// Functions that already left app.js. A test context gets the same modules
// that the page imports, next to its own file and storage doubles.
export function provideAppModules(context){
 const {persist:persistProjectSnapshot}=createProjectWriter({
  writeFile:(...args)=>context.writeProjectHandle(...args),
  saveRecovery:record=>context.saveProjectRecovery(record),
  onRecovery:record=>context.showProjectRecovery?.(record)
 });
 const provided={rotary:null,camWorkspace:null,...originGeometry,...originPicker,...operationReport,...operationUI,...modelIdentity,
  projectToolKey,savedProjectMessage,persistProjectSnapshot,limitZoom};
 for(const [name,value] of Object.entries(provided))if(!Object.hasOwn(context,name))context[name]=value;
 return context;
}
