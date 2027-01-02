// @ts-check
// Shared setup changes while editing one saved XYZ hole operation.
// Compare in model coordinates and G54. No sequence, stock inheritance or output.
import assert from 'node:assert/strict'
import {generate,toWork,resolveOrigin} from '../../../src/cam/engine.js'
import {updateSetupParameters} from '../../../src/projects/setup-update.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {cases} from './holes.mjs'

const labels = ['drill-simple','drill-ream','tap-right','tap-rotated','bore-helical',
  'bore-pilot','thread-iso-M6x1','seat-cone','seat-counterbore','seat-g54']
const keys = ['originRef','originPoint','originAxis','originZ','originZValue','originX','originY','marginX','marginY','top','bottomMargin']

export function scenarios() {
  const data = new Map(cases().map(r=>[r.id,r]))
  const requestFor = name => structuredClone(data.get('holes-'+name).input)
  return labels.map((label,i) => {
    const id = 'setup-centers-'+label
    const request = requestFor(label)
    const {model, p:seed, ...context} = request
    const setup = {
      originRef:'stock', originPoint:0, originAxis:'x+', originZ:'model-top', originZValue:-0.125,
      originX:0, originY:0, marginX:0, marginY:0, bottomMargin:0, top:seed.top
    }
    const prepare = p => updateSetupParameters({...p,pathControl:'continuous',meshMode:'adaptive'},setup)
    const original = request.p = prepare(seed)
    const number = original.toolNumber ?? 3
    const saved = 6
    const program = ['drill-simple','tap-right',label,'thread-iso-M6x1','seat-counterbore']
    let rows = program.map((name,j) => ({
      id:[2,9,6,5,1][j], name:'G54 '+j, selected:j!==1,
      toolNumber:j===2 ? number : 51+j, parameters:prepare(requestFor(name).p)
    }))
    assert.deepEqual(rows[2].parameters,original)
    request.editorSetup = {project:'example',setup:'1',revision:1,post:context.postProcessor??'mach3',manualPause:false,rows}
    let p = structuredClone(original)
    const steps = []
    const click = click => steps.push({click})
    const read = (field,value) => steps.push({field,text:String(value)})
    const calculate = () => {
      const origin = resolveOrigin(model.size,p)
      for (const [j,h] of p.drillHoles.entries()) {
        assert.deepEqual(h,original.drillHoles[j])
        const [x,y] = toWork([...h.xy,0],origin)
        read('center-'+j, (j+1)+' · X '+x.toFixed(3)+' · Y '+y.toFixed(3))
      }
      const result = generate(model, structuredClone(p), undefined, context)
      assert(result.paths.length && result.paths.every(path=>path.every(point=>point.every(Number.isFinite))),id)
      click('calculate')
      steps.push({result})
    }
    function change(key,value) {
      if (key==='originPoint') click(key+':'+value)
      else if (typeof value==='number') steps.push({key,type:String(value)})
      else {
        click(key)
        click(key+':'+value)
      }
      p = updateSetupParameters(p,{[key]:value})
      const shared = Object.fromEntries(keys.map(k=>[k,p[k]]))
      rows = rows.map(r=>({...r,parameters:updateSetupParameters(r.parameters,shared)}))
      steps.push({invalidated:true})
      read(key,value)
      steps.push({program:rows})
    }
    calculate()
    change('originPoint',1+i%8)
    change('originAxis',['y+','x-','y-'][i%3])
    calculate()
    change('marginX',1.25)
    calculate()
    change('originZ','stock-bottom')
    const message = i<2 ? 'A profundidade da ponta excede o comprimento útil da broca.'
      : 'O limite inferior não pode ficar abaixo da base do bloco.'
    assert.throws(()=>generate(model,structuredClone(p),undefined,context),{name:'Error',message})
    click('calculate')
    steps.push({error:translateText(message,INTERFACE_LANGUAGES[i])},{invalidated:true})
    change('originZ','model-top')
    calculate()
    click('save')
    steps.push({visible:'edit'})
    click('edit')
    steps.push({program:rows})
    calculate()
    click('save')
    return {id,locale:INTERFACE_LANGUAGES[i],request,saved,number,steps}
  })
}
