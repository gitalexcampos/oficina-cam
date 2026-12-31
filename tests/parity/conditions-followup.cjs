// Supplements reconcile-conditions.cjs without changing the historical evidence.
'use strict';
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const modes = ['classic','landscape','portrait'];
function check(file, expected) {
  const data = fs.readFileSync(file);
  assert.equal(createHash('sha256').update(data).digest('hex'), expected, file);
  return data;
}
const frozen = execFileSync(process.execPath, [path.join(__dirname,'reconcile-conditions.cjs'),'--rows'],
  { encoding:'utf8', windowsHide:true });
const rows = new Map();
for (const line of frozen.split(/\r?\n/)) {
  if (!/^(UI-|AUD-MAP-)/.test(line)) continue;
  const [key,id,kind,mounted,boxes,hits,...files] = line.split('\t');
  assert.equal(files.length,3);
  assert.equal(boxes,hits);
  assert(!rows.has(id));
  rows.set(id,{key,id,kind,files,initial:Number(hits)});
}
assert.equal(rows.size,43);
let total = 129;
function supplement(name, digest, ids, n) {
  const root = path.join('artifacts/131',name,'reference');
  const r = JSON.parse(check(path.join(root,'report.json'),digest));
  assert.equal(r.sha,sha);
  assert.equal(r.bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
  check(path.join(__dirname,name+'.cjs'),r.script);
  const files = new Set();
  for (const run of r.runs) {
    assert.equal(run.passed,true);
    assert.deepEqual(run.errors,[]);
    const i = modes.indexOf(run.mode);
    assert.deepEqual([run.width,run.height],[[1440,900],[1024,768],[768,1024]][i]);
    for (const state of run.states) {
      assert.equal(state.dpr,1);
      assert.deepEqual(state.confirm,[]);
      const file = state.file;
      assert.equal(path.basename(file),file);
      assert(!files.has(file));
      files.add(file);
      const image = check(path.join(root,file),state.hash);
      assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[run.width,run.height]);
      for (const f of state.fields) {
        if (!ids.includes(f.id)||!f.visible||!f.hit) continue;
        assert(f.box[2]>0&&f.box[3]>0);
        const row = rows.get(f.id);
        assert.equal(row.initial,0);
        if(row.files[i]==='-') row.files[i]=name+'/reference/'+file;
      }
    }
  }
  assert.equal(files.size,n);
  total+=n;
  for(const id of ids) assert(rows.get(id).files.every(f=>f.startsWith(name+'/')),id);
}
supplement('group-pending','258e591dc6442f2d23990ab419c3bf1680eee3e96515c676992e1d6e222c57fc',['rotary-group'],9);
supplement('stock-region','164763911479b755041d6a937a919dc1e597b510c4dadd1755ab22f19623bd32',['sim-region'],18);
supplement('preview-controls','e93e49695d2f6625ef08b7571ae39295352c63254f8c30be878464de3eea78b8',
  ['wrap-view','wrap-show','finish-preview','finish-lines','finish-view'],34);
supplement('retract-visibility','fcd0bcf9a5f8f58536b7c06bf7c925a929ad405a3175063eddaeb8f9e8832853',
  ['post-retract-measure','post-retract-zero','post-retract-confirmed'],18);
const open=[], hidden=[];
let visible=0;
for(const row of rows.values()){
  if(row.files.every(f=>f!=='-')) visible++;
  else (row.kind==='H'?hidden:open).push(row.id);
  if(process.argv.includes('--rows')) console.log([row.key,row.id,...row.files].join('\t'));
}
assert.deepEqual(open.sort(),['asm-auto','asm-new-auto']);
assert.deepEqual(hidden,['file']);
assert.equal(visible,40);
assert.equal(total,208);
console.log({total,visible,hidden,open});
