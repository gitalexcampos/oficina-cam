// @ts-check
// P17 + P27/P29. Clearances in other rows are state only. Only the active
// XYZ hole request reaches generate(). No surfaces, sequences or outputs.
import assert from 'node:assert/strict'
import {generate} from '../../../src/cam/engine.js'
import {updateSetupParameters} from '../../../src/projects/setup-update.js'
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js'
import {cases} from './holes.mjs'

export function scenarios() {
  const holes = new Map(cases().map(r=>[r.id,r.input]))
  return INTERFACE_LANGUAGES.map((locale,i)=>{
    const margin = ['marginX','marginY','top','bottomMargin'][i%4]
    const kind = margin==='top' ? 'drill-simple' : 'tap-right'
    const request = structuredClone(holes.get('holes-'+kind))
    const {model,p:input,...context} = request
    const shared = {originRef:'stock',originPoint:4,originAxis:'x+',originZ:'model-top',originZValue:0,
      originX:0,originY:0,marginX:0,marginY:0,top:0,bottomMargin:0}
    const common = {tool:'ball',diameter:2,flute:10,reach:20,step:0.7,resolution:0.5,feed:1200,plunge:300,
      rpm:18000,safe:7,depth:0.4,allowance:0,areaMode:'stock',meshTolerance:0.15,pathControl:'continuous',meshMode:'adaptive'}
    let rows = [
      {operation:'parallel',direction:'x',leads:{precleared:true}},
      {operation:'zContour',zRegion:[[0,0],[12,8]],zPrecleared:true},
      {operation:'scallop',zRegion:[[1,1],[11,7]],zPrecleared:true,scallopHeight:0.05}
    ].map((p,j)=>({id:5-j,name:'S'+j,selected:j!==1,toolNumber:8+j,parameters:{...common,...p,...shared}}))
    let p = request.p = updateSetupParameters(input,shared)
    request.editorSetup = {project:'example',setup:'1',revision:1,post:context.postProcessor??'mach3',manualPause:false,rows}
    const steps = [{disabled:'post-processor'},{program:rows}]
    const calculate = () => {
      const result = generate(structuredClone(model),structuredClone(p),undefined,context)
      assert(result.paths.length && result.paths.every(path=>path.length && path.every(pt=>pt.every(Number.isFinite))))
      steps.push({click:'calculate'},{result})
    }
    function patch(change,cleared) {
      Object.assign(shared,change)
      p = updateSetupParameters(p,shared)
      rows = rows.map(r=>({...r,parameters:updateSetupParameters(r.parameters,shared)}))
      const [parallel,z,scallop] = rows.map(r=>r.parameters)
      assert.equal(parallel.leads.precleared,cleared ? true : undefined)
      assert.equal(z.zPrecleared,cleared)
      assert.equal(scallop.zPrecleared,cleared)
      steps.push({invalidated:true},{program:rows},{noError:true})
    }
    calculate()
    const originAxis = ['x-','y-','y+'][i%3]
    steps.push({click:'originAxis'},{click:'originAxis:'+originAxis})
    patch({originAxis},true)
    calculate()
    steps.push({key:margin,type:'0.25'})
    patch({[margin]:0.25},false)
    calculate()
    steps.push({key:margin,type:'0'})
    patch({[margin]:0},false)
    calculate()
    steps.push({click:'save'},{visible:'edit'})
    return {id:'setup-clearance-'+margin+'-'+locale,locale,request,steps}
  })
}
