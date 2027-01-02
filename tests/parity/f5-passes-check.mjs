// @ts-check
// Preserve both the positive JS references after reopening and the Rust gate.
import {strict as assert} from 'node:assert'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios} from './f5/pass-angle-panel.mjs'

const local=process.argv.includes('--local')
const dir='artifacts/131/setup-9e2fa0a5'
const path='docs/migracao-rust/inventario/fe9df17/F5-PASSES-DADOS.json'
const {base,revision,files,edge,negative,open}=JSON.parse(readFileSync(path,'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=v=>createHash('sha256').update(v).digest('hex')
assert.equal(base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
assert.match(revision,/^[0-9a-f]{40}$/)
git('merge-base','--is-ancestor',revision,'HEAD')
git('diff','--quiet',base,'--','src')
git('diff','--quiet',revision,'--','tests/parity/f5/pass-angle-panel.mjs')
const rows=JSON.parse(JSON.stringify(scenarios()))
assert.deepEqual(rows.map(r=>r.locale),INTERFACE_LANGUAGES)
assert.equal(new Set(rows.map(r=>r.id)).size,10)
const steps=rows.flatMap(r=>r.steps)
assert.equal(steps.filter(s=>s.result).length,30)
const points=steps.flatMap(s=>s.result?.paths??[]).flat().length
assert.equal(points,6075)
const pending=rows.map(({id,adaptiveReference:r,steps})=>{
  assert.deepEqual(steps.slice(-4),[{invalidated:true},{click:'calculate'},{error:'UNSUPPORTED_OPERATION'},{invalidated:true}])
  assert(r.paths.length)
  return {id,points:r.paths.flat().length,sha256:sha(JSON.stringify(r))}
})
assert.deepEqual(pending,open)
assert.equal(pending.reduce((n,r)=>n+r.points,0),390)
assert.equal(steps.filter(s=>s.error).length,20)
assert.deepEqual(edge,{
  name:'pass-angle',cases:10,clicks:steps.filter(s=>s.click).length,
  edits:steps.filter(s=>s.key).length,fields:steps.filter(s=>s.field).length,refusals:20,
  outputs:30,interruptions:0,languages:INTERFACE_LANGUAGES,sha256:sha(JSON.stringify(rows))
})
assert.deepEqual(negative,{negative:'parallel-adaptive-unexpected-success',error:'INVALID_PATH',outputs:0})
if(local){
  const read=file=>readFileSync(join(dir,file))
  for(const [file,digest] of Object.entries(files)) assert.equal(sha(read(file)),digest,file)
  for(const file of ['windows-22.log','windows-24.log','program-2.log','edge-14.log'])assert(files[file])
  assert.match(read('windows-22.log').toString(),/fixed preview present in adaptive draft/)
  const native=read('windows-24.log').toString()
  for(const name of ['editing_a_saved_fixed_parallel_must_drop_the_old_preview',
    'pass_angle_discards_old_answers_and_does_not_add_leads','signed_pass_angles_on_fixed_stock']){
    assert(native.includes('test centers::'+name+' ... ok'))
  }
  assert.match(native,/test result: ok\. 3 passed; 0 failed;/)
  assert.match(read('program-2.log').toString(),/test result: ok\. 12 passed; 0 failed;/)
  const lines=file=>read(file).toString().trim().split(/\r?\n/).map(s=>JSON.parse(s))
  const before=lines('edge-14.log')
  // Run each panel to completion, then compare with the original run
  // that stalled after all four reports were emitted.
  const logs=['pass-angle','interrupt','step-faces','stock-face'].flatMap(group=>{
    const file='edge-15-'+group+'.log'
    assert(files[file])
    const trace=lines(file)
    assert(trace.some(r=>r.name===group))
    return trace
  })
  assert.equal(logs.length,before.length)
  for(const row of logs)assert.deepEqual(row,before.find(r=>(r.negative??r.name)===(row.negative??row.name)))
  assert.deepEqual(logs.find(l=>l.name==='pass-angle'),edge)
  assert.deepEqual(logs.find(l=>l.negative===negative.negative),negative)
  assert.equal(logs.find(l=>l.name==='step-faces').outputs,0)
  assert.equal(logs.find(l=>l.name==='stock-face').outputs,52)
  assert.equal(logs.find(l=>l.name==='interrupt').interruptions,2)
}
console.log(JSON.stringify({scope:'P32',local,outputs:edge.outputs,points,pending:pending.length}))
