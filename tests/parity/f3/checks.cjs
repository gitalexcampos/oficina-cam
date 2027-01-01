// @ts-check
// Regression checks against the unchanged portable client and the Rust contracts.
'use strict';
const {execFileSync}=require('node:child_process');
const {mkdtempSync,writeFileSync}=require('node:fs');
const {join,resolve}=require('node:path');
const dir=mkdtempSync(resolve('artifacts/131/f3-safety-'));
console.log(dir);
function run(name,file,...args){
 const text=execFileSync(file,args,{encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024,
  env:{...process.env,OFICINA_UI_EVIDENCE:dir}});
 writeFileSync(join(dir,name+'.txt'),text,{flag:'wx'});
 console.log(name,text.slice(-235));
}
run('safety',process.execPath,'tests/parity/f1-safety.mjs');
run('navigation',process.execPath,'tests/browser/recalculation-navigation.cjs');
run('drafts',process.execPath,'tests/browser/operation-drafts.cjs');
function test(name,manifest,...args){
 run(name,'cargo','test','--locked','--offline','--manifest-path',manifest+'/Cargo.toml','-j','2',...args);
}
test('editor','native','--lib','--test','editor','--test','preferences','--test','calculation',
 '--test','view_preset','--test','tablet_dock','--test','touch_navigation','--test','path_preview');
test('project','native/project','--target-dir','artifacts/131/project-target','--features','timing','--lib','--tests');
test('kernel','cam-core','--target-dir','artifacts/131/project-target','--features','rust-xy','--lib');
test('ui','native/ui','--features','client','--lib');
test('transport','native/ui','--features','client','--example','client_windows');
run('features','cargo','tree','--offline','--locked','--manifest-path','native/ui/Cargo.toml','--features','client',
 '--target','wasm32-unknown-unknown','-e','features');
