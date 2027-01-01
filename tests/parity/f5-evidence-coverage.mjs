// Read archived observations and fixture text only. No planner or path generation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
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

// Counterfactual only. Compare two *complete* ideal circles at their nominal
// DXF dimensions. The decimal literals below precede center construction and
// normalization. Pin the fixture without importing or executing its generator.
const fixture = readFileSync(new URL('./f5/profile-extra.mjs', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
assert.equal(createHash('sha256').update(fixture).digest('hex'),
  'a35552cefc5ff0d98b3be8e9d624124a0eca7fc874e142d4554c9211e7dcc512');
// Units of 0.0001 mm. Each row also pins the independently archived center
// distance, which need not round to the same binary value as the literal.
const nominal = [
  [100055, 10.005499999999998, ['boundary']],
  [100050, 10.005, ['diagonal-above']],
  [100045, 10.0045, ['oblique-above', 'y-axis']],
  [100054, 10.005400000000002, ['multiple', 'single', 'steep', 'directed', 'continuous', 'tabs']],
];
const sourceRadius = 40000;
const compensatedRadius = sourceRadius + 10000 + 40;
const threshold = 10015;
const gaps = new Map();
for (const [distance, measured, names] of nominal) {
  for (const name of names) {
    const id = 'profile-extra-' + name;
    const row = pairs.get(id);
    assert.equal(row.reference, 'accepted');
    assert.equal(row.threshold, threshold / 10000);
    assert.equal(row.separation, measured);
    const gap = distance - compensatedRadius - sourceRadius;
    assert.ok(gap > 10000);
    gaps.set(id, gap);
  }
}
assert.equal(gaps.size, [...pairs.values()].filter(row => row.reference === 'accepted').length);
assert.equal(gaps.get('profile-extra-boundary'), threshold);
const belowNominal = [...gaps].filter(([, gap]) => gap < threshold).map(([id]) => id);
assert.equal(belowNominal.length, 9);
assert.equal(belowNominal.filter(id => evidence.get(id).ideal.binary > 0).length, 6);
assert.ok(belowIdeal.every(([id]) => belowNominal.includes(id)));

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
console.log({onFirst, otherEdge, otherMinimum, belowIdeal, belowNominal, batches: batches.size,
  queriesPerTarget: sweeps.total, queriesOneCopyPerBatch: sum(batches.values())});
