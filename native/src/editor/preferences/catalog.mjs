// @ts-check
// Build-time extraction only. Keep the existing translation tables and field
// registration list authoritative. No JavaScript is shipped with the editor.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {I18N_CATALOG} from '../../../../src/i18n/i18n-catalog.js';
import {INTERFACE_LANGUAGES as languages, translateText, selectedOperationsLabel} from '../../../../src/i18n/i18n.js';
import {fieldMeasureKind} from '../../../../src/ui/unit-fields.js';
import {assertNcUnits} from '../../../../src/postprocessors/post-processors.js';
import {limitRotaryTrace} from '../../../../src/cam/rotary/rotary-trace-plan.js';

assert.deepEqual(languages, ['pt', 'en', 'es', 'de', 'it', 'fr', 'ru', 'tr', 'pl', 'zh-TW']);
const source = name => readFileSync(new URL('../../../../src/ui/' + name + '.js', import.meta.url), 'utf8');
const controls = source('unit-controls');
const fields = source('unit-fields');
const quote = text => {
 assert.equal(typeof text, 'string');
 assert.ok(text.trim().length > 0 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text));
 return JSON.stringify(text);
};
const array = entries => '[' + entries.map(quote).join(',') + ']';
const table = (name, rows) => {
 const sorted = [...rows].sort(([a], [b]) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
 return 'pub(super) static ' + name + ': &[(&str, [&str; 10])] = &[\n'
  + sorted.map(([key, values]) => '(' + quote(key) + ',' + array(values) + '),\n').join('') + '];\n';
};
const rows = new Map();
for (const [key, entry] of Object.entries(I18N_CATALOG)) {
 rows.set(key, languages.map(code => code === 'pt' ? entry.pt ?? key : entry[code]));
}
for (const label of ['Alterada', 'Falta calcular', 'Desatualizada', 'Erro de cálculo', 'Colisão detectada',
 'Revisar região', 'Calculando…', 'Calculada', 'Nenhuma operação selecionada. Marque as caixas na árvore para simular ou exportar.',
 'Não foi possível baixar este idioma. Confira a conexão e tente novamente.']) {
 if (!rows.has(label)) rows.set(label, languages.map(code => translateText(label, code)));
}
let rust = table('CATALOG', rows);
// The cylindrical planner owns these translations. Resolve only its four
// diagnostic strings at build time, using the same ten catalog columns.
const rotary = new Map();
const cylinderTrace = {diameter:20,length:40,offsetX:0};
const trace = {cylinderTrace,tool:'flat',diameter:4,depth:1,flute:10,plunge:80,feed:300,rpm:12000};
for (const [key, patch] of Object.entries({
 setup:{cylinderTrace:null},depth:{depth:10},tool:{diameter:0},sides:{rotarySides:{left:30,right:10}}
})) {
 const values = languages.map(code => {
  try {
   limitRotaryTrace({p:{...trace,...patch}}, {}, code, {});
  } catch (error) {
   assert(error instanceof Error && error.constructor === Error);
   return error.message;
  }
  throw Error('Missing rotary diagnostic ' + key);
 });
 rotary.set(key, values);
}
rust += table('ROTARY_TRACE', rotary);
const messages = new Map();
const block = (text, name) => text.split('const ' + name + '={')[1].split('};')[0];
const items = block(controls, 'strings');
const textByLanguage = (text, code) => text.match(new RegExp("(?:^|[ ,])'?" + code + "'?:'([^']+)'", 'mu'))[1];
const labels = languages.map(code => {
 const match = items.match(new RegExp("(?:^|[ ,])'?" + code + "'?:\\[([^\\]]+)\\]", 'mu'));
 const values = [...match[1].matchAll(/'([^']+)'/gu)].map(m => m[1]);
 assert.equal(values.length, 12);
 return values;
});
for (let i = 0; i < 12; ++i) messages.set(labels[0][i], labels.map(list => list[i]));
for (const text of [block(controls, 'estlcamLabels'), block(fields, 'invalid')]) {
 const values = languages.map(code => textByLanguage(text, code));
 messages.set(values[0], values);
}
for (const [id, unit, profile] of [['custom', 'mm', {units:{metric:false}}], ['estlcam', 'in'], ['unsupported', 'in']]) {
 const errors = languages.map(uiLanguage => {
  try {
   assertNcUnits({id, profile}, {outputUnit:unit, uiLanguage});
  } catch (error) {
   return error.message;
  }
  assert.fail(id);
 });
 messages.set(errors[0], errors);
}
rust += table('UNIT_MESSAGES', messages);

const counters = [[1, null], [2, null], [11, null], [0, 1], [78, 925]];
rust += 'pub(super) static SELECTED: [[&str; 10]; 5] = [\n';
for (const [count, total] of counters) {
 const label = selectedOperationsLabel(count, total);
 const patterns = languages.map(code => {
  const translated = translateText(label, code).replace(String(count), '{count}');
  return total == null ? translated : translated.replace(String(total), '{total}');
 });
 rust += array(patterns) + ',\n';
}
rust += '];\n';

// Parse the declared ID groups only. Verify each expansion with the real resolver.
const quoted = text => [...text.matchAll(/'([^']*)'/gu)].map(m => m[1]);
const groups = new Map([...fields.matchAll(/const (\w+)=\[([^\]]+)\]/gu)].map(m => [m[1], quoted(m[2])]));
const dimensions = new Map();
const register = /register\('(\w+)',(['\x60])([^'\x60]+)\2(?:,([^\)]+))?\);/gu;
const declarations = [...fields.matchAll(register)];
assert.equal(declarations.length, fields.match(/^register\(/gmu).length);
for (const [, kind, , names, prefixes] of declarations) {
 for (const prefix of prefixes ? groups.get(prefixes) ?? quoted(prefixes) : ['']) {
  for (const name of names.trim().split(/\s+/u)) {
   const id = prefix + name;
   assert.equal(fieldMeasureKind({id}), kind);
   dimensions.set(id, kind);
  }
 }
}
rust += 'pub(super) static FIELDS: &[(&str, Measure)] = &[\n';
for (const [name, kind] of [...dimensions].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
 rust += '(' + quote(name) + ', Measure::' + kind[0].toUpperCase() + kind.slice(1) + '),\n';
}
rust += '];\n';
writeFileSync(process.argv[2], rust);
