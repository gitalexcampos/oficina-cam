// @ts-check
// P17 + P25. Rebuild the JS expectations separately. Never treat an
// unavailable mesh zero or an uncomputed side as machining coverage.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'
import {scenarios as matchingCases} from './f5/step-matching-panel.mjs'
import {scenarios as originCases} from './f5/step-zero-6704cac1.mjs'
import {scenarios as sideCases} from './f5/step-sides-panel.mjs'

const local=process.argv.includes('--local')
const root='docs/migracao-rust/inventario/fe9df17'
const dir='artifacts/131/setup-9e2fa0a5'
const read=name=>JSON.parse(readFileSync(join(root,name),'utf8'))
const rec=read('F5-ZERO-LADOS-DADOS.json')
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const hash=v=>createHash('sha256').update(v).digest('hex')
assert.equal(rec.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
assert.equal(rec.origin,'7b98a195a76c64c0da16b689029f9b714cf0c608')
assert.equal(rec.revision,'6704cac10de2fd4fcb802e5ea254f01ad48639ab')
git('merge-base','--is-ancestor',rec.origin,rec.revision)
git('merge-base','--is-ancestor',rec.revision,'HEAD')
git('diff','--quiet',rec.base,'--','src','tests/fixtures','tests/auto/geometry/origin-holes.test.mjs')
git('diff','--quiet',rec.revision,'--','tests/parity/f5/step-sides-panel.mjs')
assert.equal(git('hash-object','tests/parity/f5/step-zero-6704cac1.mjs'),
  git('rev-parse',rec.revision+':tests/parity/f5/step-zero-panel.mjs'))
const zero=JSON.parse(JSON.stringify(await originCases()))
const sides=JSON.parse(JSON.stringify(await sideCases()))
const all=[...zero,...sides]
assert.equal(new Set(all.map(r=>r.id)).size,all.length)
function compare(name,rows,edge){
  const steps=rows.flatMap(r=>r.steps)
  assert.deepEqual(Array.from(new Set(rows.map(r=>r.locale))),INTERFACE_LANGUAGES)
  assert.deepEqual(edge,{
    name,cases:rows.length,clicks:steps.filter(s=>s.click||s.canvas).length,edits:0,
    fields:steps.filter(s=>s.field||s.program||s.edgeSelection).length,refusals:steps.filter(s=>s.error).length,
    outputs:steps.filter(s=>s.result).length,interruptions:0,languages:INTERFACE_LANGUAGES,
    sha256:hash(JSON.stringify(rows))
  })
}
assert.equal(zero.length,24)
assert.equal(sides.length,10)
const points=[]
for(const {id,request,steps,saved} of zero){
  const p=request.p
  assert(!p.originGeometry)
  assert.equal(request.editorSetup.rows.find(r=>r.id===saved).parameters.feed,p.feed)
  assert.equal(request.editorSetup.rows.filter(r=>!r.selected).length,1)
  const answers=steps.filter(s=>s.result)
  if(id.startsWith('step-zero-ok-')){
    assert.equal(answers.length,2)
    assert.deepEqual(answers[0],answers[1])
    for(const {result} of answers){
      assert.deepEqual(result.origin.position.slice(0,2),[p.originX,p.originY])
      for(const path of result.paths)points.push(...path)
    }
  }else{
    assert.equal(answers.length,0)
    assert(steps.some(s=>s.disabled==='save'))
    assert(!steps.some(s=>s.click==='save'))
    const error=steps.find(s=>s.error).error
    if(id==='step-zero-mesh-pt')assert.equal(error,'UNSUPPORTED_OPERATION')
    else assert.equal(error,'O ponto do zero mudou ou não pôde ser confirmado. Escolha o zero novamente ou edite XY.')
  }
}
assert.equal(zero.filter(r=>r.id.startsWith('step-zero-ok-')).length,10)
assert.equal(points.length,40)
assert(points.every(q=>q.length===3&&q.every(Number.isFinite)))
for(const [i,{request,steps,unresolved}] of sides.entries()){
  assert(!request.p.chamferSides)
  assert.equal(unresolved.length,i%2?8:4)
  assert.deepEqual(unresolved,sides[i%2].unresolved)
  const states=steps.filter(s=>s.edgeSelection).map(s=>s.edgeSelection)
  assert.equal(states[0].confirmed,true)
  assert(states.slice(1).every(s=>!s.confirmed))
  assert.equal(states.at(-1).sides,null)
  assert(states.some(s=>s.sides?.length===2))
  const modes=steps.filter(s=>s.field==='chamferAutoSide').map(s=>s.text)
  assert.equal(modes.length,states.length)
  assert.deepEqual(steps.filter(s=>(s.visible||s.disabled)==='chamfer-side-review').map(s=>!!s.visible),
    modes.map(mode=>mode==='true'))
  assert.equal(states.length,steps.filter(s=>s.invalidated).length)
  assert(!steps.some(s=>s.result||s.click==='save'||s.click==='calculate'))
}
assert.equal(sides.flatMap(r=>r.steps).filter(s=>s.edgeSelection).length,105)
assert.equal(new Set(sides.flatMap(r=>r.unresolved).map(e=>e.id)).size,12)
compare('step-zero',zero,rec.zero)
compare('step-sides',sides,rec.sides)
assert.equal(rec.zero.outputs,20)
assert.equal(rec.zero.refusals,14)
assert.equal(rec.sides.outputs,0)
assert.deepEqual(rec.negative,['position','parameters'].map(field=>({negative:'step-zero-'+field,error:'INVALID_PATH',outputs:0})))
assert.equal(rec.browser,'159.0.4402.78')
assert.equal(rec.panel,'panel17')
assert.equal(rec.native,'native34.out')
const drills={
  name:'step-holes',cases:10,clicks:45,edits:4,fields:53,refusals:5,outputs:0,interruptions:0,
  languages:INTERFACE_LANGUAGES,sha256:'be80cc53cbee899cfaa3403da9b0ac089bf34df21c0ef669ac1dedfab456a15b'
}
const xyz=read('F5-XYZ-DADOS.json').groups.map(g=>g.edge)
const edges=read('F5-ARESTAS-DADOS.json')
const regressions=[
  drills,xyz.find(g=>g.name==='setup-centers'),xyz.find(g=>g.name==='setup-clearance'),
  edges.negative,edges.edge,read('F5-VINCULOS-DADOS.json').edge
]
assert.deepEqual(rec.regressions,regressions)
assert.deepEqual(rec.logs,['edge-19.log','edge-20.log','edge-21.log'])
const matching=JSON.parse(JSON.stringify(await matchingCases()))
compare('step-matching',matching,rec.matching)
assert.equal(rec.matching.cases,10)
assert.equal(rec.matching.refusals,2)
assert.equal(rec.matching.outputs,0)
for(const {expected,expectedFailure,steps} of matching){
  assert.equal(expected.length,4)
  assert(steps.some(s=>s.invalidated))
  assert(!steps.some(s=>s.click==='step-drill-apply'||s.click==='calculate'||s.click==='save'))
  if(expectedFailure){
    assert(steps.some(s=>s.error===expectedFailure))
    assert(steps.some(s=>s.disabled==='step-drill-apply'))
  }
}
if(local){
  const raw=name=>readFileSync(join(dir,name))
  const text=name=>raw(name).toString()
  const groups=rec.logs.flatMap(name=>text(name).trim().split(/\r?\n/).map(s=>JSON.parse(s)))
  for(const [key,value] of Object.entries(rec.files))assert.equal(hash(raw(key)),value,key)
  for(const key of [...rec.logs,'windows-30.log','windows-31.log','windows-32.log','operation16.log','operation17.log']){
    assert(rec.files[key])
  }
  assert.deepEqual(groups,[...rec.negative,rec.zero,rec.sides,...rec.regressions,rec.matching])
  const repeated=text('native35.out')
  assert(rec.files['native35.out'])
  assert.match(repeated,/test result: ok\. 5 passed; 0 failed;/)
  for(const test of ['chamfer_edges_and_chains_from_single_step_source','chamfer_edge_links_and_height_conflicts',
    'chamfer_side_is_bound_to_the_selected_edge_and_frame','xyz_step_holes','xyz_step_matching']){
    assert(repeated.includes('::'+test+' ... ok'))
  }
  for(const worker of ['machining_web.js','machining_web_bg.wasm']){
    assert.equal(rec.files[rec.panel+'/'+worker],edges.files['panel14/'+worker])
  }
  for(const file of ['operation_web.js','operation_web_bg.wasm'])assert(rec.files[rec.panel+'/'+file])
  const js='zero-js-reference.log'
  assert(rec.files[js])
  assert.match(text(js),/^ok 1 - one exact top entrance/m)
  assert.match(text(js),/^ok 2 - mesh fitting needs closed walls/m)
  assert.match(text(js),/^# pass 2\r?\n# fail 0/m)
  const grouped=text('native33.out')
  assert(rec.files['native33.out']&&rec.files['native33.log'])
  assert.match(grouped,/test result: ok\. 9 passed; 0 failed;/)
  for(const test of ['step_zero_on_reopening','step_zero_after_source_or_xy_change',
    'g54_holes_change_the_whole_setup_without_moving_a_center','stock_edit_revokes_finishing_clearance_in_the_other_rows']){
    assert(grouped.includes('::'+test+' ... ok'))
  }
  const native=text(rec.native)
  assert(rec.files[rec.native]&&rec.files['native34.log'])
  for(const test of ['manual_sides_stay_with_the_marked_step_ids','explicit_sides_when_changing_step_mode']){
    assert(native.includes('::'+test+' ... ok'))
  }
  assert.match(native,/test result: ok\. 2 passed; 0 failed;/)
}
console.log(JSON.stringify({local,zero:zero.length,points:points.length,meshPending:1,sides:sides.length,autoPending:12}))
