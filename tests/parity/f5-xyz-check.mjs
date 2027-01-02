// @ts-check
// Evidence check only. No product tests are selected or skipped here.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios as centers} from './f5/setup-centers-panel.mjs'
import {scenarios as post} from './f5/setup-post-panel.mjs'
import {scenarios as clearance} from './f5/setup-clearance-panel.mjs'
import {scenarios as face} from './f5/stock-face-panel.mjs'
import {scenarios as limits} from './f5/face-limits-panel.mjs'

const root = 'docs/migracao-rust/inventario/fe9df17'
const record = JSON.parse(readFileSync(join(root,'F5-XYZ-DADOS.json'),'utf8'))
const dir = 'artifacts/131/setup-9e2fa0a5'
const local = process.argv.includes('--local')
const scripts = new Map([
  ['setup-centers',centers], ['setup-post',post], ['setup-clearance',clearance], ['stock-face',face], ['face-limits',limits]
])
const git = (...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha = bytes=>createHash('sha256').update(bytes).digest('hex')
const load = file=>readFileSync(join(dir,file),'utf8')
assert.equal(record.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
git('diff','--quiet',record.base,'--','src')
assert.deepEqual(record.groups.map(g=>g.edge.name),[...scripts.keys()])
let previous=record.base
const totals={cases:0,outputs:0,points:0,refusals:0}
for (const g of record.groups) {
  const {edge,windows,revision,files}=g
  assert.match(revision,/^[0-9a-f]{40}$/)
  git('merge-base','--is-ancestor',previous,revision)
  previous=revision
  git('diff','--quiet',revision,'--','tests/parity/f5/'+edge.name+'-panel.mjs')
  const build=scripts.get(edge.name)
  assert(build)
  const rows=JSON.parse(JSON.stringify(build()))
  assert.equal(rows.length,edge.cases)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  assert.deepEqual([...new Set(rows.map(r=>r.locale))],INTERFACE_LANGUAGES)
  assert.deepEqual(edge.languages,INTERFACE_LANGUAGES)
  assert.equal(sha(JSON.stringify(rows)),edge.sha256,edge.name)
  const steps=rows.flatMap(r=>r.steps)
  const results=steps.filter(s=>s.result)
  assert.equal(results.length,edge.outputs)
  assert.equal(rows.filter(r=>r.openError).length+steps.filter(s=>s.error).length,edge.refusals)
  assert.equal(steps.filter(s=>s.click).length,edge.clicks)
  assert.equal(steps.filter(s=>s.key).length,edge.edits)
  assert.equal(steps.filter(s=>s.field||s.program).length,edge.fields)
  assert.equal(edge.interruptions,0)
  let points=0
  for (const {result} of results) {
    assert(result.paths.length)
    for(const path of result.paths) {
      assert(path.length && path.every(pt=>pt.length===3 && pt.every(Number.isFinite)))
      points+=path.length
    }
  }
  assert.equal(points,g.points)
  totals.cases+=edge.cases
  totals.outputs+=results.length
  totals.points+=points
  totals.refusals+=edge.refusals
  const harness=git('show',revision+':native/ui/tests/operation_editor/centers.rs')
  assert(harness.includes('fn '+windows.test+'() {\n    replay("'+edge.name+'");'))
  if (local) {
    for(const [file,digest] of Object.entries(files)) {
      assert.equal(sha(readFileSync(join(dir,file))),digest,file)
    }
    const logs=load(g.edgeLog).trim().split(/\r?\n/).map(s=>JSON.parse(s))
    assert.deepEqual(logs.find(r=>r.name===edge.name),edge)
    const nativeLog=load(windows.log).split(/\r?\n/)
    assert(nativeLog.includes('test centers::'+windows.test+' ... ok'))
    assert(nativeLog.some(s=>s.startsWith('test result: ok.') && s.includes('0 failed;')))
  }
}
git('merge-base','--is-ancestor',previous,'HEAD')
assert.deepEqual(totals,{cases:60,outputs:231,points:35738,refusals:79})
console.log(JSON.stringify({scope:'F5 XYZ',local,totals}))
