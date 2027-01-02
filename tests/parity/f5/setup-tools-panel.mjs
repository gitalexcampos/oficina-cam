// @ts-check
// Freeze public, offline operations from a temporary in-memory .ofcam. Never open a personal project.
import {createRequire} from 'node:module'
import {readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js'
import {program, load} from './tool-fixture.mjs'

const {chromium} = createRequire(import.meta.url)('playwright-core')
const file = () => resolve(process.env.OFICINA_SETUP_CAPTURE || 'missing-setup-capture.json')

async function capture(browser, locale) {
  const {page, saved, errors} = await load(browser, program(), locale)
  const rows = []
  try {
    const state = () => page.evaluate(() => {
      const field = id => document.getElementById(id)
      const warning = field('tool-number-warning')
      return {
        p: readParameters(),
        post: selectedPostProcessor,
        manualPause: field('post-manual-pause')?.checked === true,
        number: Number(field('tool-number').value),
        warning: warning.hidden ? '' : warning.textContent,
        example: !field('seat-example').hidden && readParameters().operation === 'screwSeat',
        note: !field('seat-example-note').hidden && readParameters().operation === 'screwSeat'
          ? field('seat-example-note').textContent : ''
      }
    })
    for (const family of ['drill', 'screwSeat']) {
      if (family === 'drill') await page.click('#workbench-operations [data-cam-help="drill"]')
      else {
        await page.click('[aria-controls="ribbon-holes-menu"]')
        await page.click('#ribbon-holes-menu [data-cam-help="screwSeat"]')
      }
      await page.click('#tab-strategy')
      const initial = await state()
      const key = family === 'drill' ? 'drillCycle' : 'seatType'
      const choices = family === 'drill'
        ? ['center','countersink','ream','peck','chipBreak','dwell','simple']
        : ['countersink','seat-example','spotface','counterbore']
      const changes = []
      for (const value of choices) {
        if (value === 'seat-example') await page.click('#seat-example')
        else await page.selectOption('#' + key, value)
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))
        changes.push({key, value, ...await state()})
      }
      const numbers = family === 'drill' ? [32,32,32,4,4,4,4] : [10,32,1,1]
      assert.deepEqual(changes.map(c => c.number), numbers)
      assert.ok(changes.some(c => c.warning.includes(family === 'drill' ? 'T-test-4' : 'T-test-3')))
      assert.deepEqual(errors, [])
      const editorSetup = {project:'example', setup:'1', revision:1, rows:saved, post:initial.post, manualPause:initial.manualPause}
      const request = {model:{size:[50,40,12], triangles:[]}, p:initial.p, editorSetup}
      rows.push({id:family+'-'+locale, locale, request, number:initial.number, changes})
    }
    return rows
  } finally {
    await page.close()
  }
}

export function compact(entries) {
  assert.equal(entries.length, 20)
  const result = entries.slice(0,2).map(({request,number,changes}) => {
    const steps = changes.map(({key,value,p,number,example}) => ({key,value,p,number,example}))
    return {request,number,steps,locales:{}}
  })
  for (const {locale,request,number,changes} of entries) {
    const row = result.find(r => r.request.p.operation === request.p.operation)
    assert.deepEqual(row.request,request)
    assert.equal(row.number,number)
    assert.deepEqual(row.steps,changes.map(({key,value,p,number,example}) => ({key,value,p,number,example})))
    const messages = changes.map(({warning,note}) => [warning,note])
    row.locales[locale] = messages
  }
  for (const r of result) assert.equal(Object.keys(r.locales).length,10)
  return result
}

export async function scenarios() {
  const entries = JSON.parse(readFileSync(file(), 'utf8'))
  const fixture = JSON.parse(readFileSync('native/project/tests/editor/setup_tools.json', 'utf8'))
  assert.deepEqual(compact(entries), fixture)
  return entries.map(({id,locale,request,number,changes}) => {
    const steps = []
    for (const {key,value,p,warning,example,note,number:t} of changes) {
      if (value === 'seat-example') steps.push({click:value})
      else steps.push({click:key}, {click:key+':'+value})
      steps.push({noError:true}, {field:key,text:p[key]}, {field:'tool-number',text:String(t)})
      steps.push({field:'tool-number-warning',text:warning}, {field:'tool',text:p.tool})
      steps.push({field:'libraryToolId',text:p.libraryToolId || ''}, {invalidated:true})
      if (key === 'seatType') {
        steps.push(example ? {enabled:'seat-example'} : {disabled:'seat-example'})
        steps.push({field:'seat-example-note',text:note})
      }
    }
    return {id,locale,request,number,steps}
  })
}

if (process.argv[1] && resolve(process.argv[1]) === resolve('tests/parity/f5/setup-tools-panel.mjs')) {
  assert(process.env.OFICINA_SETUP_CAPTURE)
  assert(process.env.CAM_BROWSER)
  const browser = await chromium.launch({executablePath:process.env.CAM_BROWSER, headless:true})
  try {
    const rows = []
    for (const code of INTERFACE_LANGUAGES) rows.push(...await capture(browser, code))
    assert.equal(rows.length, 20)
    writeFileSync(file(), JSON.stringify(rows), {flag:'wx'})
    console.log(browser.version(), rows.length, 'editor scenarios', rows.flatMap(r => r.changes).length, 'changes')
  } finally {
    await browser.close()
  }
}
