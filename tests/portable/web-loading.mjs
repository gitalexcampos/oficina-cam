// node tests/portable/web-loading.mjs site <portable output directory>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {BRAND_ICON_SVG} from '../../dist/brand.js';

const [, , site, standalone] = process.argv;
assert.ok(site && standalone, 'Pass the Pages build and standalone output directories.');
const source = fileURLToPath(new URL('../../dist/', import.meta.url));
const read = (directory, file) => fs.readFileSync(path.join(directory, file), 'utf8');
const web = read(site, 'index.html');
const portable = read(standalone, 'Oficina-CAM.html');
const boot = read(source, 'boot.js').replace(/<\/script/gi, '<\\/script');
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

for (const id of ['opencv-worker-source', 'opencv-license', 'portable-cad-worker', 'portable-cad-licenses']) {
 const marker = '<script type="text/plain" id="' + id + '">';
 assert.equal(web.includes(marker), false, id + ' should load separately on Pages');
 const at = portable.indexOf(marker);
 assert.ok(at > portable.indexOf('<body') && at < portable.indexOf('<script>'), id + ' must precede the standalone app');
}
const vendor = 'vendor/opencv-4.10.0/';
for (const file of ['photo-contrast-worker.js', vendor + 'opencv.js', vendor + 'LICENSE.txt']) {
 assert.ok(fs.readFileSync(path.join(site,file)).equals(fs.readFileSync(path.join(source,file))), file + ' must be available locally on Pages');
}
assert.ok(portable.includes(read(source, vendor + 'LICENSE.txt')));
assert.ok(portable.includes(read(source, vendor + 'opencv.js').replace(/<\/script/gi, '<\\/script')));
const application = html => html.slice(html.indexOf('<script>'));
assert.ok(application(web) === application(portable), 'Web and portable must use the same CAM bundle');
console.log('PASS: early boot, identical app bundle, separate local OpenCV on Pages and embedded offline workers.', {
 webBytes:Buffer.byteLength(web), portableBytes:Buffer.byteLength(portable)
});
