// @ts-check
// The program fixture came from the portable app. Replace only its in-memory library.
// Lookup and ordering belong to the frozen JS catalog, not the Rust implementation.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js'
import {serializePresetLibrary} from '../../../src/tools/preset-library.js'
import {defaultToolForOperation, readToolLibrary, seedDefaultTools, serializeToolLibrary} from '../../../src/tools/tool-library.js'

const select = 'operation-library-select'
export function scenarios() {
  const data = JSON.parse(readFileSync('native/project/tests/editor/setup_tools.json','utf8'))
  const raw = new Map()
  const storage = {getItem:k => raw.get(k)??null, setItem:(k,v) => raw.set(k,v)}
  seedDefaultTools(storage)
  const standard = readToolLibrary(storage)
  assert.equal(standard.length,29)
  const example = defaultToolForOperation([],'drill','center')
  const center = n => ({...example,toolNumber:n,name:'Center '+n,id:'center-'+n})
  const v = standard.find(t => t.toolNumber===10)
  const bit = n => ({...v,flute:v.flute+1,toolNumber:n,name:'V '+n,id:'v-'+n})
  const reserved = {...standard[0], toolNumber:32, name:'Reserve T32', id:'reserve-32'}
  function make(i) {
    const mode = i%5
    const drill = mode===0 || mode===1
    const list = [
      [...standard,center(77),center(40)],
      [...standard,reserved],
      standard.filter(t=>t!==v),
      [...standard,bit(65),bit(50)],
      []
    ][mode]
    const row = data[drill ? 0 : 1]
    const request = structuredClone(row.request)
    const tools = serializeToolLibrary(list)
    request.editorLibrary = {tools, presets:serializePresetLibrary([]), migrated:'[]'}
    const live = readToolLibrary({getItem:()=>tools})
    const key = drill ? 'drillCycle' : 'seatType'
    const value = drill ? 'center' : 'countersink'
    const target = defaultToolForOperation(live,request.p.operation,value)
    let number = target.toolNumber
    if (drill && !target.id) {
      const used = new Set([...live,...request.editorSetup.rows].map(r=>r.toolNumber))
      number = Array.from({length:999},(_,j)=>j+1).find(n=>!used.has(n))
    }
    assert.equal(number,[77,34,10,65,1][mode])
    const steps = [{click:key},{click:key+':'+value},{field:key,text:value},
      {field:'tool-number',text:String(number)},
      {field:'libraryToolId',text:target.id??''},{field:select,text:target.id??''},
      {field:'tool',text:target.tool},{invalidated:true}]
    if (target.id) steps.push({visible:'operation-library-use'})
    else steps.push({disabled:'operation-library-use'})
    return {id:'active-library-'+i, locale:INTERFACE_LANGUAGES[i], request, number:row.number, steps}
  }
  return INTERFACE_LANGUAGES.map((_,i) => make(i))
}
