// node tests/portable/web-loading.mjs site <portable output directory>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {runtimeSource, sourcePath} from '../../scripts/build/sources.mjs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {Linter} from 'eslint';
import {BRAND_ICON_SVG} from '../../src/app/brand.js';
import {minify} from '../../scripts/build/minify.mjs';
import {I18N_CATALOG} from '../../src/i18n/i18n-catalog.js';

const [, , site, standalone] = process.argv;
assert.ok(site && standalone, 'Pass the Pages build and standalone output directories.');
const read = (directory, file) => fs.readFileSync(path.join(directory, file), 'utf8');
const web = read(site, 'index.html');
const portable = read(standalone, 'Oficina-CAM.html');
const boot = runtimeSource('boot.js').replace(/<\/script/gi, '<\\/script');
new vm.Script(boot, {filename:'boot.js'});
assert.ok(boot.includes(BRAND_ICON_SVG),'The early, standalone logo must match the app icon');
for (const html of [web, portable]) {
 const initial = html.slice(0,html.indexOf('<header>'));
 assert.ok(initial.includes('<body><script data-oficina-boot>' + boot + '</script>'));
 assert.doesNotMatch(html, /<script\b[^>]*\bsrc=["'](?:app|boot)\.js["']/);
 assert.doesNotMatch(html, /<link rel="stylesheet" href=/);
 assert.ok(html.includes('<script type="text/plain" id="vector-worker-source">'));
 assert.ok(html.indexOf('<script>') > html.indexOf('<body'));
}
{ // ESM imports are flattened in both builds. Parse-only tests cannot detect
 // a missing binding that throws before the startup dialog can be reached.
 const script=portable.slice(portable.indexOf('<script>'));
 const redraw='createCameraRedraw,createProgressRedraw';
 for(const [name,use,exports] of [
  ['createCameraRedraw','const cameraRedraw=createCameraRedraw(',redraw],
  ['createProgressRedraw','const progressRedraw=createProgressRedraw(',redraw],
  ['recalculationNavigation','const navigation=recalculationNavigation(','recalculationNavigation']
 ]){
  const start=script.indexOf('const {'+exports+'}=(()=>{'),end=script.indexOf('})();',start);
  assert.ok(start>=0&&end>start&&end<script.indexOf(use),name+' must load before startup');
  assert.equal(vm.runInNewContext(script.slice(start,end+5)+'\ntypeof '+name),'function');
 }
}

assert.match(read(site,'cps-worker.js'),/installCpsApi/);
for (const id of ['opencv-worker-source', 'opencv-license', 'portable-cad-worker', 'portable-cad-licenses','oficina-cps-worker']) {
 const marker = '<script type="text/plain" id="' + id + '">';
 assert.equal(web.includes(marker), false, id + ' should load separately on Pages');
 const at = portable.indexOf(marker);
 assert.ok(at > portable.indexOf('<body') && at < portable.indexOf('<script>'), id + ' must precede the standalone app');
}
const vendor = 'vendor/opencv-4.10.0/';
for (const file of ['photo-contrast-worker.js', vendor + 'opencv.js', vendor + 'LICENSE.txt']) {
 assert.ok(fs.readFileSync(path.join(site,file)).equals(fs.readFileSync(sourcePath(file))), file + ' must be available locally on Pages');
}
assert.ok(portable.includes(runtimeSource(vendor + 'LICENSE.txt')));
assert.ok(portable.includes(runtimeSource(vendor + 'opencv.js').replace(/<\/script/gi, '<\\/script')));
// The web edition is the same bundle, minified without renaming anything.
const core = html => html.match(/<script id="cam-core">([\s\S]*?)<\/script>/i)[1];
assert.equal(core(web), minify(core(portable)).replace(/\r\n?/g, '\n'), 'Web and portable must use the same CAM core');
function names(html) {
 const linter = new Linter();
 linter.verify(html.match(/<script>([\s\S]*)<\/script>/i)[1], [{languageOptions:{sourceType:'script'}}]);
 return new Set(linter.getSourceCode().scopeManager.globalScope.variables.filter(({defs}) => defs.length).map(({name}) => name));
}
const portableNames = names(portable), webNames = names(web);
assert.ok(webNames.has('exportLines'));
assert.deepEqual([...webNames].filter(name => !portableNames.has(name)), []);
assert.deepEqual([...portableNames].filter(name => !webNames.has(name)).filter(name => !/^I18N_|^i18nHelp|^postHelp/.test(name)), [], 'Only the translation tables leave the web page');
// Three languages travel with the page, and each other one in its own file.
const files = JSON.parse(web.match(/oficinaLanguages=\{files:(\{[^}]*\}),/)[1]);
assert.deepEqual(Object.keys(files), ['de', 'it', 'fr', 'ru', 'tr', 'pl', 'zh-TW']);
assert.ok(!portable.includes('id="language-loader"'));
for (const [language, url] of Object.entries(files)) {
 const source = read(site, url.split('?')[0]), context = {oficinaLanguages:{rows:{}}};
 assert.ok(url.endsWith('?v=' + createHash('sha256').update(source).digest('hex').slice(0, 12)));
 vm.runInNewContext(source, context);
 const rows = context.oficinaLanguages.rows[language];
 assert.equal(Object.keys(rows).length, Object.keys(I18N_CATALOG).length);
 for (const [key, row] of Object.entries(I18N_CATALOG)) assert.equal(rows[key], row[language], language + ' · ' + key);
}
// The browser refuses an inline script whose hash is missing here.
const policy = web.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/)[1];
assert.ok(web.indexOf('Content-Security-Policy') < web.indexOf('<script'));
assert.doesNotMatch(policy, /script-src[^;]*'unsafe-(?:inline|eval)'/);
const inline = [...web.matchAll(/<script(?![^>]*\btype=)[^>]*>([\s\S]*?)<\/script>/ig)];
assert.equal(inline.length, 4);
for (const [, text] of inline) assert.ok(policy.includes("'sha256-" + createHash('sha256').update(text).digest('base64') + "'"));
console.log('PASS: early boot, same minified app bundle, separate languages and OpenCV on Pages, page policy and embedded offline workers.', {
 webBytes:Buffer.byteLength(web), portableBytes:Buffer.byteLength(portable)
});
