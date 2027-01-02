// @ts-check
// P17. An analytic origin is not a toolpath or authorization to cut a profile.
import assert from 'node:assert/strict'
import {generate,resolveOrigin,rotateModel,toWork} from '../../../src/cam/engine.js'
import {originPoints,originReference,reviewOrigin,assertOriginReady,assertOriginOutput,
  originReviewMessage} from '../../../src/geometry/origin-geometry.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {scenarios as previous} from './step-zero-panel.mjs'

import {scenarios as chains} from './step-edges-panel.mjs'

// The arbitrary seam endpoints of the cylindrical wall are not snap points.
function seam(source,vertex){
  const step=source.step
  const data=Buffer.from(step.data,'base64').toString('latin1')
  assert(data.includes("#257=EDGE_CURVE('',#230,#99,#256,.T.)"))
  assert(data.includes("#116=EDGE_CURVE('',#99,#99,#115,.T.)"))
  function at(id){
    const row=data.split(/\r?\n/).find(line=>line.startsWith('#'+id+'=CARTESIAN_POINT('))
    const values=row.split(',(')[1].split(')')[0].split(',').map(Number)
    return values.map((n,i)=>n+step.translationMM[i])
  }
  const a=at(229),b=at(98)
  assert.equal(b[2],0)
  assert.equal(a[2],-8)
  if(vertex)return {kind:'vertex',key:'#99',point:b,support:[]}
  return {kind:'midpoint',key:'#257',point:a.map((v,i)=>(v+b[i])/2),support:[...a,...b]}
}

export async function scenarios(){
  const base=await previous()
  const plate=base.find(r=>r.id==='step-zero-ok-pt').request
  const pocket=(await chains())[1].request
  const kinds=[['vertex',0],['midpoint',6],['circle',4],['arc',4],['midpoint',4]]
  const failures=['seam-vertex','seam-line','circle-middle','radius','moved','wrong-key','ends','instance','missing','changed-source']
  const rows=[]
  for(const [i,locale] of INTERFACE_LANGUAGES.entries()){
    const seed=base.find(r=>r.id==='step-zero-ok-'+locale)
    const [kind,count]=kinds[i%5]
    const input=i%5<3?plate:pocket
    const angle=[0,0,0,0,0,90,-90,27,90,180][i]
    const working=angle?rotateModel(input.originalModel,[0,0,angle]):input.model
    const candidates=originPoints(input.projectSource,input.originalModel,working)
    const pick=candidates.find(r=>r.kind===kind&&r.support.length===count&&r.z===0)
    assert(pick,locale)
    assert(!candidates.some(r=>input===plate&&(r.key==='#257'||r.key==='#99')))
    for(const failure of [null,failures[i]]){
      const request=structuredClone(seed.request)
      request.originalModel=structuredClone(input.originalModel)
      request.projectSource=structuredClone(input.projectSource)
      request.model=structuredClone(working)
      const {setup,model,originalModel,projectSource:source}=request
      let ref=originReference(pick)
      if(failure==='seam-vertex'||failure==='seam-line')ref=seam(source,failure==='seam-vertex')
      if(failure==='circle-middle')ref.kind='midpoint'
      if(failure==='radius')ref.support[3]+=0.000002
      if(failure==='moved')ref.point[1]+=0.000002
      if(failure==='wrong-key')ref.key='#99999999'
      if(failure==='ends')ref.support=[...ref.support.slice(3),...ref.support.slice(0,3)]
      if(failure==='instance')ref.instance='i1'
      if(failure==='missing')delete source.step
      if(failure==='changed-source')source.step.translationMM[0]+=0.002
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
      rows.push({id:'step-mark-'+(failure||'ok')+'-'+locale,request,locale,saved:6,number:1,steps})
    }
  }
  return rows
}
