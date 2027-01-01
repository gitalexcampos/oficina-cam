// Generate or check the Rust inspector catalog against the frozen authored rows.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const BASE = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const LANGUAGES = ['pt', 'en', 'es', 'de', 'it', 'fr', 'ru', 'tr', 'pl', 'zh-TW'];
const LIGHTING = [
 'Luz e visualização',
 'Iluminação',
 'Estúdio',
 'Luz rasante · realçar marcas',
 'Direção da luz',
 'Contraste',
 'Gire e aproxime a peça com o mouse. A luz rasante ajuda a enxergar degraus e marcas entre passadas.',
];

const FINISH = [
 'Inspecionar acabamento',
 'Qualidade da remoção',
 'Rápida',
 'Detalhada',
 'Acabamento · mais detalhe',
 'Acabamento',
 'amostras XY a cada',
 'Limite de detalhe para este tamanho de bloco.',
 'Detalhes próximos desse espaçamento ou menores podem não aparecer.',
 'A qualidade altera apenas a simulação. O percurso e o G-code são preservados.',
 'Visualização simplificada neste navegador.',
];

const args = process.argv.slice(2);
assert.ok(
 args.length === 0 || (args.length === 1 && args[0] === '--write'),
 'Usage: node tests/parity/region-light-languages.mjs [--write]',
);
const root = fileURLToPath(new URL('../../', import.meta.url));
const git = command => execFileSync('git', command, {cwd: root, encoding: 'utf8'});

// Use normal JS imports only after verifying the catalog and its dependencies
// match the pinned tree. This leaves the Git checkout and original catalog intact.
const changed = git([
 'diff', '--no-ext-diff', '--name-only', BASE, '--',
 'src/i18n', 'src/ui/help-content.js', 'src/desktop/desktop.js',
 'src/projects/recovery-index.js',
]).trim();
assert.equal(changed, '', 'Catalog sources differ from ' + BASE + ':\n' + changed);

const {I18N_CATALOG} = await import('../../src/i18n/i18n-catalog.js');
const {INTERFACE_LANGUAGES, translateText} = await import('../../src/i18n/i18n.js');
assert.deepEqual(INTERFACE_LANGUAGES, LANGUAGES, 'Frozen language order changed');

const html = git(['show', BASE + ':src/index.html']);
const materialSelect = html.match(/<select id="sim-material">([^]*?)<\/select>/u)?.[1];
assert.ok(materialSelect, 'Missing material select in the frozen inspector');
const options = Array.from(materialSelect.matchAll(/<option\b[^>]*>([^<]+)<\/option>/gu), ([, name]) => name);
assert.equal(options.length, 11, 'Unexpected count of material options');
const materialLabels = ['Material do bloco', 'Altera somente a aparência do material simulado.'];
for (const label of materialLabels) {
 assert.ok(html.includes(label), 'Missing material text in the frozen inspector: ' + label);
}

const viewSelect = html.match(/<label>([^<]+)<select id="sim-view"[^>]*>([^]*?)<\/select><\/label>/u);
assert.ok(viewSelect, 'Missing visualization select in the frozen inspector');
const [, viewLabel, viewBody] = viewSelect;
const viewOptions = Array.from(viewBody.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/gu),
 ([, value, label]) => [value, label]);
assert.equal(viewLabel, 'Visualização');
assert.deepEqual(viewOptions, [['stock', 'Material simulado'], ['model', 'Modelo STL']]);
const viewKeys = [viewLabel, ...viewOptions.map(([, label]) => label)];

