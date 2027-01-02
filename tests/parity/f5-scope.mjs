// @ts-check
// Reconciliação documental. Não chama os planejadores nem configura suítes de cálculo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const root = new URL('../../docs/migracao-rust/inventario/fe9df17/', import.meta.url)
/** @param {string} file */
const read = file => readFileSync(new URL(file, root), 'utf8')
/** @typedef {{id: string, reference: string, rust: string}} Pair */
/** @typedef {{id: string, error: string, paths: number, points: number}} Panel */
/** @type {Pair[]} */
const pairs = JSON.parse(read('F5-PARES-DADOS.json')).observations
/** @type {Panel[]} */
const panels = JSON.parse(read('F5-PAINEIS-DADOS.json')).pending
const circles = pairs.filter(row => row.reference === 'accepted')
const rough = panels.filter(row => row.id.startsWith('surface-rough-'))
const helices = panels.filter(row => row.id.startsWith('stock-edit-adaptive3d-'))
assert.equal(pairs.length, 19)
assert.equal(new Set(pairs.map(row => row.id)).size, 19)
assert.equal(pairs.filter(row => row.reference === 'refusal').length, 9)
assert.equal(circles.length, 10)
assert.ok(circles.every(row => row.rust === 'unsupported planar context'))
assert.equal(panels.length, 14)
assert.deepEqual(helices.map(row => row.id).sort(), ['stock-edit-adaptive3d-2', 'stock-edit-adaptive3d-5'])
assert.equal(rough.length, 12)
assert.ok(rough.every(row => row.error === 'UNSUPPORTED_OPERATION'))
assert.equal(rough.reduce((n, row) => n + row.paths, 0), 888)
assert.equal(rough.reduce((n, row) => n + row.points, 0), 7026)
const ids = [...circles, ...rough].map(row => row.id).sort()
assert.equal(new Set(ids).size, 22)
const recorded = [...read('BACKLOG.md').matchAll(/^\| (P24-2[AB]|P31) \| `([^`]+)` \| ([^|]+) \| resolvido \|$/gm)]
assert.deepEqual(recorded.map(match => match[2]).sort(), ids)
assert.equal(recorded.filter(match => match[1] === 'P24-2A').length, 6)
assert.equal(recorded.filter(match => match[1] === 'P24-2B').length, 4)
for (const [, group, id] of recorded) {
  assert.equal(group === 'P31', id.startsWith('surface-rough-'))
}
for (const file of ['FASES.md', 'EXECUCAO.md']) {
  assert.ok(read(file).includes('(BACKLOG.md#f5-22)'), file)
  assert.ok(read(file).includes('(F5-LIBERADOS.md)'), file)
}
console.log('F5: 33 históricos = 9 diagnósticos + 2 hélices + 10 P24 + 12 P31 resolvidos no editor. Exportação bloqueada.')
