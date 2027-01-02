// @ts-check
// A reused instance name, id and position cannot restore a stale hole selection.
import assert from 'node:assert/strict'
import {duplicateInstance,removeInstance,rotateInstance} from '../../../src/assembly/assembly.js'
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js'
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js'
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js'
import {scenarios as centers} from './assembly-centers-panel.mjs'
import {updated} from './assembly-actions.mjs'

export async function scenarios(){
 const seeds=await centers()
 return seeds.map(({locale,request:seed},i)=>{
  const original=seed.layout
  const single=removeInstance(original,'i2')
  const layout=i<5?{...duplicateInstance(single,'i1'),selectedId:'i1'}:original
  const cad=assemblyCAD(layout,assemblyCamModel(layout))
  function hole(id){
   if(!layout.sources[0].source)return {kind:'manual',xy:id==='i1'?[47,47]:[109,47]}
   const profile=cad.profiles([id],true)[0]
   const found=drillHoleFromProfile('step',profile)
   assert(found.matchKey.startsWith(id+':'))
   return found
  }
  const entry=(ids,rev)=>({
   parameters:{...seed.draft.parameters,assemblyIds:ids,drillHoles:ids.map(hole)},
   result:{rev},needsAreaReview:false
  })
  const draft=entry(['i2','i1'],3)
  const operations=[{id:17,...entry(['i1'],1)},{id:42,...entry(['i2'],2)}]
  const request={probe:'instances',layout,draft,operations}
  const steps=[]
  let state=updated(request,layout)
  function check(){
   steps.push({expected:state},{field:'asm-selected',text:state.layout.selectedId},{disabled:'calculate'})
  }
  function select(id){
   steps.push({click:'asm-select-'+id})
   const before=state
   state=updated(before,{...before.layout,selectedId:id})
   assert(!state.changed)
   assert.deepEqual(state.operations,before.operations)
   assert.deepEqual(state.draft,before.draft)
   check()
  }
  function change(button,next){
   steps.push({click:'asm-'+button})
   state=updated(state,next)
   assert(state.changed)
   assert.deepEqual(state.operations.map(op=>op.id),[17,42])
   for(const row of [...state.operations,state.draft]){
    assert.equal(row.result,null)
    assert.equal(row.needsAreaReview,true)
    assert.deepEqual(row.parameters.drillHoles,[])
   }
   check()
  }
  check()
  select('i2')
  select('i1')
  select('i2')
  if(i<5){
   change('remove',removeInstance(state.layout,'i2'))
   change('duplicate',duplicateInstance(state.layout,'i1'))
   assert.deepEqual(state.layout.instances,layout.instances)
   assert.deepEqual(state.operations[1].parameters.assemblyIds,[])
   assert.deepEqual(state.draft.parameters.assemblyIds,['i1'])
  }else{
   if(i%2===1)change('turn-2-90',rotateInstance(state.layout,'i2',[0,0,90]))
   change('duplicate',duplicateInstance(state.layout,'i2'))
   assert.deepEqual(state.draft.parameters.assemblyIds,['i2','i1'])
   select('i1')
   change('remove',removeInstance(state.layout,'i1'))
   assert.deepEqual(state.operations[0].parameters.assemblyIds,[])
   assert.deepEqual(state.draft.parameters.assemblyIds,['i2'])
  }
  select(i<5?'i1':'i3')
  return {id:'assembly-copies-'+locale,locale,request,steps}
 })
}
