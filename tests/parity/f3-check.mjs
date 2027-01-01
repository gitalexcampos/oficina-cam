// @ts-check
// Reconstruct the F3 report from local artifacts. No builds, downloads or changed expectations.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';

const code='60e5a819665591bcb7e3d685b5831e7c5edeabf2';
const base='421d3c7613fb3ec059c7970e2b550d9ef6e1e2d0';
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const run='f3-08', safety='f3-safety-sTahim', control='f3-origin-f1ba4ad081b34ea6a0b6a701750c6a0a';
const xy='f3-xy-35189db51bd443e39073d9885518f3d4', repeat='f3-xy-ijbpxz';
const docs='docs/migracao-rust/inventario/fe9df17';
const root='artifacts/131';
const read=(...names)=>readFileSync(join(root,...names));
const hash=data=>createHash('sha256').update(data).digest('hex');
const text=(...names)=>read(...names).toString('utf8').trim();
const lines=(...names)=>text(...names).split(/\r?\n/);
const git=(...args)=>execFileSync('git',args,{windowsHide:true,encoding:'utf8'}).trim();
git('merge-base','--is-ancestor',base,code);
git('merge-base','--is-ancestor',code,'HEAD');
git('diff','--quiet',sha,code,'--','src','tests/browser','tests/auto','tests/helpers','scripts/build','package.json','package-lock.json');
git('diff','--quiet',base,code,'--','tests/parity/f0-check.cjs','tests/parity/f1-check.cjs','tests/parity/f2-check.mjs',
 'native/ui/Cargo.lock','native/project/Cargo.lock','cam-core/Cargo.lock','native/Cargo.lock');
const inventory=read('f1-inventory-QMYkLx','report.json');
assert.equal(hash(inventory),'2b25590547fde7d8ffbe769eb8cf2faeb7177083ca77db81fef2932f612d9f6e');
const list=read('f1-inventory-QMYkLx','testes.jsonl');
assert.equal(hash(list),JSON.parse(inventory.toString()).hashes['testes.jsonl']);
const tests=list.toString().trim().split('\n').map(line=>JSON.parse(line));
const inherited=JSON.parse(readFileSync(join(docs,'F2-DADOS.json'),'utf8')).links.F3;
const selected=tests.filter(t=>t.phase==='F3'||inherited[t.file]||['RUN-CA45B9BBFB2E','RUN-60D870E6C802'].includes(t.id));
assert.equal(selected.length,5);
const links=selected.map(({file,id,blob,phase})=>{
 assert.equal(git('rev-parse',sha+':'+file),blob);
 return {id,file,phase,blob};
});
const sig=dir=>{
 const items=readdirSync(join(root,dir),{recursive:true,withFileTypes:true}).filter(f=>f.isFile());
 const files=items.map(f=>{
  const p=join(f.parentPath,f.name);
  return [p.slice(join(root,dir).length+1).replaceAll('\\','/'),hash(readFileSync(p))];
 }).sort(([a],[b])=>a<b?-1:a>b?1:0);
 return {files:files.length,sha256:hash(JSON.stringify(files))};
};
const browserLogs=lines(control,'units.log');
assert.equal(browserLogs.length,8);
for(const host of ['web','portable'])for(const view of ['mm','in'])for(const output of ['mm','in']){
 const row=browserLogs.find(line=>line.startsWith(['PASS',host,view,output].join(' ')));
 assert.ok(row&&row.endsWith(' 111'),host+' '+view+'/'+output);
}
const starts=lines(control,'rows.log').map(line=>JSON.parse(line));
assert.deepEqual(starts.map(r=>[r.mesh,r.total,r.repetitions]),
 ['demo','80k'].flatMap(m=>[1,10,20,30,50].map(n=>[m,n,1])));
