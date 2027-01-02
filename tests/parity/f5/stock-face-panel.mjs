// @ts-check
// P22. src/app/app.js readParameters and updateFacePreview, single XYZ stock.
import assert from 'node:assert/strict'
import {generate,resolveOrigin,resolveFacePasses} from '../../../src/cam/engine.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {cases} from './setup.mjs'

function summary(model,p) {
  const face=resolveFacePasses(model.size,p)
  const z=(face.target-resolveOrigin(model.size,p).position[2]).toFixed(3)
  if (p.faceMultiPass) {
    return face.layers+' passagens: topo + '+face.extraPasses+' extras. Descida: '+face.stepdown.toFixed(3)
      +' mm por camada. Remoção total: '+face.removed.toFixed(3)+' mm. Plano final: G54 Z'+z+' mm.'
  }
  return 'Passagem no topo do bloco: G54 Z'+z+' mm. Sem descida, remoção de espessura ou sobremetal.'
    +(face.roundingLift>1e-8?' Ajuste para cima menor que 0,001 mm na precisão do G-code.':'')
}

const rejected=[
  ['faceExtraPasses',1.5],['faceExtension',-1],['faceMarginX',-0.1],['faceMarginY',10001],
  ['depth',0.0009],['safe',1],['step',0],['faceExtraPasses',100001],['faceExtraPasses',25],['depth',16]
]

export function scenarios() {
  const all = new Map(cases().map(c=>[c.id,c]))
  return INTERFACE_LANGUAGES.map((locale,i)=>{
    const from = i<5 ? 'face-x-zigzag-x+-false-4' : 'mill-'+(i-5)+'-x-zigzag'
    const source = all.get(from)
    assert(source?.expected,from)
    const request=structuredClone(source.input)
    const {model,p:initial}=request
    const p=structuredClone(initial)
    const steps=[]
    const click = click=>steps.push({click})
    const read = (field,text)=>steps.push({field,text:String(text)})
    const edit=(key,v)=>{
      if (key==='faceMultiPass') {
        assert.notEqual(p[key],v)
        click(key)
      } else if (typeof v==='number') {
        steps.push({key,type:String(v)})
      } else {
        click(key)
        click(key+':'+v)
      }
      p[key]=v
      steps.push({invalidated:true})
      read(key,v)
    }
    const calculate=()=>{
      const {origin,limits,paths,face,modelSize}=generate(structuredClone(model),structuredClone(p))
      assert(paths.length && paths.every(row=>row.length && row.every(pt=>pt.every(Number.isFinite))))
      assert.equal(p.marginX,initial.marginX)
      assert.equal(p.marginY,initial.marginY)
      assert.equal(face.layers,p.faceMultiPass ? p.faceExtraPasses+1 : 1)
      read('face-summary',translateText(summary(model,p),locale))
      read('direction',p.direction)
      read('facePattern',p.facePattern)
      read('faceMultiPass',p.faceMultiPass)
      if (!p.faceMultiPass) steps.push({disabled:'depth'},{disabled:'faceExtraPasses'})
      click('calculate')
      steps.push({result:{origin,limits,paths,face,modelSize}})
    }
    calculate()
    edit('direction','y')
    edit('facePattern','oneway')
    edit('faceMarginX',1.125)
    edit('faceMarginY',0.375)
    edit('faceExtension',2.25)
    if (!p.faceMultiPass) edit('faceMultiPass',true)
    edit('faceExtraPasses',3)
    edit('depth',0.4379)
    calculate()
    const [key,value]=rejected[i]
    if (i===8) {
      for (const accepted of [23,24]) {
        edit('faceExtraPasses',accepted)
        calculate()
      }
    }
    const before=p[key]
    edit(key,value)
    let reason
    try {
      generate(structuredClone(model),structuredClone(p))
    } catch (e) {
      if (!(e instanceof Error)) throw e
      reason=e.message
    }
    assert(reason)
    click('calculate')
    steps.push({error:translateText(reason,locale)},{invalidated:true})
    edit(key,before)
    calculate()
    steps.push({key:'faceMarginY',type:''},{invalidated:true},{disabled:'calculate'})
    edit('faceMultiPass',false)
    steps.push({disabled:'calculate'})
    edit('faceMarginY',0.25)
    calculate()
    click('save')
    steps.push({visible:'edit'})
    click('edit')
    calculate()
    click('save')
    steps.push({visible:'edit'})
    return {id:'stock-face-'+locale,request,locale,steps}
  })
}
