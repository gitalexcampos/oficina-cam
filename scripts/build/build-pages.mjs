import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {copyCADAssets} from './build-cad.mjs';
import {runtimeBytes} from './sources.mjs';
import { spawnSync } from 'node:child_process';
import {webMarkup,writeOfflineApp} from './web-install.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.join(root, 'site');
const build = spawnSync(process.execPath, ['scripts/build/portable.mjs', output, '--separate-cad', '--separate-opencv', '--separate-rotary', '--separate-cps', '--separate-languages', '--minify'], {
  cwd: root,
  stdio: 'inherit',
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status || 1);
const portable = path.join(output, 'Oficina-CAM.html');
fs.writeFileSync(path.join(output, 'index.html'), webMarkup(fs.readFileSync(portable, 'utf8')));
fs.unlinkSync(portable);
copyCADAssets(output);
// Only the HTTPS edition ships the on-demand plugin manager. Desktop
// already copies runtime assets. Standalone HTML remains self-contained.
const plugins=['plugin-setup-report.js','plugin-setup-labels.js','plugin-official.js',
 'plugin-directory.js','plugin-directory-root.js','plugin-directory-download.js','plugin-directory-labels.js',
 'plugin-community-root.js','plugin-market-labels.js','plugin-market-root.js',
 'plugin-settings.js','plugin-catalog.js','plugin-store.js','plugin-labels.js','plugin-package.js','plugin-verifier-worker.js',
 'plugin-object-worker.js','plugin-connectors.js','plugin-transport.js','plugin-transfer-ui.js','plugin-return.html','plugin-rotary.js','plugin-rotary-ui.js',
 'plugin-cuts-ui.js','plugin-cuts.js','plugin-recipe.js','plugin-vector-ui.js','plugin-geometry.js','plugin-service.js','plugin-ui.js','plugin-registry.js','plugin-action.js','plugin-runtime.js','plugin-protocol.js','plugin-worker.js'];
for(const name of plugins){
 fs.writeFileSync(path.join(output,name),runtimeBytes(name));
}
fs.copyFileSync(path.join(root,'src/workers/cad-worker.js'),path.join(output,'cad-worker.js'));
fs.copyFileSync(path.join(root,'src/workers/photo-contrast-worker.js'),path.join(output,'photo-contrast-worker.js'));
const opencv='vendor/opencv-4.10.0';
fs.mkdirSync(path.join(output,opencv),{recursive:true});
for(const file of ['opencv.js','LICENSE.txt'])fs.copyFileSync(path.join(root,'src',opencv,file),path.join(output,opencv,file));
writeOfflineApp(output,plugins);
fs.writeFileSync(path.join(output, '.nojekyll'), '');
fs.writeFileSync(path.join(output, 'CNAME'), 'app.oficinacam.com\n');
const manual = spawnSync(process.execPath, ['scripts/build/build-manual.mjs', output], {cwd: root, stdio: 'inherit'});
if (manual.error) throw manual.error;
if (manual.status !== 0) process.exit(manual.status || 1);
console.log('GitHub Pages: site/index.html, manuais ilustrados e site/.nojekyll');
