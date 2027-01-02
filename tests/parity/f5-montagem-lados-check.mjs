// @ts-check
// P25/P30. Check each placement event against the original explicit side choices.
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
const proof=read('F5-MONTAGEM-LADOS-DADOS.json')
const previous=read('F5-ZERO-PONTOS-DADOS.json')
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5')
git('merge-base','--is-ancestor','6b8e4ffee8f0dbdd107ad9efa9c9f6d80eb9380b',proof.revision)
git('merge-base','--is-ancestor',proof.revision,'HEAD')
git('diff','--quiet',proof.base,'--','src','tests/fixtures')
git('diff','--quiet',proof.revision,'--','tests/parity/f5/assembly-links-panel.mjs')
const groups=['assembly-links','assembly-copies']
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
 if(result.name!=='assembly-links')continue
 assert.equal(new Set(rows.map(r=>r.id)).size,10)
 assert.equal(all.filter(s=>s.disabled==='calculate').length,36)
 assert.equal(all.filter(s=>s.expected?.changed).length,24)
 for(const [i,{request,steps}] of rows.entries()){
  const states=steps.filter(step=>step.expected).map(s=>s.expected)
  assert.deepEqual(states[0].draft,request.draft)
  assert.deepEqual(states[0].operations,request.operations)
  const initial=request.draft.parameters
  for(const {draft,operations} of states.slice(1)){
   assert.equal(operations[0].id,8)
   assert.deepEqual(draft.parameters,operations[0].parameters)
   for(const row of [draft,operations[0]]){
    assert.equal(row.result,null)
    assert.equal(row.needsAreaReview,i>=5)
    assert.equal(row.parameters.blankConfirmed,false)
   }
   const current=draft.parameters
   if(i<5){
    assert.deepEqual(current.chamferSides,initial.chamferSides)
    assert.notDeepEqual(current.cadProfiles??current.cadProfile,initial.cadProfiles??initial.cadProfile)
   }else if(i<7){
    assert.deepEqual(current.chamferSides,initial.chamferSides.filter(s=>s.id.startsWith('i2:')))
    assert.equal(current.chamferSides.length,1)
   }else{
    assert(!current.chamferSides?.length&&!current.profileLines?.length)
    assert(!current.cadProfile&&!current.cadProfiles?.length)
   }
  }
 }
}
if(local){
 const raw=name=>readFileSync(join('artifacts/131/setup-9e2fa0a5',name))
 const text=name=>raw(name).toString()
 for(const [name,hash] of Object.entries(proof.files)){
  assert.equal(sha(raw(name)),hash,name)
  if(name.startsWith('panel20/'))assert.equal(hash,previous.files[name])
 }
 assert.deepEqual(text('edge-26.log').trim().split(/\r?\n/).map(line=>JSON.parse(line)),proof.edge)
 const native=text('native41.out')
 assert.match(native,/test result: ok\. 2 passed; 0 failed;/)
 for(const name of groups)assert(native.includes('placement::'+name.replace('-','_')+' ... ok'))
 assert.match(text('native41.resources'),/polls=\d+ exit=0/)
}
console.log(JSON.stringify({local,cases:10,moved:5,partial:2,cleared:3,states:36}))
