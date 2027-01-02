// @ts-check
// V-IMP. Pass the STEP and its imported mesh, never the JS candidate pool.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import initializeOCCT from 'occt-import-js'
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js'
import {chamferPickTargets,pickChamferGeometry,toggleChamferLines} from '../../../src/cam/2d/chamfer-picking.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {projected} from './step-canvas-panel.mjs'
import {createChamferEditor} from '../../../src/ui/chamfer-selection.js'

// Minimal DOM for the original side menu. No fake resolution of the STEP.
async function choices({model,options},initial) {
  const previous=globalThis.document
  const items=new Map()
  const element=()=>({append(){},replaceChildren(){},focus(){},querySelectorAll:()=>[],
    getClientRects:()=>[1],addEventListener(name,fn){this[name]=fn}})
  const get=id=>{
    if(!items.has(id))items.set(id,element())
    return items.get(id)
  }
  const doc={getElementById:get,createElement:element,createDocumentFragment:element}
  Object.defineProperty(globalThis,'document',{value:doc,configurable:true})
  try {
    let p=structuredClone(initial)
    const prepared=get('chamferPrepared')
    prepared.checked=p.blankConfirmed
    const results=[]
    for(const [button,side] of [['chamfer-right','right'],['chamfer-flip'],['chamfer-reset-sides'],['chamfer-left','left']]){
      let ready
      const drawn=new Promise(resolve=>{ready=resolve})
      const editor=createChamferEditor({invalidate(){},redraw:()=>ready(),startPicking(){}})
      editor.restore(p)
      editor.sync(model,p,1,{limits:{top:0,bottom:-4},origin:{position:[0,0,p.top]},job:{}},options)
      await drawn
      const menu=get('chamfer-edge')
      menu.value='0'
      menu.onchange()
      if(side){
        const picker=get('chamfer-side')
        picker.value=side
        picker.onchange()
      }else get(button).onclick()
      delete p.chamferSides
      editor.apply(p)
      p.blankConfirmed=prepared.checked
      assert.equal(p.blankConfirmed,false)
      const sides=structuredClone(p.chamferSides??null)
      if(button==='chamfer-reset-sides')assert.equal(sides,null)
      else assert.deepEqual(sides,[{id:p.profileLines[0].id,side:side??'left'}])
      results.push({button,sides})
    }
    return results
  }finally{
    if(previous===undefined)Reflect.deleteProperty(globalThis,'document')
    else Object.defineProperty(globalThis,'document',{value:previous,configurable:true})
  }
}

