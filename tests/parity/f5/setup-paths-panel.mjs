// @ts-check
// Drive the new tool-selection route, then calculate against fe9df17's scalar engine.
// The synthetic measurements below are entered only for these test holes.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {generate} from '../../../src/cam/engine.js'
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js'

export function scenarios() {
  const source = JSON.parse(readFileSync('native/project/tests/editor/setup_tools.json','utf8'))
  return INTERFACE_LANGUAGES.map((locale, index) => {
    const drill = index % 2 === 1
    const row = source[drill ? 0 : 1]
    const request = structuredClone(row.request)
    request.p.drillHoles = [{kind:'manual',xy:[15,16]}]
    if (drill) Object.assign(request.p, {limitBottomRef:'custom', limitBottomOffset:-1.2})
    const steps = []
    const click = click => steps.push({click})
    const enter = (key, n) => steps.push({key,type:String(n)})
    const pilot = () => {
      steps.push({field:'pilot',text:'false'})
      click('pilot')
      steps.push({field:'pilot',text:'true'})
    }
    for (const {key,value,p:snapshot} of row.steps.slice(0,4)) {
      if (value === 'seat-example') click(value)
      else {
        click(key)
        click(key+':'+value)
      }
      steps.push({invalidated:true})
      const p = structuredClone(snapshot)
      p.drillHoles = request.p.drillHoles
      if (drill) {
        Object.assign(p, {rpm:3000,feed:100,plunge:100,limitBottomRef:'custom',limitBottomOffset:-1.2})
        enter('feed',p.feed)
        enter('rpm',p.rpm)
        if (['countersink','ream'].includes(value)) {
          p.pilotDiameter = value === 'ream' ? 5.8 : 2
          p.drillPilotDepth = 9
          enter('pilotDiameter',p.pilotDiameter)
          enter('drillPilotDepth',p.drillPilotDepth)
          pilot()
          p.blankConfirmed = true
        }
      } else {
        pilot()
        p.blankConfirmed = true
        if (value === 'countersink') {
          let refusal = ''
          try {
            generate(request.model,p)
          } catch (error) {
            if (!(error instanceof Error)) throw error
            refusal = error.message
          }
          assert.match(refusal,/parte cônica/)
          if (locale === 'pt') {
            click('calculate')
            steps.push({error:refusal}, {invalidated:true})
          }
          continue
        }
      }
      const result = generate(request.model,p)
      assert(result.paths.length)
      assert(result.paths.every(path => path.length && path.every(point => point.every(Number.isFinite))))
      click('calculate')
      steps.push({result})
    }
    click('save')
    steps.push({visible:'edit'})
    return {id:'setup-paths-'+locale, request, locale, number:row.number, steps}
  })
}
