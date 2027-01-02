// @ts-check
// Capture only the running portable editor, without requesting output or posting NC.
import {program,load} from './tool-fixture.mjs'
import {createRequire} from 'node:module'
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const {chromium} = createRequire(import.meta.url)('playwright-core')
const path = 'native/project/tests/editor/setup_numbers.json'
const controls = ['31','32','4','999','10','1']
async function record(browser, code, index) {
  const {page,errors} = await load(browser,program(),code)
  try {
    const post = index % 3 === 2 ? 'mach4' : 'mach3'
    const pause = index % 3 === 1
    await page.click('button[data-panel="output"]')
    if (post !== 'mach3') await page.selectOption('#post-processor',post)
    if (pause) await page.check('#post-manual-pause')
    const group = index === 9 ? 'face' : 'drill'
    await page.click('#workbench-operations [data-cam-help="'+group+'"]')
    await page.click('#tab-strategy')
    const entry = await page.evaluate(() => ({
      p:readParameters(), number:Number(document.getElementById('tool-number').value),
      post:selectedPostProcessor, manualPause:document.getElementById('post-manual-pause').checked
    }))
    assert.equal(entry.post,post)
    assert.equal(entry.manualPause,pause)
    assert.equal(entry.p.operation,group)
    const messages = []
    for (const value of controls) {
      await page.fill('#tool-number',value)
      await page.locator('#tool-number').press('Tab')
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))
      const text = await page.locator('#tool-number-warning').evaluate(el => el.hidden ? '' : el.textContent)
      assert.equal(Boolean(text),['31','4','10'].includes(value))
      if (value==='31') assert(text.includes('“T-test-1”'))
      messages.push(text)
    }
    assert.deepEqual(errors,[])
    return {code,...entry,messages}
  } finally {
    await page.close()
  }
}

export function scenarios() {
  const saved = JSON.parse(readFileSync('native/project/tests/editor/setup_tools.json','utf8'))[0].request
  const {inputs,records} = JSON.parse(readFileSync(path,'utf8'))
  assert.equal(records.length,10)
  return records.map(({code:locale,post,manualPause,messages,number,operation}) => {
    const request = structuredClone(saved)
    request.p = inputs[operation]
    Object.assign(request.editorSetup,{post,manualPause})
    const steps = []
    for (const [i,type] of controls.entries()) {
      steps.push({key:'tool-number',type},{field:'tool-number-warning',text:messages[i]})
    }
    for (const type of ['','0','3.5','1000']) {
      steps.push({key:'tool-number',type},{disabled:'save'},{disabled:'calculate'},{field:'tool-number-warning',text:''})
    }
    steps.push({key:'tool-number',type:'31'}, {field:'tool-number-warning',text:messages[0]})
    return {request,locale,number,steps,id:'setup-number-'+locale}
  })
}

if (process.argv[1] && resolve(process.argv[1]) === resolve('tests/parity/f5/setup-number-panel.mjs')) {
  assert(process.env.CAM_BROWSER && process.env.OFICINA_SETUP_NUMBERS)
  const browser = await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true})
  try {
    const inputs = {}
    const records = []
    for (const [index,code] of INTERFACE_LANGUAGES.entries()) {
      const {p,...row} = await record(browser,code,index)
      inputs[p.operation] ??= p
      assert.deepEqual(inputs[p.operation],p)
      records.push({operation:p.operation,...row})
    }
    writeFileSync(process.env.OFICINA_SETUP_NUMBERS,JSON.stringify({inputs,records},null,2)+'\n',{flag:'wx'})
    console.log(browser.version(), records.length, 'editors', records.length*controls.length, 'values')
  } finally {
    await browser.close()
  }
}
