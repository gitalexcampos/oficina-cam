// @ts-check
// P17. The type, key and supporting geometry must all identify the same reference.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios} from './f5/step-mark-panel.mjs'

const root='docs/migracao-rust/inventario/fe9df17'
const read=file=>JSON.parse(readFileSync(join(root,file),'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const local=process.argv.includes('--local')
const sha=data=>createHash('sha256').update(data).digest('hex')
const proof=read('F5-ZERO-PONTOS-DADOS.json')
const previous=read('F5-ZERO-GIRO-DADOS.json')
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
git('merge-base','--is-ancestor','b79a84f95b784f0815951d573859fb9d39998a51',proof.revision)
git('merge-base','--is-ancestor',proof.revision,'HEAD')
git('diff','--quiet',proof.base,'--','src','tests/fixtures')
git('diff','--quiet',proof.revision,'--','tests/parity/f5/step-mark-panel.mjs')
const rows=JSON.parse(JSON.stringify(await scenarios()))
assert.equal(rows.length,20)
assert.equal(new Set(rows.map(r=>r.id)).size,20)
assert.deepEqual([...new Set(rows.map(r=>r.locale))],INTERFACE_LANGUAGES)
const all=rows.flatMap(r=>r.steps)
const valid=rows.filter(r=>r.id.startsWith('step-mark-ok-'))
assert.equal(valid.length,10)
const kinds=['vertex0','midpoint6','circle4','arc4','midpoint4']
assert.deepEqual(valid.map(row=>{
  const mark=row.request.setup.originGeometry
  return mark.kind+mark.support.length
}),[...kinds,...kinds])
for(const [id,key] of [['step-mark-seam-vertex-pt','#99'],['step-mark-seam-line-en','#257']]){
  const row=rows.find(r=>r.id===id)
  assert.equal(row.request.setup.originGeometry.key,key)
  assert(row.steps.some(s=>s.error))
}
for(const {request,steps,id} of rows){
  const results=steps.filter(s=>s.result).map(s=>s.result)
  const {originGeometry:ref}=request.setup
  assert.equal(request.editorSetup.rows.length,3)
  assert.equal(request.editorSetup.rows.filter(r=>!r.selected).length,1)
  if(id.startsWith('step-mark-ok-')){
    assert.equal(results.length,2)
    assert.deepEqual(results[0],results[1])
    assert.deepEqual(results[0].origin.position.slice(0,2),ref.point.slice(0,2))
    assert.deepEqual(request.originalModel.cadFaceRanges,request.model.cadFaceRanges)
    assert(steps.some(s=>s.click==='edit')&&steps.some(s=>s.click==='save'))
  }else{
    assert.equal(results.length,0)
    assert.equal(steps.filter(s=>s.invalidated).length,2)
    assert(steps.some(s=>s.disabled==='save')&&!steps.some(s=>s.click==='save'))
    assert.equal(steps.find(s=>s.error).error,'O ponto do zero mudou ou não pôde ser confirmado. Escolha o zero novamente ou edite XY.')
  }
}
const points=all.flatMap(s=>s.result?.paths.flat()??[])
assert.equal(points.length,40)
assert(points.every(q=>q.length===3&&q.every(Number.isFinite)))
const marks={
  name:'step-mark',cases:rows.length,clicks:all.filter(s=>s.click).length,edits:0,
  fields:all.filter(s=>s.field||s.program).length,refusals:10,outputs:20,interruptions:0,
  languages:INTERFACE_LANGUAGES,sha256:sha(JSON.stringify(rows))
}
const negative=['position','parameters'].map(k=>({negative:'step-mark-'+k,error:'INVALID_PATH',outputs:0}))
assert.deepEqual(proof.edge,[...negative,marks,...previous.edge])
if(local){
  const raw=name=>readFileSync(join('artifacts/131/setup-9e2fa0a5',name))
  const text=name=>raw(name).toString()
  for(const [name,hash] of Object.entries(proof.files))assert.equal(sha(raw(name)),hash,name)
  for(const file of ['machining_web.js','machining_web_bg.wasm']){
    assert.equal(proof.files['panel20/'+file],previous.files['panel19/'+file])
  }
  assert.deepEqual(text('edge-24.log').trim().split(/\r?\n/).map(line=>JSON.parse(line)),proof.edge)
  const native=text('native39.out')
  assert.match(native,/test result: ok\. 11 passed; 0 failed;/)
  for(const name of ['step_origin_mark_on_reopening','step_origin_mark_does_not_accept_another_session_at_same_xy']){
    assert(native.includes('::'+name+' ... ok'))
  }
  for(const name of ['native39','operation20'])assert.match(text(name+'.resources'),/polls=\d+ exit=0/)
}
console.log(JSON.stringify({local,marks:valid.length,review:10,points:points.length,regression:79}))
