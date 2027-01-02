// @ts-check
// P17. Original and working STEP identity, plus the two prior zero groups.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios} from './f5/step-turn-panel.mjs'

const root='docs/migracao-rust/inventario/fe9df17'
const read=file=>JSON.parse(readFileSync(join(root,file),'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const local=process.argv.includes('--local')
const sha=data=>createHash('sha256').update(data).digest('hex')
const proof=read('F5-ZERO-GIRO-DADOS.json')
const mesh=read('F5-ZERO-MALHA-DADOS.json')
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
git('merge-base','--is-ancestor','be921c302a57d020e21bc608b42d068a529ad3c9',proof.revision)
git('merge-base','--is-ancestor',proof.revision,'HEAD')
git('diff','--quiet',proof.base,'--','src','tests/fixtures')
git('diff','--quiet',proof.revision,'--','tests/parity/f5/step-turn-panel.mjs')
const rows=JSON.parse(JSON.stringify(await scenarios()))
assert.equal(rows.length,20)
assert.equal(new Set(rows.map(r=>r.id)).size,20)
assert.deepEqual([...new Set(rows.map(r=>r.locale))],INTERFACE_LANGUAGES)
const all=rows.flatMap(r=>r.steps)
const valid=rows.filter(r=>r.id.startsWith('step-turn-ok-'))
assert.equal(valid.length,10)
assert.deepEqual(valid.map(r=>r.request.model.orientation[2]),[90,-90,-180,27,-27,13.75,45,135,0,-90])
for(const {request,steps,id} of rows){
  const results=steps.filter(s=>s.result).map(s=>s.result)
  const {originGeometry:ref}=request.setup
  assert.equal(request.editorSetup.rows.length,3)
  assert.equal(request.editorSetup.rows.filter(r=>!r.selected).length,1)
  if(id.startsWith('step-turn-ok-')){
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
const turn={
  name:'step-turn',cases:rows.length,clicks:all.filter(s=>s.click).length,edits:0,
  fields:all.filter(s=>s.field||s.program).length,refusals:10,outputs:20,interruptions:0,
  languages:INTERFACE_LANGUAGES,sha256:sha(JSON.stringify(rows))
}
const negative=['position','parameters'].map(k=>({negative:'step-turn-'+k,error:'INVALID_PATH',outputs:0}))
assert.deepEqual(proof.edge,[...negative,turn,...mesh.edge])
if(local){
  const raw=name=>readFileSync(join('artifacts/131/setup-9e2fa0a5',name))
  const text=name=>raw(name).toString()
  for(const [name,hash] of Object.entries(proof.files))assert.equal(sha(raw(name)),hash,name)
  for(const file of ['machining_web.js','machining_web_bg.wasm']){
    assert.equal(proof.files['panel19/'+file],mesh.files['panel18/'+file])
  }
  assert.deepEqual(text('edge-23.log').trim().split(/\r?\n/).map(line=>JSON.parse(line)),proof.edge)
  const native=text('native38.out')
  assert.match(native,/test result: ok\. 9 passed; 0 failed;/)
  for(const name of ['turned_step_origin_on_reopening','turned_step_origin_rejects_another_frame_and_changed_model']){
    assert(native.includes('::'+name+' ... ok'))
  }
  for(const name of ['native38','operation19'])assert.match(text(name+'.resources'),/polls=\d+ exit=0/)
}
console.log(JSON.stringify({local,turns:valid.length,review:10,points:points.length,regression:59}))
