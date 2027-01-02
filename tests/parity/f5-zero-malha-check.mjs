// @ts-check
// P17, re-create the historical request and the current JS result independently.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios as before} from './f5/step-zero-6704cac1.mjs'
import {scenarios as current} from './f5/step-zero-panel.mjs'
import {scenarios as meshes} from './f5/step-mesh-panel.mjs'

const dir='docs/migracao-rust/inventario/fe9df17'
const read=name=>JSON.parse(readFileSync(join(dir,name),'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const hash=data=>createHash('sha256').update(data).digest('hex')
const local=process.argv.includes('--local')
const proof=read('F5-ZERO-MALHA-DADOS.json')
const old=read('F5-ZERO-LADOS-DADOS.json')
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
git('merge-base','--is-ancestor','80822898445cb4e9601776b412a9efa0da9d24d3',proof.revision)
git('merge-base','--is-ancestor',proof.revision,'HEAD')
git('diff','--quiet',proof.base,'--','src','tests/fixtures','tests/auto/geometry/origin-holes.test.mjs')
git('diff','--quiet',proof.revision,'--','tests/parity/f5/step-mesh-panel.mjs','tests/parity/f5/step-zero-panel.mjs')
const load=async fn=>JSON.parse(JSON.stringify(await fn()))
const historic=await load(before)
const step=await load(current)
const mesh=await load(meshes)
assert.equal(hash(JSON.stringify(historic)),old.zero.sha256)
assert.equal(step.length,24)
assert.equal(mesh.length,35)
assert.equal(new Set([...step,...mesh].map(row=>row.id)).size,59)
for(const [i,row] of step.entries()){
  const was=historic[i]
  if(row.id!=='step-zero-mesh-pt')assert.deepEqual(row,was)
  else{
    assert.deepEqual(row.request,was.request)
    assert.equal(was.steps.find(s=>s.error).error,'UNSUPPORTED_OPERATION')
    assert.equal(row.steps.filter(s=>s.result).length,2)
  }
}

const expected=[]
function compare(name,rows,successes,points){
  const steps=rows.flatMap(r=>r.steps)
  const values=steps.filter(s=>s.result).flatMap(s=>s.result.paths.flat())
  assert.equal(values.length,points)
  assert(values.every(p=>p.length===3&&p.every(Number.isFinite)))
  assert.deepEqual(Array.from(new Set(rows.map(r=>r.locale))),INTERFACE_LANGUAGES)
  assert.equal(steps.filter(s=>s.result).length,successes*2)
  assert.equal(steps.filter(s=>s.error).length,rows.length-successes)
  for(const {id,request,steps} of rows){
    const results=steps.filter(s=>s.result).map(s=>s.result)
    const ok=id.includes('-ok-')||id==='step-zero-mesh-pt'
    assert.equal(results.length,ok?2:0,id)
    if(!ok){
      assert(steps.some(s=>s.disabled==='save')&&!steps.some(s=>s.click==='save'),id)
      assert.equal(steps.find(s=>s.error).error,'O ponto do zero mudou ou não pôde ser confirmado. Escolha o zero novamente ou edite XY.')
      assert.equal(steps.filter(s=>s.invalidated).length,2)
      continue
    }
    assert.deepEqual(results[0],results[1])
    assert.deepEqual(results[0].origin.position.slice(0,2),request.setup.originGeometry.point.slice(0,2))
    assert(steps.some(s=>s.click==='save')&&steps.some(s=>s.click==='edit'))
  }
  for(const changed of ['position','parameters']){
    expected.push({negative:name+'-'+changed,error:'INVALID_PATH',outputs:0})
  }
  expected.push({
    name,cases:rows.length,clicks:steps.filter(s=>s.click).length,edits:0,
    fields:steps.filter(s=>s.program||s.field).length,refusals:rows.length-successes,outputs:successes*2,
    interruptions:0,languages:INTERFACE_LANGUAGES,sha256:hash(JSON.stringify(rows))
  })
}
compare('step-zero',step,11,44)
compare('step-mesh',mesh,14,56)
assert.deepEqual(proof.edge,expected)
if(local){
  const raw=name=>readFileSync(join('artifacts/131/setup-9e2fa0a5',name))
  const text=name=>raw(name).toString('utf8')
  for(const [name,sha] of Object.entries(proof.files))assert.equal(hash(raw(name)),sha,name)
  for(const worker of ['machining_web.js','machining_web_bg.wasm']){
    assert.equal(proof.files['panel18/'+worker],old.files['panel17/'+worker])
  }
  assert.deepEqual(text('edge-22.log').trim().split(/\r?\n/).map(line=>JSON.parse(line)),expected)
  for(const run of ['native36','operation18']){
    assert.match(text(run+'.resources'),/polls=\d+ exit=0/)
    assert.match(text(run+'.log'),/Finished .+ profile/)
  }
  assert.match(text('native36.out'),/test result: ok\. 6 passed; 0 failed;/)
  assert.match(text('native37.out'),/test result: ok\. 2 passed; 0 failed;/)
  for(const test of ['mesh_origin_on_reopening','mesh_origin_rejects_replaced_wall_and_late_answer']){
    assert(text('native37.out').includes('::'+test+' ... ok'))
  }
  assert(text('native36.out').includes('::step_zero_on_reopening ... ok'))
}
console.log(JSON.stringify({local,reopening:step.length,mesh:mesh.length,results:50,points:100,review:34,negative:4}))
