// @ts-check
// P25/P30. Remap explicit STEP choices in the assembly editor after a series of real placement events.
import assert from 'node:assert/strict'
import {rotateInstance,validateAssembly} from '../../../src/assembly/assembly.js'
import {selectedCADProfiles} from '../../../src/cam/2d/profile-2d.js'
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js'
import {cases} from './assembly-cad.mjs'
import {updated} from './assembly-actions.mjs'

export async function scenarios(){
 const matrix=await cases()
 const names=['plate','mixed','mixed-in-lines','rounded','oriented-oblique','partial','only-lines','wrong-copy','stale-side','plane-change']
 return names.map((name,i)=>{
  const {layout,operations,draft}=structuredClone(matrix.find(row=>row.id==='assembly-cad-'+name).input)
  const request={probe:'instances',layout,operations,draft:{...draft,result:{revision:7},needsAreaReview:false}}
  let state=updated(request,layout)
  const steps=[]
  function check(){
   steps.push({expected:state},{field:'asm-selected',text:state.layout.selectedId},{disabled:'calculate'})
  }
  function change(next,review){
   state=updated(state,next)
   assert(state.changed)
   assert.deepEqual(state.draft.parameters,state.operations[0].parameters)
   for(const item of [state.draft,...state.operations]){
    assert.equal(item.needsAreaReview,review,name)
    assert.equal(item.result,null)
    assert.equal(item.parameters.blankConfirmed,false)
    assert.equal(item.parameters.feed,183)
   }
   check()
  }
  function move(axis,value,review){
   steps.push({key:'asm-min-'+axis,type:String(value)})
   const old=state.layout
   const instances=old.instances.map(p=>p.id!==old.selectedId?p:{...p,position:p.position.map((n,j)=>j===axis?value:n)})
   change(validateAssembly({...old,instances}),review)
  }
  function turn(delta){
   steps.push({click:'asm-turn-2-'+delta})
   const old=state.layout
   const selected=old.instances.find(p=>p.id===old.selectedId)
   const rotation=selected.rotation.map((v,j)=>j===2?v+delta:v)
   change(rotateInstance(old,old.selectedId,rotation),true)
  }
  const sides=()=>state.draft.parameters.chamferSides??[]
  check()
  if(i<5){
   const original=structuredClone(sides())
   move(0,48.221,false)
   move(1,46.991,false)
   move(0,32.456,false)
   assert.deepEqual(sides().map(s=>s.side),original.map(s=>s.side))
   assert(sides().every(s=>s.id.startsWith('i1:')))
   assert.deepEqual(sides(),original)
   const selected=selectedCADProfiles(state.draft.parameters)
   const old=selectedCADProfiles(draft.parameters)
   assert(old.length>0)
   assert.equal(selected.length,old.length)
   for(const [index,profile] of selected.entries()){
    assert.equal(profile.matchKey,old[index].matchKey)
    assert.notDeepEqual(profile.points,old[index].points)
   }
  }else if(i<7){
   turn(90)
   turn(-90)
   assert.deepEqual(sides(),draft.parameters.chamferSides.filter(s=>s.id.startsWith('i2:')))
   assert.equal(sides().length,1)
   steps.push({click:'asm-select-i2'})
   state=updated(state,{...state.layout,selectedId:'i2'})
   check()
   move(1,41.75,true)
   assert.equal(sides().length,1)
   assert(sides()[0].id.startsWith('i2:'))
  }else{
   if(name==='plane-change')move(2,2.0001,true)
   else move(0,48.221,true)
   assert.deepEqual(sides(),[])
  }
  return {id:'assembly-links-'+name,locale:INTERFACE_LANGUAGES[i],request,steps}
 })
}
