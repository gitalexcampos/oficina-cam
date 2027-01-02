// @ts-check
// P17, current single-part mesh. Only the JS oracle sees the expected outcome.
import assert from 'node:assert/strict'
import {generate,parseSTL,rotateModel,resolveOrigin,toWork} from '../../../src/cam/engine.js'
import {exportBinarySTL} from '../../../src/importers/stl-export.js'
import {originPoints,originReference,reviewOrigin,assertOriginReady,assertOriginOutput,
  originReviewMessage} from '../../../src/geometry/origin-geometry.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {scenarios as previous} from './step-zero-panel.mjs'

// A rectangular outline sampled radially with a circular interior wall.
// For a blind hole the disk lies above the bottom face of the stock.
function sample(n,blind=false){
  const ring=Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n
    const x=Math.cos(a),y=Math.sin(a)
    const radius=20/Math.max(Math.abs(x),Math.abs(y))
    return {p:[20+8*x,20+8*y],q:[20+radius*x,20+radius*y]}
  })
  const triangles=[]
  const z=blind?-4:-8
  for(const [i,{p,q}] of ring.entries()){
    const {p:r,q:s}=ring[(i+1)%n]
    triangles.push([...r,0,...p,0,...q,0],[...r,0,...q,0,...s,0])
    triangles.push([...p,0,...r,0,...p,z],[...r,0,...r,z,...p,z])
    triangles.push([...s,0,...q,0,...q,-8],[...s,0,...q,-8,...s,-8])
    if(blind)triangles.push([20,20,z,...p,z,...r,z],[20,20,-8,...s,-8,...q,-8])
    else triangles.push([...p,z,...r,z,...q,z],[...r,z,...s,z,...q,z])
  }
  return {size:[40,40,8],triangles}
}

