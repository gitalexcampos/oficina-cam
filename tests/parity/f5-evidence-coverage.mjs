// Read archived observations only. No planner, path generation or approval decisions.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function archive(name) {
  const file = new URL('../../docs/migracao-rust/inventario/fe9df17/F5-' + name + '-DADOS.json', import.meta.url);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(data.base, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  return data;
}
function byId(rows, count) {
  const map = new Map(rows.map(({id, ...record}) => [id, record]));
  assert.equal(rows.length, count);
  assert.equal(map.size, count);
  return map;
}
const queries = archive('CONSULTAS');
const pairs = byId(archive('PARES').observations, 19);
const evidence = byId(archive('TESTEMUNHAS').rows, 19);
const decisions = byId(queries.profiles.decisions, 19);
const otherEdge = [];
const otherMinimum = [];
const belowIdeal = [];
let onFirst = 0;
for (const [id, row] of pairs) {
  const {reference, proof, ideal} = evidence.get(id);
  const {first, minimum, threshold, sampledEdges} = row;
  const {below, count} = decisions.get(id);
  assert.equal(count, row.queriesPerOrder);
  assert.equal(reference, row.reference);
  assert.equal(reference === 'refusal', below > 0);
  assert.equal(minimum.gap < threshold, below > 0);
  assert.equal(Boolean(first), below > 0);
  if (!first) {
    assert.equal(proof.kind, 'inconclusive');
    if (ideal.binary < 0) belowIdeal.push([id, row.calls]);
    continue;
  }
  // Both probes used the same ordered first-pass rings. A vertex belongs to
  // both incident chords. A midpoint belongs only to its indexed chord.
  assert.ok(['inside', 'pair'].includes(proof.kind));
  const end = (first.edge + 1) % sampledEdges[first.source];
  const incident = proof.edge === first.edge || (!proof.mid && proof.edge === end);
  if (proof.owner === first.source && incident) onFirst++;
  else otherEdge.push(id);
  if (minimum.source !== first.source || minimum.edge !== first.edge) otherMinimum.push(id);
}
assert.equal(onFirst, 7);
assert.deepEqual(otherEdge.sort(), ['profile-extra-allowance', 'profile-extra-width']);
assert.deepEqual(otherMinimum.sort(), [...otherEdge, 'profile-extra-offset'].sort());
assert.deepEqual(belowIdeal.sort(), [
  ['profile-extra-diagonal-above', 316], ['profile-extra-oblique-above', 316], ['profile-extra-y-axis', 0],
]);

const sweeps = archive('VARREDURAS');
for (const rows of [queries.rough, sweeps.rows]) {
  const records = byId(rows, 12);
  for (const axis of ['x', 'y']) {
    for (const tool of ['ball', 'flat', 'tapered-ball']) {
      const prefix = 'surface-rough-' + axis;
      assert.ok(records.has(prefix + '+' + tool));
      assert.deepEqual(records.get(prefix + '+' + tool), records.get(prefix + '-' + tool));
    }
  }
}
const tested = sweeps.rows.filter(row => !row.excluded);
const batches = new Map(tested.map(row => [row.input, row]));
const sum = rows => [...rows].reduce((total, row) => total + row.queries, 0);
assert.equal(new Set(queries.rough.map(row => row.trace)).size, 6);
assert.equal(new Set(queries.rough.map(row => row.paths)).size, 4);
assert.equal(tested.length, 8);
assert.equal(batches.size, 4);
assert.equal(sum(tested), sweeps.total);
assert.equal(sum(batches.values()), 7252);
assert.equal(sweeps.total, 14504);
console.log({onFirst, otherEdge, otherMinimum, belowIdeal, batches: batches.size,
  queriesPerTarget: sweeps.total, queriesOneCopyPerBatch: sum(batches.values())});
