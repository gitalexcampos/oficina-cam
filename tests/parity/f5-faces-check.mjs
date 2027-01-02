// @ts-check
// Reconcile the preserved observations with the pinned JS and the three STEP imports.
// No machining request is executed by this checker.
import {strict as assert} from 'node:assert'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios} from './f5/step-faces-panel.mjs'

const local=process.argv.includes('--local')
const dir='artifacts/131/setup-9e2fa0a5'
const path='docs/migracao-rust/inventario/fe9df17/F5-FACES-DADOS.json'
const {base,revision,files,edge,negative}=JSON.parse(readFileSync(path,'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=v=>createHash('sha256').update(v).digest('hex')
assert.equal(base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
assert.match(revision,/^[0-9a-f]{40}$/)
git('merge-base','--is-ancestor',revision,'HEAD')
git('diff','--quiet',base,'--','src')
git('diff','--quiet',revision,'--','tests/parity/f5/step-faces-panel.mjs')
const rows=JSON.parse(JSON.stringify(await scenarios()))
assert.equal(rows.length,14)
assert.equal(new Set(rows.map(r=>r.id)).size,14)
assert.deepEqual([...new Set(rows.map(r=>r.locale))],INTERFACE_LANGUAGES)
assert.equal(new Set(rows.map(r=>sha(r.request.projectSource.step.data))).size,3)
const steps=rows.flatMap(row=>row.steps)
const selected=steps.filter(s=>s.faceSelection)
assert.equal(selected.length,83)
assert.equal(steps.filter(s=>s.error==='UNSUPPORTED_OPERATION').length,9)
assert.equal(steps.filter(s=>s.disabled==='pick-curved-boundary').length,4)
assert.equal(steps.filter(s=>s.error).length,16)
assert(!steps.some(s=>s.result||s.expected||s.click==='save'))
assert.deepEqual(edge,{
  name:'step-faces',cases:rows.length,clicks:steps.filter(s=>s.click||s.canvas).length,
  edits:0,fields:steps.filter(s=>s.field).length+selected.length,refusals:16,
  outputs:0,interruptions:0,languages:INTERFACE_LANGUAGES,sha256:sha(JSON.stringify(rows))
})
assert.deepEqual(negative,{negative:'parallel-cad-unexpected-success',error:'INVALID_PATH',outputs:0})
if(local){
  const read=file=>readFileSync(join(dir,file))
  for(const [file,digest] of Object.entries(files)) assert.equal(sha(read(file)),digest,file)
  for(const [log,tests] of [
    ['parts-1.log',['visible_face_uses_interpolated_depth_and_first_tie','visible_face_uses_js_projected_area_limit']],
    ['windows-19.log',['mapped_faces_are_bound_to_the_session_and_frame','whole_step_face_on_a_parallel_draft',
      'xyz_step_canvas','xyz_step_holes','xyz_step_matching','assembly_pick','assembly_canvas']]
  ]){
    assert(files[log])
    const lines=read(log).toString().split(/\r?\n/)
    for(const name of tests) assert(lines.some(l=>l.endsWith('::'+name+' ... ok')),name)
    assert(lines.some(l=>l.startsWith('test result: ok. '+tests.length+' passed; 0 failed;')))
  }
  assert(files['edge-13.log'])
  const logs=read('edge-13.log').toString().trim().split(/\r?\n/).map(s=>JSON.parse(s))
  assert.deepEqual(logs.find(l=>l.name==='step-faces'),edge)
  assert.deepEqual(logs.find(l=>l.negative),negative)
  assert.deepEqual(logs.filter(l=>l.name).map(l=>l.name),['step-faces','step-canvas','assembly-pick','step-holes','interrupt'])
  assert.equal(logs.at(-1).interruptions,2)
}
console.log(JSON.stringify({scope:'P16 STEP',local,cases:rows.length,checks:selected.length,outputs:edge.outputs}))
