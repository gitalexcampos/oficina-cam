// @ts-check
// P16. The JS hit is an oracle. Only pointer positions enter the egui canvas.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {cadFaceIdAt,cadFaceSelection} from '../../../src/geometry/selection-geometry.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {projectViewDirection} from '../../../src/ui/view-cube.js'
import {projected} from './step-canvas-panel.mjs'
import {scenarios as plates} from './step-holes-panel.mjs'

const js=readFileSync('src/app/app.js','utf8')
const start=js.indexOf('function visibleMeshHitAt(')
const end=js.indexOf('function pickZRegionAt(',start)
assert(start>0&&end>start)
const visible=runInNewContext('('+js.slice(start,end)+')')
const pick='pick-curved-boundary'

export async function scenarios() {
  const data=await plates()
  const make=i=>{
    const request=structuredClone(data[i].request)
    request.p={operation:'parallel',areaMode:'faces',areaFaces:[],tool:'ball',diameter:2,flute:12,reach:22,
      step:0.7,resolution:0.5,feed:1200,plunge:300,rpm:18000,safe:7,depth:0.8,allowance:0,marginX:1,
      marginY:2,bottomMargin:0,top:0,direction:'x',meshMode:'fixed',meshTolerance:0.15,
      originRef:'stock',originAxis:'x+',originPoint:0,originZ:'model-top'}
    return request
  }
  const samples=INTERFACE_LANGUAGES.map((locale,i)=>{
    const request=make(i%3)
    const {model,p}=request
    const steps=[]
    const click=click=>steps.push({click})
    const ambiguous=i===9
    if(ambiguous) {
      for(const m of new Set([model,request.originalModel])) m.cadFaceRanges[5].id=m.cadFaceRanges[0].id
    }
    let ids=[]
    const check=()=>{
      const selected=cadFaceSelection(model,ids)
      const title=!ids.length ? 'Clique nas faces CAD para definir o limite XY.'
        : selected.zeroAreaIds.length===ids.length ? 'As faces CAD selecionadas não formam uma área no plano XY da montagem.'
        : 'Faces CAD selecionadas'
      let text=translateText(title,locale)
      if(title==='Faces CAD selecionadas') text+=' · '+ids.length
      steps.push({faceSelection:{...selected,cadFaces:ids}},{field:'cad-summary',text},{invalidated:true})
    }
    function hit(point,view='top',active=true) {
      const raw=([x,y,z])=>projectViewDirection([x-25,y-20,z],0,view==='top'?Math.PI/2:0)
      const [x,y]=raw(point)
      const row=visible(x,y,model,raw)
      const id=row&&cadFaceIdAt(model,row.index)
      steps.push({canvas:projected(model,p,point,view)})
      if (active && id) {
        ids=ids.includes(id)? ids.filter(v=>v!==id) : [...ids,id]
        steps.push({noError:true})
      } else if(active) {
        steps.push({error:row?'Não foi possível identificar a face CAD selecionada.':'Clique sobre a superfície da peça.'})
      }
      check()
      return id
    }
    check()
    click(pick)
    click('topview')
    const top=hit([7,10,0])
    if (ambiguous) {
      assert.equal(top,null)
      return {id:'step-faces-ambiguous',locale,request,steps}
    }
    assert.equal(top,model.cadFaceRanges[0].id)
    assert.equal(hit([42,32,0]),top)
    assert.equal(ids.length,0)
    hit([7,10,0])
    const middle=hit([27,17,0])
    if(i%3===1)assert.equal(middle,model.cadFaceRanges[7].id)
    else assert.equal(middle,null)
    click('sideview')
    const wall=hit([15,0,-4],'side')
    assert(wall&&cadFaceSelection(model,[wall]).zeroAreaIds.length===1)
    hit([33,0,-4],'side')
    click(pick)
    hit([15,0,-4],'side',false)
    click('calculate')
    // Explicit Rust gate. Projection of a general CAD region remains pending.
    steps.push({error:'UNSUPPORTED_OPERATION'},{invalidated:true})
    check()
    return {id:'step-faces-'+locale,locale,request,steps}
  })
  for(const key of ['range','no-map','different-mesh','different-tolerance']) {
    const request=make(0)
    if(key==='range') {
      for(const m of new Set([request.model,request.originalModel])) m.cadFaceRanges[1].first=10
    } else if(key==='no-map') {
      delete request.model.cadFaceRanges
    } else if(key==='different-mesh') {
      request.originalModel=make(2).originalModel
    } else {
      request.projectSource.step.toleranceMM=0.04
    }
    samples.push({id:'step-faces-'+key,locale:'pt',request,steps:[
      {disabled:pick},{disabled:'step-canvas-min'},{invalidated:true}
    ]})
  }
  return samples
}