// Run only the frozen inspector readout with an isolated DOM slot. These
// fixtures cover the observed whole-stock settings and the optional suffixes.
const app = git(['show', BASE + ':src/app/app.js']);
const detailBody = app.match(/^function updateSimulationDetail\(basic=false\)\{[^]*?^\}/mu)?.[0];
assert.ok(detailBody, 'Missing frozen portable stock description');
const portableDetail = new Function('sim', '$', 'basic', detailBody + '\nupdateSimulationDetail(basic);');
const detailCases = [
 ['standard', 'Rápida', [100, 100], [0.72, 0.72], false, false],
 ['detail', 'Detalhada', [288, 288], [0.25, 0.25], false, false],
 ['finish', 'Acabamento', [576, 576], [0.125, 0.125], false, false],
 ['standard', 'Rápida', [18, 33], [0.0625, 0.04], true, true],
];
for (const [quality, label, [nx, ny], [dx, dy], samplingLimited, basic] of detailCases) {
 const slot = {};
 const displayStock = {quality, nx, ny, dx, dy, samplingLimited};
 portableDetail({stock: {quality: 'detail', nx: 1, ny: 1, dx: 1, dy: 1}, displayStock}, id => {
  assert.equal(id, 'sim-detail');
  return slot;
 }, basic);
 for (const language of LANGUAGES) {
  const t = source => translateText(source, language);
  let expected = t(label) + ' · ' + t('amostras XY a cada') + ' ' + Math.max(dx, dy).toFixed(3) +
   ' mm · ' + nx + ' × ' + ny + '. ';
  if (samplingLimited) {
   expected += t('Limite de detalhe para este tamanho de bloco.') + ' ';
  }
  expected += t('Detalhes próximos desse espaçamento ou menores podem não aparecer.');
  if (basic) {
   expected += ' ' + t('Visualização simplificada neste navegador.');
  }
  assert.equal(t(slot.textContent), expected, language + ' / stock detail ' + quality);
 }
}

const quote = text => {
 // These interface labels are single-line strings. JSON quotes and escapes
 // their printable content exactly as Rust string literals do.
 assert.doesNotMatch(text, /[\u0000-\u001f\u007f]/u, 'Unexpected control character');
 return JSON.stringify(text);
};

function generate(keys) {
 const rows = [];
 for (const key of keys) {
  const authored = I18N_CATALOG[key];
  assert.ok(authored, 'Missing authored key: ' + key);
  const translations = LANGUAGES.map(language => {
   const value = language === 'pt' ? (authored.pt ?? key) : authored[language];
   const label = language + ' / ' + key;
   assert.ok(typeof value === 'string' && value.trim(), 'Missing translation: ' + label);
   assert.equal(translateText(key, language), value, 'Runtime lookup differs: ' + label);
   return value;
  });
  rows.push(
   '    (',
   '        ' + quote(key) + ',',
   '        [',
   ...translations.map(value => '            ' + quote(value) + ','),
   '        ],',
   '    ),',
  );
 }
 return [
  '// Generated by tests/parity/region-light-languages.mjs. Do not edit.',
  '// Source: ' + BASE + ':src/i18n/i18n-catalog.js.',
  '#[rustfmt::skip]',
  'pub(super) const ROWS: &[(&str, [&str; ' + LANGUAGES.length + '])] = &[',
  ...rows,
  '];',
  '',
 ].join('\n');
}

const groups = [
 ['lighting', LIGHTING],
 ['material', [...materialLabels, ...options]],
 ['finish', FINISH],
 ['view', viewKeys],
];
// Validate all groups before replacing a generated file.
const tables = groups.map(([name, keys]) => ({
 output: new URL('../../native/ui/src/localization/' + name + '.rs', import.meta.url),
 expected: generate(keys),
 count: keys.length * LANGUAGES.length,
}));
for (const {output, expected} of tables) {
 const current = existsSync(output) ? readFileSync(output, 'utf8') : null;
 if (args[0] === '--write' && current !== expected) {
  writeFileSync(output, expected, 'utf8');
 }
 assert.ok(
  existsSync(output) && readFileSync(output, 'utf8') === expected,
  fileURLToPath(output) + ' differs from the frozen source. Regenerate with --write.',
 );
}
const count = tables.reduce((total, table) => total + table.count, 0);
console.log('PASS: ' + count + ' inspector entries and stock descriptions match ' + BASE + '.');
