// @ts-check
// src/app/app.js updateLimitsPreview, resolved whole block in XYZ.
import assert from 'node:assert/strict'
import {generate,resolveMachiningLimits,resolveOrigin} from '../../../src/cam/engine.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {cases} from './setup.mjs'

export function scenarios() {
  const all = new Map(cases().map(c=>[c.id,c]))
  return INTERFACE_LANGUAGES.map((locale,i)=>{
    const from='face-'+(i%2?'x':'y')+'-'+(i%3?'zigzag':'oneway')+'-'+(i<5?'x+':'y-')+'-true-4'
    const source = all.get(from)
    assert(source?.expected,from)
    const request=structuredClone(source.input)
    const {model,p:initial}=request
    const p=structuredClone(initial)
    const steps=[]
    const click = click=>steps.push({click})
    const read = (field,text)=>steps.push({field,text:String(text)})
    const edit=(key,v)=>{
      if (typeof v==='number') steps.push({key,type:String(v)})
      else {
        click(key)
        if (key==='limitBottomRef') steps.push({disabled:key+':stock-bottom'},{disabled:key+':spoilboard'})
        click(key+':'+v)
      }
      p[key]=v
      steps.push({invalidated:true})
      read(key,v)
    }
    function calculate() {
      const {origin,limits,paths,face,modelSize}=generate(structuredClone(model),structuredClone(p))
      assert(paths.length && paths.every(row=>row.every(pt=>pt.every(Number.isFinite))))
      const z=resolveOrigin(model.size,p).position[2]
      const {top,bottom}=resolveMachiningLimits(model.size,p)
      const label='Superior: G54 Z'+(top-z).toFixed(3)+' mm\nInferior: G54 Z'+(bottom-z).toFixed(3)+' mm'
      read('limits-summary',translateText(label,locale))
      click('calculate')
      steps.push({result:{origin,limits,paths,face,modelSize}})
    }
    function reject() {
      let error
      try {
        generate(structuredClone(model),structuredClone(p))
      } catch (e) {
        if (!(e instanceof Error)) throw e
        error=e.message
      }
      assert(error)
      click('calculate')
      steps.push({error:translateText(error,locale)},{invalidated:true})
    }
    calculate()
    const upper=['model-top','model-bottom','custom'][i%3]
    edit('limitTopRef',upper)
    reject()
    edit('limitTopOffset',upper==='model-bottom'?11.125:3.125)
    calculate()
    edit('limitBottomRef','custom')
    edit('limitBottomOffset',-8)
    reject()
    edit('limitBottomOffset',-1.6875)
    calculate()
    edit('limitBottomRef',i%2?'stock-top':'model-top')
    edit('limitBottomOffset',i%2?-3:0)
    calculate()
    edit('limitTopOffset',20)
    reject()
    edit('limitTopOffset',upper==='model-bottom'?11:3)
    calculate()
    click('save')
    steps.push({visible:'edit'})
    return {id:'face-limits-'+locale,request,locale,steps}
  })
}
