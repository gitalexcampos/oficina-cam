// #131 · Diagnostic supplement to size-check.cjs. Never changes the reference.
// Compare the whole frame as well as the union of both outline extents.
'use strict';
const fs = require('node:fs');
const { join, resolve, dirname } = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { PNG } = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const { compare } = require('./add-check.cjs');
const root = resolve('artifacts/131');
const original = join(root, 'size-egui');
const proof = join(root, 'focus-ring');
const candidate = join(proof, 'artifacts/131/size-egui');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = dir => fs.readFileSync(join(dir, 'size-visual.json'));
const baseline = manifest(original);
assert.equal(sha(baseline), '85028b96949823f3384b913a7d74a3a211b3780cac51087347d0ed3042bb1179');
const now = manifest(candidate);
const before = JSON.parse(baseline), after = JSON.parse(now);
assert.equal(before.manifest, after.manifest);
assert.equal(before.frames.length,42);
assert.deepEqual(before.frames.map(s => s.name), after.frames.map(s => s.name));
const frames = [];
for (const [i, row] of after.frames.entries()) {
  const prior = before.frames[i];
  const [engine, mode, stage] = row.name.slice(0, -4).split('-');
  const ref = fs.readFileSync(join(root, 'size-xyz/reference', mode+'-'+stage+'.png'));
  const old = fs.readFileSync(join(original, row.name));
  const next = fs.readFileSync(join(candidate, row.name));
  assert.equal(sha(ref), row.source);
  assert.equal(prior.source, row.source);
  assert.equal(sha(old), prior.hash);
  assert.equal(sha(next), row.hash);
  if (!['space','enter'].includes(stage)) {
    assert.equal(row.hash, prior.hash, 'Unrelated change: ' + row.name);
    continue;
  }
  const [x,y,w,h] = row.button.rect;
  const extent = [x-6,y-6,w+12,h+12];
  const a = compare(ref, old, extent);
  const b = compare(ref, next, extent);
  const edit = compare(old, next, extent);
  assert.equal(edit.changed, edit.buttonChanged, 'Change outside focus ring: ' + row.name);
  assert.equal(a.changed, prior.changed);
  assert.equal(b.changed, row.changed);
  assert.ok(b.buttonChanged < a.buttonChanged);
  const record = {name:row.name,extent,prior:a.buttonChanged,current:b.buttonChanged,full:b.changed};
  if (stage==='space' && ((mode==='landscape' && engine==='auto') || (mode==='portrait' && engine==='absent'))) {
    const left = PNG.sync.read(ref), right = PNG.sync.read(next);
    const {width,height} = left;
    const pair = new PNG({width:width*2,height});
    PNG.bitblt(left,pair,0,0,width,height,0,0);
    PNG.bitblt(right,pair,0,0,width,height,width,0);
    const bytes = PNG.sync.write(pair);
    record.pair = 'Oficina-CAM-131-Foco-'+mode+'.png';
    record.sha256 = sha(bytes);
    fs.writeFileSync(join(proof,record.pair), bytes,{flag:'wx'});
  }
  frames.push(record);
}
assert.equal(frames.length, 12);
const summary = JSON.stringify({baseline:sha(baseline),candidate:sha(now),frames},null,2)+'\n';
fs.writeFileSync(join(proof,'outline.json'),summary,{flag:'wx'});
console.log(sha(summary));
for(const f of frames) console.log(f.name,f.prior,f.current,f.full);
