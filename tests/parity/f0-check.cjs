// #131. Audit frozen identities and the representative chain. Read-only.
// A passing check does not certify implementation, UX, devices or machining.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync: read} = require('node:fs');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {join} = require('node:path');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const tree = 'b247fbc2412982829aac6b6c11b4ecfbd233cd3a';
const doc = name=>read('docs/migracao-rust/inventario/fe9df17/'+name+'.md','utf8').replaceAll('\r','');
const git = (...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true});
const digest = path=>createHash('sha256').update(read(path)).digest('hex');
function sealed(path,hash) {
 assert.equal(digest(path),hash,path);
 return JSON.parse(read(path,'utf8'));
}

function inventory() {
 assert.equal(git('rev-parse',sha+'^{tree}').trim(),tree);
 const blobs=new Map();
 for(const entry of git('ls-tree','-rz',sha).split('\0').filter(Boolean)) {
  const [,id,path]=entry.match(/^\d+ blob (\w+)\t(.+)$/);
  blobs.set(path,id);
 }
 assert.equal(blobs.size,1898);
 const ids=new Set(),files=new Set(),unlinked=new Set(),phases={};
 const pages=[...doc('MATRIZ').matchAll(/^\| ([^|]+?) \| [A-Z]+ \| (\d+) \| (.+)/gm)];
 assert.equal(pages.length,35);
 for(const [,name,count,links] of pages) {
  let seen=0;
  for(const [,page] of links.matchAll(/\]\(([^()]+)\.md\)/g)) {
   for(const s of doc(page).split('\n')) {
    if(!/^- \[[ x]\] \*\*/.test(s))continue;
    const [key,phase]=s.split(' · '), id=key.split('**')[1];
    assert.ok(id && !ids.has(id),page+' '+id);
    assert.match(phase,/^F(?:[0-9]|1[012])$/);
    if(phase==='F0')assert.match(id,/^(FIX|ARQ)-/);
    phases[phase]=(phases[phase]??0)+1;
    ids.add(id);
    seen++;
    if(!id.startsWith('ARQ-'))continue;
    const [,path,blob]=s.match(/\x60([^\x60]+)\x60 — \x60([a-f0-9]{40})\x60/);
    assert.equal(blobs.get(path),blob,path);
    assert.ok(!files.has(path),path);
    files.add(path);
    if(name==='Lacunas')unlinked.add(id);
   }
  }
  assert.equal(seen,+count,name);
 }
 assert.equal(ids.size,75880);
 assert.equal(files.size,blobs.size);
 assert.equal(unlinked.size,549);
 const queue=doc('PENDENCIAS');
 const reserved=new Set(queue.match(/AUD-ARQ-[0-9A-F-]+/g));
 assert.equal(reserved.size,114);
 for(const [,prefix,id] of doc('ARQUIVOS-F0').matchAll(/^\| ☐ (AUD-)?(ARQ-[A-F0-9-]+) · TRI-/gm)) {
  assert.ok(unlinked.delete(id),id);
  assert.equal(reserved.delete('AUD-'+id),!!prefix,id);
 }
 assert.equal(unlinked.size+reserved.size,0);
 const map=new Set(queue.match(/AUD-MAP-[0-9A-F-]+/g));
 const controls=doc('CONTROLES-F0');
 assert.equal(map.size,164);
 const expanded=[...controls.matchAll(/^- \[[ x]\] .(AUD-MAP-[0-9A-F-]+)\/(.+).$/gm)];
 assert.equal(expanded.length,178);
 assert.equal(new Set(expanded.map(x=>x[1])).size,32);
 for(const [,key,ui] of controls.matchAll(/^\| \d+ \| \[(AUD-MAP-[0-9A-F-]+)\].*? · \[(UI-[A-F0-9-]+)\]/gm)) {
  assert.ok(ids.has(ui) && map.delete(key),key);
 }
 assert.equal(map.size,0);
 const routes=[...doc('ROTAS').matchAll(/^- \[[ x]\] \*\*(P\d\d|ESTADO-[\w-]+|V-[\w-]+)\*\* · (F\d+) · /gm)];
 assert.equal(routes.length,75);
 assert.equal(new Set(routes.map(m=>m[1])).size,75);
 for(let n=1;n<=55;n++)assert.equal(routes[n-1][1],'P'+String(n).padStart(2,'0'));
 assert.deepEqual(routes.filter(m=>m[2]==='F13').map(m=>m[1]),['P55']);
 console.log({files:files.size,records:ids.size,phases,routes:routes.length});
}

function representative() {
 assert.equal(digest('portable-output/Oficina-CAM.html'),'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
 const root='artifacts/131/face-reopen', dir=join(root,'run-3');
 const data=sealed(join(dir,'measure.json'),'b675f92781ac268dfa18d8ce1e1ea217f0be8e313a25523bd7095ae4cd65d1f4');
 const original=sealed(join(root,'reference/report.json'),data.reference);
 const web=sealed(join(dir,'web.json'),data.web);
 for(const row of [data,original,web])assert.equal(row.sha,sha);
 assert.equal(data.divergent,0);
 assert.equal(data.runs.length,6);
 let frames=0;
 for(const {mode,states} of original.runs) {
  const w=web.runs.find(x=>x.mode===mode);
  assert.equal(w.backend,mode==='portrait'?'Gl':'BrowserWebGpu');
  assert.equal(w.save.hash,w.save.recovery);
  assert.equal(w.save.build.wasm,digest(join(dir,'command_web_bg.wasm')));
  assert.equal(w.save.report,digest(join(dir,'save-web',mode,'report.json')));
  for(const route of ['native','web']) {
   const run=data.runs.find(x=>x.mode===mode && x.route===route);
   const file=join(dir,mode+'-saved.'+route+'.ofcam');
   assert.equal(digest(file),'09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee');
   assert.equal(run.source.hash,digest(file));
   assert.equal(run.source.hash,w.save.hash);
   assert.deepEqual(run.states.map(s=>s.state),states.map(s=>s.state));
   for(const [i,s] of run.states.entries()) {
    const key=join(dir,mode+'-'+s.state+'.'+route);
    assert.deepEqual([s.differences.length,s.values.length,s.text.length],[0,72,12]);
    assert.equal(digest(join(root,'reference',states[i].shot.file)),s.shot.source);
    assert.equal(digest(key+'.png'),s.shot.candidate);
    if(s.bytes.ofcam)assert.equal(digest(key+'.ofcam'),run.source.hash);
    if(s.bytes.preview)assert.equal(digest(key+'.preview'),w.save.preview);
    frames++;
   }
  }
 }
 assert.equal(frames,46);
 console.log({sha,tree,frames,divergent:data.divergent});
}

inventory();
representative();