assert.match(text(safety,'navigation.txt'),/PASS manual navigation/);
assert.equal(lines(safety,'drafts.txt').filter(l=>l.startsWith('OK ')).length,3);
const critical=text(safety,'safety.txt');
for(const entry of ['pass 205','fail 0','cancelled 0','skipped 0','todo 0'])assert.ok(critical.includes(entry));
for(const feature of ['webgl','webgpu'])assert.ok(text(safety,'features.txt').includes('wgpu feature "'+feature+'"'));
const checks={};
for(const [test,count] of Object.entries({kernel:44,editor:71,project:56,ui:32,transport:10,windows:9})){
 const log=test==='windows'?text(run,'windows.log'):text(safety,test+'.txt');
 const summaries=Array.from(log.matchAll(/test result: ok\. (\d+) passed; 0 failed; 0 ignored/g));
 assert.equal(summaries.reduce((n,r)=>n+Number(r[1]),0),count,test);
 assert.doesNotMatch(log,/FAILED/);
 checks[test]=count;
}
assert.match(text(run,'transport.log'),/desktop::client_windows_transport \.\.\. ok/);
assert.match(text(run,'navigation.log'),/4 passed; 0 failed; 0 ignored/);
assert.match(text(run,'desktop.log'),/Finished .dev. profile/);
assert.match(text(run,'windows.log'),/114 keys, 1140 translations, 40 templates, 70 workbench labels/);
assert.match(text(xy,'original.log'),/Touch XY OK 768/);
assert.match(text(xy,'original.log'),/Touch XY OK 1024/);
const wasm=hash(read(run,'command_web_bg.wasm'));
const copy='09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee';
function gpu(value,backend){
 assert.ok(value.includes('backend: '+backend));
 const sizes=Array.from(value.matchAll(/max_texture_dimension_2d: (\d+)/g),m=>Number(m[1]));
 assert.deepEqual(sizes,[16384,8192]);
 return {backend,max2d:sizes};
}
function native(folder){
 return lines(run,folder,'snapshots.txt').map(line=>{
  const [label,state]=line.split('|');
  return {label,info:Object.fromEntries(state.split(';').map(s=>s.split('=')))};
 });
}
function find(states,stage,conditions){
 const row=states.find(s=>s.label===stage);
 assert.ok(row,stage);
 for(const [k,v] of Object.entries(conditions))assert.equal(row.info[k],String(v),stage+' '+k);
 return row.info;
}
assert.match(text(run,'f1-historical.log'),/divergent: 0/);
const targets=[];
for(const [mode,width,height] of [['classic',1440,900],['landscape',1024,768],['portrait',768,1024]]){
 const host='native-'+mode,area='native-area-'+mode;
 const dirs=readdirSync(join(root,run)).filter(f=>f.startsWith('web-'+mode+'-'));
 assert.equal(dirs.length,1);
 const [web]=dirs;
 const r=JSON.parse(text(run,web,'report.json'));
 assert.deepEqual([r.passed,r.errors,r.mode,r.build,r.copy,r.recovery],[true,[],mode,wasm,copy,copy]);
 assert.equal(r.view,hash(read('save-dock',mode+'.view')));
 const n=native(host),a=native(area),w=r.states;
 const touch=mode!=='classic';
 assert.deepEqual([n.length,a.length,w.length],[16,5,touch?43:57]);
 for(const [group,dir] of [[n,host],[a,area],[w,web]]){
  for(const s of group){
   assert.equal(s.info.fault,'');
   if(group===w&&!s.hash)continue;
   const png=read(run,dir,s.label+'.png');
   assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height]);
   if(s.hash)assert.equal(hash(png),s.hash);
  }
 }
 const source=read('project-oracle/sample',mode+'-before.ofcam');
 assert.equal(hash(source),'8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08');
 const file=read('ref-'+mode,'demo.ofcam');
 assert.equal(file.length,114182);
 assert.equal(hash(file),copy);
 const preview=read('save-dock',mode+'-draft.oracle'), edit=read('command',mode+'-edit.oracle');
 assert.equal(preview.length,22605);
 for(const [directory,states] of [[host,n],[web,w]]){
  assert.ok(read(run,directory,'Controle131.ofcam').equals(file));
  for(const step of ['preview','recalculated'])assert.ok(read(run,directory,step+'.bin').equals(preview));
  find(states,'preview',{passes:73,points:146,segments:293,diameter:6.5});
  find(states,'added',{rows:'1,ready,6.5,true,true',segments:293});
  find(states,'refused-add',{focus:'commit',segments:0});
  find(states,'saved',{dirty:false,segments:293});
  find(states,'reordered',{rows:'2,pending,6.5,true,true/1,ready,6.35,true,false'});
  find(states,'cancelled',{stale:1,rows:'1,pending,6.5,true,false',segments:0});
  find(states,'returned',{focus:'model',rows:'1,ready,6.5,true,false',segments:293});
  const isWeb=directory===web;
  find(states,isWeb?'metric':'tab',{focus:'flutes',diameter:6.5});
  find(states,isWeb?'cancel-name':'save-cancelled',{focus:'save',dirty:true});
  find(states,isWeb?'refused-edit':'refused-calculate',{focus:'calculate',segments:0,editing:1});
  find(states,isWeb?'reopened':'opened',{rows:'1,pending,6.5,true,false',segments:0});
  find(states,isWeb?'done':'recalculated',{phase:'done',focus:'close',segments:293});
 }
 for(const step of ['added','discarded','selected','pending','retained'])assert.ok(read(run,web,step+'.bin').equals(preview));
 assert.ok(read(run,web,'edited.bin').equals(edit));
 find(w,'forced',{tablet:!touch});
 find(w,'auto',{tablet:touch});
 find(w,'cancel-preview',{segments:0,stale:1});
 find(w,'menu-closed',{menu:false,focus:'row1'});
 find(w,'keyboard-menu',{menu:true});
 find(w,'pending-row2',{editing:2});
 find(w,'pending-edit2',{editing:2});
 find(w,'refused-open',{segments:0,rows:'1,pending,6.5,true,false'});
 find(w,'escape',{focus:'cancel',phase:'recalculating'});
 find(w,'retained',{stale:2,segments:293});
 if(touch)find(w,'restored',{phase:'tool',focus:'tool'});
 else {
  for(const lang of ['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'])find(w,'language-'+lang,{lang});
  for(const [key,tablet] of [['narrow',true],['wide',false]])find(w,key,{tablet,diameter:6.5,focus:'flutes'});
  find(w,'busy-guard',{menu:true});
 }
 const start=find(w,'busy',{phase:'recalculating'});
 const moved=find(w,'navigated',{phase:'recalculating',dirty:true});
 assert.ok(Number(moved.rev)>Number(start.rev)&&moved.yaw!==start.yaw&&moved.zoom!==start.zoom);
 const rotated=JSON.parse(text(run,web,'Vista131.ofcam'));
 find(w,'restored-view',{yaw:moved.yaw,zoom:moved.zoom,dirty:false,segments:0});
 const reference=JSON.parse(file.toString());
 assert.equal(rotated.name,'Vista131');
 assert.equal(rotated.view.yaw,Number(moved.yaw));
 assert.equal(rotated.view.zoom,Number(moved.zoom));
 for(const key of ['yaw','pitch','zoom'])reference.view[key]=rotated.view[key];
 reference.name=rotated.name;
 assert.deepEqual(rotated,reference);
 const bytes=read(xy,width+'.paths.f64le'),raw=read(xy,width+'.json');
 assert.ok(raw.equals(read(repeat,width+'.json')));
 assert.ok(bytes.equals(read(repeat,width+'.paths.f64le')));
 for(const dir of [web,area])assert.ok(read(run,dir,'paths.bin').equals(bytes));
 const {stages,result}=JSON.parse(raw.toString());
 assert.deepEqual(Object.keys(stages),['entry','area','pick','first','second','slope','checked','generated']);
 const values=result.paths.flatMap(p=>[p.length,...p.flat()]);
 assert.equal(values.length*8,bytes.length);
 for(const [i,x] of values.entries())assert.equal(bytes.readDoubleLE(i*8),x);
 const points=result.paths.flat().length,passes=result.paths.length;
 const {facets,rejected,checkedShank,checkedHolder}=result.z;
 assert.deepEqual([passes,checkedShank,checkedHolder],[116,true,true]);
 for(const trace of [r.area,lines(run,area,'area.txt').map(l=>l.split('|'))]){
  const final=trace.at(-1);
  assert.equal(final[0],'calculated');
  assert.deepEqual(final.slice(2,6).map(Number),result.p.zRegion.flat());
  assert.deepEqual(final.slice(6,12),['20','90','true',String(facets),'-','false']);
  assert.deepEqual(final.slice(-3).map(Number),[passes,points,rejected]);
  assert.ok(trace.some(row=>row[8]==='false'&&row[10]==='preclear'));
 }
 targets.push({mode,width,height,web,edge:r.browser,native:gpu(text(run,host,'gpu.txt'),'Dx12'),
  browser:gpu(r.gpu,touch&&width===768?'Gl':'BrowserWebGpu'),states:{native:n.length+a.length,web:w.length},
  view:r.view,preview:hash(preview),edited:hash(edit),rotated:hash(read(run,web,'Vista131.ofcam')),
  xy:{stages:Object.keys(stages).length,passes,points,facets,rejected,paths:hash(bytes),source:hash(raw)}});
}
const evidence=Object.fromEntries([run,safety,control,repeat].map(folder=>[folder,sig(folder)]));
const report={sha,base,code,run,safety,control,xy,repeat,original:hash(read(xy,'original.log')),
 copy,wasm,checks,critical:205,links,targets,evidence};
if(process.argv[2]==='--report')console.log(JSON.stringify(report,null,2));
else {
 const sealed=JSON.parse(readFileSync(join(docs,'F3-DADOS.json'),'utf8'));
 assert.deepEqual(report,sealed);
 console.log({code,run,checks,critical:report.critical,states:targets.map(t=>t.states),points:targets.map(t=>t.xy.points)});
}
