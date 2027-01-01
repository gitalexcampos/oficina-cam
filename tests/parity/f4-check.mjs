// Audit the frozen F4 run from disk. No browser, network, build or writes.
// Catalog membership and target assignment are separate from device qualification.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {INTERFACE_LANGUAGES,translateText} from '../../src/i18n/i18n.js';
import {parseProject} from '../../src/projects/project.js';
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const base='c555d278e53dc0032aaf93638c903c33cddb04cd';
const code='38a4f65878c13841f2737078ef2873fe2d8e01f4';
const dir='f4-doc-01', inventory='f1-inventory-QMYkLx';
const root='artifacts/131', docs='docs/migracao-rust/inventario/fe9df17';
const read=(...p)=>readFileSync(join(...p));
const get=(...p)=>read(root,dir,...p);
const json=(...p)=>JSON.parse(get(...p).toString());
const hash=v=>createHash('sha256').update(v).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
git('merge-base','--is-ancestor',base,code);
git('merge-base','--is-ancestor',code,'HEAD');
git('diff','--quiet',sha,code,'--','src','tests/browser','tests/auto','tests/helpers','tests/fixtures','package.json','package-lock.json');
git('diff','--quiet',base,code,'--','native/project/Cargo.lock','native/ui/Cargo.lock','cam-core/Cargo.lock','native/Cargo.lock','tests/parity/f3-check.mjs');
git('diff','--quiet',sha,'--','src','tests/auto','tests/helpers');
const blobs=new Map(git('ls-tree','-r',sha).split('\n').map(s=>[s.split('\t')[1],s.split('\t')[0].split(' ').at(-1)]));
const inv=read(root,inventory,'report.json');
assert.equal(hash(inv),'2b25590547fde7d8ffbe769eb8cf2faeb7177083ca77db81fef2932f612d9f6e');
function selection(key,count){
 const source=read(root,inventory,key+'.jsonl');
 assert.equal(hash(source),JSON.parse(inv).hashes[key+'.jsonl']);
 const a=source.toString().trim().split('\n').map(s=>JSON.parse(s)).filter(t=>t.phase==='F4');
 assert.equal(a.length,count);
 for(const item of a)assert.equal(blobs.get(item.file),item.blob,item.id);
 return a;
}
const matrix=selection('matriz',401),tests=selection('testes',385);
const testSet=new Set(tests.map(t=>t.id));
assert.equal(matrix.filter(m=>testSet.has(m.id)).length,41);
const doc=name=>read(docs,name+'.md').toString().replaceAll('\r','');
const catalog=[];
for(const [,table,,links] of doc('MATRIZ').matchAll(/^\| ([^|]+?) \| [A-Z]+ \| (\d+) \| (.+)/gm)){
 for(const [,page] of links.matchAll(/\]\(([^()]+)\.md\)/g)){
  for(const row of doc(page).split('\n')){
   const id=row.match(/^- \[[ x]\] \*\*([^*]+)\*\* · F4 · /)?.[1];
   if(id)catalog.push({id,table,page,source:row.split(sha+'/')[1]?.split(/[)#]/)[0]});
  }
 }
}
assert.equal(new Set(catalog.map(t=>t.id)).size,1304);
const group=file=>{
 if(/app-settings/.test(file))return 'settings';
 if(/configuration|project-compression/.test(file))return 'configurations';
 if(/recovery|persistence|project-writer/.test(file))return 'recovery';
 if(/draft/.test(file))return 'drafts';
 if(/tabs|startup-project|project-access|project-files|project-session/.test(file))return 'client';
 if(/importers/.test(file))return 'imports';
 return 'documents';
};
function fold(items,field){
 const out={};
 for(const item of items){
  const key=field(item);
  (out[key]??=[]).push(item.id);
 }
 return Object.fromEntries(Object.keys(out).sort().map(key=>[key,{n:out[key].length,ids:hash(out[key].sort().join('\n'))}]));
}
const trace={f0:fold(catalog,r=>r.table),state:fold(matrix,r=>r.file),tests:fold(tests,r=>r.file)};
assert.equal(Object.keys(trace.tests).length,57);
for(const [name,value] of Object.entries(trace.tests))value.control=group(name);
const commands=get('project.log').toString();
const counts=[...commands.matchAll(/test result: ok\. (\d+) passed; 0 failed; (\d+) ignored/g)].map(m=>m.slice(1).map(Number));
assert.equal(counts.length,16);
assert.equal(counts.reduce((n,r)=>n+r[1],0),1);
assert.match(commands,/test compare \.\.\. ignored, requires isolated project.js observations/);
const cases=counts.reduce((n,r)=>n+r[0],0);
assert.equal(cases,96);
assert.match(get('settings.log').toString(),/test compare \.\.\. ok/);
assert.match(get('settings.log').toString(),/4 passed; 0 failed; 0 ignored/);
assert.match(get('transport.log').toString(),/client_windows_transport \.\.\. ok/);
assert.match(get('complete','windows.log').toString(),/2 passed; 0 failed; 0 ignored/);
const logs={};
for(const [k,n] of Object.entries({original:214,safety:205,capture:276,'capture-extra':65,'capture-more':46,'capture-last':14,stl:1})){
 const bytes=get(k+'.log');
 assert.ok(bytes.toString().includes('pass '+n)&&bytes.toString().includes('fail 0'),k);
 logs[k]={n,sha:hash(bytes)};
}
const words=read('src/projects/project-tabs.js').toString().split('const projectTabWords=')[1].split('};')[0]+'}';
const labels=runInNewContext('('+words+')',{}, {timeout:1000});
const rows=read('native/ui/src/localization/projects.rs').toString();
let translations=0;
for(const [,source,values] of rows.matchAll(/\("([^"]+)",\[([^\]]+)\]\)/g)){
 const key=Object.keys(labels.pt).find(k=>labels.pt[k]===source);
 const actual=JSON.parse('['+values.trim().replace(/,$/,'')+']');
 const expected=INTERFACE_LANGUAGES.map(lang=>key?labels[lang][key]:translateText(source,lang));
 assert.deepEqual(actual,expected,source);
 translations+=actual.length;
}
assert.equal(translations,160);
const report=json('documents.json');
assert.equal(report.ref,sha);
assert.equal(report.stl.meshes,66);
assert.deepEqual([report.cases,report.accepted,report.rejected,report.normalized,report.deferred],[1661,695,966,3,2]);
assert.deepEqual(report.versions,Array.from({length:54},(_,i)=>i+1));
assert.equal(hash(get('native.json')),report.native);
assert.equal(report.native,report.web);
assert.equal(hash(get('documents_web_bg.wasm')),report.wasm);
assert.deepEqual(report.settings.errors,['Changed','RecoveryPending']);
const native=json('native.json'),identities=createHash('sha256');
assert.equal(native.length,report.cases);
assert.equal(readdirSync(join(root,dir,'corpus')).length,native.length);
let normalized=0;
for(const {name,changed,issue} of native){
 const {raw,external}=json('corpus',name);
 assert.ok(name.endsWith(hash(raw)+'.json'));
 let accepted=false;
 try{parseProject(raw,{externalTransfer:external});accepted=true;}catch{}
 assert.equal(accepted,issue===null,name);
 if(changed)normalized++;
 if(accepted)identities.update(name).update(hash(changed??raw));
}
assert.equal(normalized,3);
assert.equal(identities.digest('hex'),report.files);
for(const [key,file] of [['draft','v54'],['resumed','resumed'],['pair','pair']])assert.equal(hash(get(file+'.ofcam')),report[key]);
const draft=parseProject(get('v54.ofcam').toString()), resumed=parseProject(get('resumed.ofcam').toString());
assert.deepEqual(resumed.draft,draft.drafts[0]);
assert.deepEqual(resumed.drafts,draft.drafts.slice(1));
assert.deepEqual(resumed.operations,draft.operations);
const before=json('pair.ofcam');
const checked=read(root,'f3-08/native-classic/Controle131.ofcam');
const preview=read(root,'f3-08/native-classic/preview.bin');
const recovery='proof-uYbPqm', recovered=json(recovery,'result.json');
assert.equal(recovered.sha,sha);
assert.equal(recovered.project,hash(checked));
assert.equal(recovered.wasm,hash(get('recovery_web_bg.wasm')));
assert.deepEqual(recovered.errors,[]);
assert.deepEqual(recovered.abort,['AbortError',1,true]);
assert.deepEqual(recovered.restart.slice(0,2),[hash(checked),hash(checked)]);
assert.deepEqual(recovered.race.race.slice().sort(),['RECOVERY_INDEX_FULL','ok']);
assert.deepEqual(recovered.race.writes.slice().sort(),[0,2]);
assert.equal(recovered.race.full[2],10000);
assert.deepEqual(recovered.rescue,['s10000',null,'s9999',10000]);
assert.equal(recovered.writer.failed.fileError,'NotAllowedError');
assert.equal(recovered.writer.closed.fileError,'QuotaExceededError');
assert.equal(recovered.writer.last,'s9');
const targets=[];
const runs={classic:'tabs-classic-zNalwE',landscape:'tabs-landscape-08VxKc',portrait:'tabs-portrait-1gOTKJ'};
for(const [mode,web] of Object.entries(runs)){
 const win='tabs-win-'+mode+'-23224', folder='native-'+mode;
 const events=get('complete',win,'snapshots.txt').toString().trim().split(/\r?\n/);
 assert.deepEqual(events.map(e=>e.split('|')[0]),['draft','switched','three','recovered']);
 assert.match(events[0],/dirty=true.*tabs=3;tab=4;archive=true/);
 assert.match(events[2],/dirty=true.*tabs=3;tab=3/);
 assert.match(events[3],/passes=73;points=146;segments=293.*tabs=1/);
 assert.match(get('complete',win,'gpu.txt').toString(),/backend: Dx12/);
 assert.ok(checked.equals(get('complete',folder,'Controle131.ofcam')));
 assert.ok(preview.equals(get('complete',folder,'recalculated.bin')));
 const changed=get('complete',win,'switched.ofcam');
 const book=JSON.parse(changed);
 assert.equal(book.activeConfigurationId,before.configurations[1].id);
 assert.deepEqual(book.configurations,before.configurations);
 const w=json(web,'report.json');
 assert.equal(w.passed,true);
 assert.equal(w.states.length,19);
 assert.deepEqual(w.errors,[]);
 assert.equal(w.backend,mode==='portrait'?'Gl':'BrowserWebGpu');
 assert.equal(w.preview,hash(preview));
 const data=Object.fromEntries(w.states.map(e=>[e.label,e.sha]));
 for(const [key,value] of Object.entries({first:hash(checked),draft:report.draft,cancel:report.draft,resume:report.resumed,pair:report.pair,switched:hash(changed)}))assert.equal(data[key],value);
 for(const key of ['bad','bad-drop','return-a','keep'])assert.equal(data[key],data['camera-a']);
 for(const key of ['return-b','restore','recalculated'])assert.equal(data[key],data['camera-b']);
 assert.notEqual(data['camera-a'],data['camera-b']);
 assert.equal(w.stored.at(-1).sha,data.restore);
 assert.equal(data.saved,data['copy-v54']);
 assert.equal(data.saved,data.discard);
 if(targets.length)assert.deepEqual(data,targets[0].data);
 targets.push({mode,win,web,backend:w.backend,states:w.states.length,desktop:hash(get('complete',win,'snapshots.txt')),edge:hash(get(web,'report.json')),data});
}
const evidence={sha,base,code,dir,cases,translations,logs,trace,documents:report,targets,preview:hash(preview),recovery,
 recoveryResult:hash(get(recovery,'result.json')),wasm:hash(get('command_web_bg.wasm')),native:hash(get('project.log')),
 windows:hash(get('complete','windows.log')),transport:hash(get('transport.log')),settings:hash(get('settings.log'))};
if(process.argv[2]==='--report')console.log(JSON.stringify(evidence,null,2));
else{
 assert.deepEqual(evidence,JSON.parse(read(docs,'F4-DADOS.json')));
 console.log({code,cases,translations,files:report.cases,versions:report.versions.length,stl:report.stl.meshes,web:targets.map(t=>t.states),status:'ok'});
}
