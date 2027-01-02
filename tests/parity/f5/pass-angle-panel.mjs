// @ts-check
// P32. Signed angles on the fixed stock domain of f5/surface.mjs.
// Only edits and the original job enter the panel. No CAM output is fed back.
import assert from 'node:assert/strict'
import {generate} from '../../../src/cam/engine.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'

export function scenarios() {
  const key='parallelAngle'
  return INTERFACE_LANGUAGES.map((locale,i)=>{
    const model={size:[12,8,4],triangles:[[0,0,-4,12,0,-4,12,8,-4],[0,0,-4,12,8,-4,0,8,-4]]}
    const p={operation:'parallel',areaMode:'stock',tool:'ball',diameter:2,flute:10,reach:20,
      step:0.7,resolution:0.5,feed:1200,plunge:300,rpm:18000,safe:7,depth:0.8,allowance:0,
      marginX:1.2,marginY:0.8,top:0,direction:i%2?'y':'x',meshMode:'fixed',meshTolerance:0.15,
      originRef:'custom',originX:0.1234,originY:-0.2345,originZ:'custom',originZValue:0.4567,
      originAxis:['x+','y+','x-','y-'][i%4]}
    const first=[0,90,-45,405,180,270,37,123,-450,450][i]
    if(i>1)p[key]=first
    const request=structuredClone({model,p})
    const steps=[]
    const read=v=>steps.push({field:key,text:String(v)})
    const edit=value=>{
      p[key]=value
      steps.push({key,type:String(value)},{invalidated:true})
      read(value)
    }
    const calculate=()=>{
      const {paths,origin,limits,modelSize,motionOptimization}=generate(structuredClone(model),structuredClone(p))
      assert(paths.length&&paths.every(r=>r.length&&r.every(pt=>pt.length===3&&pt.every(Number.isFinite))))
      steps.push({click:'calculate'},{result:{paths,origin,limits,modelSize,motionOptimization}})
    }
    read(first)
    calculate()
    steps.push({key,type:''},{disabled:'calculate'},{invalidated:true})
    edit([37,-45,90,270,0,180,405,-450,-22.5,450.5][i])
    calculate()
    const side=i%2?-1:1
    edit(side*100000001)
    let reason
    try {generate(structuredClone(model),structuredClone(p))}
    catch(e) {
      if(!(e instanceof Error))throw e
      reason=e.message
    }
    assert(reason?.startsWith('Ângulo dos passes'))
    steps.push({click:'calculate'},{error:translateText(reason,locale)},{invalidated:true})
    edit(side*100000000)
    calculate()
    steps.push({click:'save'},{visible:'edit'},{click:'edit'})
    read(p[key])
    // app.js and Program::restore both force adaptive resolution on edit.
    // Preserve this successful JS reference as an open discrepancy, never
    // compare with the old fixed path or feed it back to the editor.
    const restored={...p,meshMode:'adaptive',pathControl:'continuous'}
    const {paths,origin,limits}=generate(structuredClone(model),restored)
    assert(paths.length&&paths.every(r=>r.length&&r.every(pt=>pt.length===3&&pt.every(Number.isFinite))))
    steps.push({invalidated:true},{click:'calculate'},{error:'UNSUPPORTED_OPERATION'},{invalidated:true})
    return {id:'passes-'+locale,request,locale,steps,adaptiveReference:{paths,origin,limits}}
  })
}
