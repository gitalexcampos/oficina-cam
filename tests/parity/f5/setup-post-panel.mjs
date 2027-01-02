// @ts-check
// src/app/app.js setProjectPostProcessor and the tapping worker context.
// No program, G-code or post-processor is executed.
import assert from 'node:assert/strict'
import {generate} from '../../../src/cam/engine.js'
import {postProcessors} from '../../../src/postprocessors/post-processors.js'
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js'
import {cases} from './holes.mjs'

export function scenarios() {
  const seed = cases().find(r => r.id==='holes-tap-right')
  assert(seed?.expected)
  const master = structuredClone(seed.input)
  delete master.postProcessor
  const ids = postProcessors.map(r=>r.id)
  assert.equal(ids.length,10)
  const out = []
  function requestFor(post) {
    const request = structuredClone(master)
    request.editorSetup = {project:'example',setup:'1',revision:1,post,manualPause:false,rows:[]}
    return request
  }
  for (const [i,initial] of [...ids,'linuxcnc','linuxcnc','linuxcnc'].entries()) {
    const locale = INTERFACE_LANGUAGES[i%10]
    const request = requestFor(initial)
    if (i===10) request.postProcessor = initial
    if (i===11) request.job = {postProcessor:initial}
    if (i===12) request.jobContext = {postProcessor:initial}
    const steps = []
    let selected = initial
    function calculate(reopened=false) {
      steps.push({field:'post-processor',text:selected},{click:'calculate'})
      const {model,p:original,machine} = structuredClone(request)
      // src/app/app.js operationParameters(entry) on re-entering a saved operation.
      const p = reopened ? {...original,pathControl:'continuous',meshMode:'adaptive'} : original
      const run = () => generate(model,p,undefined,{machine,postProcessor:selected})
      if (selected==='linuxcnc') {
        const result = run()
        assert(result.paths.length && result.paths.every(path=>path.every(point=>point.every(Number.isFinite))))
        steps.push({result})
      } else {
        const message = 'Rosqueamento com macho exige o pós LinuxCNC com G33.1.'
        assert.throws(run,{name:'Error',message})
        steps.push({error:translateText(message,locale)},{invalidated:true})
      }
    }
    function choose(post) {
      assert.notEqual(post,selected)
      steps.push({click:'post-processor'},{click:'post-processor:'+post},{invalidated:true},{noError:true})
      selected = post
      calculate()
    }
    calculate()
    if (initial!=='linuxcnc') choose('linuxcnc')
    choose(initial==='linuxcnc' ? 'mach3' : initial)
    choose('linuxcnc')
    steps.push({click:'save'},{visible:'edit'},{click:'edit'},{field:'post-processor',text:'linuxcnc'})
    calculate(true)
    steps.push({click:'save'},{visible:'edit'})
    out.push({id:'setup-post-'+initial+'-'+i,locale,request,steps})
  }
  for (const [post,other] of [['linuxcnc','mach3'],['mach3','linuxcnc']]) {
    for (const key of ['root','job','jobContext']) {
      const request = requestFor(post)
      request.postProcessor = post
      if (key==='root') request.postProcessor = other
      else request[key] = {postProcessor:other}
      out.push({id:'conflict-'+post+'-'+key,locale:'pt',request,openError:'INVALID_ARGUMENT',steps:[]})
    }
  }
  const request = requestFor('linuxcnc')
  delete request.machine
  let message
  try {
    generate(request.model,request.p,undefined,{postProcessor:'linuxcnc'})
  } catch (error) {
    if (!(error instanceof Error)) throw error
    message=error.message
  }
  assert.match(message,/máquina/i)
  out.push({id:'setup-post-machine',request,locale:'pt',blocked:true,steps:[
    {click:'calculate'},{error:message},{invalidated:true}
  ]})
  return out
}