export async function scenarios() {
  const occt=await initializeOCCT()
  const parts=['plate','rounded-pocket'].map(name=>{
    const bytes=readFileSync('tests/fixtures/chamfer-'+name+'.step')
    const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
      linearDeflection:CAD_TOLERANCE_MM,angularDeflection:0.25})
    const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM})
    const source={format:'step',step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)}
    const options={source,original:model,includeArcs:true}
    const {lines}=chamferPickTargets(model,options,'edge')
    assert.equal(lines.length,name==='plate'?8:40)
    return {model,source,options,lines}
  })
  function request({source,model}){
    const p={operation:'chamfer',areaMode:'model-lines',tool:'vbit',diameter:6,tipDiameter:0.2,
      vAngle:90,flute:4,reach:20,flutes:2,feed:600,plunge:110,rpm:12000,step:1,depth:0.5,
      resolution:0.2,top:1.125,marginX:3,marginY:3,bottomMargin:0,safe:5,allowance:0.1,direction:'x',
      chamferMode:'sharp',chamferDimension:'width',chamferWidth:1,chamferTipOffset:0.4,chamferPasses:2,
      silhouetteSide:'outside',profileLineSide:'left',millDirection:'climb',meshTolerance:0.01,
      originRef:'model',originPoint:0,originAxis:'x+',originZ:'stock-top',limitTopRef:'model-top',
      limitTopOffset:0,limitBottomRef:'stock-bottom',profileLines:[],blankConfirmed:true}
    return structuredClone({model,originalModel:model,projectSource:source,p})
  }
  const rows=[]
  for(const [i,locale] of INTERFACE_LANGUAGES.entries()){
    const part=parts[i%2]
    const {model,options,lines}=part
    const job=request(part)
    const p=structuredClone(job.p)
    const steps=[]
    const view=([x,y,z])=>[5*x,-5*y,z]
    function check(){
      const {profileLines:selected,limitTopOffset:offset,limitTopRef:topRef,blankConfirmed:confirmed}=p
      steps.push({edgeSelection:{lines,selected,offset,topRef,confirmed,sides:p.chamferSides??null}},{invalidated:true})
    }
    function press(kind){steps.push({click:'chamfer-'+kind+'-mode'})}
    function hit(kind,where,expect){
      const [x,y]=view(where)
      steps.push({canvas:projected(model,p,where,'top')})
      let result
      try {result=pickChamferGeometry(model,options,view,x,y,kind)}
      catch(e) {
        assert(e instanceof Error&&expect===null)
        steps.push({error:e.message})
        check()
        return
      }
      assert(result.lines&&result.lines.length===expect)
      const previous=p.profileLines
      p.profileLines=toggleChamferLines(previous,result.lines,previous[0]?.a[2])
      if(!previous.length&&p.profileLines.length){
        p.limitTopRef='stock-top'
        p.limitTopOffset=Number((p.profileLines[0].a[2]-p.top).toFixed(6))
      }
      p.blankConfirmed=false
      steps.push({noError:true})
      check()
    }
    const start=i%2?[40,10,0]:[65.5,0,0]
    const n=i%2?8:4
    check()
    press('edge')
    steps.push({click:'topview'})
    hit('edge',start,1)
    hit('edge',[0,0,0],null)
    steps.push({click:'chamfer-right'})
    p.chamferSides=[{id:p.profileLines[0].id,side:'right'}]
    check()
    delete p.chamferSides
    hit('edge',start,1)
    assert.equal(p.profileLines.length,0)
    press('chain')
    hit('chain',start,n)
    assert.equal(p.profileLines.length,n)
    hit('chain',start,n)
    press('edge')
    if(i%2){
      const arc=lines.find(l=>l.id==='step-110')
      assert(arc?.arc)
      hit('edge',arc.points[Math.floor(arc.points.length/2)],1)
    }else hit('edge',[0,30,0],1)
    for(const {button,sides} of await choices(part,p)){
      steps.push({click:button})
      if(sides)p.chamferSides=sides
      else delete p.chamferSides
      check()
    }
    steps.push({click:'chamfer-stop'},{canvas:projected(model,p,start,'top')})
    check()
    // A zoom between press and release invalidates the frame. An ordinary
    // release on this same edge would otherwise remove the only selection.
    press('edge')
    const marked=p.profileLines[0]
    const mid=marked.arc?marked.points[Math.floor(marked.points.length/2)]:
      marked.a.map((v,i)=>(v+marked.b[i])/2)
    steps.push({canvas:projected(model,p,mid,'top'),wheelWhileHeld:80})
    check()
    steps.push({click:'chamfer-stop'})
    steps.push({click:'calculate'},{error:translateText('Selecione arestas válidas para o Chanfro 2D.',locale)})
    check()
    rows.push({id:'edges-'+locale,locale,request:job,steps})
  }
  const part=parts[1]
  const arc=part.lines.find(l=>l.id==='step-110')
  for(const key of ['real','stale','reverse','arc','duplicate','tolerance',
    'invalid-side','lost-side','no-source','bad-source','arc-point']){
    const job=request(part)
    const edge=structuredClone(arc)
    job.p.profileLines=[edge]
    job.p.limitTopRef='stock-top'
    job.p.limitTopOffset=-job.p.top
    job.p.blankConfirmed=false
    job.p.chamferSides=[{id:edge.id,side:'right'}]
    if(key==='invalid-side')job.p.chamferSides[0].side='inside'
    if(key==='lost-side')job.p.chamferSides[0].id='step-missing'
    if(key==='stale')edge.id='step-stale'
    if(key==='reverse')[edge.a,edge.b]=[edge.b,edge.a]
    if(key==='arc')edge.arc.sweep*=-1
    if(key==='duplicate')job.p.profileLines.push(structuredClone(edge))
    if(key==='no-source')delete job.projectSource
    if(key==='bad-source')job.projectSource.step.data='@'
    if(key==='arc-point')edge.points[1][0]+=0.01
    if(key==='tolerance')job.projectSource.step.toleranceMM=0.04
    const steps=key==='real'?[{edgeSelection:{lines:part.lines,selected:[arc],
      topRef:'stock-top',offset:-1.125,confirmed:false,sides:job.p.chamferSides}},
        {visible:'chamfer-edge-mode'},{visible:'chamfer-flip'},{invalidated:true}]:
      [{disabled:'chamfer-edge-mode'},{disabled:'step-canvas-min'},{invalidated:true}]
    rows.push({id:'edges-reopen-'+key,locale:'pt',request:job,steps})
  }
  return rows
}
