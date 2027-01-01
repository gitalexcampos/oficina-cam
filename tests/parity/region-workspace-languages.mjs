// Generate or verify only the paused workspace labels. No browser, build or source edits.
// Usage: node tests/parity/region-workspace-languages.mjs [--write]
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const BASE = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const languages = ['pt', 'en', 'es', 'de', 'it', 'fr', 'ru', 'tr', 'pl', 'zh-TW'];
const args = process.argv.slice(2);
assert.ok(!args.length || (args.length === 1 && args[0] === '--write'));
const root = fileURLToPath(new URL('../../', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'});
const frozen = file => git('show', BASE + ':src/' + file);
const rust = name => new URL('../../native/ui/src/localization/' + name + '.rs', import.meta.url);
const imports = ['src/i18n', 'src/ui/help-content.js', 'src/desktop/desktop.js', 'src/projects/recovery-index.js'];
assert.equal(git('diff', '--no-ext-diff', '--name-only', BASE, '--', ...imports).trim(), '', 'Reference source changed');

const {INTERFACE_LANGUAGES, translateText} = await import('../../src/i18n/i18n.js');
const {I18N_CATALOG} = await import('../../src/i18n/i18n-catalog.js');
assert.deepEqual(INTERFACE_LANGUAGES, languages);
const previous = new Set();
for (const name of ['end', 'finish', 'lighting', 'material', 'view']) {
 const keys = [...readFileSync(rust(name), 'utf8').matchAll(/^ {8}("[^"\n]+"),$/gmu)];
 assert.ok(keys.length, 'No catalog rows in ' + name);
 for (const [, key] of keys) previous.add(JSON.parse(key));
}

const rows = new Map();
function add(key, translations) {
 assert.ok(!previous.has(key) && !rows.has(key), 'Duplicate key: ' + key);
 assert.equal(translations.length, languages.length, key);
 assert.equal(translations[0], key, 'Wrong Portuguese source');
 for (const [i, value] of translations.entries()) {
  assert.ok(typeof value === 'string' && value.trim(), 'Missing ' + languages[i] + ' / ' + key);
  assert.doesNotMatch(value, /[\u0000-\u001f\u007f]/u);
 }
 rows.set(key, translations);
}

function authored(key, language) {
 const row = I18N_CATALOG[key];
 assert.ok(row, 'Missing catalog source: ' + key);
 const text = language === 'pt' ? (row.pt ?? key) : row[language];
 assert.equal(translateText(key, language), text, language + ' / ' + key);
 return text;
}

// The tree draws the icons and count separately. Only localize default names,
// never arbitrary project names, model file names or user-defined setup names.
const noFile = 'Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.';
const catalog = [
 'NAVEGADOR', 'Modelos', 'Operações', 'Vista 3D', 'Superfície de exemplo', 'Projeto CAM', 'Configuração 1', noFile,
 'Bloco', 'Bloco e orientação', 'Origem', 'Origem G54', 'Fixadores', 'Simulação de usinagem', 'Simulação',
 'Mostrar percursos', 'Mostrar ferramenta', 'Inspeção da superfície', 'PREVISUALIZAÇÃO',
];
const app = frozen('app/app.js');
const staticText = [app, frozen('index.html'), frozen('ui/workspace.js')].join('\n');
for (const key of catalog) {
 assert.ok(staticText.includes(key), 'Missing source in workspace: ' + key);
 add(key, languages.map(language => authored(key, language)));
}
const isolated = 'Operação atual · prévia isolada';
assert.ok(app.includes(isolated));
add(isolated, languages.map(language => {
 const text = ['Operação atual', 'prévia isolada'].map(key => authored(key, language)).join(' · ');
 assert.equal(translateText(isolated, language), text, language + ' / ' + isolated);
 return text;
}));

// The following labels bypass translateText. Read only the literal strings,
// without evaluating the legacy UI or guessing a translation from another panel.
function keyed(source, pattern) {
 const entries = [...source.matchAll(pattern)].map(([, lang, text]) => [lang.replaceAll("'", ''), text]);
 const dictionary = new Map(entries);
 assert.equal(entries.length, languages.length);
 assert.equal(dictionary.size, languages.length);
 return languages.map(lang => dictionary.get(lang));
}
const unit = frozen('ui/unit-controls.js');
assert.ok(unit.includes("find('project-unit-label').textContent=w[0]"));
const unitTable = unit.slice(unit.indexOf('const strings={'), unit.indexOf('const estlcamLabels='));
add('Unidades do projeto', keyed(unitTable, /([a-z]{2}|'zh-TW'):\['([^'\\]+)',/gu));
const configs = frozen('ui/configuration-tree.js');
assert.ok(configs.includes('heading.textContent=text.title'));
add('Configurações', keyed(configs, /(?:^ |\},)([a-z]{2}|'zh-TW'):\{[^]*?^  title:'([^'\\]+)',setup:/gmu));

function literals(text) {
 assert.ok(text);
 const strings = [...text.matchAll(/(['"])([^'"\\]+)\1/gu)];
 assert.equal(strings.map(match => match[0]).join(','), text, 'Expected only comma-separated authored strings');
 return strings.map(match => match[2]);
}
const drafts = frozen('ui/draft-tree.js');
assert.ok(drafts.includes("note.textContent=titles[lang]+' · T'"));
add('Rascunho', literals(drafts.match(/^const titles=\[(.+)\];$/mu)?.[1]));
const alerts = frozen('safety/simulation-alerts.js');
assert.ok(alerts.includes("set('sim-alert-scope',t('scope'))"));
const scope = 'Alerta a 1 mm do limite. O material é verificado na resolução e na área simuladas. Apenas componentes cadastrados.';
add(scope, literals(alerts.match(/^ scope:\[(.+)\]$/mu)?.[1]));

// If available, verify the Portuguese keys against the real 1440 x 900 stop.
// The translated layout and conversions to other units need separate live checks.
const evidence = new URL('../../artifacts/131/region-classic-tree/reference/report.json', import.meta.url);
if (existsSync(evidence)) {
 const bytes = readFileSync(evidence);
 assert.equal(createHash('sha256').update(bytes).digest('hex'), '816081e5ce13b0b785d0a354ee3437e19a195bac6b9fb43a939b7732fc03e260');
 const report = JSON.parse(bytes);
 assert.equal(report.sha, BASE);
 const run = report.runs.find(r => r.mode === 'classic' && r.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length);
 const stop = run.states.find(s => s.state === 'stop');
 const elements = ['treeTitle', 'unitLabel', 'configurationHeading', 'models', 'operations', 'workDescription', 'worktitle',
  'draftText', 'projectName', 'configLabel', 'autosave', 'setup', 'origin', 'fixtures', 'title', 'tab', 'pathsLabel',
  'toolLabel', 'scope', 'surface', 'alertScope'];
 const labels = elements.map(name => stop.nodes[name].text);
 for (const key of rows.keys()) assert.ok(labels.some(text => text.includes(key)), 'Missing in the observed workspace: ' + key);
 assert.equal(stop.nodes.alertScope.text, scope);
 assert.equal(stop.nodes.autosave.text, noFile);
 assert.equal(stop.nodes.scope.text, isolated);
}

function rustCaption(text) {
 const source = JSON.stringify(text);
 if (source.length <= 127) return source;
 // Rust removes the escaped line break and indentation. Keep the authored
 // separating space on the first line so that it survives unchanged.
 const cut = source.lastIndexOf(' ', 110) + 1;
 assert.ok(cut > 1 && source.length - cut <= 127 && !/\s/u.test(source[cut]));
 const caption = source.slice(0, cut) + '\\\n            ' + source.slice(cut);
 assert.equal(JSON.parse(caption.replace(/\\\n +/gu, '')), text);
 return caption;
}

const output = rust('workspace');
const expected = [
 '// Generated by tests/parity/region-workspace-languages.mjs. Do not edit.',
 '// Source: ' + BASE + ' (i18n, unit-controls, configuration-tree, draft-tree, simulation-alerts).',
 '// Default labels only. Keep user names, measurements and work offsets separate.',
 '#[rustfmt::skip]',
 'pub(super) const ROWS: &[(&str, [&str; ' + languages.length + '])] = &[',
 ...Array.from(rows, ([key, values]) => [
  '    (', '        ' + JSON.stringify(key) + ',', '        [',
  ...values.map(text => '            ' + rustCaption(text) + ','),
  '        ],', '    ),',
 ]).flat(),
 '];',
 '',
].join('\n');
if (args[0] === '--write') {
 if (!existsSync(output)) writeFileSync(output, expected, {flag: 'wx'});
 else if (readFileSync(output, 'utf8') !== expected) {
  assert.ok(readFileSync(output, 'utf8').startsWith('// Generated by tests/parity/region-workspace-languages.mjs.'));
  writeFileSync(output, expected);
 }
}
assert.equal(readFileSync(output, 'utf8'), expected, 'Run with --write to regenerate the workspace labels');
console.log('PASS:', rows.size, 'workspace keys x', languages.length, 'languages from', BASE,
 existsSync(evidence) ? '(classic reference verified)' : '(no local classic capture)');
