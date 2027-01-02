// @ts-check
// P17. Use the actual working mesh and the untouched STEP, in separate frames.
import assert from 'node:assert/strict'
import {generate,resolveOrigin,rotateModel,toWork} from '../../../src/cam/engine.js'
import {originPoints,originReference,reviewOrigin,assertOriginReady,assertOriginOutput,
  originReviewMessage} from '../../../src/geometry/origin-geometry.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {scenarios as previous} from './step-zero-panel.mjs'

export async function scenarios(){
  const base=await previous()
  const rows=[]
  const angles=[90,-90,180,27,-27,13.75,45,135,0,270]
  const failures=['old','radius','tilt','vertex','missing','axis','count','body','offset','instance']
  for(const [i,locale] of INTERFACE_LANGUAGES.entries()){
    const seed=base.find(r=>r.id==='step-zero-ok-'+locale)
    const oriented=(r,angle)=>rotateModel(r.originalModel,[0,0,angle])
    function select(r,model){
      const points=originPoints(r.projectSource,r.originalModel,model).filter(p=>p.kind==='hole')
      assert.equal(points.length,1,locale)
      return originReference(points[0])
    }
    const working=oriented(seed.request,angles[i])
    const picked=select(seed.request,working)
    if(i===0)assert.deepEqual(picked.point,[23,27,0])
    for(const failure of [null,failures[i]]){
      const request=structuredClone(seed.request)
      const {setup,originalModel,projectSource:source}=request
      request.model=structuredClone(working)
      const model=request.model
      let ref=structuredClone(picked)
      if(failure==='old')ref=select(request,originalModel)
      if(failure==='radius'){
        const before=base.find(r=>r.id==='step-zero-ok-pt').request
        ref=select(before,oriented(before,angles[i]))
        assert.deepEqual(ref.point,picked.point)
        assert.notDeepEqual(ref.support,picked.support)
      }
      if(failure==='tilt')request.model=rotateModel(originalModel,[15,0,angles[i]])
      if(failure==='vertex')model.triangles[2][0]+=0.000002
      if(failure==='missing')delete source.step
      if(failure==='axis')model.orientation[2]+=3
      if(failure==='count')model.triangles.pop()
      if(failure==='body'){
        const text=Buffer.from(source.step.data,'base64').toString('latin1')
        source.step.data=Buffer.from(text.replace('MANIFOLD_SOLID_BREP','BREP_WITH_VOIDS'),'latin1').toString('base64')
      }
      if(failure==='offset')source.step.translationMM[1]+=0.002
      if(failure==='instance')ref.instance='i2'
      setup.originGeometry=ref
      const program=request.editorSetup.rows
      for(const p of [setup,request.p,...program.map(row=>row.parameters)]){
        p.originX=ref.point[0]
        p.originY=ref.point[1]
      }
      const steps=[{program},{disabled:'originRef'},{invalidated:true}]
      const reviewed=reviewOrigin(setup,source,originalModel,request.model)
      if(failure){
        assert.throws(()=>assertOriginReady(reviewed),{message:originReviewMessage},failure)
        const message={field:'operation-error',text:translateText(originReviewMessage,locale)}
        steps.push({visible:'operation-error'},message,{click:'calculate'},{error:originReviewMessage},
          {visible:'operation-error'},message,{invalidated:true},{disabled:'save'},{program})
      }else{
        assertOriginReady(reviewed)
        const result=generate(model,structuredClone(request.p))
        assertOriginOutput({setup,source,originalModel,model},[result])
        const origin=resolveOrigin(model.size,request.p)
        const [x,y]=toWork([10,10,0],origin)
        const label='1 · X '+x.toFixed(3)+' · Y '+y.toFixed(3)
        assert(result.paths.length&&result.paths.every(path=>path.every(p=>p.every(Number.isFinite))))
        steps.push({field:'center-0',text:label},{click:'calculate'},{result},{click:'save'},
          {visible:'edit'},{click:'edit'},{program},{field:'center-0',text:label},{click:'calculate'},{result})
      }
      rows.push({id:'step-turn-'+(failure||'ok')+'-'+locale,request,locale,saved:6,number:1,steps})
    }
  }
  return rows
}
