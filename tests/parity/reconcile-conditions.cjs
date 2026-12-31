// A conferência lê somente anexos locais. Não substitui o índice de cobertura.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const bundle = '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49';
const lots = [
  ["fields-tail",27,36,"2ddfab84b1c921c142a6b097ee9ebfc5123dc9f886d17e9f97532d8dbf574d95"],
  ["legacy-links",9,21,"5e0aecd76ee01ee6eccd9f51acb441ad3f641c392113da43a0cc1bdc97a6ab95"],
  ["table-fields",3,9,"3d710e7467e6c6ce7be9323fb5ab78c528c3642b62524567a93b849899af8157"],
  ["exposure-xyz",6,21,"edcb8ec333a193418d1720b112bb7cadc8b991d86841aa91924f95e05e72e8bd"],
  ["conditional-review",12,27,"8a67cd42078fc8f3ebf595e3ce5c137926d042af25be1f315d53d5512cffc9ab"],
  ["pending-rough",3,15,"34edd52d427bf2073e418cf827786375d027024d49838c8f647dfa6bf207cf7b"],
];
const sizes = { classic: [1440, 900], landscape: [1024, 768], portrait: [768, 1024] };

function checked(file, digest) {
  const bytes = fs.readFileSync(file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, file);
  return bytes;
}

const source = fs.readFileSync(path.join(root, 'docs/migracao-rust/inventario/fe9df17/RESTANTES-F0.md'), 'utf8');
const rows = new Map();
for (const [, key, id, category] of source.matchAll(/^\| ((?:UI|AUD-MAP)-[A-F0-9]+) \| `([\w-]+)` \| ([A-Z]) \|/gm)) {
  assert(!rows.has(id), id);
  rows.set(id, { key, category, mounted: new Set(), boxes: new Map(), centers: new Set() });
}
assert.equal(rows.size, 43);

function observe(profile, file, fields) {
  const entries = Array.isArray(fields) ? fields.map(f => [f.id, f]) : Object.entries(fields);
  for (const [id, f] of entries) {
    const row = rows.get(id);
    if (!row || !f || f.mounted === false) continue;
    row.mounted.add(profile);
    const rect = f.rect ?? f.box;
    if (!Array.isArray(rect) || !(rect[2] > 0 && rect[3] > 0) || f.visible === false || f.box === false) continue;
    if (!row.boxes.has(profile) || (f.hit && !row.centers.has(profile))) row.boxes.set(profile, file);
    if (f.hit === true) row.centers.add(profile);
  }
}

function audit([name, contexts, count, digest]) {
  const ref = path.join(root, 'artifacts/131', name, 'reference');
  const report = JSON.parse(checked(path.join(ref, 'report.json'), digest));
  assert.equal(report.sha, sha);
  assert.equal(report.bundle ?? report.app, bundle);
  checked(path.join(__dirname, name + '.cjs'), report.script);
  assert.equal(report.runs.length, contexts);
  const images = new Set();
  for (const run of report.runs) {
    const profile = run.mode === 'tablet' ? 'landscape' : run.mode;
    assert.deepEqual([run.width, run.height], sizes[profile]);
    assert.equal(run.passed ?? (run.status === 'observed'), true);
    assert.deepEqual(run.errors, []);
    assert.equal(run.network ?? run.blocked ?? 0, 0);
    for (const item of run.steps ?? run.states) {
      const file = item.file ?? (run.steps ? item.name + '.png' : item.name);
      assert.equal(path.basename(file), file);
      assert(!images.has(file), file);
      images.add(file);
      const image = checked(path.join(ref, file), item.hashes?.png ?? item.png ?? item.hash ?? item.sha256);
      assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], sizes[profile]);
      const state = run.steps ? JSON.parse(checked(path.join(ref, item.name + '.json'), item.hashes.json)) : item;
      assert.equal(state.dpr, 1);
      observe(profile, name + '/reference/' + file, state.observed ?? state.fields);
    }
  }
  assert.equal(images.size, count);
}

for (const lot of lots) audit(lot);
const pending = [];
const summary = { visible: 0, center: 0, hidden: 0 };
for (const [id, row] of rows) {
  const profiles = Object.keys(sizes);
  const shown = row.boxes.size;
  if (shown === 3) summary.visible++;
  else if (row.category === 'H') {
    assert.equal(id, 'file');
    assert.equal(shown, 0);
    assert.equal(row.mounted.size, 3);
    summary.hidden++;
  } else pending.push(id);
  if (row.centers.size === 3) summary.center++;
  if (process.argv.includes('--rows')) {
    console.log([row.key, id, row.category, row.mounted.size, shown, row.centers.size,
      ...profiles.map(p => row.boxes.get(p) ?? '-')].join('\t'));
  }
}
console.log({ summary, pending });
assert.equal(summary.visible, 30);
assert.equal(summary.hidden, 1);
assert.equal(summary.center, 30);
assert.deepEqual(pending.sort(), [
  'asm-new-auto', 'asm-auto', 'finish-view', 'finish-preview', 'finish-lines', 'wrap-show',
  'wrap-view', 'rotary-group', 'sim-region', 'post-retract-measure', 'post-retract-zero', 'post-retract-confirmed',
].sort());
