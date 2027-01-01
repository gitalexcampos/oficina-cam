// @ts-check
// Independent preparation for P14, P15 and P51. F5 remains open.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {compareCamera} from './view/verify.mjs';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const entry='ae689797ada11347989d2beee5f5cfc15a2d5367';
const file='docs/migracao-rust/inventario/fe9df17/VISTA-DADOS.json';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const record=process.argv[2]==='--record';
const expected=record?null:JSON.parse(readFileSync(file,'utf8'));
const tested=record?git('rev-parse','HEAD'):expected.tested;
const changed=[
 'native/src/editor/mod.rs','native/src/editor/redraw.rs','native/src/editor/space_mouse.rs',
 'native/src/render/guides.rs','native/ui/Cargo.toml','native/ui/src/lib.rs','native/ui/src/view_buttons.rs',
 'native/ui/src/navigation.rs','native/ui/examples/camera_support','native/ui/examples/camera_web.rs',
 'native/ui/examples/camera_probe.rs','native/ui/tests/camera.rs','tests/parity/view','tests/parity/view-check.mjs'
];
function guard(){
 git('merge-base','--is-ancestor',entry,tested);
 git('merge-base','--is-ancestor',tested,'HEAD');
 git('diff','--quiet',base,'--','src','tests/auto','tests/helpers','tests/browser','tests/fixtures','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','native','cam-core','tests/parity/f5',...changed.map(p=>':(exclude)'+p));
 const paths=['native','tests/parity/view','tests/parity/view-check.mjs'];
 git('diff','--quiet',tested,'--',...paths);
 assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
}
guard();
const report={base,entry,tested,...await compareCamera()};
guard();
if(record)writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,expected);
console.log({tested,cases:report.cases,windows:report.windows,web:report.web,panel:report.panel});
