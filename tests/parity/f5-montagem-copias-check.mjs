// @ts-check
// P30. Recreate the complete assemblies in JS and compare the archived panel sequences.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {INTERFACE_LANGUAGES} from '../../src/i18n/i18n.js'

const root='docs/migracao-rust/inventario/fe9df17'
const read=file=>JSON.parse(readFileSync(join(root,file),'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const local=process.argv.includes('--local')
const sha=data=>createHash('sha256').update(data).digest('hex')
const proof=read('F5-MONTAGEM-COPIAS-DADOS.json')
const previous=read('F5-ZERO-PONTOS-DADOS.json')
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
git('merge-base','--is-ancestor','9e09fc94d4f151d7cc477ec9ccefb3477d6f5f7d',proof.revision)
git('merge-base','--is-ancestor',proof.revision,'HEAD')
git('diff','--quiet',proof.base,'--','src','tests/fixtures')
git('diff','--quiet',proof.revision,'--','tests/parity/f5/assembly-copies-panel.mjs')
const groups=['assembly-copies','assembly-targets','assembly-centers']
assert.deepEqual(proof.edge.map(row=>row.name),groups)
for(const result of proof.edge){
 const mod=await import('./f5/'+result.name+'-panel.mjs')
 const rows=JSON.parse(JSON.stringify(await mod.scenarios()))
 assert.deepEqual(rows.map(r=>r.locale),INTERFACE_LANGUAGES)
 const all=rows.flatMap(r=>r.steps)
 assert.deepEqual(result,{
  name:result.name,cases:rows.length,clicks:all.filter(s=>s.click).length,
  edits:all.filter(s=>s.key).length,fields:all.filter(s=>s.field).length,
  refusals:all.filter(s=>s.error).length,outputs:all.filter(s=>s.expected).length,
  interruptions:0,languages:INTERFACE_LANGUAGES,sha256:sha(JSON.stringify(rows))
 })
 if(result.name!=='assembly-copies')continue
 assert.equal(new Set(rows.map(r=>r.id)).size,10)
 assert.equal(all.filter(s=>s.disabled==='calculate').length,78)
 assert.equal(all.filter(s=>s.expected?.changed).length,23)
 for(const [i,{request,steps}] of rows.entries()){
  const states=steps.filter(step=>step.expected).map(s=>s.expected)
  for(const s of states.slice(0,4)){
   assert(!s.changed)
   assert.deepEqual(s.operations,request.operations)
   assert.deepEqual(s.draft,request.draft)
  }
  for(const s of states.slice(4)){
   assert.deepEqual(s.operations.map(op=>op.id),[17,42])
   for(const row of [s.draft,...s.operations]){
    assert.equal(row.result,null)
    assert(row.needsAreaReview)
    assert.deepEqual(row.parameters.drillHoles,[])
   }
  }
  const end=states.at(-1)
  if(i<5)assert.deepEqual(end.layout.instances,request.layout.instances)
  const ids=i<5?[['i1'],[]]:[[],['i2']]
  assert.deepEqual(end.operations.map(row=>row.parameters.assemblyIds),ids)
  assert.deepEqual(end.draft.parameters.assemblyIds,ids.flat())
 }
}
if(local){
 const raw=name=>readFileSync(join('artifacts/131/setup-9e2fa0a5',name))
 const text=name=>raw(name).toString()
 for(const [name,hash] of Object.entries(proof.files)){
  assert.equal(sha(raw(name)),hash,name)
  if(name.startsWith('panel20/'))assert.equal(hash,previous.files[name])
 }
 assert.deepEqual(text('edge-25.log').trim().split(/\r?\n/).map(line=>JSON.parse(line)),proof.edge)
 const native=text('native40.out')
 assert.match(native,/test result: ok\. 3 passed; 0 failed;/)
 for(const name of groups)assert(native.includes('placement::'+name.replace('-','_')+' ... ok'))
 assert.match(text('native40.resources'),/polls=\d+ exit=0/)
}
console.log(JSON.stringify({local,cases:10,reused:5,changes:23,states:78}))