export async function scenarios(){
  const base=await previous()
  const seed=base.find(r=>r.id==='step-zero-mesh-pt')
  const plate=seed.request.model
  const stl=parseSTL(exportBinarySTL(plate))
  const edited=base.find(r=>r.id==='step-zero-ok-en').request.model
  const triangle=stl.triangles.find(t=>t[2]!==t[5]&&Math.abs(Math.hypot(t[0]-27,t[1]-17)-10)<.001)
  assert(triangle)
  const triangles=stl.triangles
  const changed=t=>({...stl,triangles:t})
  const rows=[]
  function add(name,model,valid,refModel=stl,source=undefined,shift=0,adjust=undefined){
    const locale=INTERFACE_LANGUAGES[rows.length%10]
    const request=structuredClone(seed.request)
    request.model=model
    request.originalModel=model
    if(source)request.projectSource=source
    const candidates=originPoints(undefined,refModel,refModel).filter(p=>p.kind==='hole')
    assert.equal(candidates.length,1,name)
    const setup=request.setup
    const ref=setup.originGeometry=originReference(candidates[0])
    ref.support[0]+=shift
    if(adjust)adjust(ref)
    setup.originX=ref.point[0]
    setup.originY=ref.point[1]
    const program=request.editorSetup.rows
    for(const p of [request.p,...program.map(row=>row.parameters)]){
      p.originX=setup.originX
      p.originY=setup.originY
    }
    const steps=[{program},{disabled:'originRef'},{invalidated:true}]
    const reviewed=reviewOrigin(setup,source,model,model)
    if(valid){
      assertOriginReady(reviewed)
      const result=generate(model,structuredClone(request.p))
      assertOriginOutput({setup,source,originalModel:model,model},[result])
      const origin=resolveOrigin(model.size,request.p)
      const [x,y]=toWork([10,10,0],origin)
      const label='1 · X '+x.toFixed(3)+' · Y '+y.toFixed(3)
      assert(result.paths.length&&result.paths.every(path=>path.every(p=>p.every(Number.isFinite))))
      steps.push({field:'center-0',text:label},{click:'calculate'},{result},{click:'save'},
        {visible:'edit'},{click:'edit'},{program},{field:'center-0',text:label},{click:'calculate'},{result})
    }else{
      assert.throws(()=>assertOriginReady(reviewed),{message:originReviewMessage},name)
      const msg={field:'operation-error',text:translateText(originReviewMessage,locale)}
      steps.push({visible:'operation-error'},msg,{click:'calculate'},{error:originReviewMessage},
        {visible:'operation-error'},msg,{invalidated:true},{disabled:'save'},{program})
    }
    const id='step-mesh-'+(valid?'ok-':'')+name+'-'+locale
    rows.push({id,request,locale,saved:6,number:1,steps})
  }
  const turn=rotateModel(stl,[0,0,27])
  const through=sample(16),blind=sample(32,true)
  const withBlind=t=>({...blind,triangles:t})
  add('stl',stl,true)
  add('turn',turn,true,turn)
  add('through',through,true,through)
  add('blind',blind,true,blind)
  add('edited',edited,true,edited)
  add('source',stl,true,stl,{format:'stl'})
  add('reverse-order',changed(triangles.slice().reverse()),true)
  add('inside',stl,true,stl,undefined,0.0000009)
  add('outside',stl,false,stl,undefined,0.0000011)
  add('radius',edited,false)
  add('wall',changed(triangles.filter(t=>t!==triangle)),false)
  add('duplicate',changed([...triangles,triangle]),false)
  add('seam',changed(triangles.map(t=>t===triangle?[t[0]+1e-10,...t.slice(1)]:t)),false)
  add('filled',changed([...triangles,[26,17,0,28,17,0,27,19,0]]),false)
  add('fin',changed([...triangles,[11,17,-1,43,17,-1,43,17,-3]]),false)
  add('ellipse',changed(triangles.map(t=>t.map((v,i)=>i%3===0?v*1.001:v))),false)
  add('reversed',changed(triangles.map(t=>[...t.slice(0,3),...t.slice(6),...t.slice(3,6)])),false)
  add('tilt',rotateModel(stl,[.01,0,0]),false)
  add('declared',stl,false,stl,{format:'step'})
  add('broken',stl,false,stl,{format:'step',step:{data:''}})
  add('incomplete-floor',withBlind(blind.triangles.filter((_,i)=>i!==6)),false,blind)
  add('raised-floor',withBlind([...blind.triangles,[19,20,-3,21,20,-3,20,21,-3]]),false,blind)
  add('sectors',sample(15),false,through)
  add('old-frame',turn,false)
  // Find adjacent representable values on opposite sides of the JS
  // comparison. Keep the saved XY and all program rows consistent.
  for(const [axis,field,index] of [['x','point',0],['y','point',1],['z','point',2],['radius','support',0]]){
    const base=originReference(originPoints(undefined,through,through).find(r=>r.kind==='hole'))[field][index]
    const d=new Float64Array([base+1e-6])
    const u=new BigUint64Array(d.buffer)
    if(d[0]-base>1e-6)u[0]--
    assert(d[0]-base<=1e-6)
    add('limit-'+axis,through,true,through,undefined,0,ref=>{ref[field][index]=d[0]})
    u[0]++
    assert(d[0]-base>1e-6)
    add('limit-'+axis,through,false,through,undefined,0,ref=>{ref[field][index]=d[0]})
  }
  // The candidate index may return many neighbouring triangles. Exhausting
  // a limit on a second candidate must invalidate earlier evidence too.
  const other=through.triangles.map(t=>t.map((v,i)=>i%3===0?v+50:v))
  const pair={size:[90,40,8],triangles:[...through.triangles,...other]}
  add('pair',pair,true,through)
  const outside=[79,29,-2,79.5,29,-2,79,29.5,-2]
  const crowded=[77,27,-2,77.5,27,-2,77,27.5,-2]
  add('many-outside',{...pair,triangles:[...pair.triangles,...Array(10001).fill(outside)]},true,through)
  add('overflow',{...pair,triangles:[...pair.triangles,...Array(10001).fill(crowded)]},false,through)
  return rows
}
