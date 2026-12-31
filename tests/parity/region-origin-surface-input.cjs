// @ts-check
// Only original local input events are sent to the native and WASM probes.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,dirname,basename,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(dirname(dir),resolve('artifacts/131/region-live'));
assert.match(basename(dir),/^run-\d+$/);
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
const files={
 surface:['panel','c6b6e9aa5ea758490e30c33eb204ed21e4a7fb3b7dc42be707b87dc6f2d966d8'],
 motion:['motion','ecfe4000fccde044042f723c224eb755244a45cfc9d3de27f5cb2e7ede05bde1'],
 dismiss:['dismiss','36c13f43ae24aa475d565dce7a5e51a816c8e2f93e1aec7a9e8ec2bcde29d076']
};
function reference(flow){
 const [key,digest]=files[flow];
 const name='region-origin-'+key;
 const root=resolve('artifacts/131',name,'reference');
 const raw=fs.readFileSync(join(root,'report.json'));
 assert.equal(hash(raw),digest);
 const ref=JSON.parse(raw);
 assert.equal(ref.sha,sha);
 assert.equal(ref.script,script(name));
 assert.equal(ref.producer,script('assembly-reference'));
 assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
 for(const r of ref.runs)assert.ok(r.passed&&r.op==='parallel'&&!r.errors.length);
 return {root,digest,runs:ref.runs};
}
const panelKeys={pick:'sample',side:'side','touch-open':'size','tab-away':'Tab','tab-return':'Shift+Tab',
 'space-close':'Space','enter-open':'Enter',escape:'Escape','touch-close-after-escape':'size'};
function actions(flow,r){
 const lines=[];
 for(const s of r.states){
  if(s.state==='stop')continue;
  const shot=+(!!s.shot&&s.picking!==false);
  const line=(event,coords=[])=>lines.push([s.state,event,shot,...coords].join(' '));
  if(flow!=='motion'){
   assert.ok(panelKeys[s.state]);
   line(panelKeys[s.state]);
   continue;
  }
  const moves=s.events.filter(e=>e.type==='pointerdown'||e.type==='pointermove');
  const wheel=s.events.find(e=>e.type==='wheel');
  if(wheel){
   // The reference opens the size disclosure between these wheel events.
   if(r.hasTouch&&s.state==='dimensions-wheel')lines.push('- mouse-size 0');
   assert.ok(wheel.trusted&&wheel.wheel[2]===0);
   line('wheel',[...wheel.local,wheel.wheel[1]]);
  }else if(moves.length){
   assert.ok(moves.every(e=>e.trusted&&e.target==='view'&&e.pointer==='mouse'));
   line(moves[0].button===2?'right':'left',moves.flatMap(e=>e.local));
  }else line('sample');
 }
 return lines.join('\n')+'\n';
}
module.exports={dir,sha,hash,reference,actions};
if(require.main===module){
 execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
 for(const flow of Object.keys(files)){
  for(const r of reference(flow).runs){
   fs.writeFileSync(join(dir,r.mode+'-'+flow+'.actions'),actions(flow,r),{flag:'wx'});
  }
 }
}
