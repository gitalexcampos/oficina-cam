// @ts-check
// P05 / FRT-09. Check authored strings, real edits and effective binary64
// quantities independently against fe9df17. No runtime bridge to the JS UI.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {preferredLanguage, INTERFACE_LANGUAGES as languages} from '../../src/i18n/browser-language.js';
import {I18N_CATALOG} from '../../src/i18n/i18n-catalog.js';
import {selectedOperationsLabel, translateText} from '../../src/i18n/i18n.js';
import {fieldMeasureKind} from '../../src/ui/unit-fields.js';
import {displayMeasure, formatMeasure, measureSuffix, parseMeasure, resolveOutputUnit} from '../../src/ui/units.js';
import {assertNcUnits, postProcessors} from '../../src/postprocessors/post-processors.js';
const {chromium} = createRequire(import.meta.url)('playwright-core');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const call = (tool, args, env = process.env) => execFileSync(tool, args, {encoding:'utf8',maxBuffer:16e6,windowsHide:true,env});
call('git', ['diff', '--exit-code', sha, '--', 'src', 'scripts/build', 'package.json', 'package-lock.json', 'tests/browser']);
const label = process.argv[2];
assert.match(label || '', /^[a-zA-Z0-9_-]+$/u, 'Pass a fresh run ID.');
const dir = resolve('artifacts/131/f1-preferences-' + label);
mkdirSync(dir);
const field = '\u001f';
const record = '\u001e';
const cases = [];
const add = (args, expected) => cases.push({input:args.join(field), expected:expected.join(field)});
const render = key => languages.map(lang => translateText(key, lang));
for (const key of Object.keys(I18N_CATALOG)) add(['catalog',key], render(key));
for (const selected of [0,1,2,3,4,5,11,12,14,21,22,24,101,111,114,122]) {
 for (const total of [null,1,2,122]) add(['count', selected, total], render(selectedOperationsLabel(selected,total)));
}
const counter = selectedOperationsLabel(1,1) + ' · ';
add(['summary', 'pending'], render(counter + '1 percurso(s) pendente(s). Recalcule as selecionadas antes de simular ou exportar.'));
add(['summary', 'ready'], render(counter + '0 troca(s) manual(is) · retração comum Z5.000 (G54). ' +
 'Somente as operações marcadas entram no arquivo final, na ordem da árvore.'));
