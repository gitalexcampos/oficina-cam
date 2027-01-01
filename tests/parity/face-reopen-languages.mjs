// Generate or validate the Faceamento project-reopen strings without starting a browser.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {assemblyText} from '../../src/assembly/assembly-i18n.js';
import {formatMachiningHours} from '../../src/cam/time-estimate.js';
import {I18N_CATALOG} from '../../src/i18n/i18n-catalog.js';
import {INTERFACE_LANGUAGES as languages, setLanguage, translateText} from '../../src/i18n/i18n.js';

const base = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const root = new URL('../../', import.meta.url);
const git = (...args) => execFileSync('git', args, {cwd: fileURLToPath(root), encoding: 'utf8'});
const paths = ['src/i18n', 'src/assembly/assembly-i18n.js', 'src/app/app.js', 'src/cam/time-estimate.js',
 'src/projects/project-tabs.js', 'src/ui/operation-state.js', 'src/ui/workspace.js'];
git('diff', '--quiet', base, '--', ...paths);
assert.deepEqual(languages, ['pt', 'en', 'es', 'de', 'it', 'fr', 'ru', 'tr', 'pl', 'zh-TW']);
assert.ok(process.argv.length === 2 || process.argv.length === 3 && process.argv[2] === '--write');

const catalog = new URL('native/ui/src/localization/', root);
const previous = new Set();
for (const name of readdirSync(catalog)) {
 if (!name.endsWith('.rs') || name === 'machine.rs' || name === 'project_reopen.rs') continue;
 const source = readFileSync(new URL(name, catalog), 'utf8');
 const start = source.indexOf('const ROWS:');
 if (start === -1) continue;
 const rows = source.slice(start, source.indexOf('\n];', start));
 for (const [, key] of rows.matchAll(/^\s*\(\s*("(?:[^"\\]|\\.)*"),\s*\[/gmu)) previous.add(JSON.parse(key));
}

const rows = new Map();
const runtimeOnly = [];
const unmodified = [];
function add(key, values) {
 if (previous.has(key)) return;
 assert.ok(!rows.has(key), 'duplicate key: ' + key);
 assert.equal(values.length, languages.length, key);
 assert.equal(values[0], key, 'Portuguese source: ' + key);
 assert.ok(values.every(value => typeof value === 'string' && value.trim() && !/[\u0000-\u001f\u007f]/u.test(value)), key);
 rows.set(key, values);
}

for (const key of [
 'Projeto', 'Abrir projeto', 'Salvar projeto', 'Importar modelo', 'Mais opções', 'Editar', 'Selecionar', 'Subir',
 'Descer', 'Remover', 'Fechar', 'Faceamento', 'Plana', 'Falta calcular', 'Calculada', 'Calculando…',
 'Recalcular operações', 'Recalculando percursos', 'Percursos atualizados', 'Operações processadas',
 'operação processada', 'operações processadas', 'Cancelar', 'Nenhum recálculo em andamento.',
 'Modelo de exemplo pronto. Revise os parâmetros e calcule o percurso.',
 'Projeto aberto em uma aba independente. Recalcule as operações para simular ou exportar.',
 'Projeto aberto. Recuperação local automática ativa; este navegador atualiza o arquivo somente ao usar Salvar projeto.',
 'Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.',
 'Alterações pendentes · salvamento automático em instantes.', 'Estimativa: aguardando recálculo',
 'Total: aguardando cálculo', 'Percursos atualizados.',
 'Editar Faceamento', 'Selecionar Faceamento', 'Subir Faceamento', 'Descer Faceamento', 'Remover Faceamento',
]) {
 const values = languages.map(language => translateText(key, language));
 if (!Object.hasOwn(I18N_CATALOG, key)) {
  if (values.every(value => value === key)) unmodified.push(key);
  else runtimeOnly.push(key);
 }
 add(key, values);
}

add('Adicionar modelos', languages.map(language => {
 setLanguage(language, {persist: false});
 return assemblyText('add');
}));
setLanguage('pt', {persist: false});

// The project tabs deliberately bypass translateDOM. Read their own authored table.
const tabs = git('show', base + ':src/projects/project-tabs.js');
const tabWords = new Map([...tabs.matchAll(/(?:^|[ ,])('?[\w-]+'?):\{tabs:'([^']*)',new:'([^']*)',close:'([^']*)',changed:'([^']*)'/gmu)]
 .map(([, code, ...words]) => [code.replaceAll("'", ''), words]));
assert.equal(tabWords.size, languages.length);
for (const [i, key] of ['Projetos', 'Novo projeto', 'Fechar projeto', 'Alterações não salvas'].entries()) {
 add(key, languages.map(language => tabWords.get(language)[i]));
}

const templates = new Map();
const processed = total => total === '1' ? 'operação processada' : 'operações processadas';
const grouped = (n, total) => n + ' de ' + total + ' ' + processed(total);
const done = (n, total) => n + '/' + total + ' ' + processed(total) + ' · Percursos atualizados.';
const doneStatus = n => n + ' operação(ões) recalculada(s). Confira a simulação antes de exportar.';
const title = index => index + '. Faceamento';
const pendingDetail = (tool, diameter) => 'Faceamento · T' + tool + ' · Plana Ø' + diameter + ' · ⚠ Recalcular percurso';
const readyDetail = (tool, diameter, passes) => 'Faceamento · T' + tool + ' · Plana Ø' + diameter + ' · ' + passes + ' passes';
const timing = duration => 'Estimativa: ' + duration;
const total = duration => 'Total: ' + duration;
const pendingTotal = n => 'Total: aguardando cálculo · ' + n + ' pendente' + (n === '1' ? '' : 's');
const subtotal = (duration, n) => 'Subtotal calculado: ' + duration + ' · ' + n + ' pendente' + (n === '1' ? '' : 's');
const primaryTime = formatMachiningHours(123 * 3600 + 34 * 60 + 56);
const fixtureTime = formatMachiningHours(228);
function pattern(name, source, fields, markers, examples) {
 const tokens = fields.map(field => '{' + field + '}');
 const values = languages.map(language => {
  let value = translateText(source(...markers), language);
  for (const [i, marker] of markers.entries()) {
   assert.equal(value.split(marker).length, 2, language + ' / ' + name + ' / ' + marker + ': ' + value);
   value = value.replace(marker, tokens[i]);
  }
  for (const example of examples) {
   const resolved = example.reduce((text, v, i) => text.replace(tokens[i], v), value);
   assert.equal(resolved, translateText(source(...example), language), language + ' / ' + name);
  }
  return value;
 });
 templates.set(name, values);
}
for (const [name, fn] of [['COUNT', grouped], ['DONE_LABEL', done]]) {
 pattern(name + '_ONE', fn, ['done', 'total'], ['78', '1'], [['1', '1'], ['0', '1']]);
 pattern(name + '_MANY', fn, ['done', 'total'], ['78', '925'], [['0', '4'], ['1', '2'], ['2', '2'], ['17', '19']]);
}
pattern('DONE_STATUS', doneStatus, ['count'], ['716'], [['1'], ['2'], ['0']]);
pattern('TITLE', title, ['index'], ['672'], [['1'], ['2']]);
pattern('PENDING_DETAIL', pendingDetail, ['tool', 'diameter'], ['77', '69.375'], [['1', '6.5'], ['12', '1.25']]);
pattern('READY_DETAIL', readyDetail, ['tool', 'diameter', 'passes'], ['77', '69.375', '883'],
 [['1', '6.5', '73'], ['12', '1.25', '1'], ['2', '12', '301']]);
pattern('TIMING', timing, ['duration'], [primaryTime], [[fixtureTime], [formatMachiningHours(0)], [formatMachiningHours(3661)]]);
pattern('TOTAL', total, ['duration'], [primaryTime], [[fixtureTime], [formatMachiningHours(3661)]]);
pattern('PENDING_TOTAL_ONE', pendingTotal, ['pending'], ['1'], [['1']]);
pattern('PENDING_TOTAL_MANY', pendingTotal, ['pending'], ['716'], [['2'], ['17']]);
pattern('SUBTOTAL_ONE', subtotal, ['duration', 'pending'], [primaryTime, '1'], [[fixtureTime, '1']]);
pattern('SUBTOTAL_MANY', subtotal, ['duration', 'pending'], [primaryTime, '716'], [[fixtureTime, '2'], [fixtureTime, '17']]);

// Optional recorded application evidence is checked but is not a build input.
const reference = new URL('artifacts/131/face-reopen/reference/report.json', root);
if (existsSync(reference)) {
 const report = JSON.parse(readFileSync(reference, 'utf8'));
 assert.equal(report.sha, base);
 for (const run of report.runs) {
  const opened = run.states.find(row => row.state === 'opened').nodes;
  const result = run.states.find(row => row.state === 'done').nodes;
  assert.deepEqual([opened.detail.text, opened.estimate.text, result.detail.text, result.estimate.text],
   [pendingDetail('1', '6.5'), pendingTotal('1'), readyDetail('1', '6.5', '73'), total(fixtureTime)]);
  assert.deepEqual([result.current.text, result.label.text, result.timing.text, result.status.text],
   [grouped('1', '1'), done('1', '1'), timing(fixtureTime), doneStatus('1')]);
 }
}

const rust = text => JSON.stringify(text);
const lines = (values, indent) => values.map(value => indent + rust(value) + ',').join('\n');
const source = '// Generated by tests/parity/face-reopen-languages.mjs from fe9df17.\n' +
 '#[rustfmt::skip]\npub(super) const ROWS: &[(&str, [&str; 10])] = &[\n' +
 [...rows].map(([key, values]) => '    (' + rust(key) + ', [\n' + lines(values, '        ') + '\n    ]),').join('\n') +
 '\n];\n' + [...templates].map(([name, values]) => '\n#[rustfmt::skip]\npub(super) const ' + name +
 ': [&str; 10] = [\n' + lines(values, '    ') + '\n];\n').join('');
const output = new URL('project_reopen.rs', catalog);
if (process.argv[2] === '--write') writeFileSync(output, source, {flag: 'wx'});
assert.equal(readFileSync(output, 'utf8').replaceAll('\r\n', '\n'), source);
console.log(rows.size + ' labels and ' + templates.size + ' templates verified in ' + languages.length + ' languages');
if (runtimeOnly.length) console.log('Runtime fragments:', runtimeOnly.join(' | '));
if (unmodified.length) console.log('Source retained by runtime:', unmodified.join(' | '));
