// @ts-check
// P25/V-IMP. Rebuild the reference data from STEP. Never copy a candidate from
// the JS results into an empty draft. Saved edge fixtures are tested separately.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES,translateText} from '../../src/i18n/i18n.js'
import {scenarios as linkScenarios} from './f5/step-edge-links-panel.mjs'
import {runInNewContext} from 'node:vm'
import {pickChamferGeometry,toggleChamferLines} from '../../src/cam/2d/chamfer-picking.js'
import {setChamferEdgeHeight} from '../../src/ui/chamfer-ui.js'
import {scenarios} from './f5/step-edges-panel.mjs'

const local=process.argv.includes('--local')
const dir='artifacts/131/setup-9e2fa0a5'
const root='docs/migracao-rust/inventario/fe9df17'
const {base,revision,edge,negative,files}=JSON.parse(readFileSync(join(root,'F5-ARESTAS-DADOS.json'),'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=v=>createHash('sha256').update(v).digest('hex')
assert.equal(base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
assert.match(revision,/^[a-f0-9]{40}$/)
git('merge-base','--is-ancestor',revision,'HEAD')
git('diff','--quiet',base,'--','src','tests/fixtures/chamfer-plate.step','tests/fixtures/chamfer-rounded-pocket.step')
git('diff','--quiet',revision,'--','tests/parity/f5/step-edges-panel.mjs')
const rows=JSON.parse(JSON.stringify(await scenarios()))
assert.equal(rows.length,21)
assert.equal(new Set(rows.map(r=>r.id)).size,21)
assert.deepEqual(rows.slice(0,10).map(r=>r.locale),INTERFACE_LANGUAGES)
for(const [i,{request,steps}] of rows.slice(0,10).entries()){
  assert.deepEqual(Object.keys(request).sort(),['model','originalModel','p','projectSource'])
  assert.deepEqual(request.p.profileLines,[])
  assert.equal(request.p.operation,'chamfer')
  const states=steps.filter(s=>s.edgeSelection).map(s=>s.edgeSelection)
  const {lines}=states[0]
  assert.equal(lines.length,i%2?40:8)
  assert.equal(lines.filter(e=>e.arc).length,i%2?16:0)
  assert.equal(new Set(lines.map(e=>e.id)).size,lines.length)
  assert.deepEqual(states.map(s=>s.selected.length),[0,1,1,1,0,i%2?8:4,0,1,1,1,1,1,1,1,1])
  assert.deepEqual(states[1],states[2])
  assert.deepEqual(states.at(-1),states.at(-4))
  assert(states.slice(1).every(s=>s.confirmed===false&&s.offset===-1.125&&s.topRef==='stock-top'))
  assert.deepEqual(states.slice(8,12).map(s=>s.sides?.[0].side??null),['right','left',null,'left'])
  for(const s of states){
    if(s.sides)assert.equal(s.selected[0].id,s.sides[0].id)
  }
  assert.equal(steps.filter(s=>s.wheelWhileHeld).length,1)
  assert.equal(steps.filter(s=>s.error).length,2)
}
// Check the actual app handler as well as the picking library. The extra
// expansion from a marked edge is a JS baseline for a later multi-side test.
const app=readFileSync('src/app/app.js','utf8')
function handler(start,end){
  const a=app.indexOf('function '+start+'(')
  const b=app.indexOf('function '+end+'(',a)
  assert(a>0&&b>a)
  return app.slice(a,b)
}
function referenceClicks({request,steps},point){
  const states=steps.filter(s=>s.edgeSelection).map(s=>s.edgeSelection)
  const {model,originalModel,projectSource,p}=request
  const fields={top:{value:p.top},tool:{value:p.tool},chamferPrepared:{checked:true},
    limitTopRef:{value:p.limitTopRef},limitTopOffset:{value:p.limitTopOffset}}
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  const getElementById=id=>fields[id]
  Object.defineProperty(globalThis,'document',{value:{getElementById},configurable:true})
  try{
    let kind='edge'
    const dropped=[]
    const view=([x,y,z])=>[5*x,-5*y,z]
    const ctx={model,originalModel,projectSource,operation:p.operation,$:getElementById,faceProjection:view,
      profileLines:[],cadProfileSelections:[],draftNeedsAreaReview:true,pickChamferGeometry,toggleChamferLines,
      setChamferEdgeHeight,chamferEditor:{kind:()=>kind,drop:id=>dropped.push(id)},invalidate(){},status:msg=>assert.fail(msg)}
    const pick=runInNewContext(handler('lineSourceOptions','profileArrowAt')+handler('pickLineAt','pickDXFAt')+'\npickLineAt',ctx)
    const [x,y]=view(point)
    const check=i=>{
      pick(x,y)
      assert.deepEqual(JSON.parse(JSON.stringify(ctx.profileLines)),states[i].selected)
      assert.equal(fields.limitTopRef.value,states[i].topRef)
      assert.equal(Number(fields.limitTopOffset.value),states[i].offset)
      assert.equal(fields.chamferPrepared.checked,states[i].confirmed)
    }
    check(1)
    const manual=states[3].sides[0].id
    check(4)
    assert.deepEqual(dropped.splice(0),[manual])
    kind='chain'
    check(5)
    check(6)
    assert.deepEqual(dropped.splice(0),states[5].selected.map(e=>e.id))
    kind='edge'
    check(1)
    kind='chain'
    pick(x,y)
    assert.deepEqual(dropped,[])
    assert.equal(ctx.profileLines[0].id,manual)
    assert.equal(ctx.profileLines.length,states[5].selected.length)
    check(6)
    assert.equal(dropped.filter(id=>id===manual).length,1)
  }finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
}
referenceClicks(rows[0],[65.5,0,0])
referenceClicks(rows[1],[40,10,0])
assert.equal(rows[10].id,'edges-reopen-real')
assert(rows.slice(11).every(r=>r.steps.some(s=>s.disabled==='chamfer-edge-mode')))
const steps=rows.flatMap(r=>r.steps)
assert.equal(steps.filter(s=>s.edgeSelection).length,151)
assert(!steps.some(s=>s.result||s.expected||s.click==='save'))
assert.deepEqual(edge,{
  name:'step-edges',cases:21,clicks:steps.filter(s=>s.click||s.canvas).length,edits:0,fields:151,
  refusals:20,outputs:0,interruptions:0,languages:INTERFACE_LANGUAGES,sha256:sha(JSON.stringify(rows))
})
assert.deepEqual(negative,{negative:'chamfer-step-unexpected-success',error:'INVALID_PATH',outputs:0})
if(local){
  const read=file=>readFileSync(join(dir,file))
  for(const [file,digest] of Object.entries(files))assert.equal(sha(read(file)),digest,file)
  assert.deepEqual(Object.keys(files).sort(),[
    'windows-27.log','worker14.log','operation14.log','edge-16.log','panel14/machining_web.js',
    'panel14/machining_web_bg.wasm','panel14/operation_web.js','panel14/operation_web_bg.wasm'
  ].sort())
  const native=read('windows-27.log').toString()
  for(const name of ['chamfer_edges_and_chains_from_single_step_source','chamfer_side_is_bound_to_the_selected_edge_and_frame',
    'whole_step_face_on_a_parallel_draft','assembly_pick'])assert(native.includes('::'+name+' ... ok'))
  assert.match(native,/test result: ok\. 4 passed; 0 failed;/)
  const logs=read('edge-16.log').toString().trim().split(/\r?\n/).map(s=>JSON.parse(s))
  assert.deepEqual(logs.find(l=>l.name==='step-edges'),edge)
  assert.deepEqual(logs.find(l=>l.negative===negative.negative),negative)
  const p16=JSON.parse(readFileSync(join(root,'F5-FACES-DADOS.json'),'utf8'))
  assert.equal(logs.length,5)
  assert.deepEqual(logs.find(l=>l.name==='step-faces'),p16.edge)
  assert.deepEqual(logs.find(l=>l.negative===p16.negative.negative),p16.negative)
  const before=read('edge-13.log')
  assert.equal(sha(before),p16.files['edge-13.log'])
  const assembly=before.toString().trim().split(/\r?\n/).map(s=>JSON.parse(s)).find(l=>l.name==='assembly-pick')
  assert.deepEqual(logs.find(l=>l.name==='assembly-pick'),assembly)
}
console.log(JSON.stringify({scope:'V-IMP',local,cases:rows.length,checks:151,reopenings:11,outputs:0}))

const proof=JSON.parse(readFileSync(join(root,'F5-VINCULOS-DADOS.json'),'utf8'))
assert.equal(proof.base,base)
assert.match(proof.revision,/^[a-f0-9]{40}$/)
git('merge-base','--is-ancestor',revision,proof.revision)
git('merge-base','--is-ancestor',proof.revision,'HEAD')
git('diff','--quiet',proof.revision,'--','tests/parity/f5/step-edge-links-panel.mjs')
const links=JSON.parse(JSON.stringify(await linkScenarios()))
assert.deepEqual(links.map(r=>r.locale),INTERFACE_LANGUAGES)
for(const [i,row] of links.entries()){
  const {steps,request}=row
  const states=steps.filter(s=>s.edgeSelection).map(s=>s.edgeSelection)
  const [edge]=request.p.profileLines
  const [manual]=request.p.chamferSides
  assert.equal(edge.id,manual.id)
  assert.equal(manual.side,'right')
  assert.equal(Boolean(edge.arc),i%2===1)
  assert.deepEqual(states.map(s=>s.selected.length),edge.arc?[1,8,7,8,0,1,1,0,1]:[1,4,0,4,0,1,1,0,1])
  for(const s of states.slice(0,2)){
    assert.deepEqual(s.sides,[manual])
    assert.deepEqual(s.selected[0],edge)
  }
  assert(states.slice(2).every(s=>s.sides===null))
  assert.equal(states[5].selected[0].id,'step-61')
  assert.equal(states[5].offset,-request.model.size[2]-request.p.top)
  assert.deepEqual(states[6],states[5])
  assert.equal(states[8].selected[0].id,'step-70')
  assert.equal(states[8].offset,-request.p.top)
  assert.equal(steps.filter(s=>s.visible==='operation-error').length,1)
  const diagnostic=steps.find(s=>s.error).error
  assert.equal(steps.find(s=>s.field==='operation-error').text,translateText(diagnostic,row.locale))
  assert(!steps.some(s=>s.result||s.click==='calculate'||s.click==='save'))
  assert.equal(steps.filter(s=>s.invalidated).length,9)
}
assert.deepEqual(proof.edge,{
  name:'step-edge-links',cases:10,clicks:links.flatMap(r=>r.steps).filter(s=>s.click||s.canvas).length,
  edits:0,fields:100,refusals:10,outputs:0,interruptions:0,languages:INTERFACE_LANGUAGES,sha256:sha(JSON.stringify(links))
})
if(local){
  const read=file=>readFileSync(join(dir,file))
  assert.deepEqual(Object.keys(proof.files).sort(),[
    'windows-28.log','windows-29.log','operation15.log','edge-17.log','panel15/machining_web.js',
    'panel15/machining_web_bg.wasm','panel15/operation_web.js','panel15/operation_web_bg.wasm'
  ].sort())
  for(const [file,digest] of Object.entries(proof.files))assert.equal(sha(read(file)),digest,file)
  for(const file of ['machining_web.js','machining_web_bg.wasm'])assert.equal(proof.files['panel15/'+file],files['panel14/'+file])
  const test='centers::chamfer_edge_links_and_height_conflicts'
  assert(read('windows-28.log').toString().includes(test+' ... FAILED'))
  const passed=read('windows-29.log').toString()
  assert(passed.includes(test+' ... ok'))
  assert.match(passed,/test result: ok\. 1 passed; 0 failed;/)
  assert.deepEqual(JSON.parse(read('edge-17.log').toString()),proof.edge)
}
console.log(JSON.stringify({scope:'V-IMP links',local,cases:10,checks:90,heightsRefused:10,visibleMessages:10,outputs:0}))