for (const saved of [...languages, '', 'zz', 'ZH-TW']) {
 for (const native of [false,true]) {
  for (const tags of [[],['pt-BR'],['fr-CA'],['zh-Hant-TW'],['zh-hk'],['zh-MO'],['zh-Hans','IT-it'],['ja','PL'],['zh']]) {
   const environment = {window:{navigator:{languages:tags}, __TAURI__:native ? {core:{}} : undefined}};
   add(['preferred',saved,+native,...tags], [preferredLanguage(saved, environment)]);
  }
 }
}
for (const display of ['in','mm','inch','']) {
 for (const output of ['mm','in','project','ft','']) {
  let resolved;
  try {
   resolved = resolveOutputUnit({display,output});
  } catch {
   resolved = 'invalid';
  }
  add(['project',display,output], [resolved]);
 }
}
const custom = {id:'custom',profile:{units:{metric:true,inch:true},simultaneous:true}};
const cps = {id:'cps',profile:{units:{metric:false},cps:{inch:true}}};
for (const post of [...postProcessors, custom, cps]) {
 for (const unit of ['mm','in']) {
  for (const rotary of [false,true]) {
   for (const confirmed of [false,true]) {
    const errors = languages.map(uiLanguage => {
     try {
      assertNcUnits(post,{outputUnit:unit,uiLanguage,estlcamInchConfirmed:confirmed},rotary);
      return '';
     } catch (error) {
      return error.message;
     }
    });
    add(['post',post.id,unit,+rotary,+confirmed], errors);
   }
  }
 }
}
function bits(value) {
 if (Number.isNaN(value)) return 'NaN';
 const bytes = Buffer.alloc(8);
 bytes.writeDoubleBE(value);
 return bytes.toString('hex');
}
const kinds = ['length','feed','acceleration','surfaceSpeed','perTooth','perRev','area','volume'];
const raw = [
 '','1/0','1-1/8','1 1/2"','−1 1/2″','1 2/2','0,2.2','- 1','1+2','3 kg','1in mm','1e400','Infinity','0','.125','1/4','6,35 mm',
 '1.012345678912345','0.125000012 in','100 ft/min','-1e-8','2.54e-4','3 mm/min','2 m/min','1 mm/rev','6.25 in/tooth',
 '1 in/s^2','1 in/s2','1 mm/s²','1 in^2','1 in³','1 mm3','2.54e-4 mm','0.0254','5'.repeat(101),'1.000000000000005','1.2345675',
 '100.75 inches','4.0 inch','1.0 in/min','1 mm²','1 mm^2','1.5e3','1 mm/s^2','1 mm^3','1 mm3','0.0000000000254',
 ...kinds.flatMap(kind => ['in','mm'].map(unit => '0.375 ' + measureSuffix(kind,unit))),
];
for (const [index,kind] of kinds.entries()) {
 for (const unit of ['mm','in']) {
  for (const text of raw) {
   const metric = parseMeasure(text,kind,unit);
   add(['measure',index,unit,text], [bits(metric),bits(displayMeasure(metric,kind,unit)),formatMeasure(metric,kind,unit),
    measureSuffix(kind,unit)]);
  }
 }
}
const html = readFileSync('src/index.html','utf8');
const ids = [...html.matchAll(/<input\b[^>]*\btype="number"[^>]*>/gu)].map(m=>m[0].match(/\bid="([^"]+)"/u)?.[1]);
const title = kind => kind ? kind[0].toUpperCase() + kind.slice(1) : '';
for (const id of ids) add(['field',id], [title(fieldMeasureKind({id}))]);
add(['fields'], []);
const app = resolve('portable-output/Oficina-CAM.html');
const browser = await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
try {
 const page = await browser.newPage({viewport:{width:1440,height:900},offline:true,locale:'en-US'});
 const errors = [];
 page.on('pageerror',e => errors.push(e.message));
 page.setDefaultTimeout(12000);
 await page.goto(pathToFileURL(app).href);
 await page.locator('#startup-continue').click();
 await page.locator('.ribbon button').filter({hasText:'Face Milling'}).first().click();
 await page.locator('#tab-tool').click();
 const d = page.locator('#diameter');
 const actions = ['edit'];
 for (const action of ['in','=1/4','blur','up','down','mm','in','=0.125000012 in','blur',
  ...languages,'mm','in','=1/0','blur','=6,35 mm','blur']) {
  if (action === 'mm' || action === 'in') await page.locator('#project-unit').selectOption(action);
  else if (action === 'blur') await d.blur();
  else if (action === 'up' || action === 'down') await d.press(action === 'up' ? 'ArrowUp' : 'ArrowDown');
  else if (action.startsWith('=')) await d.fill(action.slice(1));
  else await page.locator('#app-language').selectOption(action);
  actions.push(action);
  const actual = await d.evaluate(input => [
   document.documentElement.lang,document.getElementById('project-unit').value,
   input.value,Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(input),
   input.validity.customError ? input.validationMessage : '',
  ]);
  add(actions, actual);
 }
 await page.close();
 // Exercise the real preference selectors, then restart the portable client.
 const settings = await browser.newPage({viewport:{width:1440,height:900},offline:true,locale:'en-US'});
 settings.setDefaultTimeout(12000);
 settings.on('pageerror',e => errors.push(e.message));
 await settings.goto(pathToFileURL(app).href);
 for (const [index,code] of languages.entries()) {
  const display = index % 2 === 0 ? 'in' : 'mm';
  const ask = index % 3 === 0;
  await settings.locator('#startup-language').selectOption(code);
  await settings.locator('#startup-continue').click();
  await settings.locator('#app-settings-button').click();
  await settings.locator('#default-unit').selectOption(display);
  await settings.locator('#ask-stl-unit').setChecked(ask);
  await settings.reload();
  await settings.locator('#startup-language').waitFor();
  const saved = await settings.locator('#startup-language').inputValue();
  await settings.locator('#startup-continue').click();
  const restored = await settings.locator('#project-unit').inputValue();
  const output = await settings.locator('#output-unit').inputValue();
  const prompt = await settings.locator('#ask-stl-unit').isChecked();
  assert.deepEqual([saved,restored,output,prompt],[code,display,'project',ask]);
  add(['profile',code,display,ask], [saved,restored,output,prompt]);
  if (index+1 < languages.length) await settings.reload();
 }
 await settings.close();
 assert.deepEqual(errors, []);

 const input = join(dir,'cases.txt');
 writeFileSync(input,cases.map(c=>c.input).join(record),{flag:'wx'});
 const env = {...process.env,OFICINA_P05_INPUT:input};
 const target = 'wasm32-unknown-unknown';
 const probe = 'tests/parity/f1-preferences-probe.rs';
 const compile = web => {
  const flags = web ? ['--target',target] : [];
  const args = ['build','--offline','--locked','--lib','--manifest-path','native/Cargo.toml','--message-format=json',...flags];
  const cargo = call('cargo',args).trim().split(/\r?\n/u).map(line=>JSON.parse(line));
  const library = cargo.find(m=>m.reason==='compiler-artifact'&&m.target.name==='oficina_parity');
  const file = library.filenames.find(path=>path.endsWith('.rlib'));
  const output = join(dir, web ? 'compare.wasm' : process.platform==='win32' ? 'compare.exe' : 'compare');
  if (web) flags.push('--crate-type','cdylib');
  call('rustc',['--edition=2021',probe,'--extern','oficina_parity='+file,'-o',output,...flags],env);
  return output;
 };
 const digest = data=>createHash('sha256').update(data).digest('hex');
 const compare = (data,name) => {
  const responses = data.split(record);
  assert.equal(responses.length,cases.length);
  let fields = 0;
  for (const [i,c] of cases.entries()) {
   if (c.input==='fields') {
    const rows = responses[i].split(field);
    for (const row of rows) {
     const [id,kind] = row.split('=');
     assert.equal(kind,title(fieldMeasureKind({id})),id);
    }
    fields = rows.length;
    assert.equal(fields,233);
   } else {
    assert.equal(responses[i],c.expected,name+' / '+c.input);
   }
  }
  return {fields,sha256:digest(data)};
 };
 const native = compare(call(compile(false),[]),'native');
 const wasm = readFileSync(compile(true));
 const probePage = await browser.newPage({offline:true});
 const web = compare(await probePage.evaluate(async bytes=>{
  const module = await WebAssembly.compile(Uint8Array.from(atob(bytes),s=>s.charCodeAt(0)));
  if (WebAssembly.Module.imports(module).length) throw Error('unexpected host import');
  const {exports:api} = await WebAssembly.instantiate(module);
  const pointer = api.pointer();
  return new TextDecoder().decode(new Uint8Array(api.memory.buffer,pointer,api.size()));
 },wasm.toString('base64')),'Edge/WASM');
 assert.deepEqual(web,native);
 const counts = Object.create(null);
 for (const {input} of cases) {
  const group = input.split(field)[0];
  counts[group] = (counts[group] || 0)+1;
 }
 const report = {sha,app:digest(readFileSync(app)),edge:browser.version(),node:process.version,counts,native,web};
 writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(report);
} finally {
 await browser.close();
}
