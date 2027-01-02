// @ts-check
// P17. The saved XY references an actual STEP opening. Use the app's
// review on the current part before considering any operation calculation.
import assert from 'node:assert/strict'
import {generate,resolveOrigin,toWork} from '../../../src/cam/engine.js'
import {originPoints,originReference,reviewOrigin,assertOriginReady,assertOriginOutput,
  originReviewMessage} from '../../../src/geometry/origin-geometry.js'
import {updateSetupParameters} from '../../../src/projects/setup-update.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {scenarios as drills} from './step-holes-panel.mjs'

export async function scenarios(){
  const base=await drills()
  const parts=[base[0],base[2]].map(row=>{
    const {projectSource,originalModel,model}=row.request
    const holes=originPoints(projectSource,originalModel,model).filter(r=>r.kind==='hole')
    assert.equal(holes.length,1)
    return {request:row.request,ref:originReference(holes[0])}
  })
  assert.deepEqual(parts[0].ref.point,parts[1].ref.point)
  assert.notDeepEqual(parts[0].ref.support,parts[1].ref.support)
  const rows=[]
  function scenario(index,reason){
    const locale=INTERFACE_LANGUAGES[index]
    const part=parts[index%2]
    const request=structuredClone(part.request)
    const ref=structuredClone(reason==='radius'?parts[1-index%2].ref:part.ref)
    const setup={originRef:'custom',originGeometry:ref,originX:ref.point[0],originY:ref.point[1],
      originAxis:['x+','y+','x-','y-'][index%4],originZ:'stock-top',originPoint:0,originZValue:0,
      marginX:1,marginY:2,top:0,bottomMargin:0}
    if(reason==='stale')ref.stale=true
    if(reason==='support')ref.support[0]+=0.000002
    if(reason==='depth')ref.point[2]-=0.002
    if(reason==='key')ref.key='#12'
    if(reason==='owner')ref.instance='i1'
    if(reason==='missing')request.projectSource={format:'step'}
    if(reason==='mesh')delete request.projectSource
    if(reason==='moved')setup.originX+=0.01
    if(reason==='center'){
      ref.point[0]+=0.125
      setup.originX=ref.point[0]
    }
    if(reason==='body'){
      const step=request.projectSource.step
      const raw=Buffer.from(step.data,'base64').toString('latin1')
      assert(raw.includes('MANIFOLD_SOLID_BREP'))
      step.data=Buffer.from(raw.replace('MANIFOLD_SOLID_BREP','BREP_WITH_VOIDS'),'latin1').toString('base64')
    }
    if(reason==='vertex'){
      const triangles=request.model.triangles
      const point=triangles.flatMap(t=>[0,3,6].map(k=>t.slice(k,k+3))).find(q=>q[0]===0&&q[1]===0&&q[2]===0)
      assert(point)
      for(const t of triangles){
        for(const k of [0,3,6]){
          if(point.every((v,j)=>v===t[k+j]))t[k]+=0.000051
        }
      }
      request.originalModel=structuredClone(request.model)
    }
    if(reason==='kind')ref.kind='vertex'
    if(reason==='source')request.projectSource.step.translationMM[0]+=0.01
    request.setup=setup
    const {projectSource,originalModel,model}=request
    const p=request.p=updateSetupParameters({...request.p,pathControl:'continuous',meshMode:'adaptive',
      drillHoles:[{kind:'manual',xy:[10,10]}]},setup)
    const program=[9,6,2].map((id,j)=>({id,name:'P17 '+id,toolNumber:1,selected:j!==0,
      parameters:{...structuredClone(p),feed:j===1?p.feed:p.feed+30*j+10}}))
    if(index%2)program.unshift(program.pop())
    request.editorSetup={project:'example',setup:'1',revision:1,post:'mach3',manualPause:false,rows:program}
    const steps=[{program},{disabled:'originRef'},{invalidated:true}]
    const reviewed=reviewOrigin(setup,projectSource,originalModel,model)
    if(reason==='mesh'){
      // JS can independently re-identify this rim in a bare mesh. Rust
      // still lacks that evidence. Record the gap without copying the result.
      assertOriginReady(reviewed)
      const sample=generate(model,structuredClone(p))
      assertOriginOutput({setup,source:projectSource,originalModel,model},[sample])
      steps.push({click:'calculate'},{error:'UNSUPPORTED_OPERATION'},{invalidated:true},{disabled:'save'},{program})
    }else if(reason){
      assert.throws(()=>assertOriginReady(reviewed),{message:originReviewMessage})
      steps.push({visible:'operation-error'},{field:'operation-error',text:translateText(originReviewMessage,locale)},
        {click:'calculate'},{error:originReviewMessage},{visible:'operation-error'},
        {field:'operation-error',text:translateText(originReviewMessage,locale)},{invalidated:true},{disabled:'save'},{program})
    }else{
      assertOriginReady(reviewed)
      const doc={setup,source:projectSource,originalModel,model}
      const origin=resolveOrigin(model.size,p)
      const [x,y]=toWork([10,10,0],origin)
      const result=generate(model,structuredClone(p))
      assertOriginOutput(doc,[result])
      assert(result.paths.length&&result.paths.every(path=>path.every(q=>q.every(Number.isFinite))))
      const label='1 · X '+x.toFixed(3)+' · Y '+y.toFixed(3)
      steps.push({field:'center-0',text:label},{click:'calculate'},{result},{click:'save'},
        {visible:'edit'},{click:'edit'},{program},{field:'center-0',text:label},{click:'calculate'},{result})
    }
    rows.push({id:'step-zero-'+(reason||'ok')+'-'+locale,request,locale,saved:6,number:1,steps})
  }
  const reasons=['radius','stale','support','depth','key','owner','missing','moved','kind','source']
  reasons.forEach((reason,index)=>scenario(index,reason))
  INTERFACE_LANGUAGES.forEach((_,i)=>scenario(i,null))
  scenario(0,'mesh')
  scenario(0,'center')
  scenario(0,'body')
  scenario(0,'vertex')
  return rows
}
