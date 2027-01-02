// @ts-check
// V-IMP. Feed a saved side to the JS editor and use the original pickLineAt
// for every edit. The tested editor receives only the starting draft and clicks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pickChamferGeometry,toggleChamferLines} from '../../../src/cam/2d/chamfer-picking.js'
import {createChamferEditor} from '../../../src/ui/chamfer-selection.js'
import {setChamferEdgeHeight} from '../../../src/ui/chamfer-ui.js'
import {translateText} from '../../../src/i18n/i18n.js'
import {scenarios as drafts} from './step-edges-panel.mjs'
import {projected} from './step-canvas-panel.mjs'

const app=readFileSync('src/app/app.js','utf8')
function handler(start,end){
  const a=app.indexOf('function '+start+'(')
  const b=app.indexOf('function '+end+'(',a)
  assert(a>0&&b>a)
  return app.slice(a,b)
}

function follow(row){
  const {locale}=row
  const request=structuredClone(row.request)
  const {model,originalModel,projectSource,p}=request
  const initial=row.steps.filter(s=>s.edgeSelection)[8].edgeSelection
  const {lines,selected,offset,topRef,confirmed,sides}=initial
  const edge=selected[0]
  assert.equal(sides[0].id,edge.id)
  assert.equal(sides[0].side,'right')
  Object.assign(p,{profileLines:selected,chamferSides:sides,limitTopOffset:offset,limitTopRef:topRef,blankConfirmed:confirmed})
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  const fields=new Map()
  const get=id=>{
    if(!fields.has(id))fields.set(id,{addEventListener(name,fn){this[name]=fn}})
    return fields.get(id)
  }
  Object.defineProperty(globalThis,'document',{value:{getElementById:get},configurable:true})
  try{
    get('top').value=p.top
    get('tool').value=p.tool
    get('limitTopRef').value=topRef
    get('limitTopOffset').value=offset
    get('chamferPrepared').checked=confirmed
    const chamferEditor=createChamferEditor({invalidate(){},redraw(){},startPicking(){}})
    chamferEditor.restore(p)
    let error
    let view='top'
    const faceProjection=([x,y,z])=>view==='top'?[5*x,-5*y,z]:[5*x,-5*z,-y]
    const ctx={model,originalModel,projectSource,operation:p.operation,$:get,faceProjection,
      profileLines:structuredClone(selected),cadProfileSelections:[],draftNeedsAreaReview:true,pickChamferGeometry,toggleChamferLines,
      setChamferEdgeHeight,chamferEditor,invalidate(){},status:msg=>{error=msg}}
    const pick=runInNewContext(handler('lineSourceOptions','profileArrowAt')+handler('pickLineAt','pickDXFAt')+'\npickLineAt',ctx)
    const steps=[]
    function state(count,manual=false){
      const current={areaMode:p.areaMode}
      chamferEditor.apply(current)
      assert.equal(ctx.profileLines.length,count)
      assert.deepEqual(current.chamferSides??null,manual?sides:null)
      steps.push({edgeSelection:{lines,selected:structuredClone(ctx.profileLines),sides:current.chamferSides??null,
        topRef:get('limitTopRef').value,offset:Number(get('limitTopOffset').value),confirmed:get('chamferPrepared').checked}})
      steps.push({invalidated:true},{disabled:'save'})
    }
    function mode(kind){
      get('chamfer-pick-modes').click({target:{closest:()=>({dataset:{kind}})}})
      assert.equal(chamferEditor.kind(),kind)
      steps.push({click:'chamfer-'+kind+'-mode'})
    }
    function hit(point,heightConflict=false){
      error=undefined
      const [x,y]=faceProjection(point)
      pick(x,y)
      steps.push({canvas:projected(model,p,point,view)})
      if(heightConflict){
        assert.equal(error,'Escolha arestas horizontais válidas no mesmo nível do limite superior.')
        steps.push({error},{visible:'operation-error'},{field:'operation-error',text:translateText(error,locale)})
      }else{
        assert.equal(error,undefined)
        steps.push({noError:true})
      }
    }
    const midpoint=edge.arc?edge.points[Math.floor(edge.points.length/2)]:edge.a.map((v,i)=>(v+edge.b[i])/2)
    const adjacent=edge.arc?[40,10,0]:[65.5,0,0]
    const chain=edge.arc?8:4
    steps.push({click:'topview'})
    state(1,true)
    mode('chain')
    hit(adjacent)
    state(chain,true)
    assert.equal(ctx.profileLines[0].id,edge.id)
    steps.push({disabled:'chamfer-flip'})
    if(edge.arc){
      mode('edge')
      hit(midpoint)
      state(chain-1)
      hit(midpoint)
      state(chain)
      assert.equal(ctx.profileLines.at(-1).id,edge.id)
      mode('chain')
    }else{
      hit(adjacent)
      state(0)
      hit(adjacent)
      state(chain)
    }
    hit(adjacent)
    state(0)
    steps.push({click:'sideview'})
    view='side'
    mode('edge')
    const [w,,h]=model.size
    const bottom=[w/2,0,-h]
    const top=[w/2,0,0]
    hit(bottom)
    state(1)
    assert.equal(ctx.profileLines[0].id,'step-61')
    assert.equal(Number(get('limitTopOffset').value),-h-p.top)
    hit(top,true)
    state(1)
    assert.equal(ctx.profileLines[0].id,'step-61')
    hit(bottom)
    state(0)
    hit(top)
    state(1)
    assert.equal(ctx.profileLines[0].id,'step-70')
    assert.equal(Number(get('limitTopOffset').value),-p.top)
    steps.push({click:'chamfer-stop'},{disabled:'save'})
    return {id:'step-edge-links-'+locale,locale,request,steps}
  }finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
}

export async function scenarios(){
  return (await drafts()).slice(0,10).map(follow)
}
