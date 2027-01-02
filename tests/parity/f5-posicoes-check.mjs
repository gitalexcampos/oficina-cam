// @ts-check
// P33. Audit the recorded positions and the summary of both targets.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios} from './f5/rotary-sequence-panel.mjs'

const root='docs/migracao-rust/inventario/fe9df17/'
const proof=JSON.parse(readFileSync(root+'F5-POSICOES-DADOS.json','utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
git('merge-base','--is-ancestor',proof.revision,'HEAD')
git('diff','--quiet',proof.base,'--','src','tests/fixtures')
git('diff','--quiet',proof.revision,'--','tests/parity/f5/rotary-sequence.json','tests/parity/f5/rotary-panel.mjs')

const rows=JSON.parse(JSON.stringify(await scenarios()))
const all=rows.flatMap(row=>row.steps)
const [sequence,single]=proof.edge
const count=test=>all.filter(test).length
assert.equal(rows.length,28)
assert.equal(new Set(rows.map(row=>row.id)).size,28)
assert.deepEqual(new Set(rows.map(row=>row.locale)),new Set(INTERFACE_LANGUAGES))
assert.deepEqual(new Set(rows.map(row=>row.request.machine.rotaryA.orientation)),new Set(['A','B']))
assert.equal(sequence.sha256,createHash('sha256').update(JSON.stringify(rows)).digest('hex'))
assert.equal(sequence.clicks,count(step=>step.click))
assert.equal(sequence.edits,count(step=>step.key))
assert.equal(sequence.fields,count(step=>step.field))
assert.equal(sequence.outputs,count(step=>step.expected))
assert.equal(sequence.interruptions,count(step=>step.interrupted))
assert.equal(single.cases,80)
assert.equal(single.interruptions,2)

// A machine, holder or orientation that differs never leaves a ready row.
let dropped=0
for(const {steps} of rows){
 let before=null
 let changed=false
 for(const step of steps){
  if(step.host?.machine&&!step.refusal)changed=true
  if(!step.expected)continue
  const states=step.expected.rows.map(row=>row.state)
  if(changed&&before?.includes('ready')&&!states.includes('ready')){
   assert(states.every(state=>state==='stale'))
   assert(step.expected.rows.every(row=>row.result===null&&row.reason))
   dropped++
  }
  before=states
  changed=false
 }
}
assert(dropped>=8)
// Only the last bit of a pose that depends on sine and cosine is tolerated.
for(const step of all.filter(step=>step.within)){
 assert.equal(step.within,1e-12)
 assert(step.expected.rotation.some(angle=>angle%90!==0))
}
console.log(JSON.stringify({cases:rows.length,states:sequence.outputs,dropped,interruptions:sequence.interruptions}))
