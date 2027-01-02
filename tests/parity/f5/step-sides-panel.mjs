// @ts-check
// P25. Restore a chain picked by the reference app. The browser and
// native panel get only the saved chain, base STEP and pointer actions.
import assert from 'node:assert/strict'
import {chamferResolvedSelections} from '../../../src/cam/2d/chamfer-geometry.js'
import {profileLineSources} from '../../../src/ui/profile-line-ui.js'
import {createChamferEditor} from '../../../src/ui/chamfer-selection.js'
import {initChamferUI,fillChamfer,readChamfer,updateChamferUI} from '../../../src/ui/chamfer-ui.js'
import {scenarios as sourceRows} from './step-edges-panel.mjs'

async function selections(row,i){
  const {locale}=row
  const {selected,lines,topRef,offset}=row.steps.filter(s=>s.edgeSelection)[5].edgeSelection
  const request=structuredClone(row.request)
  const {model,originalModel:original,projectSource:source}=request
  const first=i%2?selected.findIndex(e=>e.arc):1
  const other=i%2?selected.findIndex(e=>!e.arc):2
  assert(first>=0&&other>=0&&first!==other)
  Object.assign(request.p,{profileLines:selected,limitTopRef:topRef,limitTopOffset:offset,
    profileLineSide:'left',blankConfirmed:true})
  if(i%2)request.p.chamferAutoSide=true
  // Keep the unreproduced inference in the oracle only. Never submit it
  // to the panel as a manual choice or an automatic resolution.
  const auto={...structuredClone(request.p),chamferAutoSide:true}
  const job={profileLineSources:profileLineSources(model,{source,original,includeArcs:true},auto.profileLines)}
  const picks=chamferResolvedSelections(model,auto,{limits:{top:0,bottom:-4},origin:{position:[0,0,auto.top]},job})
  const unresolved=picks.map(({id,side,error})=>{
    assert(!error&&['left','right'].includes(side))
    return {id,side}
  })
  assert.equal(unresolved.length,selected.length)
  let p=structuredClone(request.p)
  const steps=[]
  const prev=Object.getOwnPropertyDescriptor(globalThis,'document')
  const items=new Map()
  const element=()=>({append(){},replaceChildren(){},querySelectorAll:()=>[],focus(){},getClientRects:()=>[1],
    get valueAsNumber(){return Number(this.value)},classList:{add(){},remove(){}},addEventListener(name,fn){this[name]=fn}})
  function get(id){
    if(!items.has(id))items.set(id,element())
    return items.get(id)
  }
  const view={getElementById:get,createElement:element,createDocumentFragment:element}
  Object.defineProperty(globalThis,'document',{value:view,configurable:true})
  try{
    initChamferUI(()=>{})
    get('areaMode').value=p.areaMode
    fillChamfer(p)
    const click=click=>steps.push({click})
    const check=()=>{
      updateChamferUI('chamfer',()=>p,()=>({top:0,bottom:-4}),false)
      const actual=readChamfer()
      assert.equal(get('chamfer-line-field').hidden,!!actual.chamferAutoSide)
      assert.equal(get('chamferAutoSide').disabled,false)
      const automatic=!!actual.chamferAutoSide
      const field=actual.profileLineSide
      steps.push({field:'chamferAutoSide',text:String(automatic)})
      // Rust still has no projected free-side proof for this STEP.
      // Restoring the mode must not show an unconfirmed side as resolved.
      steps.push(automatic?{visible:'chamfer-side-review'}:{disabled:'chamfer-side-review'})
      steps.push(automatic?{disabled:'chamferLineSide'}:{field:'chamferLineSide',text:field})
      steps.push({edgeSelection:{lines,selected,topRef,offset,confirmed:actual.blankConfirmed,sides:structuredClone(p.chamferSides??null)}})
      steps.push({invalidated:true},{disabled:'save'})
    }
    const toggle=()=>{
      const control=get('chamferAutoSide')
      control.checked=!control.checked
      get('chamfer-auto-fields').input({target:{id:'chamferAutoSide'}})
      if(control.checked)p.chamferAutoSide=true
      else delete p.chamferAutoSide
      click('chamferAutoSide')
      check()
    }
    const choose=async(index,side)=>{
      let ready
      const drawn=new Promise(r=>{ready=r})
      const editor=createChamferEditor({invalidate(){},redraw:()=>ready(),startPicking(){}})
      editor.restore(p)
      editor.sync(model,p,1,{limits:{top:0,bottom:-4},origin:{position:[0,0,p.top]},job:{}},{source,original,includeArcs:true})
      await drawn
      if(side==='reset'){
        get('chamfer-reset-sides').onclick()
        click('chamfer-reset-sides')
      }else{
        const menu=get('chamfer-edge')
        menu.value=String(index)
        menu.onchange()
        click('chamfer-edge')
        click('chamfer-edge:'+index)
        const select=get('chamfer-side')
        select.value=side
        select.onchange()
        click('chamfer-'+(side||'default'))
      }
      delete p.chamferSides
      editor.apply(p)
      p.blankConfirmed=get('chamferPrepared').checked
      assert.equal(p.blankConfirmed,false)
      check()
      return structuredClone(p.chamferSides??[])
    }
    check()
    toggle()
    if(p.chamferAutoSide)toggle()
    get('chamferLineSide').value='right'
    get('chamferLineSide').change({target:{id:'chamferLineSide'}})
    p.profileLineSide='right'
    click('chamferLineSide')
    click('chamferLineSide:right')
    check()
    const a={id:selected[first].id,side:'right'}
    const b={id:selected[other].id,side:'left'}
    assert.deepEqual(await choose(first,'right'),[a])
    toggle()
    assert.deepEqual(await choose(other,'left'),[a,b])
    assert.deepEqual(await choose(first,'left'),[{...a,side:'left'},b])
    assert.deepEqual(await choose(first,''),[b])
    toggle()
    assert.deepEqual(await choose(other,'reset'),[])
    assert(!p.chamferAutoSide)
    return {id:'step-sides-'+locale,locale,request,steps,unresolved}
  }finally{
    if(prev)Object.defineProperty(globalThis,'document',prev)
    else Reflect.deleteProperty(globalThis,'document')
  }
}
export async function scenarios(){
  const drafts=await sourceRows()
  const result=[]
  for(const [i,row] of drafts.slice(0,10).entries())result.push(await selections(row,i))
  return result
}
