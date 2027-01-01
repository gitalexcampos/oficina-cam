// @ts-check
// Independent P15 checks. Do not release unqualified CAM workflows.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {compareDevice} from './device/verify.mjs';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const entry='d6f203627073e862ee705fd1a22f4f8a3638c2dd';
const file='docs/migracao-rust/inventario/fe9df17/DISPOSITIVO-PAINEL-DADOS.json';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const record=process.argv[2]==='--record';
const expected=record?null:JSON.parse(readFileSync(file,'utf8'));
const tested=record?git('rev-parse','HEAD'):expected.tested;
const changed=[
 'native/src/editor/space_mouse.rs','native/src/editor/space_mouse','native/ui/Cargo.toml','native/ui/src/lib.rs',
 'native/ui/src/navigation.rs','native/ui/src/navigation/device.rs','native/ui/src/space_mouse.rs',
 'native/ui/examples/device_support','native/ui/examples/device_web.rs','native/ui/examples/device_probe.rs',
 'native/ui/tests/device.rs','tests/parity/device','tests/parity/device-check.mjs'
];
function guard(){
 git('merge-base','--is-ancestor',entry,tested);
 git('merge-base','--is-ancestor',tested,'HEAD');
 git('diff','--quiet',base,'--','src','tests/auto','tests/helpers','tests/browser','tests/fixtures','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','native','cam-core','tests/parity',...changed.map(p=>':(exclude)'+p));
 const paths=['native','cam-core','tests/parity'];
 git('diff','--quiet',tested,'--',...paths);
 assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
}
guard();
const report={base,entry,tested,...await compareDevice()};
guard();
if(record)writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,expected);
console.log({tested,cases:report.cases,windows:report.windows,web:report.web,panel:report.panel});
