// @ts-check
// Existing F5 host evidence only. No new images, files, worktree or application.
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const hash=v=>createHash('sha256').update(v).digest('hex');
export function evidence(dir){
 const root=join('artifacts','131',dir);
 const read=(...paths)=>readFileSync(join(root,...paths));
 const files=readdirSync(root);
 const client=hash(read('command_web_bg.wasm'));
 const scenes=[];
 const archives=new Set();
 const previews=new Set();
 for(const layout of ['classic','landscape','portrait']){
  const native='native-'+layout;
  const dirs=files.filter(name=>name.startsWith('web-'+layout+'-'));
  assert.equal(dirs.length,1);
  const [web]=dirs;
  const logs=read(native,'snapshots.txt');
  const adapter=read(native,'gpu.txt').toString().split(/\r?\n/)[0];
  assert.match(adapter,/backend: Dx12/);
  assert.match(logs.toString(),/^cancelled\|phase=cancelled;.*;points=0;.*;stale=1;/m);
  assert.match(logs.toString(),/^recalculated\|phase=done;.*;passes=73;points=146;/m);
  const data=read(web,'report.json');
  const report=JSON.parse(data.toString());
  assert.equal(report.mode,layout);
  assert.equal(report.build,client);
  const state=label=>report.states.find(s=>s.label===label).info;
  for(const label of ['cancel-preview','cancelled']){
   assert.equal(state(label).stale,'1');
   assert.equal(state(label).points,'0');
  }
  for(const label of ['preview','done']){
   assert.equal(state(label).points,'146');
   assert.equal(state(label).passes,'73');
  }
  for(const folder of [native,web]){
   archives.add(hash(read(folder,'Controle131.ofcam')));
   for(const snapshot of ['preview.bin','recalculated.bin'])previews.add(hash(read(folder,snapshot)));
  }
  scenes.push({layout,web,states:report.states.length,browser:report.browser,nativeLog:hash(logs),report:hash(data)});
 }
 assert.equal(archives.size,1);
 assert.equal(previews.size,1);
 return {dir,client,scenes,project:[...archives][0],preview:[...previews][0],
  draft:hash(readFileSync('artifacts/131/default-face/reference/classic-draft.json')),
  binding:hash(read('machining_web.js')),wasm:hash(read('machining_web_bg.wasm')),
  windows:hash(readFileSync('native/ui/target/debug/examples/machining.exe'))};
}
